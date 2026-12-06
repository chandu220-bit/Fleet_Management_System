import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Pencil,
  Plus,
  Search,
  Trash2,
  Wrench,
  X,
} from 'lucide-react';
import {
  Driver,
  MaintenanceRecord,
  UserRole,
  Vehicle,
  VehicleIssue,
} from '../types/fleet';
import {
  formatCurrency,
  formatDate,
  isDueSoonOrOverdue,
  ROLE_CONFIGS,
  toYyyyMmDd,
} from '../utils/formatters';
import { MaintenanceAlertBadge } from './StatusLabel';

interface MaintenancePageProps {
  role: UserRole;
  vehicles: Vehicle[];
  drivers: Driver[];
  maintenance: MaintenanceRecord[];
  issues: VehicleIssue[];
  onAddMaintenance: (record: Omit<MaintenanceRecord, 'id'>) => void;
  onUpdateMaintenance: (record: MaintenanceRecord) => void;
  onDeleteMaintenance: (id: string) => void;
  onResolveIssue: (issueId: string) => void;
}

export function MaintenancePage({
  role,
  vehicles,
  drivers,
  maintenance,
  issues,
  onAddMaintenance,
  onUpdateMaintenance,
  onDeleteMaintenance,
  onResolveIssue,
}: MaintenancePageProps) {
  const canEdit = ROLE_CONFIGS[role].canManageMaintenance;
  const [search, setSearch] = useState('');
  const [filterMode, setFilterMode] = useState<'all' | 'alerts'>('all');
  const [vehicleFilter, setVehicleFilter] = useState<string>('all');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingRecord, setEditingRecord] = useState<MaintenanceRecord | null>(
    null
  );
  const [resolvingIssueId, setResolvingIssueId] = useState<string | null>(null);

  const [vehicleId, setVehicleId] = useState(vehicles[0]?.id ?? '');
  const [serviceType, setServiceType] = useState('');
  const [date, setDate] = useState(toYyyyMmDd(new Date()));
  const [cost, setCost] = useState(250);
  const [nextDueDate, setNextDueDate] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 90);
    return toYyyyMmDd(d);
  });
  const [notes, setNotes] = useState('');

  const openIssues = issues.filter((i) => !i.resolved);

  const enrichedRecords = useMemo(() => {
    return maintenance
      .map((rec) => {
        const vehicle = vehicles.find((v) => v.id === rec.vehicleId);
        const dueCheck = isDueSoonOrOverdue(rec.nextDueDate, 14);
        return {
          rec,
          vehicle,
          dueCheck,
        };
      })
      .sort((a, b) => a.rec.nextDueDate.localeCompare(b.rec.nextDueDate));
  }, [maintenance, vehicles]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return enrichedRecords.filter(({ rec, vehicle, dueCheck }) => {
      if (filterMode === 'alerts' && dueCheck.status === 'ok') return false;
      if (vehicleFilter !== 'all' && rec.vehicleId !== vehicleFilter)
        return false;
      if (!q) return true;
      return (
        rec.serviceType.toLowerCase().includes(q) ||
        (rec.notes?.toLowerCase().includes(q) ?? false) ||
        (vehicle?.registrationNumber.toLowerCase().includes(q) ?? false) ||
        (vehicle?.make.toLowerCase().includes(q) ?? false)
      );
    });
  }, [enrichedRecords, filterMode, vehicleFilter, search]);

  const alertCount = enrichedRecords.filter(
    (item) => item.dueCheck.status !== 'ok'
  ).length;

  const openAddModal = (prefillIssue?: VehicleIssue) => {
    setEditingRecord(null);
    setResolvingIssueId(prefillIssue?.id ?? null);
    setVehicleId(prefillIssue?.vehicleId ?? vehicles[0]?.id ?? '');
    setServiceType(
      prefillIssue ? `Repair: ${prefillIssue.category}` : ''
    );
    setDate(toYyyyMmDd(new Date()));
    setCost(prefillIssue ? 380 : 250);
    const next = new Date();
    next.setDate(next.getDate() + 90);
    setNextDueDate(toYyyyMmDd(next));
    setNotes(prefillIssue?.description ?? '');
    setModalOpen(true);
  };

  const openEditModal = (rec: MaintenanceRecord) => {
    setEditingRecord(rec);
    setResolvingIssueId(null);
    setVehicleId(rec.vehicleId);
    setServiceType(rec.serviceType);
    setDate(rec.date);
    setCost(rec.cost);
    setNextDueDate(rec.nextDueDate);
    setNotes(rec.notes ?? '');
    setModalOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!vehicleId || !serviceType.trim()) return;

    const payload: Omit<MaintenanceRecord, 'id'> = {
      vehicleId,
      serviceType: serviceType.trim(),
      date,
      cost: Number(cost) || 0,
      nextDueDate,
      notes: notes.trim() || undefined,
      completed: true,
    };

    if (editingRecord) {
      onUpdateMaintenance({ ...payload, id: editingRecord.id });
    } else {
      onAddMaintenance(payload);
      if (resolvingIssueId) {
        onResolveIssue(resolvingIssueId);
      }
    }
    setModalOpen(false);
    setResolvingIssueId(null);
  };

  return (
    <div className="space-y-5">
      {/* Open Driver Issues Alert Queue */}
      {openIssues.length > 0 && (
        <section className="bg-white dark:bg-slate-900 border border-amber-200 dark:border-amber-800/80 rounded-xl overflow-hidden">
          <div className="px-5 py-3.5 bg-amber-50/80 dark:bg-amber-950/50 border-b border-amber-200 dark:border-amber-800/80 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-amber-700 dark:text-amber-400 shrink-0" />
              <h2 className="text-sm font-bold text-amber-950 dark:text-amber-200">
                Reported Driver Vehicle Issues ({openIssues.length})
              </h2>
            </div>
            <span className="text-xs text-amber-800 dark:text-amber-300">
              Action required by Maintenance Staff
            </span>
          </div>
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {openIssues.map((issue) => {
              const veh = vehicles.find((v) => v.id === issue.vehicleId);
              const drv = drivers.find((d) => d.id === issue.driverId);

              return (
                <div
                  key={issue.id}
                  className="px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 flex-wrap text-xs">
                      <span className="font-mono font-bold text-slate-900 dark:text-slate-100">
                        {veh?.registrationNumber ?? '—'}
                      </span>
                      <span className="text-slate-300 dark:text-slate-700">·</span>
                      <span className="font-semibold text-slate-800 dark:text-slate-200">
                        {issue.category}
                      </span>
                      <span className="text-slate-300 dark:text-slate-700">·</span>
                      <span
                        className={`font-semibold ${
                          issue.severity === 'Critical'
                            ? 'text-red-700 dark:text-red-400'
                            : 'text-amber-700 dark:text-amber-400'
                        }`}
                      >
                        {issue.severity} Severity
                      </span>
                    </div>
                    <p className="text-sm text-slate-700 dark:text-slate-300">
                      {issue.description}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Reported by {drv?.name ?? 'Driver'}
                    </p>
                  </div>

                  {canEdit && (
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => openAddModal(issue)}
                        className="min-h-[38px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-700 hover:bg-blue-800 dark:bg-blue-600 dark:hover:bg-blue-500 text-white text-xs font-semibold whitespace-nowrap cursor-pointer"
                      >
                        <Wrench className="w-3.5 h-3.5" />
                        <span>Log Repair & Resolve</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onResolveIssue(issue.id)}
                        className="min-h-[38px] inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-medium text-slate-700 dark:text-slate-200 whitespace-nowrap cursor-pointer"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                        <span>Dismiss</span>
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Toolbar */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex flex-col sm:flex-row sm:items-center gap-3 flex-1">
          <div className="relative flex-1 max-w-xs">
            <Search className="w-4 h-4 text-slate-400 dark:text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search service or vehicle..."
              className="w-full min-h-[40px] pl-9 pr-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>

          <select
            value={vehicleFilter}
            onChange={(e) => setVehicleFilter(e.target.value)}
            aria-label="Filter by vehicle"
            className="min-h-[40px] px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-sm bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600"
          >
            <option value="all">All Vehicles</option>
            {vehicles.map((v) => (
              <option key={v.id} value={v.id}>
                {v.registrationNumber} — {v.make}
              </option>
            ))}
          </select>

          <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg w-fit">
            <button
              type="button"
              onClick={() => setFilterMode('all')}
              className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                filterMode === 'all'
                  ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-slate-100 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
              }`}
            >
              All Records
            </button>
            <button
              type="button"
              onClick={() => setFilterMode('alerts')}
              className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                filterMode === 'alerts'
                  ? 'bg-white dark:bg-slate-700 text-amber-800 dark:text-amber-300 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
              }`}
            >
              Due Soon / Overdue ({alertCount})
            </button>
          </div>
        </div>

        {canEdit && (
          <button
            type="button"
            onClick={() => openAddModal()}
            className="min-h-[40px] inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg bg-blue-700 hover:bg-blue-800 dark:bg-blue-600 dark:hover:bg-blue-500 text-white text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Add Service Record</span>
          </button>
        )}
      </div>

      {/* Service Records Table */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
        {filtered.length === 0 ? (
          <div className="p-10 text-center">
            <p className="text-sm font-medium text-slate-800 dark:text-slate-200">
              No maintenance records found
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              Try clearing your filter or add a new service log.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/60 text-xs font-semibold text-slate-600 dark:text-slate-300">
                  <th className="py-3 px-4 whitespace-nowrap">Vehicle</th>
                  <th className="py-3 px-4 whitespace-nowrap">Service Type</th>
                  <th className="py-3 px-4 whitespace-nowrap">Service Date</th>
                  <th className="py-3 px-4 whitespace-nowrap">Next Due Date</th>
                  <th className="py-3 px-4 whitespace-nowrap">Alert Status</th>
                  <th className="py-3 px-4 whitespace-nowrap text-right">
                    Cost
                  </th>
                  {canEdit && (
                    <th className="py-3 px-4 whitespace-nowrap text-right">
                      Actions
                    </th>
                  )}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-sm">
                {filtered.map(({ rec, vehicle, dueCheck }) => (
                  <tr
                    key={rec.id}
                    className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition-colors"
                  >
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <div className="font-mono text-xs font-semibold text-slate-900 dark:text-slate-100">
                        {vehicle?.registrationNumber ?? '—'}
                      </div>
                      <div className="text-xs text-slate-500 dark:text-slate-400">
                        {vehicle ? `${vehicle.make} ${vehicle.model}` : '—'}
                      </div>
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="font-medium text-slate-900 dark:text-slate-100">
                        {rec.serviceType}
                      </div>
                      {rec.notes && (
                        <div className="text-xs text-slate-500 dark:text-slate-400 max-w-xs truncate">
                          {rec.notes}
                        </div>
                      )}
                    </td>
                    <td className="py-3.5 px-4 font-mono text-xs text-slate-700 dark:text-slate-300 tabular-nums whitespace-nowrap">
                      {formatDate(rec.date)}
                    </td>
                    <td className="py-3.5 px-4 font-mono text-xs text-slate-700 dark:text-slate-300 tabular-nums whitespace-nowrap">
                      {formatDate(rec.nextDueDate)}
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <MaintenanceAlertBadge
                        status={dueCheck.status}
                        days={dueCheck.days}
                      />
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono text-xs font-semibold text-slate-900 dark:text-slate-100 tabular-nums whitespace-nowrap">
                      {formatCurrency(rec.cost)}
                    </td>
                    {canEdit && (
                      <td className="py-3.5 px-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => openEditModal(rec)}
                            aria-label="Edit service record"
                            className="p-2 rounded-lg text-slate-500 dark:text-slate-400 hover:text-blue-700 dark:hover:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-950/60 cursor-pointer"
                          >
                            <Pencil className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onDeleteMaintenance(rec.id)}
                            aria-label="Delete service record"
                            className="p-2 rounded-lg text-slate-500 dark:text-slate-400 hover:text-red-700 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/60 cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Add / Edit Service Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-xs">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl w-full max-w-md shadow-xl overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
                {editingRecord ? 'Edit Service Record' : 'Log Maintenance Service'}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSubmit} className="p-5 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Vehicle
                </label>
                <select
                  value={vehicleId}
                  onChange={(e) => setVehicleId(e.target.value)}
                  className="w-full min-h-[40px] px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600"
                >
                  {vehicles.map((v) => (
                    <option key={v.id} value={v.id}>
                      {v.registrationNumber} — {v.make} {v.model}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Service Type
                </label>
                <input
                  required
                  type="text"
                  value={serviceType}
                  onChange={(e) => setServiceType(e.target.value)}
                  placeholder="e.g. Preventive 15k Service, Brake Replacement"
                  className="w-full min-h-[40px] px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Service Date
                  </label>
                  <input
                    required
                    type="date"
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                    className="w-full min-h-[40px] px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Cost ($)
                  </label>
                  <input
                    required
                    type="number"
                    min={0}
                    step="0.01"
                    value={cost}
                    onChange={(e) => setCost(Number(e.target.value))}
                    className="w-full min-h-[40px] px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Next Due Date
                </label>
                <input
                  required
                  type="date"
                  value={nextDueDate}
                  onChange={(e) => setNextDueDate(e.target.value)}
                  className="w-full min-h-[40px] px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Technician Notes
                </label>
                <textarea
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Parts replaced, inspection notes..."
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>

              <div className="pt-2 flex items-center justify-end gap-2 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="min-h-[40px] px-4 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-sm font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="min-h-[40px] px-4 py-2 rounded-lg bg-blue-700 hover:bg-blue-800 dark:bg-blue-600 dark:hover:bg-blue-500 text-white text-sm font-semibold cursor-pointer"
                >
                  {editingRecord ? 'Save Changes' : 'Save Service Record'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
