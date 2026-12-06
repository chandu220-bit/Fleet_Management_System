import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  MapPin,
  Navigation,
  Play,
  Plus,
  Search,
  Square,
  X,
  XCircle,
} from 'lucide-react';
import {
  Driver,
  IssueSeverity,
  PageId,
  Trip,
  TripStatus,
  UserRole,
  Vehicle,
  VehicleIssue,
} from '../types/fleet';
import { ROUTE_HUBS } from '../data/seedData';
import {
  formatCurrency,
  formatDateTime,
  ROLE_CONFIGS,
  toIsoLocalMinute,
} from '../utils/formatters';
import { TripStatusLabel } from './StatusLabel';

interface TripsPageProps {
  role: UserRole;
  activeDriver: Driver | null;
  trips: Trip[];
  vehicles: Vehicle[];
  drivers: Driver[];
  issues: VehicleIssue[];
  onAssignTrip: (trip: Omit<Trip, 'id' | 'referenceCode' | 'progress' | 'speedMph'>) => void;
  onUpdateTripStatus: (tripId: string, status: TripStatus) => void;
  onReportIssue: (issue: Omit<VehicleIssue, 'id' | 'reportedAt' | 'resolved'>) => void;
  onNavigate: (page: PageId) => void;
}

const STATUS_TABS: ('all' | TripStatus)[] = [
  'all',
  'ongoing',
  'scheduled',
  'completed',
  'cancelled',
];

export function TripsPage({
  role,
  activeDriver,
  trips,
  vehicles,
  drivers,
  issues,
  onAssignTrip,
  onUpdateTripStatus,
  onReportIssue,
  onNavigate,
}: TripsPageProps) {
  const cfg = ROLE_CONFIGS[role];
  const isDriverView = role === 'Driver';

  const [statusFilter, setStatusFilter] = useState<'all' | TripStatus>('all');
  const [search, setSearch] = useState('');
  const [assignModalOpen, setAssignModalOpen] = useState(false);
  const [issueModalOpen, setIssueModalOpen] = useState(false);

  const [driverId, setDriverId] = useState(drivers[0]?.id ?? '');
  const [vehicleId, setVehicleId] = useState(vehicles[0]?.id ?? '');
  const [startLocation, setStartLocation] = useState(ROUTE_HUBS[0].name);
  const [endLocation, setEndLocation] = useState(ROUTE_HUBS[3].name);
  const [startTime, setStartTime] = useState(() => toIsoLocalMinute(new Date()));
  const [endTime, setEndTime] = useState(() => {
    const d = new Date();
    d.setHours(d.getHours() + 3);
    return toIsoLocalMinute(d);
  });
  const [tollCost, setTollCost] = useState(12.5);
  const [cargoNote, setCargoNote] = useState('');

  const [issueVehicleId, setIssueVehicleId] = useState(
    activeDriver?.assignedVehicleId ?? vehicles[0]?.id ?? ''
  );
  const [issueTripId, setIssueTripId] = useState('');
  const [issueCategory, setIssueCategory] = useState('Brakes & Tires');
  const [issueSeverity, setIssueSeverity] = useState<IssueSeverity>('Medium');
  const [issueDescription, setIssueDescription] = useState('');

  const scopedTrips = useMemo(() => {
    if (isDriverView && activeDriver) {
      return trips.filter((t) => t.driverId === activeDriver.id);
    }
    return trips;
  }, [trips, isDriverView, activeDriver]);

  const filteredTrips = useMemo(() => {
    const q = search.trim().toLowerCase();
    return scopedTrips.filter((t) => {
      if (statusFilter !== 'all' && t.status !== statusFilter) return false;
      if (!q) return true;
      const veh = vehicles.find((v) => v.id === t.vehicleId);
      const drv = drivers.find((d) => d.id === t.driverId);
      return (
        t.referenceCode.toLowerCase().includes(q) ||
        t.startLocation.toLowerCase().includes(q) ||
        t.endLocation.toLowerCase().includes(q) ||
        (veh?.registrationNumber.toLowerCase().includes(q) ?? false) ||
        (drv?.name.toLowerCase().includes(q) ?? false)
      );
    });
  }, [scopedTrips, statusFilter, search, vehicles, drivers]);

  const openAssignModal = () => {
    const availableDriver =
      drivers.find((d) => d.status === 'Available') ?? drivers[0];
    const availableVehicle =
      vehicles.find((v) => v.id === availableDriver?.assignedVehicleId) ??
      vehicles.find((v) => v.status === 'Active') ??
      vehicles[0];

    setDriverId(availableDriver?.id ?? '');
    setVehicleId(availableVehicle?.id ?? '');
    setStartLocation(ROUTE_HUBS[0].name);
    setEndLocation(ROUTE_HUBS[3].name);
    const now = new Date();
    const later = new Date(now.getTime() + 3 * 60 * 60 * 1000);
    setStartTime(toIsoLocalMinute(now));
    setEndTime(toIsoLocalMinute(later));
    setTollCost(12.5);
    setCargoNote('');
    setAssignModalOpen(true);
  };

  const openIssueModal = (trip?: Trip) => {
    setIssueVehicleId(
      trip?.vehicleId ??
        activeDriver?.assignedVehicleId ??
        vehicles[0]?.id ??
        ''
    );
    setIssueTripId(trip?.id ?? '');
    setIssueCategory('Brakes & Tires');
    setIssueSeverity('Medium');
    setIssueDescription('');
    setIssueModalOpen(true);
  };

  const handleAssignSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!driverId || !vehicleId || startLocation === endLocation) return;
    onAssignTrip({
      driverId,
      vehicleId,
      startLocation,
      endLocation,
      startTime,
      endTime,
      status: 'scheduled',
      tollCost: Number(tollCost) || 0,
      cargoNote: cargoNote.trim() || undefined,
    });
    setAssignModalOpen(false);
  };

  const handleIssueSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeDriver || !issueVehicleId || !issueDescription.trim()) return;
    onReportIssue({
      vehicleId: issueVehicleId,
      driverId: activeDriver.id,
      tripId: issueTripId || undefined,
      category: issueCategory,
      severity: issueSeverity,
      description: issueDescription.trim(),
    });
    setIssueModalOpen(false);
  };

  if (isDriverView) {
    const driverIssues = activeDriver
      ? issues.filter((i) => i.driverId === activeDriver.id)
      : [];

    return (
      <div className="space-y-5">
        {/* Driver Field Header Card */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">
              {activeDriver?.name ?? 'Driver'} — Assigned Dispatches
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-400 mt-0.5">
              Tap Start Trip when departing a hub, End Trip on arrival, or report any mechanical issues immediately.
            </p>
          </div>
          <button
            type="button"
            onClick={() => openIssueModal()}
            className="min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-amber-600 hover:bg-amber-700 text-white text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <AlertTriangle className="w-4 h-4" />
            <span>Report Vehicle Issue</span>
          </button>
        </div>

        {/* Status Filter Tabs */}
        <div className="flex items-center gap-1 p-1 bg-slate-200/70 dark:bg-slate-800 rounded-lg w-fit overflow-x-auto max-w-full">
          {STATUS_TABS.map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setStatusFilter(tab)}
              className={`min-h-[38px] px-3.5 py-1.5 rounded-md text-xs font-semibold capitalize transition-colors whitespace-nowrap cursor-pointer ${
                statusFilter === tab
                  ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-slate-100 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>

        {/* Driver Trip Cards */}
        {filteredTrips.length === 0 ? (
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-10 text-center">
            <p className="text-sm font-semibold text-slate-800 dark:text-slate-200">
              No {statusFilter === 'all' ? '' : statusFilter} trips assigned to{' '}
              {activeDriver?.name ?? 'you'}
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              Check with your Dispatcher or switch filters above.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {filteredTrips.map((trip) => {
              const vehicle = vehicles.find((v) => v.id === trip.vehicleId);
              const pct = Math.round(trip.progress * 100);

              return (
                <div
                  key={trip.id}
                  className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 flex flex-col justify-between gap-4"
                >
                  <div className="space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-xs font-bold text-slate-900 dark:text-slate-100">
                        {trip.referenceCode}
                      </span>
                      <TripStatusLabel status={trip.status} />
                    </div>

                    <div>
                      <div className="text-base font-bold text-slate-900 dark:text-slate-100">
                        {trip.startLocation} → {trip.endLocation}
                      </div>
                      <div className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                        {vehicle?.registrationNumber ?? '—'} · {vehicle?.make}{' '}
                        {vehicle?.model}
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-3 p-3 rounded-lg bg-slate-50 dark:bg-slate-800/60 border border-slate-200/70 dark:border-slate-800 text-xs">
                      <div>
                        <span className="text-slate-500 dark:text-slate-400 block">
                          Departure
                        </span>
                        <span className="font-medium text-slate-900 dark:text-slate-100">
                          {formatDateTime(trip.startTime)}
                        </span>
                      </div>
                      <div>
                        <span className="text-slate-500 dark:text-slate-400 block">
                          Target Arrival
                        </span>
                        <span className="font-medium text-slate-900 dark:text-slate-100">
                          {formatDateTime(trip.endTime)}
                        </span>
                      </div>
                    </div>

                    {trip.cargoNote && (
                      <p className="text-xs text-slate-600 dark:text-slate-400">
                        {trip.cargoNote}
                      </p>
                    )}

                    {trip.status === 'ongoing' && (
                      <div>
                        <div className="flex justify-between text-xs mb-1">
                          <span className="text-slate-500 dark:text-slate-400">
                            Route Progress
                          </span>
                          <span className="font-mono font-semibold text-blue-700 dark:text-blue-400 tabular-nums">
                            {pct}%
                          </span>
                        </div>
                        <div className="h-2.5 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                          <div
                            className="h-full bg-blue-600 dark:bg-blue-500 transition-all duration-300"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </div>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                    {trip.status === 'scheduled' && (
                      <button
                        type="button"
                        onClick={() => onUpdateTripStatus(trip.id, 'ongoing')}
                        className="flex-1 min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg bg-blue-700 hover:bg-blue-800 dark:bg-blue-600 dark:hover:bg-blue-500 text-white text-sm font-semibold cursor-pointer"
                      >
                        <Play className="w-4 h-4" />
                        <span>Start Trip</span>
                      </button>
                    )}

                    {trip.status === 'ongoing' && (
                      <>
                        <button
                          type="button"
                          onClick={() =>
                            onUpdateTripStatus(trip.id, 'completed')
                          }
                          className="flex-1 min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold cursor-pointer"
                        >
                          <CheckCircle2 className="w-4 h-4" />
                          <span>End Trip</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => onNavigate('live-map')}
                          className="min-h-[44px] inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 text-sm font-medium cursor-pointer"
                        >
                          <MapPin className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                          <span>Route</span>
                        </button>
                      </>
                    )}

                    <button
                      type="button"
                      onClick={() => openIssueModal(trip)}
                      className="min-h-[44px] inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-lg border border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/60 hover:bg-amber-100 dark:hover:bg-amber-950 text-amber-800 dark:text-amber-300 text-sm font-medium cursor-pointer"
                    >
                      <AlertTriangle className="w-4 h-4" />
                      <span>Issue</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Driver's Reported Issues History */}
        {driverIssues.length > 0 && (
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
            <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800">
              <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                My Reported Vehicle Issues
              </h3>
            </div>
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {driverIssues.map((iss) => {
                const veh = vehicles.find((v) => v.id === iss.vehicleId);
                return (
                  <div
                    key={iss.id}
                    className="px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                  >
                    <div>
                      <div className="flex items-center gap-2 text-xs">
                        <span className="font-mono font-semibold text-slate-900 dark:text-slate-100">
                          {veh?.registrationNumber ?? '—'}
                        </span>
                        <span className="text-slate-300 dark:text-slate-700">·</span>
                        <span className="font-semibold text-slate-800 dark:text-slate-200">
                          {iss.category}
                        </span>
                        <span className="text-slate-300 dark:text-slate-700">·</span>
                        <span
                          className={
                            iss.severity === 'Critical'
                              ? 'text-red-700 dark:text-red-400 font-semibold'
                              : 'text-amber-700 dark:text-amber-400 font-medium'
                          }
                        >
                          {iss.severity}
                        </span>
                      </div>
                      <p className="text-sm text-slate-600 dark:text-slate-400 mt-0.5">
                        {iss.description}
                      </p>
                    </div>
                    <span
                      className={`text-xs font-semibold whitespace-nowrap ${
                        iss.resolved
                          ? 'text-emerald-700 dark:text-emerald-400'
                          : 'text-amber-700 dark:text-amber-400'
                      }`}
                    >
                      {iss.resolved ? 'Resolved by Shop' : 'Pending Maintenance'}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Issue Report Modal */}
        {issueModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-xs">
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl w-full max-w-md shadow-xl overflow-hidden">
              <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
                <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
                  Report Vehicle Issue
                </h2>
                <button
                  type="button"
                  onClick={() => setIssueModalOpen(false)}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <form onSubmit={handleIssueSubmit} className="p-5 space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Vehicle
                  </label>
                  <select
                    value={issueVehicleId}
                    onChange={(e) => setIssueVehicleId(e.target.value)}
                    className="w-full min-h-[44px] px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600"
                  >
                    {vehicles.map((v) => (
                      <option key={v.id} value={v.id}>
                        {v.registrationNumber} — {v.make} {v.model}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      Category
                    </label>
                    <select
                      value={issueCategory}
                      onChange={(e) => setIssueCategory(e.target.value)}
                      className="w-full min-h-[44px] px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600"
                    >
                      <option>Brakes & Tires</option>
                      <option>Engine / Check Light</option>
                      <option>Refrigeration Unit</option>
                      <option>Drivetrain / Clutch</option>
                      <option>Electrical & Lighting</option>
                      <option>Body / Cargo Door</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      Severity
                    </label>
                    <select
                      value={issueSeverity}
                      onChange={(e) =>
                        setIssueSeverity(e.target.value as IssueSeverity)
                      }
                      className="w-full min-h-[44px] px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600"
                    >
                      <option value="Low">Low</option>
                      <option value="Medium">Medium</option>
                      <option value="Critical">Critical</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Issue Description
                  </label>
                  <textarea
                    required
                    rows={3}
                    value={issueDescription}
                    onChange={(e) => setIssueDescription(e.target.value)}
                    placeholder="Describe symptoms, warning lights, or safety concerns..."
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                </div>

                <div className="pt-2 flex items-center justify-end gap-2 border-t border-slate-100 dark:border-slate-800">
                  <button
                    type="button"
                    onClick={() => setIssueModalOpen(false)}
                    className="min-h-[44px] px-4 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-sm font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="min-h-[44px] px-4 py-2 rounded-lg bg-amber-600 hover:bg-amber-700 text-white text-sm font-semibold cursor-pointer"
                  >
                    Submit Report
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Toolbar */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex flex-col sm:flex-row sm:items-center gap-3 flex-1">
          <div className="relative flex-1 max-w-sm">
            <Search className="w-4 h-4 text-slate-400 dark:text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search trip ref, hub, driver, plate..."
              className="w-full min-h-[40px] pl-9 pr-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>

          <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg overflow-x-auto">
            {STATUS_TABS.map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setStatusFilter(tab)}
                className={`px-3 py-1.5 rounded-md text-xs font-medium capitalize transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  statusFilter === tab
                    ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-slate-100 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                }`}
              >
                {tab}
              </button>
            ))}
          </div>
        </div>

        {cfg.canDispatchTrips && (
          <button
            type="button"
            onClick={openAssignModal}
            className="min-h-[40px] inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg bg-blue-700 hover:bg-blue-800 dark:bg-blue-600 dark:hover:bg-blue-500 text-white text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Assign Trip</span>
          </button>
        )}
      </div>

      {/* Trips Table */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
        {filteredTrips.length === 0 ? (
          <div className="p-10 text-center">
            <p className="text-sm font-medium text-slate-800 dark:text-slate-200">
              No trips match your current filter
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              Assign a new trip or select &quot;All&quot; to inspect past dispatches.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/60 text-xs font-semibold text-slate-600 dark:text-slate-300">
                  <th className="py-3 px-4 whitespace-nowrap">Trip</th>
                  <th className="py-3 px-4 whitespace-nowrap">Route</th>
                  <th className="py-3 px-4 whitespace-nowrap">Driver & Vehicle</th>
                  <th className="py-3 px-4 whitespace-nowrap">Schedule</th>
                  <th className="py-3 px-4 whitespace-nowrap">Status</th>
                  <th className="py-3 px-4 whitespace-nowrap text-right">
                    Toll
                  </th>
                  {cfg.canDispatchTrips && (
                    <th className="py-3 px-4 whitespace-nowrap text-right">
                      Workflow
                    </th>
                  )}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-sm">
                {filteredTrips.map((trip) => {
                  const vehicle = vehicles.find((v) => v.id === trip.vehicleId);
                  const driver = drivers.find((d) => d.id === trip.driverId);
                  const pct = Math.round(trip.progress * 100);

                  return (
                    <tr
                      key={trip.id}
                      className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition-colors"
                    >
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <div className="font-mono text-xs font-semibold text-slate-900 dark:text-slate-100">
                          {trip.referenceCode}
                        </div>
                        {trip.cargoNote && (
                          <div className="text-xs text-slate-500 dark:text-slate-400 max-w-[180px] truncate">
                            {trip.cargoNote}
                          </div>
                        )}
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <div className="font-medium text-slate-900 dark:text-slate-100">
                          {trip.startLocation} → {trip.endLocation}
                        </div>
                        {trip.status === 'ongoing' && (
                          <div className="flex items-center gap-2 mt-1">
                            <div className="w-24 h-1.5 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                              <div
                                className="h-full bg-blue-600 dark:bg-blue-500"
                                style={{ width: `${pct}%` }}
                              />
                            </div>
                            <span className="font-mono text-xs text-blue-700 dark:text-blue-400 tabular-nums">
                              {pct}%
                            </span>
                          </div>
                        )}
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <div className="font-medium text-slate-900 dark:text-slate-100">
                          {driver?.name ?? '—'}
                        </div>
                        <div className="font-mono text-xs text-slate-500 dark:text-slate-400">
                          {vehicle?.registrationNumber ?? '—'}
                        </div>
                      </td>
                      <td className="py-3.5 px-4 text-xs text-slate-600 dark:text-slate-400 whitespace-nowrap">
                        <div>Start: {formatDateTime(trip.startTime)}</div>
                        <div>End: {formatDateTime(trip.endTime)}</div>
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <TripStatusLabel status={trip.status} />
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono text-xs text-slate-700 dark:text-slate-300 tabular-nums whitespace-nowrap">
                        {formatCurrency(trip.tollCost)}
                      </td>
                      {cfg.canDispatchTrips && (
                        <td className="py-3.5 px-4 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1.5">
                            {trip.status === 'scheduled' && (
                              <>
                                <button
                                  type="button"
                                  onClick={() =>
                                    onUpdateTripStatus(trip.id, 'ongoing')
                                  }
                                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-blue-700 hover:bg-blue-800 dark:bg-blue-600 dark:hover:bg-blue-500 text-white text-xs font-semibold cursor-pointer"
                                >
                                  <Navigation className="w-3 h-3" />
                                  <span>Start</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() =>
                                    onUpdateTripStatus(trip.id, 'cancelled')
                                  }
                                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-red-50 dark:hover:bg-red-950/60 hover:text-red-700 dark:hover:text-red-400 hover:border-red-200 dark:hover:border-red-800 text-slate-600 dark:text-slate-300 text-xs font-medium cursor-pointer"
                                >
                                  <XCircle className="w-3 h-3" />
                                  <span>Cancel</span>
                                </button>
                              </>
                            )}
                            {trip.status === 'ongoing' && (
                              <>
                                <button
                                  type="button"
                                  onClick={() =>
                                    onUpdateTripStatus(trip.id, 'completed')
                                  }
                                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold cursor-pointer"
                                >
                                  <CheckCircle2 className="w-3 h-3" />
                                  <span>Complete</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() =>
                                    onUpdateTripStatus(trip.id, 'cancelled')
                                  }
                                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-red-50 dark:hover:bg-red-950/60 hover:text-red-700 dark:hover:text-red-400 hover:border-red-200 dark:hover:border-red-800 text-slate-600 dark:text-slate-300 text-xs font-medium cursor-pointer"
                                >
                                  <Square className="w-3 h-3" />
                                  <span>Cancel</span>
                                </button>
                              </>
                            )}
                            {(trip.status === 'completed' ||
                              trip.status === 'cancelled') && (
                              <span className="text-xs text-slate-400 dark:text-slate-500">
                                Closed
                              </span>
                            )}
                          </div>
                        </td>
                      )}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Assign Trip Modal */}
      {assignModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-xs">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl w-full max-w-lg shadow-xl overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
                Assign New Trip
              </h2>
              <button
                type="button"
                onClick={() => setAssignModalOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleAssignSubmit} className="p-5 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Assign Driver
                  </label>
                  <select
                    value={driverId}
                    onChange={(e) => setDriverId(e.target.value)}
                    className="w-full min-h-[40px] px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600"
                  >
                    {drivers.map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.name} ({d.status})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Assign Vehicle
                  </label>
                  <select
                    value={vehicleId}
                    onChange={(e) => setVehicleId(e.target.value)}
                    className="w-full min-h-[40px] px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600"
                  >
                    {vehicles.map((v) => (
                      <option key={v.id} value={v.id}>
                        {v.registrationNumber} — {v.type} ({v.status})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Start Location
                  </label>
                  <select
                    value={startLocation}
                    onChange={(e) => setStartLocation(e.target.value)}
                    className="w-full min-h-[40px] px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600"
                  >
                    {ROUTE_HUBS.map((h) => (
                      <option key={h.id} value={h.name}>
                        {h.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    End Location
                  </label>
                  <select
                    value={endLocation}
                    onChange={(e) => setEndLocation(e.target.value)}
                    className="w-full min-h-[40px] px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600"
                  >
                    {ROUTE_HUBS.map((h) => (
                      <option key={h.id} value={h.name}>
                        {h.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Scheduled Start Time
                  </label>
                  <input
                    required
                    type="datetime-local"
                    value={startTime}
                    onChange={(e) => setStartTime(e.target.value)}
                    className="w-full min-h-[40px] px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Estimated End Time
                  </label>
                  <input
                    required
                    type="datetime-local"
                    value={endTime}
                    onChange={(e) => setEndTime(e.target.value)}
                    className="w-full min-h-[40px] px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Estimated Toll Cost ($)
                  </label>
                  <input
                    type="number"
                    min={0}
                    step="0.5"
                    value={tollCost}
                    onChange={(e) => setTollCost(Number(e.target.value))}
                    className="w-full min-h-[40px] px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Cargo / Dispatch Note
                  </label>
                  <input
                    type="text"
                    value={cargoNote}
                    onChange={(e) => setCargoNote(e.target.value)}
                    placeholder="Optional manifest note"
                    className="w-full min-h-[40px] px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                </div>
              </div>

              {startLocation === endLocation && (
                <p className="text-xs font-medium text-red-600 dark:text-red-400">
                  Start and end locations must be different hubs.
                </p>
              )}

              <div className="pt-2 flex items-center justify-end gap-2 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setAssignModalOpen(false)}
                  className="min-h-[40px] px-4 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-sm font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={startLocation === endLocation}
                  className="min-h-[40px] px-4 py-2 rounded-lg bg-blue-700 hover:bg-blue-800 dark:bg-blue-600 dark:hover:bg-blue-500 disabled:opacity-50 text-white text-sm font-semibold cursor-pointer"
                >
                  Schedule Trip
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
