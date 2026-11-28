import { createSlice, nanoid } from '@reduxjs/toolkit';
import type { PayloadAction } from '@reduxjs/toolkit';
import { sampleTripState } from '../data/sampleState';
import type { Expense, NewExpense } from '../types';

const tripSlice = createSlice({
  name: 'trip',
  initialState: sampleTripState,
  reducers: {
    expenseAdded: {
      reducer(state, action: PayloadAction<Expense>) {
        state.expenses.push(action.payload);
      },
      prepare(expense: NewExpense) {
        return { payload: { id: nanoid(), ...expense } };
      },
    },
    expenseDeleted(state, action: PayloadAction<string>) {
      state.expenses = state.expenses.filter((expense) => expense.id !== action.payload);
    },
  },
});

export const { expenseAdded, expenseDeleted } = tripSlice.actions;
export default tripSlice.reducer;
