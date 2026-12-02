import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { MENU, ROLE_LABEL } from '../utils/constants.js';

export default function AppLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const label = ROLE_LABEL[user.role];

  async function keluar() {
    await logout();
    navigate('/login', { replace: true });
  }

  return (
   <div className={`app app-${user.role}`}>
      <header className="app-header no-print">
        <div className="brand-row">
          <span className="brand">LapanganKu</span>
          <span className="brand-sub">Penyewaan Lapangan Olahraga</span>
        </div>
        <div className="header-user">Akun {label} / {user.nama}</div>
      </header>

      <div className="app-body">
        <aside className="sidebar no-print">
          <div className="sidebar-title">Menu {label}</div>
          <nav>
            {MENU[user.role].map((m) => (
              <NavLink
                key={m.to}
                to={m.to}
                end={m.end}
                className={({ isActive }) => 'nav-item' + (isActive ? ' active' : '')}
              >
                {m.label}
              </NavLink>
            ))}
            <button type="button" className="nav-item nav-button" onClick={keluar}>
              Logout
            </button>
          </nav>
        </aside>

        <main className="main">
          <Outlet />
        </main>
      </div>
    </div>
  );
}