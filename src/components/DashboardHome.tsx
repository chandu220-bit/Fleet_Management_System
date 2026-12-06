import React from 'react';
import {
  AlertTriangle,
  ArrowRight,
  DollarSign,
  MapPin,
  Navigation,
  Truck,
  Wrench,
} from 'lucide-react';
import {
  Driver,
  FuelLog,
  MaintenanceRecord,
  PageId,
  Trip,
  UserRole,
  Vehicle,
  VehicleIssue,
} from '../types/fleet';
import {
  formatCurrency,
  formatDate,
  formatDateTime,
  isDueSoonOrOverdue,
  isInCurrentMonth,
  ROLE_CONFIGS,
} from '../utils/formatters';
import { MaintenanceAlertBadge, TripStatusLabel } from './StatusLabel';

interface DashboardHomeProps {
  role: UserRole;
  activeDriver: Driver | null;
  vehicles: Vehicle[];
  drivers: Driver[];
  trips: Trip[];
  maintenance: MaintenanceRecord[];
  fuelLogs: FuelLog[];
  issues: VehicleIssue[];
  onNavigate: (page: PageId) => void;
}

export function DashboardHome({
  role,
  activeDriver,
  vehicles,
  drivers,
  trips,
  maintenance,
  fuelLogs,
  issues,
  onNavigate,
}: DashboardHomeProps) {
  const cfg = ROLE_CONFIGS[role];

  const activeVehiclesCount = vehicles.filter(
    (v) => v.status === 'Active' || v.status === 'On Trip'
  ).length;

  const ongoingTrips = trips.filter((t) => t.status === 'ongoing');
  const scheduledTrips = trips.filter((t) => t.status === 'scheduled');

  const maintenanceAlerts = vehicles
    .map((v) => {
      const records = maintenance.filter((m) => m.vehicleId === v.id);
      if (records.length === 0) return null;
      const sorted = [...records].sort((a, b) =>
        a.nextDueDate.localeCompare(b.nextDueDate)
      );
      const next = sorted[0];
      const check = isDueSoonOrOverdue(next.nextDueDate, 14);
      if (check.status === 'ok') return null;
      return {
        vehicle: v,
        record: next,
        ...check,
      };
    })
    .filter((item): item is NonNullable<typeof item> => item !== null);

  const fuelThisMonth = fuelLogs
    .filter((f) => isInCurrentMonth(f.date))
    .reduce((acc, f) => acc + f.cost, 0);
  const maintenanceThisMonth = maintenance
    .filter((m) => isInCurrentMonth(m.date))
    .reduce((acc, m) => acc + m.cost, 0);
  const tollsThisMonth = trips
    .filter((t) => t.status !== 'cancelled' && isInCurrentMonth(t.startTime))
    .reduce((acc, t) => acc + t.tollCost, 0);
  const totalExpensesThisMonth =
    fuelThisMonth + maintenanceThisMonth + tollsThisMonth;

  const relevantTrips =
    role === 'Driver' && activeDriver
      ? trips.filter((t) => t.driverId === activeDriver.id)
      : trips;

  const activeAndUpcomingTrips = relevantTrips
    .filter((t) => t.status === 'ongoing' || t.status === 'scheduled')
    .slice(0, 5);

  const openIssues = issues.filter((i) => !i.resolved);

  return (
    <div className="space-y-6">
      {/* 4 Key KPI Stat Cards */}
      <section
        aria-label="Key fleet metrics"
        className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4"
      >
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 flex flex-col justify-between">
          <div className="flex items-center justify-between gap-3">
            <span className="text-sm font-medium text-slate-600 dark:text-slate-400">
              Active Vehicles
            </span>
            <div className="w-9 h-9 rounded-lg bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-400 flex items-center justify-center shrink-0">
              <Truck className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3">
            <div className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-slate-100 font-mono tabular-nums">
              {activeVehiclesCount}
              <span className="text-base font-normal text-slate-400 dark:text-slate-500">
                {' '}
                / {vehicles.length}
              </span>
            </div>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              {vehicles.filter((v) => v.status === 'On Trip').length} on route ·{' '}
              {vehicles.filter((v) => v.status === 'In Maintenance').length} in
              shop
            </p>
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 flex flex-col justify-between">
          <div className="flex items-center justify-between gap-3">
            <span className="text-sm font-medium text-slate-600 dark:text-slate-400">
              Trips in Progress
            </span>
            <div className="w-9 h-9 rounded-lg bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-400 flex items-center justify-center shrink-0">
              <Navigation className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3">
            <div className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-slate-100 font-mono tabular-nums">
              {ongoingTrips.length}
            </div>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              {scheduledTrips.length} scheduled ·{' '}
              {trips.filter((t) => t.status === 'completed').length} completed
            </p>
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 flex flex-col justify-between">
          <div className="flex items-center justify-between gap-3">
            <span className="text-sm font-medium text-slate-600 dark:text-slate-400">
              Maintenance Due Soon
            </span>
            <div
              className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${
                maintenanceAlerts.length > 0
                  ? 'bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-400'
                  : 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-400'
              }`}
            >
              <Wrench className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3">
            <div className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-slate-100 font-mono tabular-nums">
              {maintenanceAlerts.length}
            </div>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Within 14 days · {openIssues.length} open driver{' '}
              {openIssues.length === 1 ? 'issue' : 'issues'}
            </p>
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 flex flex-col justify-between">
          <div className="flex items-center justify-between gap-3">
            <span className="text-sm font-medium text-slate-600 dark:text-slate-400">
              Total Expenses This Month
            </span>
            <div className="w-9 h-9 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 flex items-center justify-center shrink-0">
              <DollarSign className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3">
            <div className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-slate-100 font-mono tabular-nums">
              {formatCurrency(totalExpensesThisMonth)}
            </div>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
              Fuel {formatCurrency(fuelThisMonth)} · Maint{' '}
              {formatCurrency(maintenanceThisMonth)}
            </p>
          </div>
        </div>
      </section>

      {/* Main operational split */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Active & Scheduled Trips panel */}
        <section className="lg:col-span-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden flex flex-col">
          <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-4">
            <div>
              <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                {role === 'Driver'
                  ? 'My Assigned Trips'
                  : 'Active & Upcoming Trips'}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                {role === 'Driver'
                  ? `Showing dispatches assigned to ${activeDriver?.name ?? 'you'}`
                  : 'Real-time dispatch progress across regional corridors'}
              </p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              {cfg.allowedPages.includes('live-map') && (
                <button
                  type="button"
                  onClick={() => onNavigate('live-map')}
                  className="min-h-[36px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-200 whitespace-nowrap cursor-pointer"
                >
                  <MapPin className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
                  <span>Live Map</span>
                </button>
              )}
              {cfg.allowedPages.includes('trips') && (
                <button
                  type="button"
                  onClick={() => onNavigate('trips')}
                  className="min-h-[36px] inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-slate-900 dark:bg-blue-600 hover:bg-slate-800 dark:hover:bg-blue-500 text-white text-xs font-semibold whitespace-nowrap cursor-pointer"
                >
                  <span>View Trips</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>

          {activeAndUpcomingTrips.length === 0 ? (
            <div className="p-8 text-center">
              <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
                No active or scheduled trips right now
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                {cfg.canDispatchTrips
                  ? 'Assign a new trip from the Trips screen to start tracking.'
                  : 'New dispatches assigned to you will appear here.'}
              </p>
            </div>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {activeAndUpcomingTrips.map((trip) => {
                const vehicle = vehicles.find((v) => v.id === trip.vehicleId);
                const driver = drivers.find((d) => d.id === trip.driverId);
                const pct = Math.round(trip.progress * 100);

                return (
                  <div
                    key={trip.id}
                    className="px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition-colors"
                  >
                    <div className="min-w-0 space-y-1">
                      <div className="flex items-center gap-2.5 flex-wrap">
                        <span className="font-mono text-xs font-semibold text-slate-900 dark:text-slate-100">
                          {trip.referenceCode}
                        </span>
                        <span
                          className="text-slate-300 dark:text-slate-700"
                          aria-hidden="true"
                        >
                          ·
                        </span>
                        <TripStatusLabel status={trip.status} />
                        <span
                          className="text-slate-300 dark:text-slate-700"
                          aria-hidden="true"
                        >
                          ·
                        </span>
                        <span className="text-xs text-slate-500 dark:text-slate-400">
                          {formatDateTime(trip.startTime)}
                        </span>
                      </div>
                      <div className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
                        {trip.startLocation} → {trip.endLocation}
                      </div>
                      <div className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-2 flex-wrap">
                        <span>{driver?.name ?? 'Unassigned'}</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono">
                          {vehicle?.registrationNumber ?? '—'}
                        </span>
                        {vehicle && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span>
                              {vehicle.make} {vehicle.model}
                            </span>
                          </>
                        )}
                      </div>
                    </div>

                    <div className="sm:w-44 shrink-0">
                      {trip.status === 'ongoing' ? (
                        <div>
                          <div className="flex items-center justify-between text-xs mb-1">
                            <span className="text-slate-500 dark:text-slate-400 font-mono tabular-nums">
                              {trip.speedMph} mph
                            </span>
                            <span className="font-semibold text-blue-700 dark:text-blue-400 font-mono tabular-nums">
                              {pct}%
                            </span>
                          </div>
                          <div className="h-2 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                            <div
                              className="h-full bg-blue-600 dark:bg-blue-500 transition-all duration-300"
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                        </div>
                      ) : (
                        <div className="text-xs text-slate-500 dark:text-slate-400 sm:text-right">
                          Est. arrival {formatDateTime(trip.endTime)}
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Maintenance & Issue Alerts */}
        <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden flex flex-col">
          <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                Service & Issue Alerts
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Upcoming due dates and driver reports
              </p>
            </div>
            {cfg.allowedPages.includes('maintenance') && (
              <button
                type="button"
                onClick={() => onNavigate('maintenance')}
                className="text-xs font-semibold text-blue-700 dark:text-blue-400 hover:text-blue-800 dark:hover:text-blue-300 whitespace-nowrap cursor-pointer"
              >
                Open Log →
              </button>
            )}
          </div>

          <div className="divide-y divide-slate-100 dark:divide-slate-800 flex-1">
            {maintenanceAlerts.length === 0 && openIssues.length === 0 ? (
              <div className="p-6 text-center text-sm text-slate-500 dark:text-slate-400">
                All vehicles are on schedule with zero open issues.
              </div>
            ) : (
              <>
                {maintenanceAlerts.map((alert) => (
                  <div key={alert.record.id} className="px-5 py-3.5 space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-xs font-semibold text-slate-900 dark:text-slate-100">
                        {alert.vehicle.registrationNumber}
                      </span>
                      <MaintenanceAlertBadge
                        status={alert.status}
                        days={alert.days}
                      />
                    </div>
                    <div className="text-sm font-medium text-slate-800 dark:text-slate-200">
                      {alert.record.serviceType}
                    </div>
                    <div className="text-xs text-slate-500 dark:text-slate-400">
                      {alert.vehicle.make} {alert.vehicle.model} · Next due{' '}
                      {formatDate(alert.record.nextDueDate)}
                    </div>
                  </div>
                ))}

                {openIssues.map((issue) => {
                  const vehicle = vehicles.find(
                    (v) => v.id === issue.vehicleId
                  );
                  const driver = drivers.find((d) => d.id === issue.driverId);
                  return (
                    <div
                      key={issue.id}
                      className="px-5 py-3.5 bg-amber-50/40 dark:bg-amber-950/25 space-y-1"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-800 dark:text-amber-300">
                          <AlertTriangle className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
                          Driver Issue · {issue.severity}
                        </span>
                        <span className="font-mono text-xs text-slate-700 dark:text-slate-300">
                          {vehicle?.registrationNumber ?? '—'}
                        </span>
                      </div>
                      <div className="text-sm font-medium text-slate-900 dark:text-slate-100">
                        {issue.category}
                      </div>
                      <p className="text-xs text-slate-600 dark:text-slate-400 line-clamp-2">
                        {issue.description}
                      </p>
                      <div className="text-xs text-slate-500 dark:text-slate-400">
                        Reported by {driver?.name ?? 'Driver'}
                      </div>
                    </div>
                  );
                })}
              </>
            )}
          </div>
        </section>
      </div>

      {/* Expense Breakdown Summary Strip */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-4">
          <div>
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              Monthly Cost Breakdown
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Aggregated across fuel purchases, maintenance work orders, and route tolls
            </p>
          </div>
          {cfg.allowedPages.includes('billing') && (
            <button
              type="button"
              onClick={() => onNavigate('billing')}
              className="min-h-[38px] inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-200 whitespace-nowrap self-start sm:self-auto cursor-pointer"
            >
              <span>Open Vehicle Billing</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="p-4 rounded-lg bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-800">
            <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Fuel Purchases
            </div>
            <div className="mt-1 text-xl font-bold text-slate-900 dark:text-slate-100 font-mono tabular-nums">
              {formatCurrency(fuelThisMonth)}
            </div>
            <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              {fuelLogs.filter((f) => isInCurrentMonth(f.date)).length} receipts logged
            </div>
          </div>

          <div className="p-4 rounded-lg bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-800">
            <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Maintenance & Repairs
            </div>
            <div className="mt-1 text-xl font-bold text-slate-900 dark:text-slate-100 font-mono tabular-nums">
              {formatCurrency(maintenanceThisMonth)}
            </div>
            <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              {maintenance.filter((m) => isInCurrentMonth(m.date)).length} service records
            </div>
          </div>

          <div className="p-4 rounded-lg bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-800">
            <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Bridge & Highway Tolls
            </div>
            <div className="mt-1 text-xl font-bold text-slate-900 dark:text-slate-100 font-mono tabular-nums">
              {formatCurrency(tollsThisMonth)}
            </div>
            <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Across {trips.filter((t) => t.status !== 'cancelled').length} active/completed trips
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
