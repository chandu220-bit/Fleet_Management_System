import React, { useState } from 'react';
import {
  ArrowRight,
  Briefcase,
  Compass,
  Moon,
  Navigation,
  Receipt,
  ShieldCheck,
  Sun,
  Truck,
  Wrench,
} from 'lucide-react';
import { Driver, UserRole } from '../types/fleet';
import { ROLE_CONFIGS } from '../utils/formatters';

interface RoleLoginScreenProps {
  drivers: Driver[];
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  onSelectRole: (role: UserRole, driverId?: string) => void;
}

const ROLE_ICONS: Record<UserRole, React.ComponentType<{ className?: string }>> = {
  Administrator: ShieldCheck,
  'Fleet Manager': Briefcase,
  Dispatcher: Compass,
  Driver: Navigation,
  'Maintenance Staff': Wrench,
  Accountant: Receipt,
};

const ROLE_ORDER: UserRole[] = [
  'Administrator',
  'Fleet Manager',
  'Dispatcher',
  'Driver',
  'Maintenance Staff',
  'Accountant',
];

export function RoleLoginScreen({
  drivers,
  theme,
  onToggleTheme,
  onSelectRole,
}: RoleLoginScreenProps) {
  const [selectedRole, setSelectedRole] = useState<UserRole>('Administrator');
  const [selectedDriverId, setSelectedDriverId] = useState<string>(
    drivers[0]?.id ?? ''
  );

  const handleContinue = (e: React.FormEvent) => {
    e.preventDefault();
    onSelectRole(
      selectedRole,
      selectedRole === 'Driver' ? selectedDriverId : undefined
    );
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex flex-col justify-center px-4 py-10 sm:px-6 lg:px-8">
      <div className="max-w-5xl w-full mx-auto">
        <div className="mb-8 flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-6">
          <div>
            <div className="flex items-center gap-2.5 text-blue-700 dark:text-blue-400 font-semibold text-sm mb-2">
              <div className="w-8 h-8 rounded-lg bg-blue-700 dark:bg-blue-600 text-white flex items-center justify-center">
                <Truck className="w-4 h-4" />
              </div>
              <span>Northstar Fleet</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-slate-100 tracking-tight text-balance">
              Select a role to enter the operations workspace
            </h1>
            <p className="mt-1.5 text-sm sm:text-base text-slate-600 dark:text-slate-400 max-w-2xl">
              Demo workspace seeded with live vehicles, active routes, fuel logs, and maintenance alerts. Choose any role below to preview its tailored permissions and screens.
            </p>
          </div>
          <div className="flex items-center gap-3 shrink-0">
            <span className="text-xs text-slate-500 dark:text-slate-400">
              6 Role Views · Instant Switch Anytime
            </span>
            <button
              type="button"
              onClick={onToggleTheme}
              aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
              className="min-h-[38px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer"
            >
              {theme === 'dark' ? (
                <>
                  <Sun className="w-3.5 h-3.5 text-amber-400" />
                  <span>Light</span>
                </>
              ) : (
                <>
                  <Moon className="w-3.5 h-3.5 text-slate-600" />
                  <span>Dark</span>
                </>
              )}
            </button>
          </div>
        </div>

        <form onSubmit={handleContinue} className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {ROLE_ORDER.map((role) => {
              const cfg = ROLE_CONFIGS[role];
              const Icon = ROLE_ICONS[role];
              const isSelected = selectedRole === role;

              return (
                <button
                  key={role}
                  type="button"
                  onClick={() => setSelectedRole(role)}
                  className={`text-left p-5 rounded-xl border transition-all duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 cursor-pointer ${
                    isSelected
                      ? 'bg-white dark:bg-slate-900 border-blue-600 dark:border-blue-500 ring-1 ring-blue-600 dark:ring-blue-500 shadow-sm'
                      : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 hover:bg-slate-50/50 dark:hover:bg-slate-800/50'
                  }`}
                >
                  <div className="flex items-start justify-between gap-3 mb-3">
                    <div
                      className={`w-10 h-10 rounded-lg flex items-center justify-center shrink-0 transition-colors ${
                        isSelected
                          ? 'bg-blue-700 dark:bg-blue-600 text-white'
                          : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
                      }`}
                    >
                      <Icon className="w-5 h-5" />
                    </div>
                    <span
                      className={`text-xs font-medium px-2 py-0.5 rounded-md border whitespace-nowrap ${
                        isSelected
                          ? 'bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 border-blue-200 dark:border-blue-800'
                          : 'bg-slate-50 dark:bg-slate-800 text-slate-500 dark:text-slate-400 border-slate-200 dark:border-slate-700'
                      }`}
                    >
                      {cfg.allowedPages.length} views
                    </span>
                  </div>
                  <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                    {cfg.label}
                  </h2>
                  <p className="mt-1 text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                    {cfg.description}
                  </p>
                </button>
              );
            })}
          </div>

          {selectedRole === 'Driver' && drivers.length > 0 && (
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <label
                  htmlFor="driver-profile-select"
                  className="block text-sm font-semibold text-slate-900 dark:text-slate-100"
                >
                  Driver Field Profile
                </label>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Drivers see only their own assigned trips, active route, and issue reporting.
                </p>
              </div>
              <select
                id="driver-profile-select"
                value={selectedDriverId}
                onChange={(e) => setSelectedDriverId(e.target.value)}
                className="min-h-[44px] px-3.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm font-medium text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600 sm:min-w-[260px]"
              >
                {drivers.map((drv) => (
                  <option key={drv.id} value={drv.id}>
                    {drv.name} — {drv.status}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-2">
            <div className="text-sm text-slate-600 dark:text-slate-400">
              Signing in as{' '}
              <span className="font-semibold text-slate-900 dark:text-slate-100">
                {selectedRole}
              </span>
              {selectedRole === 'Driver' && selectedDriverId && (
                <span>
                  {' '}
                  ·{' '}
                  {drivers.find((d) => d.id === selectedDriverId)?.name ?? ''}
                </span>
              )}
            </div>
            <button
              type="submit"
              className="min-h-[44px] inline-flex items-center justify-center gap-2 px-6 py-2.5 rounded-lg bg-blue-700 hover:bg-blue-800 dark:bg-blue-600 dark:hover:bg-blue-500 text-white text-sm font-semibold transition-colors whitespace-nowrap shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-slate-950 cursor-pointer"
            >
              <span>Enter {selectedRole} Dashboard</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
