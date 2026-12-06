import React, { useMemo, useState } from 'react';
import { Fuel, Plus, Trash2, X } from 'lucide-react';
import { Driver, FuelLog, UserRole, Vehicle } from '../types/fleet';
import {
  formatCurrency,
  formatDate,
  ROLE_CONFIGS,
  toYyyyMmDd,
} from '../utils/formatters';

interface FuelLogPageProps {
  role: UserRole;
  activeDriver: Driver | null;
  vehicles: Vehicle[];
  drivers: Driver[];
  fuelLogs: FuelLog[];
  onAddFuelLog: (entry: Omit<FuelLog, 'id'>) => void;
  onDeleteFuelLog: (id: string) => void;
}

export function FuelLogPage({
  role,
  activeDriver,
  vehicles,
  drivers,
  fuelLogs,
  onAddFuelLog,
  onDeleteFuelLog,
}: FuelLogPageProps) {
  const cfg = ROLE_CONFIGS[role];
  const canLogFuel = cfg.canLogFuel;
  const canDelete = role === 'Administrator' || role === 'Fleet Manager';

  const [vehicleFilter, setVehicleFilter] = useState<string>('all');
  const [hoveredBarDate, setHoveredBarDate] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);

  const [vehicleId, setVehicleId] = useState(
    activeDriver?.assignedVehicleId ?? vehicles[0]?.id ?? ''
  );
  const [driverId, setDriverId] = useState(
    activeDriver?.id ?? drivers[0]?.id ?? ''
  );
  const [gallons, setGallons] = useState(35);
  const [cost, setCost] = useState(168.0);
  const [date, setDate] = useState(toYyyyMmDd(new Date()));
  const [station, setStation] = useState('');

  const scopedLogs = useMemo(() => {
    const base =
      role === 'Driver' && activeDriver
        ? fuelLogs.filter((f) => f.driverId === activeDriver.id)
        : fuelLogs;

    return base
      .filter((f) => vehicleFilter === 'all' || f.vehicleId === vehicleFilter)
      .sort((a, b) => b.date.localeCompare(a.date));
  }, [fuelLogs, role, activeDriver, vehicleFilter]);

  const dailySeries = useMemo(() => {
    const map = new Map<
      string,
      { date: string; cost: number; gallons: number; count: number }
    >();

    for (const log of scopedLogs) {
      const existing = map.get(log.date) ?? {
        date: log.date,
        cost: 0,
        gallons: 0,
        count: 0,
      };
      existing.cost += log.cost;
      existing.gallons += log.gallons;
      existing.count += 1;
      map.set(log.date, existing);
    }

    return Array.from(map.values()).sort((a, b) =>
      a.date.localeCompare(b.date)
    );
  }, [scopedLogs]);

  const totalCost = scopedLogs.reduce((acc, l) => acc + l.cost, 0);
  const totalGallons = scopedLogs.reduce((acc, l) => acc + l.gallons, 0);
  const avgPricePerGal = totalGallons > 0 ? totalCost / totalGallons : 0;

  const maxDailyCost = Math.max(100, ...dailySeries.map((d) => d.cost));

  const openModal = () => {
    setVehicleId(activeDriver?.assignedVehicleId ?? vehicles[0]?.id ?? '');
    setDriverId(activeDriver?.id ?? drivers[0]?.id ?? '');
    setGallons(35);
    setCost(168.0);
    setDate(toYyyyMmDd(new Date()));
    setStation('');
    setModalOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!vehicleId || !driverId) return;
    onAddFuelLog({
      vehicleId,
      driverId,
      gallons: Number(gallons) || 0,
      cost: Number(cost) || 0,
      date,
      station: station.trim() || undefined,
    });
    setModalOpen(false);
  };

  const hoveredPoint = dailySeries.find((d) => d.date === hoveredBarDate);

  return (
    <div className="space-y-5">
      {/* Toolbar */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3 flex-wrap">
          <select
            value={vehicleFilter}
            onChange={(e) => setVehicleFilter(e.target.value)}
            aria-label="Filter fuel logs by vehicle"
            className="min-h-[40px] px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-sm bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600"
          >
            <option value="all">All Vehicles</option>
            {vehicles.map((v) => (
              <option key={v.id} value={v.id}>
                {v.registrationNumber} — {v.make} {v.model}
              </option>
            ))}
          </select>

          <div className="text-xs text-slate-600 dark:text-slate-400 font-mono tabular-nums flex items-center gap-3">
            <span>
              Total:{' '}
              <strong className="text-slate-900 dark:text-slate-100">
                {formatCurrency(totalCost)}
              </strong>
            </span>
            <span className="text-slate-300 dark:text-slate-700">·</span>
            <span>{totalGallons.toFixed(1)} gal</span>
            <span className="text-slate-300 dark:text-slate-700">·</span>
            <span>Avg {formatCurrency(avgPricePerGal)}/gal</span>
          </div>
        </div>

        {canLogFuel && (
          <button
            type="button"
            onClick={openModal}
            className="min-h-[40px] inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg bg-blue-700 hover:bg-blue-800 dark:bg-blue-600 dark:hover:bg-blue-500 text-white text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Log Fuel Purchase</span>
          </button>
        )}
      </div>

      {/* Fuel Cost Over Time Chart */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
          <div>
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              Fuel Cost Over Time
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Daily fuel expenditure across selected fleet vehicles
            </p>
          </div>
          {hoveredPoint ? (
            <div className="text-xs font-mono tabular-nums bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 px-3 py-1.5 rounded-lg">
              {formatDate(hoveredPoint.date)} · {formatCurrency(hoveredPoint.cost)}{' '}
              ({hoveredPoint.gallons.toFixed(1)} gal)
            </div>
          ) : (
            <div className="text-xs text-slate-400 dark:text-slate-500">
              Hover a bar to inspect daily spend
            </div>
          )}
        </div>

        {dailySeries.length === 0 ? (
          <div className="h-44 flex items-center justify-center text-sm text-slate-500 dark:text-slate-400 border border-dashed border-slate-200 dark:border-slate-700 rounded-lg">
            No fuel entries recorded for this filter.
          </div>
        ) : (
          <div className="w-full overflow-x-auto">
            <div className="min-w-[460px]">
              <svg
                viewBox="0 0 720 210"
                className="w-full h-52 select-none"
                role="img"
                aria-label="Bar chart of fuel cost over time"
              >
                {[0, 0.25, 0.5, 0.75, 1].map((ratio) => {
                  const y = 170 - ratio * 140;
                  const val = Math.round(maxDailyCost * ratio);
                  return (
                    <g key={ratio}>
                      <line
                        x1="56"
                        y1={y}
                        x2="700"
                        y2={y}
                        className="stroke-slate-200 dark:stroke-slate-800"
                        strokeDasharray={ratio === 0 ? undefined : '3 3'}
                      />
                      <text
                        x="48"
                        y={y + 4}
                        textAnchor="end"
                        fontSize="10"
                        className="fill-slate-500 dark:fill-slate-400"
                        fontFamily="JetBrains Mono, monospace"
                      >
                        ${val}
                      </text>
                    </g>
                  );
                })}

                {dailySeries.map((pt, idx) => {
                  const slotWidth = 630 / Math.max(1, dailySeries.length);
                  const barWidth = Math.min(44, Math.max(14, slotWidth * 0.56));
                  const x = 64 + idx * slotWidth + (slotWidth - barWidth) / 2;
                  const barHeight = Math.max(
                    4,
                    (pt.cost / maxDailyCost) * 140
                  );
                  const y = 170 - barHeight;
                  const isHovered = hoveredBarDate === pt.date;

                  const shortLabel = new Date(
                    `${pt.date}T12:00:00`
                  ).toLocaleDateString('en-US', {
                    month: 'short',
                    day: 'numeric',
                  });

                  return (
                    <g
                      key={pt.date}
                      onMouseEnter={() => setHoveredBarDate(pt.date)}
                      onMouseLeave={() => setHoveredBarDate(null)}
                      className="cursor-pointer"
                    >
                      <rect
                        x={x}
                        y={y}
                        width={barWidth}
                        height={barHeight}
                        rx="4"
                        fill={isHovered ? '#2563eb' : '#3b82f6'}
                      />
                      <text
                        x={x + barWidth / 2}
                        y="190"
                        textAnchor="middle"
                        fontSize="10"
                        className="fill-slate-500 dark:fill-slate-400"
                        fontFamily="DM Sans, sans-serif"
                      >
                        {shortLabel}
                      </text>
                    </g>
                  );
                })}
              </svg>
            </div>
          </div>
        )}
      </section>

      {/* Fuel Purchase Table */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
        {scopedLogs.length === 0 ? (
          <div className="p-10 text-center">
            <Fuel className="w-8 h-8 text-slate-300 dark:text-slate-700 mx-auto mb-2" />
            <p className="text-sm font-medium text-slate-800 dark:text-slate-200">
              No fuel purchases logged yet
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              Log a fuel receipt to begin tracking vehicle fuel expenses.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/60 text-xs font-semibold text-slate-600 dark:text-slate-300">
                  <th className="py-3 px-4 whitespace-nowrap">Date</th>
                  <th className="py-3 px-4 whitespace-nowrap">Vehicle</th>
                  <th className="py-3 px-4 whitespace-nowrap">Driver</th>
                  <th className="py-3 px-4 whitespace-nowrap">Station / Note</th>
                  <th className="py-3 px-4 whitespace-nowrap text-right">
                    Amount
                  </th>
                  <th className="py-3 px-4 whitespace-nowrap text-right">
                    Cost
                  </th>
                  {canDelete && (
                    <th className="py-3 px-4 whitespace-nowrap text-right">
                      Remove
                    </th>
                  )}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-sm">
                {scopedLogs.map((log) => {
                  const veh = vehicles.find((v) => v.id === log.vehicleId);
                  const drv = drivers.find((d) => d.id === log.driverId);

                  return (
                    <tr
                      key={log.id}
                      className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition-colors"
                    >
                      <td className="py-3.5 px-4 font-mono text-xs text-slate-700 dark:text-slate-300 tabular-nums whitespace-nowrap">
                        {formatDate(log.date)}
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <span className="font-mono text-xs font-semibold text-slate-900 dark:text-slate-100">
                          {veh?.registrationNumber ?? '—'}
                        </span>
                        <span className="text-xs text-slate-500 dark:text-slate-400 ml-2">
                          {veh?.make}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-slate-800 dark:text-slate-200 whitespace-nowrap">
                        {drv?.name ?? '—'}
                      </td>
                      <td className="py-3.5 px-4 text-xs text-slate-600 dark:text-slate-400 whitespace-nowrap">
                        {log.station ?? 'Commercial Pump'}
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono text-xs text-slate-700 dark:text-slate-300 tabular-nums whitespace-nowrap">
                        {log.gallons.toFixed(1)} gal
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono text-xs font-semibold text-slate-900 dark:text-slate-100 tabular-nums whitespace-nowrap">
                        {formatCurrency(log.cost)}
                      </td>
                      {canDelete && (
                        <td className="py-3.5 px-4 text-right whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => onDeleteFuelLog(log.id)}
                            aria-label="Delete fuel entry"
                            className="p-1.5 rounded-lg text-slate-400 dark:text-slate-500 hover:text-red-700 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/60 cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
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

      {/* Log Fuel Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-xs">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl w-full max-w-md shadow-xl overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
                Record Fuel Purchase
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
                  className="w-full min-h-[42px] px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600"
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
                  Driver
                </label>
                <select
                  value={driverId}
                  onChange={(e) => setDriverId(e.target.value)}
                  disabled={role === 'Driver' && !!activeDriver}
                  className="w-full min-h-[42px] px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 text-sm disabled:bg-slate-100 dark:disabled:bg-slate-800/60 focus:outline-none focus:ring-2 focus:ring-blue-600"
                >
                  {drivers.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Amount (gallons)
                  </label>
                  <input
                    required
                    type="number"
                    min={0.1}
                    step="0.1"
                    value={gallons}
                    onChange={(e) => setGallons(Number(e.target.value))}
                    className="w-full min-h-[42px] px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Total Cost ($)
                  </label>
                  <input
                    required
                    type="number"
                    min={0.01}
                    step="0.01"
                    value={cost}
                    onChange={(e) => setCost(Number(e.target.value))}
                    className="w-full min-h-[42px] px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Purchase Date
                  </label>
                  <input
                    required
                    type="date"
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                    className="w-full min-h-[42px] px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Fuel Station
                  </label>
                  <input
                    type="text"
                    value={station}
                    onChange={(e) => setStation(e.target.value)}
                    placeholder="Chevron · Oakland"
                    className="w-full min-h-[42px] px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                </div>
              </div>

              <div className="pt-2 flex items-center justify-end gap-2 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="min-h-[42px] px-4 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-sm font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="min-h-[42px] px-4 py-2 rounded-lg bg-blue-700 hover:bg-blue-800 dark:bg-blue-600 dark:hover:bg-blue-500 text-white text-sm font-semibold cursor-pointer"
                >
                  Save Entry
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
