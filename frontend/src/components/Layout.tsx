import { useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  History,
  LayoutDashboard,
  LogOut,
  Menu,
  ScanSearch,
  Shield,
  User as UserIcon,
  X
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { Logo } from './Logo';

export function Layout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);

  const navItems = [
    { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { to: '/screen', label: 'Screen Image', icon: ScanSearch },
    { to: '/history', label: 'History', icon: History },
    { to: '/profile', label: 'Profile', icon: UserIcon },
    ...(user?.role === 'admin' ? [{ to: '/admin', label: 'Admin', icon: Shield }] : [])
  ];

  const handleLogout = async () => {
    await logout();
    navigate('/login', { replace: true });
  };

  const sidebarContent = (
    <>
      <Link to="/" className="flex items-center gap-2.5 text-white" onClick={() => setMobileOpen(false)}>
        <Logo size={32} />
        <span className="font-display text-2xl">MycoShield</span>
      </Link>

      <Link
        to="/screen"
        onClick={() => setMobileOpen(false)}
        className="btn-primary mt-7 w-full !bg-forest-500 hover:!bg-forest-400"
      >
        <ScanSearch size={17} />
        Screen Mushroom
      </Link>

      <nav className="mt-6 space-y-1">
        {navItems.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            onClick={() => setMobileOpen(false)}
            className={({ isActive }) =>
              `flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition ${
                isActive
                  ? 'bg-forest-700 text-white'
                  : 'text-forest-200 hover:bg-forest-800 hover:text-white'
              }`
            }
          >
            <Icon size={18} />
            {label}
          </NavLink>
        ))}
      </nav>

      <div className="mt-auto space-y-3 pt-6">
        <div className="rounded-2xl bg-forest-800 p-4 text-sm">
          <div className="flex items-center justify-between gap-2">
            <span className="truncate font-semibold text-white">{user?.name}</span>
            {user?.role === 'admin' && (
              <span className="shrink-0 rounded-full bg-forest-600 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-forest-100">
                Admin
              </span>
            )}
          </div>
          <div className="mt-0.5 truncate text-xs text-forest-300">{user?.email}</div>
        </div>
        <button
          type="button"
          onClick={handleLogout}
          className="flex w-full items-center justify-center gap-2 rounded-xl border border-forest-700 px-3.5 py-2 text-xs font-semibold text-forest-200 transition hover:bg-forest-800 hover:text-white"
        >
          <LogOut size={15} />
          Sign out
        </button>
      </div>
    </>
  );

  return (
    <div className="min-h-screen lg:grid lg:grid-cols-[17rem_1fr]">
      <aside className="sticky top-0 hidden h-screen flex-col overflow-y-auto bg-forest-900 p-6 text-forest-100 lg:flex">
        {sidebarContent}
      </aside>

      <div className="min-w-0">
        <header className="sticky top-0 z-30 flex items-center justify-between border-b border-bark-100 bg-white/95 px-4 py-3 backdrop-blur lg:hidden">
          <Link to="/dashboard" className="flex items-center gap-2 text-forest-900">
            <Logo size={28} className="text-forest-700" />
            <span className="font-display text-xl font-medium">MycoShield</span>
          </Link>
          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            aria-label="Toggle navigation menu"
            className="rounded-xl border border-bark-200 p-2 text-forest-800 hover:bg-bark-50"
          >
            {mobileOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
        </header>

        {mobileOpen && (
          <div className="fixed inset-0 z-40 lg:hidden">
            <div className="fixed inset-0 bg-forest-950/40" onClick={() => setMobileOpen(false)} />
            <aside className="relative z-10 flex h-full w-72 flex-col overflow-y-auto bg-forest-900 p-6 text-forest-100">
              {sidebarContent}
            </aside>
          </div>
        )}

        <main className="mx-auto max-w-6xl px-4 pb-24 pt-6 sm:px-8 lg:pb-12 lg:pt-10">
          <Outlet />
        </main>

        <nav className="fixed inset-x-0 bottom-0 z-20 grid grid-cols-4 border-t border-bark-100 bg-white/95 backdrop-blur lg:hidden">
          {navItems.slice(0, 4).map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              className={({ isActive }) =>
                `flex flex-col items-center gap-1 py-2.5 text-[11px] font-medium ${
                  isActive ? 'text-forest-700' : 'text-bark-500'
                }`
              }
            >
              <Icon size={19} />
              {label}
            </NavLink>
          ))}
        </nav>
      </div>
    </div>
  );
}
