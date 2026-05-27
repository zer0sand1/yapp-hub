import { describe, it, expect } from 'vitest';
import { shuffleArray } from './shuffleArray';

describe('shuffleArray', () => {
  it('returns empty array for empty input', () => {
    expect(shuffleArray([])).toEqual([]);
  });

  it('returns same array for single element', () => {
    expect(shuffleArray([1])).toEqual([1]);
  });

  it('preserves all elements after shuffle', () => {
    const original = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
    const shuffled = shuffleArray(original);
    expect(shuffled.sort((a, b) => a - b)).toEqual(original);
  });

  it('does not mutate the original array', () => {
    const original = [1, 2, 3, 4, 5];
    const copy = [...original];
    shuffleArray(original);
    expect(original).toEqual(copy);
  });

  it('changes order most of the time', () => {
    const original = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
    let changedCount = 0;
    const iterations = 20;

    for (let i = 0; i < iterations; i++) {
      const shuffled = shuffleArray(original);
      const isDifferent = shuffled.some((val, idx) => val !== original[idx]);
      if (isDifferent) changedCount++;
    }

    expect(changedCount).toBeGreaterThan(iterations * 0.5);
  });

  it('handles non-array input gracefully', () => {
    expect(shuffleArray(null)).toEqual([]);
    expect(shuffleArray(undefined)).toEqual([]);
    expect(shuffleArray('string')).toEqual([]);
  });

  it('handles 1000 elements efficiently', () => {
    const original = Array.from({ length: 1000 }, (_, i) => i);
    const shuffled = shuffleArray(original);
    expect(shuffled.length).toBe(1000);
    expect(shuffled.sort((a, b) => a - b)).toEqual(original);
  });

  it('preserves duplicate elements', () => {
    const original = [1, 1, 2, 2, 3, 3];
    const shuffled = shuffleArray(original);
    expect(shuffled.sort((a, b) => a - b)).toEqual(original);
  });

  it('returns a new array reference', () => {
    const original = [1, 2, 3];
    const shuffled = shuffleArray(original);
    expect(shuffled).not.toBe(original);
  });

  it('handles array with mixed types', () => {
    const original = [1, 'a', null, { x: 1 }, [2]];
    const shuffled = shuffleArray(original);
    expect(shuffled.length).toBe(5);
    expect(shuffled).toContain(1);
    expect(shuffled).toContain('a');
    expect(shuffled).toContain(null);
    expect(shuffled).toContainEqual({ x: 1 });
    expect(shuffled).toContainEqual([2]);
  });
});
