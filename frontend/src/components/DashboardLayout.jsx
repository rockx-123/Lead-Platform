import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { LayoutGrid, Users, LogOut, Sparkles, ExternalLink } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { Avatar, RoleBadge } from './ui/Primitives';

export default function DashboardLayout() {
  const { user, logout, isAdmin } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate('/login', { replace: true });
  };

  const navItems = [
    { to: '/app', label: 'Leads', icon: LayoutGrid, end: true },
    ...(isAdmin ? [{ to: '/app/team', label: 'Team', icon: Users, end: false }] : []),
  ];

  return (
    <div className="min-h-screen flex">
      <aside className="w-64 shrink-0 p-4 flex flex-col gap-4 sticky top-0 h-screen">
        <div className="glass rounded-2xl p-4 flex flex-col gap-6 h-full">
          <div className="flex items-center gap-2 px-1">
            <div className="w-8 h-8 rounded-xl bg-accent-gradient flex items-center justify-center">
              <Sparkles size={16} className="text-white" />
            </div>
            <span className="font-display font-bold text-lg">Pipeline</span>
          </div>

          <nav className="flex flex-col gap-1">
            {navItems.map(({ to, label, icon: Icon, end }) => (
              <NavLink
                key={to}
                to={to}
                end={end}
                className={({ isActive }) =>
                  `flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors ${
                    isActive ? 'bg-white/10 text-ink' : 'text-ink-muted hover:bg-white/5 hover:text-ink'
                  }`
                }
              >
                <Icon size={17} />
                {label}
              </NavLink>
            ))}
            <a
              href="/"
              target="_blank"
              rel="noreferrer"
              className="flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-sm font-medium text-ink-muted hover:bg-white/5 hover:text-ink transition-colors"
            >
              <ExternalLink size={17} />
              Public form
            </a>
          </nav>

          <div className="mt-auto flex flex-col gap-3">
            <div className="flex items-center gap-2.5 px-1">
              <Avatar name={user?.name} size={8} />
              <div className="min-w-0">
                <p className="text-sm font-medium text-ink truncate">{user?.name}</p>
                <RoleBadge role={user?.role} />
              </div>
            </div>
            <button onClick={handleLogout} className="btn-ghost text-sm justify-start">
              <LogOut size={16} />
              Sign out
            </button>
          </div>
        </div>
      </aside>

      <main className="flex-1 p-4 pl-0 min-w-0">
        <div className="glass rounded-2xl h-full min-h-[calc(100vh-2rem)] p-6 md:p-8 overflow-x-hidden">
          <Outlet />
        </div>
      </main>
    </div>
  );
}
