import { describe, expect, it } from 'vitest';
import { shuffled } from './common.ts';
import { evaluateExercise, exerciseSchema, toExerciseView, type Exercise } from './registry.ts';

const t = (en: string) => ({ en, tr: `${en} (tr)` });
const base = { prompt: t('Prompt'), explanation: t('Why') };
const ctx = { seed: 'attempt-1' };

function parse(raw: Record<string, unknown>): Exercise {
  return exerciseSchema.parse({ ...base, key: 'ex', ...raw });
}

function issues(raw: Record<string, unknown>): string[] {
  const result = exerciseSchema.safeParse({ ...base, key: 'ex', ...raw });
  return result.success ? [] : result.error.issues.map((issue) => issue.message);
}

describe('multiple-choice', () => {
  const exercise = parse({
    type: 'multiple-choice',
    options: [
      { id: 'a', text: t('A') },
      { id: 'b', text: t('B'), feedback: t('B is a trap') },
      { id: 'c', text: t('C') },
    ],
    correct: ['a', 'c'],
  });

  it('hides the solution in the view', () => {
    const view = toExerciseView(exercise, ctx);
    expect(view).toMatchObject({ type: 'multiple-choice', multiple: true, hint: null });
    expect(JSON.stringify(view)).not.toContain('correct');
    expect(JSON.stringify(view)).not.toContain('trap');
  });

  it('requires exactly the correct set and returns feedback for wrong picks', () => {
    expect(evaluateExercise(exercise, { selected: ['c', 'a'] }, ctx)).toEqual({
      correct: true,
      mistakes: [],
      feedback: [],
    });
    expect(evaluateExercise(exercise, { selected: ['a'] }, ctx)?.correct).toBe(false);
    expect(evaluateExercise(exercise, { selected: ['a', 'b'] }, ctx)).toEqual({
      correct: false,
      mistakes: ['b'],
      feedback: [t('B is a trap')],
    });
  });

  it('rejects malformed answers and invalid content', () => {
    expect(evaluateExercise(exercise, { value: true }, ctx)).toBeNull();
    expect(
      issues({
        type: 'multiple-choice',
        options: [
          { id: 'a', text: t('A') },
          { id: 'b', text: t('B') },
        ],
        correct: ['z'],
      }),
    ).toContain('Correct option "z" does not exist');
  });
});

describe('true-false', () => {
  it('grades the boolean', () => {
    const exercise = parse({ type: 'true-false', answer: false });
    expect(evaluateExercise(exercise, { value: false }, ctx)?.correct).toBe(true);
    expect(evaluateExercise(exercise, { value: true }, ctx)?.correct).toBe(false);
    expect(JSON.stringify(toExerciseView(exercise, ctx))).not.toContain('answer');
  });
});

describe('fill-blanks', () => {
  it('accepts typed answers case- and space-insensitively', () => {
    const exercise = parse({
      type: 'fill-blanks',
      text: t('Value: {{n}} and {{unit}}'),
      blanks: { n: ['42'], unit: ['RPM'] },
    });
    expect(evaluateExercise(exercise, { blanks: { n: ' 42 ', unit: 'rpm' } }, ctx)?.correct).toBe(true);
    expect(evaluateExercise(exercise, { blanks: { n: '41' } }, ctx)?.mistakes).toEqual(['n', 'unit']);
    expect(toExerciseView(exercise, ctx)).toMatchObject({ blankIds: ['n', 'unit'], bank: null });
  });

  it('grades bank answers by option id', () => {
    const exercise = parse({
      type: 'fill-blanks',
      text: t('A {{x}}'),
      bank: [
        { id: 'one', text: t('one') },
        { id: 'two', text: t('two') },
      ],
      blanks: { x: ['two'] },
    });
    expect(evaluateExercise(exercise, { blanks: { x: 'two' } }, ctx)?.correct).toBe(true);
    expect(evaluateExercise(exercise, { blanks: { x: 'one' } }, ctx)?.correct).toBe(false);
  });

  it('requires the same blanks in both locales', () => {
    expect(issues({ type: 'fill-blanks', text: { en: 'A {{x}}', tr: 'A' }, blanks: { x: ['1'] } })[0]).toContain(
      '(tr)',
    );
  });
});

describe('matching', () => {
  const exercise = parse({
    type: 'matching',
    pairs: [
      { id: 'p1', left: t('L1'), right: t('R1') },
      { id: 'p2', left: t('L2'), right: t('R2') },
      { id: 'p3', left: t('L3'), right: t('R3') },
    ],
  });

  it('uses opaque right ids that grade correctly with the same seed only', () => {
    const view = toExerciseView(exercise, ctx);
    if (view.type !== 'matching') throw new Error('wrong view');
    expect(view.right.map((item) => item.id)).not.toContain('p1');
    const pairs = Object.fromEntries(
      view.left.map((left) => [
        left.id,
        view.right.find((right) => right.text.en === `R${left.text.en.slice(1)}`)?.id ?? '',
      ]),
    );
    expect(evaluateExercise(exercise, { pairs }, ctx)?.correct).toBe(true);
    expect(evaluateExercise(exercise, { pairs }, { seed: 'other' })?.correct).toBe(false);
  });
});

describe('code-completion', () => {
  const exercise = parse({
    type: 'code-completion',
    code: '{{type}} speed = {{value}};',
    bank: ['double', 'int', 'String', '0.5'],
    blanks: { type: ['double'], value: ['0.5'] },
  });

  it('grades token texts per blank', () => {
    expect(evaluateExercise(exercise, { blanks: { type: 'double', value: '0.5' } }, ctx)?.correct).toBe(true);
    expect(evaluateExercise(exercise, { blanks: { type: 'int', value: '0.5' } }, ctx)?.mistakes).toEqual(['type']);
  });

  it('requires accepted tokens to be in the bank', () => {
    expect(issues({ type: 'code-completion', code: '{{a}}', bank: ['x', 'y'], blanks: { a: ['z'] } })[0]).toContain(
      'not in the bank',
    );
  });
});

describe('code-ordering', () => {
  const exercise = parse({ type: 'code-ordering', lines: ['int a = 1;', 'int b = 2;', 'int c = a + b;'] });

  it('shuffles lines and grades by resulting code', () => {
    const view = toExerciseView(exercise, ctx);
    if (view.type !== 'code-ordering') throw new Error('wrong view');
    expect(view.lines.map((line) => line.code)).not.toEqual(['int a = 1;', 'int b = 2;', 'int c = a + b;']);
    const ordered = ['int a = 1;', 'int b = 2;', 'int c = a + b;'].map(
      (code) => view.lines.find((line) => line.code === code)?.id ?? '',
    );
    expect(evaluateExercise(exercise, { order: ordered }, ctx)?.correct).toBe(true);
    const swapped = [ordered[1], ordered[0], ordered[2]] as string[];
    expect(evaluateExercise(exercise, { order: swapped }, ctx)?.mistakes).toEqual([ordered[1], ordered[0]]);
    expect(evaluateExercise(exercise, { order: [ordered[0] as string] }, ctx)?.correct).toBe(false);
  });
});

describe('error-detection', () => {
  const exercise = parse({
    type: 'error-detection',
    code: 'int a = 1;\nint b = "2";\nint c = a + b;',
    errorLines: [2],
    reason: {
      options: [
        { id: 'type', text: t('Type mismatch') },
        { id: 'semi', text: t('Missing semicolon'), feedback: t('Semicolons are there') },
      ],
      correct: 'type',
    },
  });

  it('needs the right line and the right reason', () => {
    expect(evaluateExercise(exercise, { lines: [2], reason: 'type' }, ctx)?.correct).toBe(true);
    expect(evaluateExercise(exercise, { lines: [3], reason: 'type' }, ctx)?.mistakes).toEqual(['line-3']);
    expect(evaluateExercise(exercise, { lines: [2], reason: 'semi' }, ctx)).toEqual({
      correct: false,
      mistakes: ['reason'],
      feedback: [t('Semicolons are there')],
    });
  });

  it('rejects lines past the end of the code', () => {
    expect(issues({ type: 'error-detection', code: 'a\nb', errorLines: [3] })).toContain(
      'Error line 3 is past the end of the code',
    );
  });

  it('takes a bilingual text instead of code, with matching lines', () => {
    const text = { en: 'Hello\nWrong line', tr: 'Merhaba\nYanlış satır' };
    const exercise = parse({ type: 'error-detection', text, errorLines: [2] });
    expect(evaluateExercise(exercise, { lines: [2] }, ctx)?.correct).toBe(true);
    expect(issues({ type: 'error-detection', text: { en: 'a\nb', tr: 'a' }, errorLines: [1] })).toContain(
      'The en and tr texts need the same number of lines',
    );
    expect(issues({ type: 'error-detection', text: { en: 'a', tr: 'a' }, errorLines: [2] })).toContain(
      'Error line 2 is past the end of the code',
    );
  });

  it('needs exactly one of code and text', () => {
    expect(issues({ type: 'error-detection', errorLines: [1] })).toContain('Give exactly one of code and text');
    expect(issues({ type: 'error-detection', code: 'a', text: { en: 'a', tr: 'a' }, errorLines: [1] })).toContain(
      'Give exactly one of code and text',
    );
  });
});

describe('output-prediction', () => {
  it('grades typed output ignoring trailing whitespace and line endings', () => {
    const exercise = parse({ type: 'output-prediction', code: 'System.out.println(1);', accepted: ['1\n2'] });
    expect(evaluateExercise(exercise, { value: '1  \r\n2\n' }, ctx)?.correct).toBe(true);
    expect(evaluateExercise(exercise, { value: '12' }, ctx)?.correct).toBe(false);
  });

  it('grades choices and requires exactly one mode', () => {
    const exercise = parse({
      type: 'output-prediction',
      code: 'x',
      options: [
        { id: 'a', output: '1' },
        { id: 'b', output: '2' },
      ],
      correct: 'b',
    });
    expect(evaluateExercise(exercise, { value: 'b' }, ctx)?.correct).toBe(true);
    expect(
      issues({
        type: 'output-prediction',
        code: 'x',
        accepted: ['1'],
        options: [
          { id: 'a', output: '1' },
          { id: 'b', output: '2' },
        ],
        correct: 'a',
      }),
    ).toContain('Use either "options" + "correct" or "accepted"');
  });
});

describe('shuffled', () => {
  it('is deterministic per seed and can avoid the identity order', () => {
    expect(shuffled([1, 2, 3, 4], 's')).toEqual(shuffled([1, 2, 3, 4], 's'));
    for (const seed of ['a', 'b', 'c', 'd', 'e']) expect(shuffled([1, 2], seed, true)).toEqual([2, 1]);
  });
});
