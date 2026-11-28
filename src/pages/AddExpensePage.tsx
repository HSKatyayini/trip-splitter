import { useNavigate } from 'react-router-dom';
import { ExpenseForm } from '../components/ExpenseForm';
import { useAppDispatch, useAppSelector } from '../store/hooks';
import { expenseAdded } from '../store/tripSlice';
import { selectMembers } from '../store/selectors';
import type { NewExpense } from '../types';

export function AddExpensePage() {
  const members = useAppSelector(selectMembers);
  const dispatch = useAppDispatch();
  const navigate = useNavigate();

  function handleSave(expense: NewExpense) {
    dispatch(expenseAdded(expense));
    navigate('/', { state: { flash: 'Expense added.' } });
  }

  return (
    <section>
      <h1>Add expense</h1>
      <ExpenseForm members={members} onSave={handleSave} onCancel={() => navigate('/')} />
    </section>
  );
}
