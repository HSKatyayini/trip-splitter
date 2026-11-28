import { describe, expect, it } from 'vitest';
import { sampleTripState } from '../data/sampleState';
import { loadTripState, saveTripState, STORAGE_KEY } from './persistence';

describe('persistence', () => {
  it('starts from the sample data when nothing is saved', () => {
    expect(loadTripState()).toEqual(sampleTripState);
  });

  it('falls back to the sample data when saved data is unreadable', () => {
    localStorage.setItem(STORAGE_KEY, '{not json');
    expect(loadTripState()).toEqual(sampleTripState);
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ members: [], expenses: [{ bad: true }] }));
    expect(loadTripState()).toEqual(sampleTripState);
  });

  it('round-trips saved state', () => {
    const state = { ...sampleTripState, expenses: sampleTripState.expenses.slice(0, 2) };
    saveTripState(state);
    expect(loadTripState()).toEqual(state);
  });
});
