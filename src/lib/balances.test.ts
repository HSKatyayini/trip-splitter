import { describe, expect, it } from 'vitest';
import { sampleTripState } from '../data/sampleState';
import type { Expense, Member } from '../types';
import { computeBalances, describeBalance } from './balances';

const members: Member[] = [
  { id: 'a', name: 'A' },
  { id: 'b', name: 'B' },
  { id: 'c', name: 'C' },
];

function expense(overrides: Partial<Expense>): Expense {
  return {
    id: 'x',
    description: 'Test',
    amount: 30000,
    paidBy: 'a',
    date: '2026-03-12',
    category: 'Food',
    split: { type: 'equal', memberIds: ['a', 'b', 'c'] },
    ...overrides,
  };
}

describe('computeBalances', () => {
  it('payer gets back what others owe', () => {
    expect(computeBalances(members, [expense({})])).toEqual({ a: 20000, b: -10000, c: -10000 });
  });

  it('works when the payer is not part of the split', () => {
    const result = computeBalances(members, [
      expense({ amount: 10000, paidBy: 'c', split: { type: 'equal', memberIds: ['a', 'b'] } }),
    ]);
    expect(result).toEqual({ a: -5000, b: -5000, c: 10000 });
  });

  it('handles ₹100 split between 3 and still nets to zero', () => {
    const result = computeBalances(members, [expense({ amount: 10000 })]);
    expect(result).toEqual({ a: 6666, b: -3333, c: -3333 });
  });

  it('adds up to exactly zero for the sample data', () => {
    const balances = computeBalances(sampleTripState.members, sampleTripState.expenses);
    expect(Object.values(balances).reduce((a, b) => a + b, 0)).toBe(0);
  });
});

describe('describeBalance', () => {
  it('labels positive, negative and zero', () => {
    expect(describeBalance(125050).text).toBe('gets back ₹1,250.50');
    expect(describeBalance(-5).text).toBe('owes ₹0.05');
    expect(describeBalance(0).text).toBe('settled up');
  });
});
