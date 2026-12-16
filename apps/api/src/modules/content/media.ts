import { createHash } from 'node:crypto';
import { readdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { MEDIA_FILE_PATTERN, MEDIA_MAX_BYTES } from '@frc/shared';

/** URL prefix the API serves `content/media/` under. */
export const MEDIA_URL_PREFIX = '/media/';

/** Public URL of a media file, versioned by its content hash so browsers may cache it for good. */
export function mediaUrl(file: string, version: string): string {
  return `${MEDIA_URL_PREFIX}${file}?v=${version}`;
}

/**
 * SVGs are shown with <img> (which never runs scripts), but a direct visit opens them as
 * documents on our origin, so anything active or external is rejected at import.
 */
const UNSAFE_SVG_PATTERNS: [RegExp, string][] = [
  [/<script\b/i, 'contains a <script> element'],
  [/\son[a-z]+\s*=/i, 'contains an event handler attribute'],
  [/<foreignObject\b/i, 'contains <foreignObject>'],
  [/<!ENTITY|<!DOCTYPE/i, 'contains a DOCTYPE or entity declaration'],
  [/<(iframe|object|embed|image|use)\b/i, 'embeds other documents or images'],
  [/javascript:/i, 'contains a javascript: URL'],
  [/(?:href|src)\s*=\s*["'](?!#)/i, 'links to something outside the drawing'],
  [/url\(\s*["']?(?!#)/i, 'loads an external resource with url()'],
];

export function findUnsafeSvg(svg: string): string | null {
  for (const [pattern, reason] of UNSAFE_SVG_PATTERNS) {
    if (pattern.test(svg)) return reason;
  }
  return null;
}

/** Reads `<root>/media`, validates every file and returns file name → short content hash. */
export async function loadMedia(root: string, problems: string[]): Promise<Map<string, string>> {
  const dir = join(root, 'media');
  const media = new Map<string, string>();
  const entries = await readdir(dir).catch(() => [] as string[]);
  for (const name of entries.sort()) {
    if (name.startsWith('.')) continue;
    if (!MEDIA_FILE_PATTERN.test(name)) {
      problems.push(`media/${name}: use a lowercase-hyphenated .svg, .png, .jpg or .webp file name`);
      continue;
    }
    const bytes = await readFile(join(dir, name));
    if (bytes.byteLength > MEDIA_MAX_BYTES) {
      problems.push(
        `media/${name}: ${Math.ceil(bytes.byteLength / 1024)} KiB, at most ${MEDIA_MAX_BYTES / 1024} KiB allowed`,
      );
      continue;
    }
    if (name.endsWith('.svg')) {
      const unsafe = findUnsafeSvg(bytes.toString('utf8'));
      if (unsafe) {
        problems.push(`media/${name}: ${unsafe}`);
        continue;
      }
    }
    media.set(name, createHash('sha256').update(bytes).digest('hex').slice(0, 12));
  }
  return media;
}
