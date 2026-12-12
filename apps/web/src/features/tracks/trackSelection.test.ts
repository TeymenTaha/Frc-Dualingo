import { describe, expect, it } from 'vitest';
import { reconcileActiveTrack } from './trackSelection.ts';

describe('reconcileActiveTrack', () => {
  it('keeps a still-selected active track', () => {
    expect(reconcileActiveTrack(['software', 'pr'], 'pr')).toBe('pr');
  });

  it('falls back to the first selected track', () => {
    expect(reconcileActiveTrack(['mechanical', 'pr'], 'software')).toBe('mechanical');
  });

  it('returns an empty string when nothing is selected', () => {
    expect(reconcileActiveTrack([], 'software')).toBe('');
  });
});
