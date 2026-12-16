import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { contentFixture } from '../../test/fixtures/content.ts';
import { ContentValidationError, type ContentBundle } from './contentBundle.ts';
import { loadContent } from './loadContent.ts';
import { resolveContent } from './resolveContent.ts';

function problemsOf(bundle: ContentBundle): string[] {
  try {
    resolveContent(bundle);
    return [];
  } catch (error) {
    if (error instanceof ContentValidationError) return error.problems;
    throw error;
  }
}

function softwarePaths(bundle: ContentBundle) {
  const software = bundle.tracks[0];
  if (!software) throw new Error('fixture changed');
  return software.paths;
}

describe('resolveContent', () => {
  it('orders paths and resolves explicit and default prerequisites', () => {
    const bundle = contentFixture();
    const basics = softwarePaths(bundle)[0];
    if (basics) delete basics.requires;
    const resolved = resolveContent(bundle);
    expect(resolved.paths.map((path) => [path.slug, path.sortOrder, path.prerequisiteSlugs])).toEqual([
      ['basics', 1, []],
      ['advanced', 2, ['basics', 'wiring']],
      ['wiring', 1, []],
    ]);
  });

  it('defaults to the previous path of the same track', () => {
    const bundle = contentFixture();
    const advanced = softwarePaths(bundle)[1];
    if (advanced) delete advanced.requires;
    const resolved = resolveContent(bundle);
    expect(resolved.paths.find((path) => path.slug === 'advanced')?.prerequisiteSlugs).toEqual(['basics']);
  });

  it('reports duplicate slugs across tracks', () => {
    const bundle = contentFixture();
    const wiring = bundle.tracks[2]?.paths[0]?.stages[0];
    if (wiring) wiring.lessons.push({ slug: 'b-1', title: { en: 'x', tr: 'x' }, description: { en: 'x', tr: 'x' } });
    expect(problemsOf(bundle)).toContain('Duplicate lesson slug "b-1"');
  });

  it('reports unknown prerequisites, missing and unlisted path files', () => {
    const bundle = contentFixture();
    const advanced = softwarePaths(bundle)[1];
    if (advanced) advanced.requires = ['nope'];
    bundle.tracks[0]?.file.paths.push('ghost');
    const stray = softwarePaths(contentFixture())[0];
    if (stray) bundle.tracks[3]?.paths.push({ ...stray, slug: 'stray' });
    const problems = problemsOf(bundle);
    expect(problems).toContain('Path "advanced" requires unknown path "nope"');
    expect(problems).toContain('Track "software" lists path "ghost" but it has no path file');
    expect(problems).toContain('Path file "stray" is not listed in track "pr"');
  });

  it('rejects prerequisite cycles', () => {
    const bundle = contentFixture();
    const basics = softwarePaths(bundle)[0];
    if (basics) basics.requires = ['advanced'];
    expect(problemsOf(bundle)).toEqual(['Prerequisite cycle: basics -> advanced -> basics']);
  });
});

describe('repository content', () => {
  it('passes all schema and cross-file checks', async () => {
    const root = fileURLToPath(new URL('../../../../../content/', import.meta.url));
    const resolved = resolveContent(await loadContent(root));
    expect(resolved.tracks.map((track) => track.slug).sort()).toEqual(['electronics', 'mechanical', 'pr', 'software']);
  });
});

describe('lesson files', () => {
  it('must belong to a lesson outlined in the same track', () => {
    const bundle = contentFixture();
    const body = bundle.tracks[0]?.lessons[0];
    if (body) bundle.tracks[2]?.lessons.push({ ...body, slug: 'a-1' });
    expect(problemsOf(bundle)).toEqual(['Lesson file "a-1" is not outlined in any path of track "electronics"']);
  });
});

describe('concepts', () => {
  it('collects concept references from lesson text blocks', () => {
    expect(resolveContent(contentFixture()).lessonConcepts.get('b-1')).toEqual(['variable']);
  });

  it('rejects unknown references, references in exercises, unknown tracks and unknown related concepts', () => {
    const bundle = contentFixture();
    const lesson = bundle.tracks[0]?.lessons[0];
    const exercise = lesson?.blocks[1];
    if (!lesson || exercise?.kind !== 'exercise') throw new Error('fixture changed');
    lesson.blocks[0] = { kind: 'text', body: { en: 'See [[concept:missing|it]]', tr: 'Bak [[concept:missing|şuna]]' } };
    exercise.exercise.prompt = { en: 'Pick [[concept:variable|a variable]]', tr: 'Seç' };
    const [variable, integer] = bundle.concepts;
    if (!variable || !integer) throw new Error('fixture changed');
    variable.track = 'robotics';
    integer.related = ['nothing'];
    expect(problemsOf(bundle)).toEqual(
      expect.arrayContaining([
        'Lesson "b-1" references unknown concept "missing"',
        'Lesson "b-1": concept references are only allowed in text blocks',
        'Concept "variable" belongs to unknown track "robotics"',
        'Concept "integer" is related to unknown concept "nothing"',
      ]),
    );
  });
});

describe('lesson images', () => {
  function withImage(file: string): ContentBundle {
    const bundle = contentFixture();
    const intro = bundle.tracks[0]?.lessons[0]?.blocks[0];
    if (intro?.kind !== 'text') throw new Error('fixture changed');
    intro.image = { file, alt: { en: 'A battery', tr: 'Bir akü' }, credit: 'Drawn for FRC Learn' };
    return bundle;
  }

  it('accepts images that exist in media/ and keeps their versions', () => {
    const bundle = withImage('battery.svg');
    bundle.media.set('battery.svg', 'abc123');
    expect(resolveContent(bundle).media.get('battery.svg')).toBe('abc123');
  });

  it('reports images missing from media/', () => {
    expect(problemsOf(withImage('missing.svg'))).toContain(
      'Lesson "b-1" shows image "missing.svg" but media/ has no such file',
    );
  });
});
