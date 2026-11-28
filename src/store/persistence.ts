import { sampleTripState } from '../data/sampleState';
import { parseTripState } from '../lib/parse';
import type { TripState } from '../types';

export const STORAGE_KEY = 'trip-splitter:v1';

/** Saved data if present and valid, otherwise the sample data. Never throws. */
export function loadTripState(): TripState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw !== null) {
      const parsed = parseTripState(JSON.parse(raw));
      if (parsed) return parsed;
    }
  } catch {
    // unreadable or blocked storage: fall back to the sample data
  }
  return sampleTripState;
}

export function saveTripState(state: TripState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // storage full or blocked: the app keeps working in memory
  }
}
