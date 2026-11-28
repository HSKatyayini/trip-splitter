import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { computeBalances, describeBalance } from '../lib/balances';
import { formatDate } from '../lib/dates';
import { formatINR } from '../lib/money';
import { describeSplit } from '../lib/split';
import { useAppDispatch, useAppSelector } from '../store/hooks';
import { selectExpenses, selectMembers } from '../store/selectors';
import { expenseDeleted } from '../store/tripSlice';
import { CATEGORIES, isCategory } from '../types';
import type { Category } from '../types';

function readFlash(state: unknown): string | null {
  return typeof state === 'object' && state !== null && 'flash' in state && typeof state.flash === 'string'
    ? state.flash
    : null;
}

export function ExpensesPage() {
  const members = useAppSelector(selectMembers);
  const expenses = useAppSelector(selectExpenses);
  const dispatch = useAppDispatch();
  const location = useLocation();
  const navigate = useNavigate();

  const [filter, setFilter] = useState<Category | 'all'>('all');
  const [flash] = useState(() => readFlash(location.state));

  // Show the "added" message once, then clear it from history state so a reload doesn't repeat it.
  const cleared = useRef(false);
  useEffect(() => {
    if (flash && !cleared.current) {
      cleared.current = true;
      navigate(location.pathname, { replace: true, state: null });
    }
  }, [flash, navigate, location.pathname]);

  const balances = useMemo(() => computeBalances(members, expenses), [members, expenses]);
  const memberNames = useMemo(() => new Map(members.map((m) => [m.id, m.name])), [members]);

  const visible = useMemo(
    () =>
      expenses
        .filter((expense) => filter === 'all' || expense.category === filter)
        .sort((a, b) => b.date.localeCompare(a.date)),
    [expenses, filter],
  );
  const total = visible.reduce((sum, expense) => sum + expense.amount, 0);

  function handleDelete(id: string, description: string) {
    if (window.confirm(`Delete “${description}”? This can’t be undone.`)) dispatch(expenseDeleted(id));
  }

  return (
    <section>
      <h1>Expenses</h1>
      {flash && (
        <p role="status" className="flash">
          {flash}
        </p>
      )}

      <h2>Balances</h2>
      <ul className="balances">
        {members.map((member) => {
          const label = describeBalance(balances[member.id] ?? 0);
          return (
            <li key={member.id} className={`balance ${label.kind}`}>
              <strong>{member.name}</strong> <span>{label.text}</span>
            </li>
          );
        })}
      </ul>

      <h2>All expenses</h2>
      <div className="toolbar">
        <div className="field inline">
          <label htmlFor="category-filter">Category</label>
          <select
            id="category-filter"
            value={filter}
            onChange={(e) => setFilter(isCategory(e.target.value) ? e.target.value : 'all')}
          >
            <option value="all">All categories</option>
            {CATEGORIES.map((category) => (
              <option key={category} value={category}>
                {category}
              </option>
            ))}
          </select>
        </div>
        <p className="total" data-testid="total">
          Total shown: <strong>{formatINR(total)}</strong>
        </p>
      </div>

      {visible.length === 0 ? (
        <div className="empty">
          {expenses.length === 0 ? (
            <p>
              No expenses yet. <Link to="/expenses/new">Add the first one</Link>.
            </p>
          ) : (
            <p>
              No {filter} expenses. Pick another category or <Link to="/expenses/new">add one</Link>.
            </p>
          )}
        </div>
      ) : (
        <table>
          <thead>
            <tr>
              <th scope="col">Date</th>
              <th scope="col">Description</th>
              <th scope="col">Category</th>
              <th scope="col">Paid by</th>
              <th scope="col" className="num">
                Amount
              </th>
              <th scope="col">Split</th>
              <th scope="col">
                <span className="visually-hidden">Actions</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {visible.map((expense) => (
              <tr key={expense.id}>
                <td data-label="Date">{formatDate(expense.date)}</td>
                <td data-label="Description">{expense.description}</td>
                <td data-label="Category">{expense.category}</td>
                <td data-label="Paid by">{memberNames.get(expense.paidBy) ?? expense.paidBy}</td>
                <td data-label="Amount" className="num">
                  {formatINR(expense.amount)}
                </td>
                <td data-label="Split">{describeSplit(expense.split)}</td>
                <td className="row-actions">
                  <button
                    type="button"
                    className="danger"
                    aria-label={`Delete ${expense.description}`}
                    onClick={() => handleDelete(expense.id, expense.description)}
                  >
                    Delete
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </section>
  );
}
