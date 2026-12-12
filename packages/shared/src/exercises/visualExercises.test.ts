import { describe, expect, it } from 'vitest';
import { evaluateExercise, exerciseSchema, toExerciseView, type Exercise } from './registry.ts';
import type { HotspotView, ScenarioView, SequenceView } from './index.ts';

const t = (en: string) => ({ en, tr: `${en} (tr)` });
const base = { prompt: t('Prompt'), explanation: t('Why') };
const ctx = { seed: 'attempt-1' };
const diagram = { width: 100, height: 100, description: t('Board'), elements: [{ kind: 'rect', x: 0, y: 0, width: 50, height: 50 }] };

function parse(raw: Record<string, unknown>): Exercise {
  return exerciseSchema.parse({ ...base, key: 'ex', ...raw });
}
function issues(raw: Record<string, unknown>): string[] {
  const result = exerciseSchema.safeParse({ ...base, key: 'ex', ...raw });
  return result.success ? [] : result.error.issues.map((issue) => issue.message);
}

describe('numeric', () => {
  const exercise = parse({
    type: 'numeric',
    answer: 2.5,
    tolerance: 0.05,
    unit: t('A'),
    commonMistakes: [{ value: 0.4, feedback: t('Inverted') }],
  });

  it('accepts values within tolerance only', () => {
    expect(evaluateExercise(exercise, { value: 2.54 }, ctx)?.correct).toBe(true);
    expect(evaluateExercise(exercise, { value: 2.55 }, ctx)?.correct).toBe(true);
    expect(evaluateExercise(exercise, { value: 2.6 }, ctx)).toEqual({ correct: false, mistakes: ['value'], feedback: [] });
  });

  it('returns feedback for a known mistake and hides the answer', () => {
    expect(evaluateExercise(exercise, { value: 0.41 }, ctx)?.feedback).toEqual([t('Inverted')]);
    expect(JSON.stringify(toExerciseView(exercise, ctx))).not.toContain('2.5');
    expect(evaluateExercise(exercise, { value: '2.5' }, ctx)).toBeNull();
  });

  it('rejects a common mistake inside the tolerance', () => {
    expect(issues({ type: 'numeric', answer: 1, tolerance: 0.5, commonMistakes: [{ value: 1.5, feedback: t('x') }] })).toHaveLength(1);
  });
});

describe('hotspot', () => {
  const exercise = parse({
    type: 'hotspot',
    diagram,
    regions: [
      { id: 'breaker', area: { kind: 'circle', cx: 20, cy: 20, r: 10 } },
      { id: 'pdh', area: { kind: 'rect', x: 50, y: 50, width: 20, height: 20 }, feedback: t('That is the PDH') },
      { id: 'rio', area: { kind: 'rect', x: 0, y: 60, width: 20, height: 20 } },
    ],
    correct: ['breaker'],
  });
  const view = toExerciseView(exercise, ctx) as HotspotView;

  it('hides region ids', () => {
    expect(view.multiple).toBe(false);
    expect(JSON.stringify(view)).not.toMatch(/breaker|pdh|rio|correct/);
  });

  it('grades opaque ids', () => {
    const idOf = (cx: number | undefined) => view.regions.find((region) => (region.area.kind === 'circle' ? region.area.cx : -1) === cx)?.id;
    const breaker = idOf(20) as string;
    expect(evaluateExercise(exercise, { selected: [breaker] }, ctx)?.correct).toBe(true);
    const pdh = view.regions.find((region) => region.area.kind === 'rect' && region.area.x === 50)?.id as string;
    expect(evaluateExercise(exercise, { selected: [pdh] }, ctx)).toEqual({ correct: false, mistakes: [pdh], feedback: [t('That is the PDH')] });
  });

  it('rejects regions outside the diagram', () => {
    expect(
      issues({
        type: 'hotspot',
        diagram,
        regions: [
          { id: 'a', area: { kind: 'rect', x: 90, y: 0, width: 20, height: 10 } },
          { id: 'b', area: { kind: 'circle', cx: 50, cy: 50, r: 5 } },
        ],
        correct: ['b'],
      }),
    ).toEqual(['Region "a" lies outside the diagram']);
  });
});

describe('sequence', () => {
  const exercise = parse({ type: 'sequence', items: [t('One'), t('Two'), t('Three'), t('Four')] });
  const view = toExerciseView(exercise, ctx) as SequenceView;
  const inOrder = ['One', 'Two', 'Three', 'Four'].map((en) => view.items.find((item) => item.text.en === en)?.id as string);

  it('shuffles items and grades the order', () => {
    expect(view.items.map((item) => item.id)).not.toEqual(inOrder);
    expect(evaluateExercise(exercise, { order: inOrder }, ctx)?.correct).toBe(true);
    const swapped = [inOrder[1], inOrder[0], inOrder[2], inOrder[3]] as string[];
    expect(evaluateExercise(exercise, { order: swapped }, ctx)?.mistakes).toEqual([inOrder[1], inOrder[0]]);
    expect(evaluateExercise(exercise, { order: [inOrder[0]] }, ctx)?.correct).toBe(false);
  });
});

describe('scenario', () => {
  const raw = {
    type: 'scenario',
    start: 'intro',
    nodes: [
      {
        id: 'intro',
        text: t('A sponsor emails you'),
        choices: [
          { id: 'reply', text: t('Reply politely'), next: 'meeting' },
          { id: 'ignore', text: t('Ignore it'), next: 'lost' },
        ],
      },
      {
        id: 'meeting',
        text: t('They ask for a meeting'),
        choices: [
          { id: 'prepare', text: t('Prepare a one-pager'), next: 'won' },
          { id: 'wing', text: t('Improvise'), next: 'lost' },
        ],
      },
      { id: 'won', text: t('They sponsor you'), outcome: 'success' },
      { id: 'lost', text: t('No sponsorship'), outcome: 'failure' },
    ],
  };
  const exercise = parse(raw);
  const view = toExerciseView(exercise, ctx) as ScenarioView;
  const node = (id: string) => view.nodes.find((candidate) => candidate.id === id);
  const choice = (nodeId: string, en: string) => node(nodeId)?.choices?.find((c) => c.text.en === en) as { id: string; next: string };

  it('hides endings and node ids', () => {
    expect(JSON.stringify(view)).not.toMatch(/sponsor you|No sponsorship|success|failure|"intro"|"meeting"|"won"|"lost"/);
  });

  it('grades the path and returns the ending as feedback', () => {
    const reply = choice(view.start, 'Reply politely');
    const prepare = choice(reply.next, 'Prepare a one-pager');
    expect(evaluateExercise(exercise, { path: [reply.id, prepare.id] }, ctx)).toEqual({
      correct: true,
      mistakes: [],
      feedback: [t('They sponsor you')],
    });
    const wing = choice(reply.next, 'Improvise');
    expect(evaluateExercise(exercise, { path: [reply.id, wing.id] }, ctx)).toEqual({
      correct: false,
      mistakes: [wing.id],
      feedback: [t('No sponsorship')],
    });
    expect(evaluateExercise(exercise, { path: [reply.id] }, ctx)?.correct).toBe(false);
    expect(evaluateExercise(exercise, { path: [wing.id] }, ctx)?.correct).toBe(false);
  });

  it('rejects cycles, unreachable nodes and one-sided endings', () => {
    const cyclic = structuredClone(raw);
    const meeting = cyclic.nodes[1] as { choices: { next: string }[] };
    meeting.choices[1] = { ...meeting.choices[1], next: 'intro' };
    expect(issues(cyclic)).toContain('Scenario has a cycle through "intro"');
    const allSuccess = structuredClone(raw);
    (allSuccess.nodes[3] as { outcome: string }).outcome = 'success';
    expect(issues(allSuccess)).toContain('A scenario needs at least one success and one failure ending');
    const orphan = structuredClone(raw);
    orphan.nodes.push({ id: 'orphan', text: t('x'), outcome: 'failure' });
    expect(issues(orphan)).toContain('Node "orphan" is unreachable');
  });
});

describe('wiring', () => {
  const component = (id: string, x: number, ports: string[]) => ({
    id,
    label: t(id),
    x,
    y: 10,
    width: 20,
    height: 20,
    ports: ports.map((port) => ({ id: port, label: t(port), side: 'right' })),
  });
  const exercise = parse({
    type: 'wiring',
    board: { ...diagram, elements: [] },
    components: [component('battery', 0, ['pos', 'neg']), component('breaker', 30, ['in', 'out']), component('pdh', 60, ['pos', 'neg'])],
    connections: [
      ['battery.pos', 'breaker.in'],
      ['breaker.out', 'pdh.pos'],
      ['battery.neg', 'pdh.neg'],
    ],
    wrongConnections: [{ between: ['battery.pos', 'pdh.pos'], feedback: t('Bypasses the breaker') }],
  });

  it('sends no connections to the client', () => {
    expect(JSON.stringify(toExerciseView(exercise, ctx))).not.toMatch(/connections|Bypasses/);
  });

  it('accepts any direction and order', () => {
    const answer = { connections: [['pdh.neg', 'battery.neg'], ['pdh.pos', 'breaker.out'], ['breaker.in', 'battery.pos']] };
    expect(evaluateExercise(exercise, answer, ctx)).toEqual({ correct: true, mistakes: [], feedback: [] });
  });

  it('reports wrong and missing wires', () => {
    const answer = { connections: [['battery.pos', 'pdh.pos'], ['battery.neg', 'pdh.neg']] };
    expect(evaluateExercise(exercise, answer, ctx)).toEqual({
      correct: false,
      mistakes: ['battery.pos|pdh.pos', 'missing'],
      feedback: [t('Bypasses the breaker')],
    });
  });

  it('rejects unknown ports and two wires on one port', () => {
    const bad = issues({
      type: 'wiring',
      board: { ...diagram, elements: [] },
      components: [component('a', 0, ['x']), component('b', 30, ['y', 'z'])],
      connections: [
        ['a.x', 'b.y'],
        ['a.x', 'b.z'],
        ['a.q', 'b.y'],
      ],
    });
    expect(bad).toContain('Unknown port "a.q"');
    expect(bad.some((message) => message.startsWith('Duplicate port'))).toBe(true);
  });
});
