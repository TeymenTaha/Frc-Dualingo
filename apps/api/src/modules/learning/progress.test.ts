import { describe, expect, it } from 'vitest';
import { computePathProgress, isPathComplete, type PathStructure } from './progress.ts';

const path: PathStructure = {
  id: 'p2',
  prerequisitePathIds: ['p1'],
  stages: [{ lessonIds: ['a', 'b'] }, { lessonIds: ['c'] }],
};

const statuses = (progress: ReturnType<typeof computePathProgress>) => Object.fromEntries(progress.lessonStatuses);

describe('computePathProgress', () => {
  it('locks everything while prerequisites are incomplete', () => {
    const progress = computePathProgress(path, new Set(), new Set());
    expect(progress.status).toBe('locked');
    expect(statuses(progress)).toEqual({ a: 'locked', b: 'locked', c: 'locked' });
    expect(progress.stageStatuses).toEqual(['locked', 'locked']);
  });

  it('opens only the first lesson once prerequisites are complete', () => {
    const progress = computePathProgress(path, new Set(), new Set(['p1']));
    expect(progress.status).toBe('available');
    expect(statuses(progress)).toEqual({ a: 'available', b: 'locked', c: 'locked' });
  });

  it('advances across stages in order', () => {
    const progress = computePathProgress(path, new Set(['a', 'b']), new Set(['p1']));
    expect(statuses(progress)).toEqual({ a: 'completed', b: 'completed', c: 'available' });
    expect(progress.stageStatuses).toEqual(['completed', 'available']);
    expect(progress.completedLessons).toBe(2);
    expect(progress.totalLessons).toBe(3);
  });

  it('marks the path completed when every lesson is done', () => {
    const progress = computePathProgress(path, new Set(['a', 'b', 'c']), new Set(['p1']));
    expect(progress.status).toBe('completed');
  });

  it('keeps a started path open even if a prerequisite is no longer complete', () => {
    const progress = computePathProgress(path, new Set(['a']), new Set());
    expect(progress.status).toBe('available');
    expect(statuses(progress)).toEqual({ a: 'completed', b: 'available', c: 'locked' });
  });

  it('opens a newly inserted earlier lesson and keeps later completed lessons reviewable', () => {
    const changed: PathStructure = { ...path, stages: [{ lessonIds: ['a', 'new', 'b'] }, { lessonIds: ['c'] }] };
    const progress = computePathProgress(changed, new Set(['a', 'b']), new Set(['p1']));
    expect(statuses(progress)).toEqual({ a: 'completed', new: 'available', b: 'completed', c: 'locked' });
  });

  it('opens every lesson with unlockAll and still counts completions', () => {
    const progress = computePathProgress(path, new Set(['b']), new Set(), true);
    expect(progress.status).toBe('available');
    expect(statuses(progress)).toEqual({ a: 'available', b: 'completed', c: 'available' });
    expect(progress.stageStatuses).toEqual(['available', 'available']);
    expect(progress.completedLessons).toBe(1);
  });

  it('treats a path without prerequisites as open', () => {
    const progress = computePathProgress({ ...path, prerequisitePathIds: [] }, new Set(), new Set());
    expect(progress.status).toBe('available');
  });
});

describe('isPathComplete', () => {
  it('requires at least one lesson and all of them completed', () => {
    expect(isPathComplete(path, new Set(['a', 'b', 'c']))).toBe(true);
    expect(isPathComplete(path, new Set(['a', 'b']))).toBe(false);
    expect(isPathComplete({ ...path, stages: [] }, new Set())).toBe(false);
  });
});
