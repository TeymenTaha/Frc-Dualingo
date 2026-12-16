import type { ConceptFile, LessonFile } from '@frc/shared';
import type { ContentBundle } from '../../modules/content/contentBundle.ts';

const text = (en: string, tr = `${en} (tr)`) => ({ en, tr });
const lesson = (slug: string) => ({ slug, title: text(slug), description: text(`${slug} description`) });

/**
 * Small, stable content set for tests (independent of the real content/ folder).
 * software: basics (2 stages, 3 lessons) -> advanced (requires basics and electronics/wiring)
 * electronics: wiring (1 lesson); mechanical and pr have no paths.
 */
/** Playable body for lesson b-1: one text block and three exercises of different types. */
export function lessonB1(): LessonFile {
  return {
    slug: 'b-1',
    sources: [{ url: 'https://docs.wpilib.org/', title: 'WPILib docs', accessed: '2026-12-12' }],
    blocks: [
      { kind: 'text', body: text('Intro to [[concept:variable|variables]]'), code: 'int x = 1;' },
      {
        kind: 'exercise',
        exercise: {
          key: 'pick',
          type: 'multiple-choice',
          prompt: text('Pick A'),
          explanation: text('A is right'),
          options: [
            { id: 'a', text: text('A') },
            { id: 'b', text: text('B'), feedback: text('Not B') },
          ],
          correct: ['a'],
        },
      },
      {
        kind: 'exercise',
        exercise: { key: 'judge', type: 'true-false', prompt: text('True?'), explanation: text('Yes'), answer: true },
      },
      {
        kind: 'exercise',
        exercise: {
          key: 'order',
          type: 'code-ordering',
          prompt: text('Order'),
          explanation: text('Top to bottom'),
          lines: ['int a = 1;', 'int b = a;', 'int c = b;'],
        },
      },
    ],
  };
}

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
        lessons: [lessonB1()],
      },
      {
        file: { slug: 'mechanical', sortOrder: 2, name: text('Mechanical', 'Mekanik'), description: text('Build'), paths: [] },
        paths: [],
        lessons: [],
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
        lessons: [],
      },
      { file: { slug: 'pr', sortOrder: 4, name: text('PR', 'PR'), description: text('Talk'), paths: [] }, paths: [], lessons: [] },
    ],
    concepts: [conceptFixture('variable', ['integer']), conceptFixture('integer', ['variable'])],
    media: new Map(),
  };
}

/** A minimal knowledge card in the software track. */
export function conceptFixture(slug: string, related: string[] = []): ConceptFile {
  return {
    slug,
    track: 'software',
    title: text(slug),
    summary: text(`${slug} summary`),
    detail: text(`${slug} detail`),
    usage: text(`${slug} usage`),
    examples: [{ text: text(`${slug} example`), code: 'int x = 1;' }],
    related,
    sources: [{ url: 'https://docs.oracle.com/javase/tutorial/', title: 'The Java Tutorials', accessed: '2026-12-12' }],
  };
}
