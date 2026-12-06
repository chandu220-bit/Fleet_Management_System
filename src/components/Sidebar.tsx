import React from 'react';
import {
  Fuel,
  LayoutDashboard,
  LogOut,
  MapPin,
  Receipt,
  RotateCcw,
  Route,
  Truck,
  Users,
  Wrench,
  X,
} from 'lucide-react';
import { Driver, PageId, UserRole } from '../types/fleet';
import { ROLE_CONFIGS } from '../utils/formatters';

interface SidebarProps {
  role: UserRole;
  activeDriver: Driver | null;
  drivers: Driver[];
  currentPage: PageId;
  onNavigate: (page: PageId) => void;
  onSwitchRole: () => void;
  onChangeDriver: (driverId: string) => void;
  onResetDemo: () => void;
  maintenanceAlertCount: number;
  ongoingTripCount: number;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

const NAV_ITEMS: {
  id: PageId;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'live-map', label: 'Live Map', icon: MapPin },
  { id: 'trips', label: 'Trips', icon: Route },
  { id: 'vehicles', label: 'Vehicles', icon: Truck },
  { id: 'drivers', label: 'Drivers', icon: Users },
  { id: 'maintenance', label: 'Maintenance', icon: Wrench },
  { id: 'fuel-log', label: 'Fuel Log', icon: Fuel },
  { id: 'billing', label: 'Billing', icon: Receipt },
];

export function Sidebar({
  role,
  activeDriver,
  drivers,
  currentPage,
  onNavigate,
  onSwitchRole,
  onChangeDriver,
  onResetDemo,
  maintenanceAlertCount,
  ongoingTripCount,
  mobileOpen,
  onCloseMobile,
}: SidebarProps) {
  const allowedPages = ROLE_CONFIGS[role].allowedPages;
  const visibleNav = NAV_ITEMS.filter((item) => allowedPages.includes(item.id));

  const sidebarContent = (
    <div className="flex flex-col h-full bg-slate-900 dark:bg-slate-950 text-slate-100 w-64 select-none">
      {/* Brand header */}
      <div className="h-16 px-5 flex items-center justify-between border-b border-slate-800 shrink-0">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-8 h-8 rounded-lg bg-blue-600 text-white flex items-center justify-center shrink-0">
            <Truck className="w-4 h-4" />
          </div>
          <span className="font-display font-bold text-base tracking-tight text-white whitespace-nowrap truncate">
            Northstar Fleet
          </span>
        </div>
        <button
          type="button"
          onClick={onCloseMobile}
          aria-label="Close navigation"
          className="lg:hidden p-2 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Navigation links */}
      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
        {visibleNav.map((item) => {
          const Icon = item.icon;
          const isActive = currentPage === item.id;
          const count =
            item.id === 'maintenance' && maintenanceAlertCount > 0
              ? maintenanceAlertCount
              : item.id === 'live-map' && ongoingTripCount > 0
              ? ongoingTripCount
              : null;

          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                onNavigate(item.id);
                onCloseMobile();
              }}
              className={`w-full min-h-[42px] flex items-center justify-between gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                isActive
                  ? 'bg-blue-600 text-white'
                  : 'text-slate-300 hover:bg-slate-800 hover:text-white'
              }`}
            >
              <span className="flex items-center gap-3 min-w-0">
                <Icon
                  className={`w-4 h-4 shrink-0 ${
                    isActive ? 'text-white' : 'text-slate-400'
                  }`}
                />
                <span className="truncate">{item.label}</span>
              </span>
              {count !== null && (
                <span
                  className={`text-xs font-mono tabular-nums px-1.5 py-0.5 rounded ${
                    isActive
                      ? 'bg-blue-500 text-white'
                      : item.id === 'maintenance'
                      ? 'bg-amber-500/20 text-amber-300'
                      : 'bg-slate-800 text-slate-300'
                  }`}
                >
                  {count}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {/* Role & driver profile footer */}
      <div className="p-3 border-t border-slate-800 space-y-2.5 shrink-0">
        {role === 'Driver' && drivers.length > 0 && (
          <div className="px-2">
            <label
              htmlFor="sidebar-driver-switch"
              className="block text-xs text-slate-400 mb-1"
            >
              Active Driver
            </label>
            <select
              id="sidebar-driver-switch"
              value={activeDriver?.id ?? ''}
              onChange={(e) => onChangeDriver(e.target.value)}
              className="w-full min-h-[38px] px-2.5 py-1.5 rounded-lg bg-slate-800 border border-slate-700 text-xs font-medium text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              {drivers.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name}
                </option>
              ))}
            </select>
          </div>
        )}

        <div className="px-3 py-2.5 rounded-lg bg-slate-800/70 dark:bg-slate-900 border border-slate-800">
          <div className="text-xs text-slate-400">Signed in role</div>
          <div className="text-sm font-semibold text-white truncate">
            {role}
          </div>
          {role === 'Driver' && activeDriver && (
            <div className="text-xs text-slate-400 truncate mt-0.5">
              {activeDriver.name}
            </div>
          )}
        </div>

        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={onSwitchRole}
            className="min-h-[38px] flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5 shrink-0" />
            <span>Switch Role</span>
          </button>
          <button
            type="button"
            onClick={onResetDemo}
            title="Restore sample demo data"
            className="min-h-[38px] flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5 shrink-0" />
            <span>Reset Data</span>
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop fixed sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 border-r border-slate-800">
        <div className="sticky top-0 h-screen">{sidebarContent}</div>
      </aside>

      {/* Mobile / Tablet drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-950/70 backdrop-blur-xs"
            onClick={onCloseMobile}
          />
          <div className="relative z-10 h-full">{sidebarContent}</div>
        </div>
      )}
    </>
  );
}
