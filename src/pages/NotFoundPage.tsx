import { Link } from 'react-router-dom';

export function NotFoundPage() {
  return (
    <section>
      <h1>Page not found</h1>
      <p>
        That page doesn’t exist. <Link to="/">Back to Expenses</Link>
      </p>
    </section>
  );
}
