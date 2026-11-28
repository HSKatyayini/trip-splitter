import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { sampleTripState } from '../data/sampleState';
import { renderApp } from '../test/renderApp';

describe('Expenses page', () => {
  it('shows a balance for every member', () => {
    renderApp();
    const list = screen.getByRole('list');
    expect(within(list).getAllByRole('listitem')).toHaveLength(5);
    expect(within(list).getByText(/gets back|owes|settled up/, { selector: 'li:first-child span' })).toBeInTheDocument();
  });

  it('lists expenses newest date first', () => {
    renderApp();
    const rows = screen.getAllByRole('row').slice(1);
    const descriptions = rows.map((row) => within(row).getAllByRole('cell')[1]?.textContent);
    expect(descriptions[0]).toBe('Airport cab');
    expect(descriptions.at(-1)).toBe('Beach shack dinner');
  });

  it('filters by category and totals what is shown', async () => {
    const user = userEvent.setup();
    renderApp();
    await user.selectOptions(screen.getByLabelText('Category'), 'Travel');
    expect(screen.getByText('Airport cab')).toBeInTheDocument();
    expect(screen.queryByText('Villa booking')).not.toBeInTheDocument();
    expect(screen.getByTestId('total')).toHaveTextContent('₹3,499.99');
  });

  it('shows an empty state for a category with no expenses', async () => {
    const user = userEvent.setup();
    renderApp('/', { ...sampleTripState, expenses: sampleTripState.expenses.filter((e) => e.category !== 'Other') });
    await user.selectOptions(screen.getByLabelText('Category'), 'Other');
    expect(screen.getByText(/No Other expenses/)).toBeInTheDocument();
  });

  it('deletes after confirmation and updates balances', async () => {
    const user = userEvent.setup();
    vi.spyOn(window, 'confirm').mockReturnValue(true);
    const { store } = renderApp('/', { ...sampleTripState, expenses: sampleTripState.expenses.slice(0, 1) });
    expect(screen.getByText('gets back ₹19,200.00')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Delete Villa booking' }));

    expect(store.getState().trip.expenses).toHaveLength(0);
    expect(screen.getByText(/No expenses yet/)).toBeInTheDocument();
    expect(screen.getAllByText('settled up')).toHaveLength(5);
  });

  it('keeps the expense when the user cancels the confirmation', async () => {
    const user = userEvent.setup();
    vi.spyOn(window, 'confirm').mockReturnValue(false);
    const { store } = renderApp();
    await user.click(screen.getByRole('button', { name: 'Delete Airport cab' }));
    expect(store.getState().trip.expenses).toHaveLength(6);
  });
});

describe('Navigation', () => {
  it('marks the current page and shows Page not found for unknown URLs', () => {
    renderApp('/nope');
    expect(screen.getByRole('heading', { name: 'Page not found' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Back to Expenses' })).toHaveAttribute('href', '/');
  });

  it('marks Add expense as the current page', () => {
    renderApp('/expenses/new');
    expect(screen.getByRole('link', { name: 'Add expense' })).toHaveAttribute('aria-current', 'page');
    expect(screen.getByRole('link', { name: 'Expenses' })).not.toHaveAttribute('aria-current');
  });
});
