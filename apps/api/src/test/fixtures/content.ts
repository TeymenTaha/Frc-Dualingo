import type { ContentBundle } from '../../modules/content/contentBundle.ts';

const text = (en: string, tr = `${en} (tr)`) => ({ en, tr });
const lesson = (slug: string) => ({ slug, title: text(slug), description: text(`${slug} description`) });

/**
 * Small, stable content set for tests (independent of the real content/ folder).
 * software: basics (2 stages, 3 lessons) -> advanced (requires basics and electronics/wiring)
 * electronics: wiring (1 lesson); mechanical and pr have no paths.
 */
export function contentFixture(): ContentBundle {
  return {
    tracks: [
      {
        file: { slug: 'software', sortOrder: 1, name: text('Software', 'Yazılım'), description: text('Code'), paths: ['basics', 'advanced'] },
        paths: [
          {
            slug: 'basics',
            title: text('Basics'),
            description: text('Basics path'),
            stages: [
              { slug: 'basics-1', title: text('Basics 1'), lessons: [lesson('b-1'), lesson('b-2')] },
              { slug: 'basics-2', title: text('Basics 2'), description: text('Second stage'), lessons: [lesson('b-3')] },
            ],
          },
          {
            slug: 'advanced',
            title: text('Advanced'),
            description: text('Advanced path'),
            requires: ['basics', 'wiring'],
            stages: [{ slug: 'advanced-1', title: text('Advanced 1'), lessons: [lesson('a-1'), lesson('a-2')] }],
          },
        ],
      },
      {
        file: { slug: 'mechanical', sortOrder: 2, name: text('Mechanical', 'Mekanik'), description: text('Build'), paths: [] },
        paths: [],
      },
      {
        file: { slug: 'electronics', sortOrder: 3, name: text('Electronics', 'Elektronik'), description: text('Wire'), paths: ['wiring'] },
        paths: [
          {
            slug: 'wiring',
            title: text('Wiring'),
            description: text('Wiring path'),
            stages: [{ slug: 'wiring-1', title: text('Wiring 1'), lessons: [lesson('w-1')] }],
          },
        ],
      },
      { file: { slug: 'pr', sortOrder: 4, name: text('PR', 'PR'), description: text('Talk'), paths: [] }, paths: [] },
    ],
  };
}
