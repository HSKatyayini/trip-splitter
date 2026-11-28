import { describe, expect, it } from 'vitest';
import type { Member } from '../types';
import { createEmptyForm, validateExpense } from './validation';
import type { FormValues } from './validation';

const members: Member[] = [
  { id: 'a', name: 'Aarav' },
  { id: 'b', name: 'Diya' },
  { id: 'c', name: 'Kabir' },
];
const TODAY = '2026-06-01';

function form(overrides: Partial<FormValues> = {}): FormValues {
  return {
    ...createEmptyForm(members, TODAY),
    description: 'Dinner',
    amount: '300',
    paidBy: 'a',
    category: 'Food',
    ...overrides,
  };
}

function errorsOf(values: FormValues) {
  const result = validateExpense(values, members, TODAY);
  if (result.ok) throw new Error('expected validation to fail');
  return result.errors;
}

describe('validateExpense: common fields', () => {
  it('accepts a valid equal split and returns paise', () => {
    const result = validateExpense(form({ amount: '1250.50' }), members, TODAY);
    expect(result).toEqual({
      ok: true,
      expense: {
        description: 'Dinner',
        amount: 125050,
        paidBy: 'a',
        date: TODAY,
        category: 'Food',
        split: { type: 'equal', memberIds: ['a', 'b', 'c'] },
      },
    });
  });

  it('reports every missing required field at once', () => {
    const errors = errorsOf(form({ description: ' ', amount: '', paidBy: '', date: '', category: '' }));
    expect(Object.keys(errors).sort()).toEqual(['amount', 'category', 'date', 'description', 'paidBy']);
  });

  it('limits description to 60 characters', () => {
    expect(errorsOf(form({ description: 'x'.repeat(61) })).description).toBeDefined();
    expect(validateExpense(form({ description: 'x'.repeat(60) }), members, TODAY).ok).toBe(true);
  });

  it('checks amount rules', () => {
    expect(errorsOf(form({ amount: '-5' })).amount).toBe('Amount must be more than ₹0');
    expect(errorsOf(form({ amount: '0' })).amount).toBe('Amount must be more than ₹0');
    expect(errorsOf(form({ amount: '1.999' })).amount).toBe('Amount can have at most 2 decimals');
    expect(errorsOf(form({ amount: '1000000.01' })).amount).toBe('Amount can be at most ₹10,00,000');
    expect(validateExpense(form({ amount: '1000000' }), members, TODAY).ok).toBe(true);
  });

  it('rejects future dates but accepts today', () => {
    expect(errorsOf(form({ date: '2026-06-02' })).date).toBe('Date cannot be in the future');
    expect(validateExpense(form({ date: TODAY }), members, TODAY).ok).toBe(true);
  });
});

describe('validateExpense: equal split', () => {
  it('needs at least one member', () => {
    expect(errorsOf(form({ equalIds: [] })).split).toBe('Select at least one member');
  });
});

describe('validateExpense: exact split', () => {
  it('shows how much is left to assign', () => {
    const errors = errorsOf(form({ amount: '100', splitType: 'exact', exact: { a: '50', b: '37.50' } }));
    expect(errors.split).toBe('₹12.50 left to assign');
  });

  it('shows how much is over', () => {
    const errors = errorsOf(form({ amount: '100', splitType: 'exact', exact: { a: '60', b: '50.25' } }));
    expect(errors.split).toBe('₹10.25 over the amount');
  });

  it('flags a bad member amount next to that member', () => {
    const errors = errorsOf(form({ splitType: 'exact', exact: { a: '-1', b: 'x' } }));
    expect(errors.shares).toEqual({ a: 'Must be ₹0 or more', b: 'Enter an amount like 250.50' });
  });

  it('saves shares in paise and leaves out zero shares', () => {
    const result = validateExpense(form({ amount: '100', splitType: 'exact', exact: { a: '40', b: '60', c: '0' } }), members, TODAY);
    expect(result.ok && result.expense.split).toEqual({ type: 'exact', shares: { a: 4000, b: 6000 } });
  });
});

describe('validateExpense: percent split', () => {
  it('must total exactly 100', () => {
    const errors = errorsOf(form({ splitType: 'percent', percent: { a: '50', b: '49.5' } }));
    expect(errors.split).toBe('Percentages add up to 99.5%, but must add up to 100%');
  });

  it('keeps each value between 0 and 100 with up to 2 decimals', () => {
    const errors = errorsOf(form({ splitType: 'percent', percent: { a: '101', b: '-1', c: '1.234' } }));
    expect(errors.shares).toEqual({
      a: 'Must be between 0 and 100',
      b: 'Must be between 0 and 100',
      c: 'At most 2 decimals',
    });
  });

  it('accepts 33.33 + 33.33 + 33.34', () => {
    const result = validateExpense(
      form({ splitType: 'percent', percent: { a: '33.33', b: '33.33', c: '33.34' } }),
      members,
      TODAY,
    );
    expect(result.ok && result.expense.split).toEqual({
      type: 'percent',
      shares: { a: 33.33, b: 33.33, c: 33.34 },
    });
  });
});
