import { localizedTextSchema, type TrackDto } from '@frc/shared';
import type { Db } from '../../lib/db.ts';
import { AppError } from '../../lib/errors.ts';

interface TrackRow {
  id: string;
  slug: string;
  name: unknown;
  description: unknown;
}

export function toTrackDto(track: TrackRow): TrackDto {
  return {
    slug: track.slug,
    // JSON columns are validated on the way out so malformed content fails loudly.
    name: localizedTextSchema.parse(track.name),
    description: localizedTextSchema.parse(track.description),
  };
}

export async function listTracks(db: Db): Promise<TrackDto[]> {
  const tracks = await db.track.findMany({ orderBy: { sortOrder: 'asc' } });
  return tracks.map(toTrackDto);
}

/** Resolves slugs to track ids; unknown slugs are a validation error on `field`. */
export async function resolveTrackIds(db: Db, slugs: readonly string[], field: string): Promise<Map<string, string>> {
  const tracks = await db.track.findMany({ where: { slug: { in: [...slugs] } }, select: { id: true, slug: true } });
  const ids = new Map(tracks.map((track) => [track.slug, track.id]));
  if (slugs.some((slug) => !ids.has(slug))) {
    throw new AppError('VALIDATION_FAILED', 'Unknown track', { [field]: 'TRACK_INVALID' });
  }
  return ids;
}
