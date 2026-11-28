import type { Expense, Split } from '../types';

/**
 * Rounding rules (used everywhere; see README):
 *  - Equal: everyone gets floor(amount / n); the leftover paise go one each to
 *    the first people in the split's member order.
 *  - Percent: largest-remainder method. Each share is floored, then the leftover
 *    paise go to the shares with the biggest fractional part (ties: earlier first).
 *  - Exact: used as entered (validated to add up to the amount).
 * In every case the shares add up to exactly the expense amount.
 */
export function computeShares(expense: Pick<Expense, 'amount' | 'split'>): Record<string, number> {
  const { amount, split } = expense;
  switch (split.type) {
    case 'equal':
      return equalShares(amount, split.memberIds);
    case 'exact':
      return { ...split.shares };
    case 'percent':
      return percentShares(amount, split.shares);
  }
}

function equalShares(amount: number, memberIds: string[]): Record<string, number> {
  const count = memberIds.length;
  const base = Math.floor(amount / count);
  const extra = amount - base * count;
  const shares: Record<string, number> = {};
  memberIds.forEach((id, index) => {
    shares[id] = base + (index < extra ? 1 : 0);
  });
  return shares;
}

function percentShares(amount: number, percents: Record<string, number>): Record<string, number> {
  const entries = Object.entries(percents).map(([id, percent], index) => {
    const scaled = amount * Math.round(percent * 100); // paise × basis points
    return { id, index, floor: Math.floor(scaled / 10000), remainder: scaled % 10000 };
  });
  const floored = entries.reduce((sum, entry) => sum + entry.floor, 0);
  const leftover = amount - floored;
  const winners = new Set(
    [...entries]
      .sort((a, b) => b.remainder - a.remainder || a.index - b.index)
      .slice(0, Math.max(leftover, 0))
      .map((entry) => entry.id),
  );
  const shares: Record<string, number> = {};
  for (const entry of entries) shares[entry.id] = entry.floor + (winners.has(entry.id) ? 1 : 0);
  return shares;
}

function plural(count: number): string {
  return `${count} ${count === 1 ? 'person' : 'people'}`;
}

/** Text for the table's Split column, e.g. "Equally, 4 people". */
export function describeSplit(split: Split): string {
  switch (split.type) {
    case 'equal':
      return `Equally, ${plural(split.memberIds.length)}`;
    case 'exact':
      return `Exact amounts, ${plural(Object.keys(split.shares).length)}`;
    case 'percent':
      return `Percentages, ${plural(Object.keys(split.shares).length)}`;
  }
}
