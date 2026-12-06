import React from 'react';
import { Menu, Moon, Sun } from 'lucide-react';
import { PageId, UserRole } from '../types/fleet';

interface TopBarProps {
  role: UserRole;
  currentPage: PageId;
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  onOpenMobileSidebar: () => void;
  primaryAction?: {
    label: string;
    onClick: () => void;
  };
}

const PAGE_TITLES: Record<PageId, string> = {
  dashboard: 'Operations Overview',
  'live-map': 'Live GPS Fleet Map',
  vehicles: 'Vehicles Directory',
  drivers: 'Drivers Roster',
  trips: 'Trip Dispatch & Routes',
  maintenance: 'Maintenance & Service Alerts',
  'fuel-log': 'Fuel Consumption Log',
  billing: 'Vehicle Expense Billing',
};

export function TopBar({
  role,
  currentPage,
  theme,
  onToggleTheme,
  onOpenMobileSidebar,
  primaryAction,
}: TopBarProps) {
  return (
    <header className="sticky top-0 z-30 h-16 bg-white/95 dark:bg-slate-900/95 backdrop-blur-xs border-b border-slate-200 dark:border-slate-800 px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4">
      {/* Zone 1: Mobile trigger + Breadcrumb */}
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={onOpenMobileSidebar}
          aria-label="Open menu"
          className="lg:hidden min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
        >
          <Menu className="w-5 h-5" />
        </button>
        <div className="flex items-center gap-2 text-sm min-w-0">
          <span className="hidden sm:inline text-slate-400 dark:text-slate-500 whitespace-nowrap">
            {role}
          </span>
          <span
            className="hidden sm:inline text-slate-300 dark:text-slate-700"
            aria-hidden="true"
          >
            /
          </span>
          <h1 className="font-display font-semibold text-slate-900 dark:text-slate-100 text-base sm:text-lg truncate">
            {PAGE_TITLES[currentPage]}
          </h1>
        </div>
      </div>

      {/* Zone 2/3: Theme Toggle + Contextual primary action */}
      <div className="flex items-center gap-2.5 shrink-0">
        <button
          type="button"
          onClick={onToggleTheme}
          aria-label={
            theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'
          }
          title={
            theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'
          }
          className="min-h-[40px] inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          {theme === 'dark' ? (
            <>
              <Sun className="w-4 h-4 text-amber-400" />
              <span className="hidden sm:inline">Light</span>
            </>
          ) : (
            <>
              <Moon className="w-4 h-4 text-slate-600" />
              <span className="hidden sm:inline">Dark</span>
            </>
          )}
        </button>

        {primaryAction && (
          <button
            type="button"
            onClick={primaryAction.onClick}
            className="min-h-[40px] px-4 py-2 rounded-lg bg-blue-700 hover:bg-blue-800 dark:bg-blue-600 dark:hover:bg-blue-500 text-white text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {primaryAction.label}
          </button>
        )}
      </div>
    </header>
  );
}
