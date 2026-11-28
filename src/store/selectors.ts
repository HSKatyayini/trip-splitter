import type { RootState } from './index';

export const selectMembers = (state: RootState) => state.trip.members;
export const selectExpenses = (state: RootState) => state.trip.expenses;
