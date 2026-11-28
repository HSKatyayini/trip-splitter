import { describe, expect, it } from 'vitest';
import sampleData from '../data/sample-data.json';
import { parseTripState } from './parse';

describe('parseTripState', () => {
  it('accepts the sample data', () => {
    const state = parseTripState(sampleData);
    expect(state?.members).toHaveLength(5);
    expect(state?.expenses).toHaveLength(6);
  });

  it('rejects things that are not trip data', () => {
    expect(parseTripState(null)).toBeNull();
    expect(parseTripState('nope')).toBeNull();
    expect(parseTripState({ members: [], expenses: 'x' })).toBeNull();
  });

  it('rejects an exact split that does not add up', () => {
    const bad = {
      members: [{ id: 'a', name: 'A' }],
      expenses: [
        { id: 'e', description: 'x', amount: 100, paidBy: 'a', date: '2026-01-01', category: 'Food',
          split: { type: 'exact', shares: { a: 99 } } },
      ],
    };
    expect(parseTripState(bad)).toBeNull();
  });

  it('rejects unknown members and categories', () => {
    const base = { id: 'e', description: 'x', amount: 100, paidBy: 'a', date: '2026-01-01', category: 'Food',
      split: { type: 'equal', memberIds: ['a'] } };
    const members = [{ id: 'a', name: 'A' }];
    expect(parseTripState({ members, expenses: [{ ...base, paidBy: 'zz' }] })).toBeNull();
    expect(parseTripState({ members, expenses: [{ ...base, category: 'Shopping' }] })).toBeNull();
    expect(parseTripState({ members, expenses: [base] })).not.toBeNull();
  });
});
