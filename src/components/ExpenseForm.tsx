import { useState } from 'react';
import type { FormEvent, ReactNode } from 'react';
import { todayISO } from '../lib/dates';
import { createEmptyForm, MAX_DESCRIPTION_LENGTH, validateExpense } from '../lib/validation';
import type { FormErrors, FormValues } from '../lib/validation';
import { CATEGORIES } from '../types';
import type { Member, NewExpense, SplitType } from '../types';

interface Props {
  members: Member[];
  onSave: (expense: NewExpense) => void;
  onCancel: () => void;
}

const SPLIT_OPTIONS: { value: SplitType; label: string }[] = [
  { value: 'equal', label: 'Equally' },
  { value: 'exact', label: 'Exact amounts' },
  { value: 'percent', label: 'Percentages' },
];

function errorProps(id: string, error: string | undefined) {
  return error ? { 'aria-invalid': true, 'aria-describedby': `${id}-error` } : {};
}

function FieldError({ id, error }: { id: string; error: string | undefined }) {
  return error ? (
    <p id={`${id}-error`} className="error">
      {error}
    </p>
  ) : null;
}

function Field({ id, label, error, children }: { id: string; label: string; error?: string; children: ReactNode }) {
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      {children}
      <FieldError id={id} error={error} />
    </div>
  );
}

export function ExpenseForm({ members, onSave, onCancel }: Props) {
  const [values, setValues] = useState<FormValues>(() => createEmptyForm(members, todayISO()));
  const [errors, setErrors] = useState<FormErrors>({});

  function setField<K extends keyof FormValues>(key: K, value: FormValues[K]) {
    setValues((current) => ({ ...current, [key]: value }));
  }

  function toggleMember(id: string) {
    setValues((current) => ({
      ...current,
      equalIds: current.equalIds.includes(id) ? current.equalIds.filter((x) => x !== id) : [...current.equalIds, id],
    }));
  }

  function setShare(kind: 'exact' | 'percent', id: string, value: string) {
    setValues((current) => ({ ...current, [kind]: { ...current[kind], [id]: value } }));
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const result = validateExpense(values, members, todayISO());
    if (!result.ok) {
      setErrors(result.errors);
      return;
    }
    setErrors({});
    onSave(result.expense);
  }

  const shareKind = values.splitType === 'equal' ? null : values.splitType;

  return (
    <form onSubmit={handleSubmit} noValidate>
      <Field id="description" label="Description" error={errors.description}>
        <input
          id="description"
          type="text"
          value={values.description}
          onChange={(e) => setField('description', e.target.value)}
          {...errorProps('description', errors.description)}
        />
        <span className="hint">
          {values.description.trim().length}/{MAX_DESCRIPTION_LENGTH}
        </span>
      </Field>

      <Field id="amount" label="Amount (₹)" error={errors.amount}>
        <input
          id="amount"
          type="text"
          inputMode="decimal"
          value={values.amount}
          onChange={(e) => setField('amount', e.target.value)}
          {...errorProps('amount', errors.amount)}
        />
      </Field>

      <Field id="paidBy" label="Paid by" error={errors.paidBy}>
        <select
          id="paidBy"
          value={values.paidBy}
          onChange={(e) => setField('paidBy', e.target.value)}
          {...errorProps('paidBy', errors.paidBy)}
        >
          <option value="">Select a member</option>
          {members.map((member) => (
            <option key={member.id} value={member.id}>
              {member.name}
            </option>
          ))}
        </select>
      </Field>

      <Field id="date" label="Date" error={errors.date}>
        <input
          id="date"
          type="date"
          max={todayISO()}
          value={values.date}
          onChange={(e) => setField('date', e.target.value)}
          {...errorProps('date', errors.date)}
        />
      </Field>

      <Field id="category" label="Category" error={errors.category}>
        <select
          id="category"
          value={values.category}
          onChange={(e) => setField('category', e.target.value)}
          {...errorProps('category', errors.category)}
        >
          <option value="">Select a category</option>
          {CATEGORIES.map((category) => (
            <option key={category} value={category}>
              {category}
            </option>
          ))}
        </select>
      </Field>

      <fieldset aria-describedby={errors.split ? 'split-error' : undefined}>
        <legend>Split</legend>
        <div className="choices">
          {SPLIT_OPTIONS.map((option) => (
            <label key={option.value} className="choice">
              <input
                type="radio"
                name="splitType"
                value={option.value}
                checked={values.splitType === option.value}
                onChange={() => setField('splitType', option.value)}
              />
              {option.label}
            </label>
          ))}
        </div>

        {values.splitType === 'equal' && (
          <div className="choices">
            {members.map((member) => (
              <label key={member.id} className="choice">
                <input
                  type="checkbox"
                  checked={values.equalIds.includes(member.id)}
                  onChange={() => toggleMember(member.id)}
                />
                {member.name}
              </label>
            ))}
          </div>
        )}

        {shareKind &&
          members.map((member) => {
            const id = `${shareKind}-${member.id}`;
            const error = errors.shares?.[member.id];
            return (
              <Field key={id} id={id} label={`${member.name} (${shareKind === 'exact' ? '₹' : '%'})`} error={error}>
                <input
                  id={id}
                  type="text"
                  inputMode="decimal"
                  value={values[shareKind][member.id] ?? ''}
                  onChange={(e) => setShare(shareKind, member.id, e.target.value)}
                  {...errorProps(id, error)}
                />
              </Field>
            );
          })}

        <FieldError id="split" error={errors.split} />
      </fieldset>

      <div className="actions">
        <button type="submit" className="primary">
          Save expense
        </button>
        <button type="button" onClick={onCancel}>
          Cancel
        </button>
      </div>
    </form>
  );
}
