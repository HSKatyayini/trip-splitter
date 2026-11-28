import type { Member, NewExpense, Split, SplitType } from '../types';
import { isCategory } from '../types';
import { isValidISODate } from './dates';
import { formatINR, formatPercent, parseDecimal } from './money';
import type { DecimalParse } from './money';

export const MAX_AMOUNT_PAISE = 100_000_000; // ₹10,00,000
export const MAX_DESCRIPTION_LENGTH = 60;

export interface FormValues {
  description: string;
  amount: string;
  paidBy: string;
  date: string;
  category: string;
  splitType: SplitType;
  equalIds: string[];
  exact: Record<string, string>;
  percent: Record<string, string>;
}

export interface FormErrors {
  description?: string;
  amount?: string;
  paidBy?: string;
  date?: string;
  category?: string;
  /** Error for the split as a whole (nobody selected, totals don't match). */
  split?: string;
  /** Errors for individual member inputs, by member id. */
  shares?: Record<string, string>;
}

export type ValidationResult = { ok: true; expense: NewExpense } | { ok: false; errors: FormErrors };

export function createEmptyForm(members: Member[], today: string): FormValues {
  return {
    description: '',
    amount: '',
    paidBy: '',
    date: today,
    category: '',
    splitType: 'equal',
    equalIds: members.map((member) => member.id),
    exact: {},
    percent: {},
  };
}

type FailedParse = Extract<DecimalParse, { ok: false }>;

const AMOUNT_MESSAGES: Record<FailedParse['reason'], string> = {
  empty: 'Amount is required',
  negative: 'Amount must be more than ₹0',
  format: 'Enter an amount like 1250.50',
  precision: 'Amount can have at most 2 decimals',
};

const EXACT_MESSAGES: Record<FailedParse['reason'], string> = {
  empty: '',
  negative: 'Must be ₹0 or more',
  format: 'Enter an amount like 250.50',
  precision: 'At most 2 decimals',
};

const PERCENT_MESSAGES: Record<FailedParse['reason'], string> = {
  empty: '',
  negative: 'Must be between 0 and 100',
  format: 'Enter a percentage like 33.33',
  precision: 'At most 2 decimals',
};

interface SplitOutcome {
  split?: Split;
  error?: string;
  shares?: Record<string, string>;
}

function validateEqual(values: FormValues, members: Member[]): SplitOutcome {
  const memberIds = members.filter((m) => values.equalIds.includes(m.id)).map((m) => m.id);
  return memberIds.length === 0 ? { error: 'Select at least one member' } : { split: { type: 'equal', memberIds } };
}

function validateExact(values: FormValues, members: Member[], amount: number | null): SplitOutcome {
  const shares: Record<string, number> = {};
  const memberErrors: Record<string, string> = {};
  let total = 0;
  for (const member of members) {
    const raw = values.exact[member.id] ?? '';
    if (raw.trim() === '') continue; // blank means ₹0
    const parsed = parseDecimal(raw);
    if (!parsed.ok) {
      memberErrors[member.id] = EXACT_MESSAGES[parsed.reason];
      continue;
    }
    total += parsed.value;
    if (parsed.value > 0) shares[member.id] = parsed.value;
  }
  if (Object.keys(memberErrors).length > 0) return { shares: memberErrors };
  if (amount === null) return {}; // the amount error is already shown
  if (total < amount) return { error: `${formatINR(amount - total)} left to assign` };
  if (total > amount) return { error: `${formatINR(total - amount)} over the amount` };
  return { split: { type: 'exact', shares } };
}

function validatePercent(values: FormValues, members: Member[]): SplitOutcome {
  const shares: Record<string, number> = {};
  const memberErrors: Record<string, string> = {};
  let totalBasisPoints = 0;
  for (const member of members) {
    const raw = values.percent[member.id] ?? '';
    if (raw.trim() === '') continue; // blank means 0%
    const parsed = parseDecimal(raw);
    if (!parsed.ok) {
      memberErrors[member.id] = PERCENT_MESSAGES[parsed.reason];
      continue;
    }
    if (parsed.value > 10000) {
      memberErrors[member.id] = 'Must be between 0 and 100';
      continue;
    }
    totalBasisPoints += parsed.value;
    if (parsed.value > 0) shares[member.id] = parsed.value / 100;
  }
  if (Object.keys(memberErrors).length > 0) return { shares: memberErrors };
  if (totalBasisPoints !== 10000) {
    return { error: `Percentages add up to ${formatPercent(totalBasisPoints)}%, but must add up to 100%` };
  }
  return { split: { type: 'percent', shares } };
}

/** Pure validation: turns the raw form strings into either a typed expense or a set of errors. */
export function validateExpense(values: FormValues, members: Member[], today: string): ValidationResult {
  const errors: FormErrors = {};

  const description = values.description.trim();
  if (description === '') errors.description = 'Description is required';
  else if (description.length > MAX_DESCRIPTION_LENGTH) {
    errors.description = `Description must be ${MAX_DESCRIPTION_LENGTH} characters or fewer`;
  }

  let amount: number | null = null;
  const parsedAmount = parseDecimal(values.amount);
  if (!parsedAmount.ok) errors.amount = AMOUNT_MESSAGES[parsedAmount.reason];
  else if (parsedAmount.value <= 0) errors.amount = 'Amount must be more than ₹0';
  else if (parsedAmount.value > MAX_AMOUNT_PAISE) errors.amount = 'Amount can be at most ₹10,00,000';
  else amount = parsedAmount.value;

  if (!members.some((member) => member.id === values.paidBy)) errors.paidBy = 'Select who paid';

  if (values.date === '') errors.date = 'Date is required';
  else if (!isValidISODate(values.date)) errors.date = 'Enter a valid date';
  else if (values.date > today) errors.date = 'Date cannot be in the future';

  const category = isCategory(values.category) ? values.category : null;
  if (category === null) errors.category = 'Select a category';

  const outcome =
    values.splitType === 'equal'
      ? validateEqual(values, members)
      : values.splitType === 'exact'
        ? validateExact(values, members, amount)
        : validatePercent(values, members);
  if (outcome.error) errors.split = outcome.error;
  if (outcome.shares) errors.shares = outcome.shares;

  if (Object.keys(errors).length > 0 || amount === null || category === null || !outcome.split) {
    return { ok: false, errors };
  }
  return {
    ok: true,
    expense: { description, amount, paidBy: values.paidBy, date: values.date, category, split: outcome.split },
  };
}
