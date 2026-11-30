import React, { useState } from 'react';
import { NavLink, Outlet } from 'react-router-dom';
import {
  LayoutDashboard,
  ClipboardList,
  CalendarRange,
  Images,
  BarChart3,
  FileDown,
  Menu,
  X,
  HardHat,
} from 'lucide-react';

const NAV_ITEMS = [
  { to: '/progress-analytics', label: 'Progress Dashboard', icon: LayoutDashboard, end: true },
  { to: '/progress-analytics/daily-reports', label: 'Daily Reports', icon: ClipboardList },
  { to: '/progress-analytics/weekly-reports', label: 'Weekly Reports', icon: CalendarRange },
  { to: '/progress-analytics/photos', label: 'Photo Gallery', icon: Images },
  { to: '/progress-analytics/analytics', label: 'Analytics', icon: BarChart3 },
  { to: '/progress-analytics/generate-reports', label: 'Generate Reports', icon: FileDown },
];

export default function ProgressLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const renderLinks = () => (
    <nav className="mt-6 space-y-1.5 px-3">
      {NAV_ITEMS.map((item) => {
        const Icon = item.icon;
        return (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.end}
            onClick={() => setSidebarOpen(false)}
            className={({ isActive }) =>
              `flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-colors ${
                isActive
                  ? 'bg-orange-500 text-white shadow-sm'
                  : 'text-slate-200 hover:bg-white/10 hover:text-white'
              }`
            }
          >
            <Icon className="h-4 w-4 shrink-0" />
            <span>{item.label}</span>
          </NavLink>
        );
      })}
    </nav>
  );

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 lg:flex">
      {/* Mobile Header Bar */}
      <div className="flex items-center justify-between border-b border-slate-200 bg-[#0B3954] px-4 py-3 text-white lg:hidden">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-orange-500 text-white">
            <HardHat className="h-5 w-5" />
          </div>
          <div>
            <div className="text-sm font-bold tracking-wide">Progress & Analytics</div>
            <div className="text-[11px] text-slate-300">Site Reporting Suite</div>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setSidebarOpen((v) => !v)}
          className="rounded-lg p-2 text-slate-200 hover:bg-white/10"
          aria-label="Toggle sidebar"
        >
          {sidebarOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {/* Mobile Overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-slate-900/50 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Dark Navy Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 w-64 shrink-0 bg-[#0B3954] text-white transition-transform duration-200 lg:static lg:translate-x-0 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex items-center gap-3 border-b border-white/10 px-5 py-5">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-orange-500 text-white shadow">
            <HardHat className="h-5 w-5" />
          </div>
          <div>
            <div className="text-sm font-bold tracking-wide text-white">
              ConstructManage
            </div>
            <div className="text-xs text-orange-300">Progress & Analytics</div>
          </div>
        </div>

        {renderLinks()}

        <div className="mt-8 px-5">
          <div className="rounded-xl border border-white/10 bg-white/5 p-3.5 text-xs text-slate-300">
            <div className="font-semibold text-white">Member 4 Module</div>
            <p className="mt-1 leading-relaxed text-slate-300">
              Daily & weekly field reporting, site photo tracking, progress analytics, and PDF exports.
            </p>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 overflow-x-hidden p-4 sm:p-6 lg:p-8">
        <div className="mx-auto max-w-7xl">
          <Outlet />
        </div>
      </main>
    </div>
  );
}
