import type { Expense, Member } from '../types';
import { formatINR } from './money';
import { computeShares } from './split';

/** Paise per member id: what they paid minus their share of every expense. Positive = gets money back. */
export function computeBalances(members: Member[], expenses: Expense[]): Record<string, number> {
  const balances: Record<string, number> = {};
  for (const member of members) balances[member.id] = 0;
  for (const expense of expenses) {
    balances[expense.paidBy] = (balances[expense.paidBy] ?? 0) + expense.amount;
    for (const [id, share] of Object.entries(computeShares(expense))) {
      balances[id] = (balances[id] ?? 0) - share;
    }
  }
  return balances;
}

export interface BalanceLabel {
  kind: 'gets-back' | 'owes' | 'settled';
  text: string;
}

export function describeBalance(paise: number): BalanceLabel {
  if (paise > 0) return { kind: 'gets-back', text: `gets back ${formatINR(paise)}` };
  if (paise < 0) return { kind: 'owes', text: `owes ${formatINR(-paise)}` };
  return { kind: 'settled', text: 'settled up' };
}
