import { useState } from 'react';
import { NavLink, Outlet } from 'react-router-dom';
import {
  Activity,
  FileSpreadsheet,
  FileText,
  Gauge,
  Home,
  LogOut,
  Menu,
  Sliders,
  Upload,
  X,
  Zap,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const NAV_ITEMS = [
  { to: '/', label: 'Home', icon: Home, end: true },
  { to: '/dashboard', label: 'Dashboard', icon: Activity, end: false },
  { to: '/readings', label: 'Meter Readings', icon: Gauge, end: false },
  { to: '/import', label: 'Import CSV', icon: Upload, end: false },
  { to: '/settings/tariff', label: 'Tariff Settings', icon: Sliders, end: false },
  { to: '/reports', label: 'Reports & Insights', icon: FileSpreadsheet, end: false },
];

export function Layout() {
  const { user, logout } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleLogout = async () => {
    await logout();
  };

  const navLinkClass = ({ isActive }: { isActive: boolean }) =>
    `group flex items-center gap-3 rounded-2xl px-3.5 py-2.5 text-sm font-semibold transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-terracotta-300 ${
      isActive
        ? 'bg-ivory-100 text-sage-950 shadow-pill'
        : 'text-sage-200/85 hover:bg-white/10 hover:text-ivory-50'
    }`;

  const mobileLinkClass = ({ isActive }: { isActive: boolean }) =>
    `flex items-center gap-3 rounded-2xl px-3.5 py-2.5 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-terracotta-300 ${
      isActive
        ? 'bg-ivory-100 text-sage-950 shadow-sm'
        : 'text-sage-100 hover:bg-white/10 hover:text-white'
    }`;

  const initials =
    user?.name
      ?.split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase() ?? '')
      .join('') || 'PP';

  return (
    <div className="min-h-screen flex flex-col lg:flex-row">
      {/* Mobile Header */}
      <header className="lg:hidden sage-showcase-panel border-b border-sage-800 px-4 py-3 flex items-center justify-between sticky top-0 z-30 shadow-md">
        <div className="flex items-center gap-2.5">
          <div className="h-8 w-8 rounded-xl bg-ivory-100 text-sage-900 flex items-center justify-center shadow-sm">
            <Zap className="h-4 w-4 text-terracotta-500" />
          </div>
          <div>
            <span className="font-bold text-ivory-50 tracking-tight">PowerPulse</span>
            <span className="ml-2 rounded-full bg-white/10 border border-white/15 px-2 py-0.5 text-[10px] font-semibold text-terracotta-200">
              Energy Ledger
            </span>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          aria-expanded={mobileOpen}
          aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
          className="p-2 rounded-xl text-ivory-100 hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-terracotta-300"
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </header>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="lg:hidden sage-showcase-panel border-b border-sage-800 px-4 py-3 space-y-2 z-20">
          <nav aria-label="Mobile Navigation" className="space-y-1">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  onClick={() => setMobileOpen(false)}
                  className={mobileLinkClass}
                >
                  {({ isActive }) => (
                    <>
                      <Icon
                        className={`h-4 w-4 shrink-0 ${
                          isActive ? 'text-terracotta-500' : 'text-sage-300'
                        }`}
                      />
                      <span>{item.label}</span>
                    </>
                  )}
                </NavLink>
              );
            })}
          </nav>
          <div className="pt-3 mt-3 border-t border-white/10 flex items-center justify-between">
            <div className="min-w-0">
              <p className="text-sm font-medium text-ivory-50 truncate">{user?.name}</p>
              <p className="text-xs text-sage-300 truncate">{user?.email}</p>
            </div>
            <button
              type="button"
              onClick={() => void handleLogout()}
              className="inline-flex items-center gap-1.5 rounded-xl bg-ivory-100 px-3 py-1.5 text-xs font-semibold text-sage-950 hover:bg-ivory-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-terracotta-300"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span>Sign out</span>
            </button>
          </div>
        </div>
      )}

      {/* Desktop Sage-Charcoal Sidebar */}
      <aside className="hidden lg:flex lg:w-[272px] lg:flex-col lg:fixed lg:inset-y-0 sage-showcase-panel border-r border-sage-800/70 shadow-2xl">
        <div className="px-5 py-5 border-b border-white/10">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-2xl bg-ivory-100 text-sage-900 flex items-center justify-center shadow-md">
              <Zap className="h-5 w-5 text-terracotta-500" />
            </div>
            <div>
              <h1 className="text-lg font-bold text-ivory-50 tracking-tight leading-none">
                PowerPulse
              </h1>
              <p className="text-[11px] font-medium text-sage-300 mt-1">
                Consumption &amp; Bill Ledger
              </p>
            </div>
          </div>
        </div>

        <div className="px-5 pt-5 pb-2">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-sage-400">
            Workspace
          </p>
        </div>

        <nav aria-label="Main Navigation" className="flex-1 px-3.5 space-y-1.5">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={navLinkClass}
              >
                {({ isActive }) => (
                  <>
                    <Icon
                      className={`h-4 w-4 shrink-0 transition-colors ${
                        isActive
                          ? 'text-terracotta-500'
                          : 'text-sage-300 group-hover:text-ivory-50'
                      }`}
                    />
                    <span className="flex-1">{item.label}</span>
                    {isActive && (
                      <span className="h-2 w-2 rounded-full bg-terracotta-400" />
                    )}
                  </>
                )}
              </NavLink>
            );
          })}
        </nav>

        <div className="px-4 py-3 mx-3.5 mb-3 rounded-2xl bg-white/[0.06] border border-white/10 text-xs text-sage-200 flex items-start gap-2.5">
          <FileText className="h-4 w-4 text-terracotta-300 shrink-0 mt-0.5" />
          <span className="leading-relaxed">
            Built for manual &amp; CSV meter logs. Does not measure live electricity.
          </span>
        </div>

        <div className="p-4 border-t border-white/10 flex items-center justify-between gap-2.5 bg-black/15">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="h-8 w-8 rounded-xl bg-terracotta-400/20 border border-terracotta-300/35 text-terracotta-100 flex items-center justify-center text-xs font-bold shrink-0">
              {initials}
            </div>
            <div className="min-w-0">
              <p className="text-sm font-medium text-ivory-50 truncate">{user?.name}</p>
              <p className="text-xs text-sage-300 truncate">{user?.email}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => void handleLogout()}
            title="Sign out"
            aria-label="Sign out"
            className="p-2 rounded-xl text-sage-200 hover:bg-white/10 hover:text-white transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-terracotta-300"
          >
            <LogOut className="h-4 w-4" />
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 lg:pl-[272px] min-w-0">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
          <Outlet />
        </div>
      </main>
    </div>
  );
}
