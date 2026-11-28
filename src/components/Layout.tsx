import { NavLink, Outlet } from 'react-router-dom';

const linkClass = ({ isActive }: { isActive: boolean }) => (isActive ? 'nav-link active' : 'nav-link');

export function Layout() {
  return (
    <>
      <header className="site-header">
        <span className="brand">Goa trip splitter</span>
        <nav aria-label="Main">
          <NavLink to="/" end className={linkClass}>
            Expenses
          </NavLink>
          <NavLink to="/expenses/new" className={linkClass}>
            Add expense
          </NavLink>
        </nav>
      </header>
      <main>
        <Outlet />
      </main>
    </>
  );
}
