import type { TripState } from '../types';
import { parseTripState } from '../lib/parse';
import sampleData from './sample-data.json';

// The JSON is untyped at the boundary, so it goes through the same checker as localStorage.
const parsed = parseTripState(sampleData);
if (!parsed) throw new Error('sample-data.json is invalid');

export const sampleTripState: TripState = parsed;
