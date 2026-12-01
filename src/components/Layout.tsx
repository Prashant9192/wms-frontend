import { useState } from 'react';
import { Link, NavLink, Outlet } from 'react-router-dom';
import {
  BarChart3,
  Bot,
  Grid3X3,
  LogOut,
  Menu,
  Users,
  Warehouse,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import type { UserRole } from '../types/wms';

const ROLE_BADGE_CLASSES: Record<UserRole, string> = {
  ADMIN: 'bg-purple-100 text-purple-800 border-purple-200',
  AUDITOR: 'bg-sky-100 text-sky-800 border-sky-200',
  TECHNICIAN: 'bg-amber-100 text-amber-800 border-amber-200',
};

export function Layout() {
  const { user, logout } = useAuth();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  if (!user) return null;

  const navItems = [
    { to: '/', label: 'Warehouse Map', icon: Grid3X3, show: true },
    { to: '/shuttle', label: 'Shuttle Status', icon: Bot, show: true },
    {
      to: '/auditor',
      label: 'Auditor Dashboard',
      icon: BarChart3,
      show: user.role === 'AUDITOR' || user.role === 'ADMIN',
    },
    {
      to: '/users',
      label: 'User Management',
      icon: Users,
      show: user.role === 'ADMIN',
    },
  ].filter((item) => item.show);

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <header className="bg-white border-b border-slate-200 sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center gap-6">
              <Link to="/" className="flex items-center gap-2.5 text-slate-900 font-semibold">
                <span className="p-1.5 rounded-lg bg-slate-900 text-white">
                  <Warehouse className="w-5 h-5" />
                </span>
                <span className="tracking-tight">WMS Console</span>
              </Link>

              <nav className="hidden md:flex items-center gap-1" aria-label="Main navigation">
                {navItems.map((item) => {
                  const Icon = item.icon;
                  return (
                    <NavLink
                      key={item.to}
                      to={item.to}
                      end={item.to === '/'}
                      className={({ isActive }) =>
                        `inline-flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                          isActive
                            ? 'bg-slate-900 text-white'
                            : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                        }`
                      }
                    >
                      <Icon className="w-4 h-4" />
                      {item.label}
                    </NavLink>
                  );
                })}
              </nav>
            </div>

            <div className="hidden md:flex items-center gap-3">
              <div className="flex items-center gap-2 text-sm">
                <span className="font-medium text-slate-700" data-testid="current-username">
                  {user.username}
                </span>
                <span
                  data-testid="current-user-role"
                  className={`px-2 py-0.5 text-xs font-semibold rounded-full border ${ROLE_BADGE_CLASSES[user.role]}`}
                >
                  {user.role}
                </span>
              </div>
              <button
                type="button"
                onClick={logout}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium text-slate-700 border border-slate-300 hover:bg-slate-100 transition-colors cursor-pointer"
              >
                <LogOut className="w-4 h-4" />
                Logout
              </button>
            </div>

            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              className="md:hidden p-2 rounded-lg text-slate-600 hover:bg-slate-100"
              aria-label="Toggle navigation menu"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {mobileMenuOpen && (
          <div className="md:hidden border-t border-slate-200 bg-white px-4 py-3 space-y-2">
            <div className="flex items-center justify-between pb-2 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <span className="text-sm font-medium text-slate-800">{user.username}</span>
                <span
                  className={`px-2 py-0.5 text-xs font-semibold rounded-full border ${ROLE_BADGE_CLASSES[user.role]}`}
                >
                  {user.role}
                </span>
              </div>
              <button
                type="button"
                onClick={logout}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium text-slate-700 border border-slate-300"
              >
                <LogOut className="w-3.5 h-3.5" />
                Logout
              </button>
            </div>
            <nav className="flex flex-col gap-1">
              {navItems.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end={item.to === '/'}
                    onClick={() => setMobileMenuOpen(false)}
                    className={({ isActive }) =>
                      `inline-flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium ${
                        isActive
                          ? 'bg-slate-900 text-white'
                          : 'text-slate-600 hover:bg-slate-100'
                      }`
                    }
                  >
                    <Icon className="w-4 h-4" />
                    {item.label}
                  </NavLink>
                );
              })}
            </nav>
          </div>
        )}
      </header>

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6">
        <Outlet />
      </main>
    </div>
  );
}
