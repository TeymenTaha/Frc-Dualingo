import { describe, expect, it } from 'vitest';
import { RateLimiter } from './rateLimiter.ts';

describe('RateLimiter', () => {
  it('blocks after the limit and recovers after the window', () => {
    let now = 0;
    const limiter = new RateLimiter(2, 1000, () => now);
    expect(limiter.consume('a')).toBe(true);
    expect(limiter.consume('a')).toBe(true);
    expect(limiter.consume('a')).toBe(false);
    expect(limiter.consume('b')).toBe(true);
    now = 1000;
    expect(limiter.consume('a')).toBe(true);
  });

  it('can be reset for a key', () => {
    const limiter = new RateLimiter(1, 1000, () => 0);
    limiter.consume('a');
    limiter.reset('a');
    expect(limiter.consume('a')).toBe(true);
  });
});
