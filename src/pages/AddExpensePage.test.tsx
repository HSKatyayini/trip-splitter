import { fireEvent, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { renderApp } from '../test/renderApp';

describe('Add expense form', () => {
  it('shows an error next to every invalid field and saves nothing', async () => {
    const user = userEvent.setup();
    const { store } = renderApp('/expenses/new');
    const before = store.getState().trip.expenses.length;

    await user.type(screen.getByLabelText('Amount (₹)'), '-5');
    await user.click(screen.getByRole('button', { name: 'Save expense' }));

    expect(screen.getByText('Description is required')).toBeInTheDocument();
    expect(screen.getByText('Amount must be more than ₹0')).toBeInTheDocument();
    expect(screen.getByLabelText('Paid by')).toHaveAccessibleDescription('Select who paid');
    expect(screen.getByLabelText('Category')).toHaveAccessibleDescription('Select a category');
    expect(screen.getByLabelText('Description')).toHaveAttribute('aria-invalid', 'true');
    expect(screen.getByRole('heading', { name: 'Add expense' })).toBeInTheDocument();
    expect(store.getState().trip.expenses).toHaveLength(before);
  });

  it('flags a future date', async () => {
    const user = userEvent.setup();
    renderApp('/expenses/new');
    fireEvent.change(screen.getByLabelText('Date'), { target: { value: '2999-01-01' } });
    await user.click(screen.getByRole('button', { name: 'Save expense' }));
    expect(screen.getByText('Date cannot be in the future')).toBeInTheDocument();
  });

  it('shows how much is left to assign for exact amounts', async () => {
    const user = userEvent.setup();
    renderApp('/expenses/new');
    await user.type(screen.getByLabelText('Description'), 'Taxi');
    await user.type(screen.getByLabelText('Amount (₹)'), '100');
    await user.selectOptions(screen.getByLabelText('Paid by'), 'Aarav');
    await user.selectOptions(screen.getByLabelText('Category'), 'Travel');
    await user.click(screen.getByLabelText('Exact amounts'));
    await user.type(screen.getByLabelText('Aarav (₹)'), '50');
    await user.type(screen.getByLabelText('Diya (₹)'), '37.50');
    await user.click(screen.getByRole('button', { name: 'Save expense' }));
    expect(screen.getByText('₹12.50 left to assign')).toBeInTheDocument();
  });

  it('saves a valid expense, goes to Expenses and shows a message', async () => {
    const user = userEvent.setup();
    const { store } = renderApp('/expenses/new');

    await user.type(screen.getByLabelText('Description'), 'Taxi to fort');
    await user.type(screen.getByLabelText('Amount (₹)'), '100');
    await user.selectOptions(screen.getByLabelText('Paid by'), 'Diya');
    await user.selectOptions(screen.getByLabelText('Category'), 'Travel');
    await user.click(screen.getByLabelText('Kabir'));
    await user.click(screen.getByLabelText('Meera'));
    await user.click(screen.getByLabelText('Rohan'));
    await user.click(screen.getByRole('button', { name: 'Save expense' }));

    expect(screen.getByRole('heading', { name: 'Expenses' })).toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent('Expense added');
    const row = screen.getByText('Taxi to fort').closest('tr');
    expect(row).not.toBeNull();
    if (row) {
      expect(within(row).getByText('₹100.00')).toBeInTheDocument();
      expect(within(row).getByText('Equally, 2 people')).toBeInTheDocument();
    }
    const saved = store.getState().trip.expenses.at(-1);
    expect(saved).toMatchObject({ amount: 10000, paidBy: 'm2', category: 'Travel' });
    expect(saved?.split).toEqual({ type: 'equal', memberIds: ['m1', 'm2'] });
  });

  it('cancel returns to Expenses without saving', async () => {
    const user = userEvent.setup();
    const { store } = renderApp('/expenses/new');
    const before = store.getState().trip.expenses.length;
    await user.type(screen.getByLabelText('Description'), 'Nope');
    await user.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(screen.getByRole('heading', { name: 'Expenses' })).toBeInTheDocument();
    expect(store.getState().trip.expenses).toHaveLength(before);
  });
});
