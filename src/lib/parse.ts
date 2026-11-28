import type { Expense, Member, Split, TripState } from '../types';
import { isCategory } from '../types';
import { isValidISODate } from './dates';

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function parseShares(value: unknown): Record<string, number> | null {
  if (!isRecord(value)) return null;
  const shares: Record<string, number> = {};
  for (const [id, share] of Object.entries(value)) {
    if (typeof share !== 'number' || !Number.isFinite(share) || share < 0) return null;
    shares[id] = share;
  }
  return shares;
}

const sum = (values: number[]): number => values.reduce((total, v) => total + v, 0);

function parseSplit(value: unknown, amount: number): Split | null {
  if (!isRecord(value)) return null;
  if (value.type === 'equal') {
    const ids = value.memberIds;
    if (!Array.isArray(ids) || ids.length === 0) return null;
    const memberIds: string[] = [];
    for (const id of ids) {
      if (typeof id !== 'string') return null;
      memberIds.push(id);
    }
    return { type: 'equal', memberIds };
  }
  const shares = parseShares(value.shares);
  if (!shares) return null;
  const values = Object.values(shares);
  if (value.type === 'exact') {
    return values.every(Number.isInteger) && sum(values) === amount ? { type: 'exact', shares } : null;
  }
  if (value.type === 'percent') {
    return sum(values.map((percent) => Math.round(percent * 100))) === 10000 ? { type: 'percent', shares } : null;
  }
  return null;
}

function splitMemberIds(split: Split): string[] {
  return split.type === 'equal' ? split.memberIds : Object.keys(split.shares);
}

function parseMember(value: unknown): Member | null {
  if (!isRecord(value) || typeof value.id !== 'string' || typeof value.name !== 'string') return null;
  return { id: value.id, name: value.name };
}

function parseExpense(value: unknown, memberIds: Set<string>): Expense | null {
  if (!isRecord(value)) return null;
  const { id, description, amount, paidBy, date, category } = value;
  if (typeof id !== 'string' || typeof description !== 'string') return null;
  if (typeof amount !== 'number' || !Number.isInteger(amount) || amount <= 0) return null;
  if (typeof paidBy !== 'string' || !memberIds.has(paidBy)) return null;
  if (typeof date !== 'string' || !isValidISODate(date)) return null;
  if (!isCategory(category)) return null;
  const split = parseSplit(value.split, amount);
  if (!split || !splitMemberIds(split).every((memberId) => memberIds.has(memberId))) return null;
  return { id, description, amount, paidBy, date, category, split };
}

/**
 * Checks unknown data (localStorage, JSON file) and returns typed state,
 * or null if anything is wrong, so the app can fall back to the sample data.
 */
export function parseTripState(value: unknown): TripState | null {
  if (!isRecord(value) || !Array.isArray(value.members) || !Array.isArray(value.expenses)) return null;
  const members: Member[] = [];
  for (const item of value.members) {
    const member = parseMember(item);
    if (!member) return null;
    members.push(member);
  }
  const memberIds = new Set(members.map((member) => member.id));
  const expenses: Expense[] = [];
  for (const item of value.expenses) {
    const expense = parseExpense(item, memberIds);
    if (!expense) return null;
    expenses.push(expense);
  }
  return { members, expenses };
}
