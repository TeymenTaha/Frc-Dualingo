import type { Exercise, ExerciseType } from '@frc/shared';

/*
 * Starting points for new exercise blocks: the smallest valid exercise of each type. Every text says
 * "TODO" so an unfinished template is easy to spot; the unit test keeps each one valid.
 */
const todo = (what: string) => ({ en: `TODO: ${what}`, tr: `TODO: ${what}` });
const diagram = { width: 400, height: 240, description: todo('describe the picture'), elements: [] };
const base = { prompt: todo('question'), explanation: todo('why the answer is right') };

const TEMPLATES: { [Type in ExerciseType]: Omit<Extract<Exercise, { type: Type }>, 'key'> } = {
  'multiple-choice': {
    type: 'multiple-choice',
    ...base,
    options: [
      { id: 'a', text: todo('right option') },
      { id: 'b', text: todo('wrong option'), feedback: todo('why it is wrong') },
    ],
    correct: ['a'],
  },
  'true-false': { type: 'true-false', ...base, answer: true },
  'fill-blanks': {
    type: 'fill-blanks',
    ...base,
    text: { en: 'TODO: a sentence with a {{word}} blank', tr: 'TODO: {{word}} boşluklu bir cümle' },
    blanks: { word: ['answer'] },
  },
  'code-completion': {
    type: 'code-completion',
    ...base,
    code: 'int speed = {{value}};',
    bank: ['5', 'five'],
    blanks: { value: ['5'] },
  },
  'code-ordering': { type: 'code-ordering', ...base, lines: ['int a = 1;', 'int b = a + 1;', 'int c = b + 1;'] },
  'error-detection': { type: 'error-detection', ...base, code: 'int a = 1;\nint b = a +;', errorLines: [2] },
  'output-prediction': {
    type: 'output-prediction',
    ...base,
    code: 'System.out.println(1 + 2);',
    accepted: ['3'],
  },
  matching: {
    type: 'matching',
    ...base,
    pairs: [
      { id: 'one', left: todo('term 1'), right: todo('meaning 1') },
      { id: 'two', left: todo('term 2'), right: todo('meaning 2') },
    ],
  },
  numeric: { type: 'numeric', ...base, answer: 10, tolerance: 0.1, unit: { en: 'm/s', tr: 'm/s' } },
  sequence: { type: 'sequence', ...base, items: [todo('step 1'), todo('step 2'), todo('step 3')] },
  hotspot: {
    type: 'hotspot',
    ...base,
    diagram: {
      ...diagram,
      elements: [
        { kind: 'rect', x: 40, y: 80, width: 120, height: 80, tone: 'accent' },
        { kind: 'circle', cx: 300, cy: 120, r: 40 },
      ],
    },
    regions: [
      { id: 'left', area: { kind: 'rect', x: 40, y: 80, width: 120, height: 80 } },
      { id: 'right', area: { kind: 'circle', cx: 300, cy: 120, r: 40 }, feedback: todo('why it is wrong') },
    ],
    correct: ['left'],
  },
  scenario: {
    type: 'scenario',
    ...base,
    start: 'start',
    nodes: [
      {
        id: 'start',
        text: todo('situation'),
        choices: [
          { id: 'good', text: todo('good choice'), next: 'success' },
          { id: 'bad', text: todo('bad choice'), next: 'failure' },
        ],
      },
      { id: 'success', text: todo('what happens'), outcome: 'success' },
      { id: 'failure', text: todo('what goes wrong'), outcome: 'failure' },
    ],
  },
  wiring: {
    type: 'wiring',
    ...base,
    board: diagram,
    components: [
      {
        id: 'source',
        label: todo('source'),
        x: 40,
        y: 80,
        width: 100,
        height: 80,
        ports: [{ id: 'out', label: todo('out'), side: 'right' }],
      },
      {
        id: 'load',
        label: todo('load'),
        x: 260,
        y: 80,
        width: 100,
        height: 80,
        ports: [{ id: 'in', label: todo('in'), side: 'left' }],
      },
    ],
    connections: [['source.out', 'load.in']],
  },
};

export const EXERCISE_TYPES = Object.keys(TEMPLATES) as ExerciseType[];

/** A new exercise of `type` with the given key. */
export function exerciseTemplate(type: ExerciseType, key: string): Exercise {
  return { key, ...TEMPLATES[type] } as Exercise;
}
