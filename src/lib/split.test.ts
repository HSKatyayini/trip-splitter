import { describe, expect, it } from 'vitest';
import { computeShares, describeSplit } from './split';

const total = (shares: Record<string, number>) => Object.values(shares).reduce((a, b) => a + b, 0);

describe('equal split', () => {
  it('splits ₹100 between 3 as 33.34 + 33.33 + 33.33', () => {
    const shares = computeShares({ amount: 10000, split: { type: 'equal', memberIds: ['a', 'b', 'c'] } });
    expect(shares).toEqual({ a: 3334, b: 3333, c: 3333 });
  });

  it('never loses or invents a paisa', () => {
    for (const amount of [1, 2, 99, 10000, 149999, 100000000]) {
      for (let n = 1; n <= 7; n++) {
        const memberIds = Array.from({ length: n }, (_, i) => `m${i}`);
        expect(total(computeShares({ amount, split: { type: 'equal', memberIds } }))).toBe(amount);
      }
    }
  });
});

describe('exact split', () => {
  it('uses the entered amounts', () => {
    const shares = computeShares({ amount: 75000, split: { type: 'exact', shares: { a: 50000, b: 25000 } } });
    expect(shares).toEqual({ a: 50000, b: 25000 });
  });
});

describe('percent split', () => {
  it('splits cleanly when percentages divide evenly', () => {
    const shares = computeShares({ amount: 200000, split: { type: 'percent', shares: { a: 50, b: 25, c: 25 } } });
    expect(shares).toEqual({ a: 100000, b: 50000, c: 50000 });
  });

  it('gives leftover paise to the largest remainders (airport cab sample)', () => {
    const shares = computeShares({
      amount: 149999,
      split: { type: 'percent', shares: { m1: 33.33, m2: 33.33, m3: 33.34 } },
    });
    expect(total(shares)).toBe(149999);
    expect(shares).toEqual({ m1: 49995, m2: 49995, m3: 50009 });
  });

  it('keeps the total exact for awkward amounts', () => {
    const shares = computeShares({ amount: 1, split: { type: 'percent', shares: { a: 33.33, b: 33.33, c: 33.34 } } });
    expect(total(shares)).toBe(1);
  });
});

describe('describeSplit', () => {
  it('describes each split type', () => {
    expect(describeSplit({ type: 'equal', memberIds: ['a', 'b', 'c', 'd'] })).toBe('Equally, 4 people');
    expect(describeSplit({ type: 'equal', memberIds: ['a'] })).toBe('Equally, 1 person');
    expect(describeSplit({ type: 'exact', shares: { a: 1, b: 2 } })).toBe('Exact amounts, 2 people');
    expect(describeSplit({ type: 'percent', shares: { a: 100 } })).toBe('Percentages, 1 person');
  });
});
