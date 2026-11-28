export const CATEGORIES = ['Food', 'Travel', 'Stay', 'Activities', 'Other'] as const;
export type Category = (typeof CATEGORIES)[number];

export function isCategory(value: unknown): value is Category {
  return CATEGORIES.some((category) => category === value);
}

export interface Member {
  id: string;
  name: string;
}

/** Equal: member ids. Exact: paise per member. Percent: percent per member. */
export type Split =
  | { type: 'equal'; memberIds: string[] }
  | { type: 'exact'; shares: Record<string, number> }
  | { type: 'percent'; shares: Record<string, number> };

export type SplitType = Split['type'];

export interface Expense {
  id: string;
  description: string;
  /** In paise: ₹1,250.50 is 125050 */
  amount: number;
  paidBy: string;
  /** YYYY-MM-DD */
  date: string;
  category: Category;
  split: Split;
}

export type NewExpense = Omit<Expense, 'id'>;

export interface TripState {
  members: Member[];
  expenses: Expense[];
}
