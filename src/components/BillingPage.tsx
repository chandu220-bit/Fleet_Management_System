import React, { useMemo, useState } from 'react';
import {
  ChevronDown,
  ChevronRight,
  Download,
  Receipt,
} from 'lucide-react';
import {
  FuelLog,
  MaintenanceRecord,
  PaymentStatus,
  Trip,
  UserRole,
  Vehicle,
  VehicleBillingRecord,
} from '../types/fleet';
import {
  downloadCsv,
  formatCurrency,
  formatDate,
  ROLE_CONFIGS,
} from '../utils/formatters';
import { PaymentStatusBadge } from './StatusLabel';

interface BillingPageProps {
  role: UserRole;
  vehicles: Vehicle[];
  fuelLogs: FuelLog[];
  maintenance: MaintenanceRecord[];
  trips: Trip[];
  billingRecords: VehicleBillingRecord[];
  onTogglePaymentStatus: (vehicleId: string) => void;
  onUpdateTollAdjustment: (vehicleId: string, adjustment: number) => void;
}

export function BillingPage({
  role,
  vehicles,
  fuelLogs,
  maintenance,
  trips,
  billingRecords,
  onTogglePaymentStatus,
  onUpdateTollAdjustment,
}: BillingPageProps) {
  const canManage = ROLE_CONFIGS[role].canManageBilling;
  const [statusFilter, setStatusFilter] = useState<'all' | PaymentStatus>('all');
  const [expandedVehicleId, setExpandedVehicleId] = useState<string | null>(
    null
  );

  const computedBills = useMemo(() => {
    return vehicles.map((vehicle) => {
      const record = billingRecords.find((b) => b.vehicleId === vehicle.id) ?? {
        vehicleId: vehicle.id,
        paymentStatus: 'unpaid' as PaymentStatus,
        invoiceNumber: `INV-2026-${vehicle.id.replace('veh-', '10')}`,
        tollAdjustment: 0,
      };

      const vehicleFuel = fuelLogs.filter((f) => f.vehicleId === vehicle.id);
      const vehicleMaint = maintenance.filter(
        (m) => m.vehicleId === vehicle.id
      );
      const vehicleTrips = trips.filter(
        (t) => t.vehicleId === vehicle.id && t.status !== 'cancelled'
      );

      const fuelCost = vehicleFuel.reduce((sum, f) => sum + f.cost, 0);
      const maintenanceCost = vehicleMaint.reduce((sum, m) => sum + m.cost, 0);
      const tripTolls = vehicleTrips.reduce((sum, t) => sum + t.tollCost, 0);
      const tollCost = tripTolls + (record.tollAdjustment || 0);
      const totalCost = fuelCost + maintenanceCost + tollCost;

      return {
        vehicle,
        record,
        fuelCost,
        maintenanceCost,
        tripTolls,
        tollCost,
        totalCost,
        vehicleFuel,
        vehicleMaint,
        vehicleTrips,
      };
    });
  }, [vehicles, fuelLogs, maintenance, trips, billingRecords]);

  const filteredBills = useMemo(() => {
    if (statusFilter === 'all') return computedBills;
    return computedBills.filter(
      (b) => b.record.paymentStatus === statusFilter
    );
  }, [computedBills, statusFilter]);

  const totalBilled = computedBills.reduce((s, b) => s + b.totalCost, 0);
  const totalPaid = computedBills
    .filter((b) => b.record.paymentStatus === 'paid')
    .reduce((s, b) => s + b.totalCost, 0);
  const totalUnpaid = totalBilled - totalPaid;

  const handleExportCsv = () => {
    const header = [
      'Invoice',
      'Vehicle Registration',
      'Make & Model',
      'Fuel Cost',
      'Maintenance Cost',
      'Toll Cost',
      'Total Expense',
      'Payment Status',
    ];
    const rows = filteredBills.map((b) => [
      b.record.invoiceNumber,
      b.vehicle.registrationNumber,
      `${b.vehicle.make} ${b.vehicle.model}`,
      b.fuelCost.toFixed(2),
      b.maintenanceCost.toFixed(2),
      b.tollCost.toFixed(2),
      b.totalCost.toFixed(2),
      b.record.paymentStatus.toUpperCase(),
    ]);
    downloadCsv('northstar-fleet-vehicle-billing.csv', [header, ...rows]);
  };

  return (
    <div className="space-y-5">
      {/* Financial Summary Strip */}
      <section className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Total Fleet Expense Billed
          </div>
          <div className="mt-2 text-2xl font-bold text-slate-900 dark:text-slate-100 font-mono tabular-nums">
            {formatCurrency(totalBilled)}
          </div>
          <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Across {computedBills.length} vehicles (Fuel + Maint + Tolls)
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Settled / Paid Invoices
          </div>
          <div className="mt-2 text-2xl font-bold text-emerald-700 dark:text-emerald-400 font-mono tabular-nums">
            {formatCurrency(totalPaid)}
          </div>
          <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            {
              computedBills.filter((b) => b.record.paymentStatus === 'paid')
                .length
            }{' '}
            vehicles paid
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Outstanding Unpaid Balance
          </div>
          <div className="mt-2 text-2xl font-bold text-amber-700 dark:text-amber-400 font-mono tabular-nums">
            {formatCurrency(totalUnpaid)}
          </div>
          <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            {
              computedBills.filter((b) => b.record.paymentStatus === 'unpaid')
                .length
            }{' '}
            vehicles pending payment
          </div>
        </div>
      </section>

      {/* Filter & Export Bar */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg w-fit">
          {(['all', 'unpaid', 'paid'] as const).map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`px-3 py-1.5 rounded-md text-xs font-semibold capitalize transition-colors whitespace-nowrap cursor-pointer ${
                statusFilter === st
                  ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-slate-100 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
              }`}
            >
              {st === 'all' ? 'All Vehicles' : st}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={handleExportCsv}
          className="min-h-[40px] inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-800 dark:text-slate-200 text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer"
        >
          <Download className="w-4 h-4 text-slate-600 dark:text-slate-400" />
          <span>Export Billing CSV</span>
        </button>
      </div>

      {/* Per-Vehicle Auto-Calculated Bills Table */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
        {filteredBills.length === 0 ? (
          <div className="p-10 text-center">
            <Receipt className="w-8 h-8 text-slate-300 dark:text-slate-700 mx-auto mb-2" />
            <p className="text-sm font-medium text-slate-800 dark:text-slate-200">
              No vehicle bills match this status
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/60 text-xs font-semibold text-slate-600 dark:text-slate-300">
                  <th className="py-3 px-4 w-8" />
                  <th className="py-3 px-4 whitespace-nowrap">Invoice / Vehicle</th>
                  <th className="py-3 px-4 whitespace-nowrap text-right">
                    Fuel Cost
                  </th>
                  <th className="py-3 px-4 whitespace-nowrap text-right">
                    Maintenance
                  </th>
                  <th className="py-3 px-4 whitespace-nowrap text-right">
                    Toll Cost
                  </th>
                  <th className="py-3 px-4 whitespace-nowrap text-right">
                    Total Bill
                  </th>
                  <th className="py-3 px-4 whitespace-nowrap">Status</th>
                  {canManage && (
                    <th className="py-3 px-4 whitespace-nowrap text-right">
                      Action
                    </th>
                  )}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-sm">
                {filteredBills.map((bill) => {
                  const isExpanded = expandedVehicleId === bill.vehicle.id;
                  const isPaid = bill.record.paymentStatus === 'paid';

                  return (
                    <React.Fragment key={bill.vehicle.id}>
                      <tr className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition-colors">
                        <td className="py-3.5 pl-4 pr-1">
                          <button
                            type="button"
                            onClick={() =>
                              setExpandedVehicleId(
                                isExpanded ? null : bill.vehicle.id
                              )
                            }
                            aria-label="Inspect itemized breakdown"
                            className="p-1 rounded text-slate-400 dark:text-slate-500 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                          >
                            {isExpanded ? (
                              <ChevronDown className="w-4 h-4" />
                            ) : (
                              <ChevronRight className="w-4 h-4" />
                            )}
                          </button>
                        </td>
                        <td className="py-3.5 px-4 whitespace-nowrap">
                          <div className="flex items-center gap-2">
                            <span className="font-mono text-xs font-semibold text-slate-900 dark:text-slate-100">
                              {bill.vehicle.registrationNumber}
                            </span>
                            <span className="text-slate-300 dark:text-slate-700">·</span>
                            <span className="font-mono text-xs text-slate-500 dark:text-slate-400">
                              {bill.record.invoiceNumber}
                            </span>
                          </div>
                          <div className="text-xs text-slate-500 dark:text-slate-400">
                            {bill.vehicle.make} {bill.vehicle.model} (
                            {bill.vehicle.type})
                          </div>
                        </td>
                        <td className="py-3.5 px-4 text-right font-mono text-xs text-slate-700 dark:text-slate-300 tabular-nums whitespace-nowrap">
                          {formatCurrency(bill.fuelCost)}
                        </td>
                        <td className="py-3.5 px-4 text-right font-mono text-xs text-slate-700 dark:text-slate-300 tabular-nums whitespace-nowrap">
                          {formatCurrency(bill.maintenanceCost)}
                        </td>
                        <td className="py-3.5 px-4 text-right font-mono text-xs text-slate-700 dark:text-slate-300 tabular-nums whitespace-nowrap">
                          {formatCurrency(bill.tollCost)}
                        </td>
                        <td className="py-3.5 px-4 text-right font-mono text-sm font-bold text-slate-900 dark:text-slate-100 tabular-nums whitespace-nowrap">
                          {formatCurrency(bill.totalCost)}
                        </td>
                        <td className="py-3.5 px-4 whitespace-nowrap">
                          <PaymentStatusBadge status={bill.record.paymentStatus} />
                        </td>
                        {canManage && (
                          <td className="py-3.5 px-4 text-right whitespace-nowrap">
                            <button
                              type="button"
                              onClick={() =>
                                onTogglePaymentStatus(bill.vehicle.id)
                              }
                              className={`min-h-[34px] px-3 py-1 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                                isPaid
                                  ? 'border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
                                  : 'bg-blue-700 hover:bg-blue-800 dark:bg-blue-600 dark:hover:bg-blue-500 text-white'
                              }`}
                            >
                              {isPaid ? 'Mark Unpaid' : 'Mark Paid'}
                            </button>
                          </td>
                        )}
                      </tr>

                      {/* Itemized Breakdown Row */}
                      {isExpanded && (
                        <tr className="bg-slate-50/80 dark:bg-slate-950/60">
                          <td colSpan={canManage ? 8 : 7} className="px-6 py-4">
                            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
                              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-3.5">
                                <div className="font-semibold text-slate-900 dark:text-slate-100 mb-2 flex justify-between">
                                  <span>
                                    Fuel Logs ({bill.vehicleFuel.length})
                                  </span>
                                  <span className="font-mono tabular-nums">
                                    {formatCurrency(bill.fuelCost)}
                                  </span>
                                </div>
                                {bill.vehicleFuel.length === 0 ? (
                                  <p className="text-slate-400 dark:text-slate-500">
                                    No fuel logs
                                  </p>
                                ) : (
                                  <ul className="space-y-1.5 text-slate-600 dark:text-slate-400">
                                    {bill.vehicleFuel.map((f) => (
                                      <li
                                        key={f.id}
                                        className="flex justify-between gap-2"
                                      >
                                        <span className="truncate">
                                          {formatDate(f.date)} · {f.gallons} gal
                                        </span>
                                        <span className="font-mono tabular-nums text-slate-800 dark:text-slate-200">
                                          {formatCurrency(f.cost)}
                                        </span>
                                      </li>
                                    ))}
                                  </ul>
                                )}
                              </div>

                              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-3.5">
                                <div className="font-semibold text-slate-900 dark:text-slate-100 mb-2 flex justify-between">
                                  <span>
                                    Maintenance ({bill.vehicleMaint.length})
                                  </span>
                                  <span className="font-mono tabular-nums">
                                    {formatCurrency(bill.maintenanceCost)}
                                  </span>
                                </div>
                                {bill.vehicleMaint.length === 0 ? (
                                  <p className="text-slate-400 dark:text-slate-500">
                                    No service records
                                  </p>
                                ) : (
                                  <ul className="space-y-1.5 text-slate-600 dark:text-slate-400">
                                    {bill.vehicleMaint.map((m) => (
                                      <li
                                        key={m.id}
                                        className="flex justify-between gap-2"
                                      >
                                        <span className="truncate">
                                          {m.serviceType}
                                        </span>
                                        <span className="font-mono tabular-nums text-slate-800 dark:text-slate-200">
                                          {formatCurrency(m.cost)}
                                        </span>
                                      </li>
                                    ))}
                                  </ul>
                                )}
                              </div>

                              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-3.5 space-y-2">
                                <div className="font-semibold text-slate-900 dark:text-slate-100 flex justify-between">
                                  <span>
                                    Trip Tolls ({bill.vehicleTrips.length})
                                  </span>
                                  <span className="font-mono tabular-nums">
                                    {formatCurrency(bill.tollCost)}
                                  </span>
                                </div>
                                {bill.vehicleTrips.length === 0 ? (
                                  <p className="text-slate-400 dark:text-slate-500">
                                    No trip tolls recorded
                                  </p>
                                ) : (
                                  <ul className="space-y-1 text-slate-600 dark:text-slate-400">
                                    {bill.vehicleTrips.map((t) => (
                                      <li
                                        key={t.id}
                                        className="flex justify-between gap-2"
                                      >
                                        <span className="truncate font-mono">
                                          {t.referenceCode}
                                        </span>
                                        <span className="font-mono tabular-nums text-slate-800 dark:text-slate-200">
                                          {formatCurrency(t.tollCost)}
                                        </span>
                                      </li>
                                    ))}
                                  </ul>
                                )}

                                {canManage && (
                                  <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2">
                                    <label
                                      htmlFor={`toll-adj-${bill.vehicle.id}`}
                                      className="text-slate-600 dark:text-slate-400 font-medium"
                                    >
                                      Toll Adjustment ($)
                                    </label>
                                    <input
                                      id={`toll-adj-${bill.vehicle.id}`}
                                      type="number"
                                      step="0.5"
                                      value={bill.record.tollAdjustment}
                                      onChange={(e) =>
                                        onUpdateTollAdjustment(
                                          bill.vehicle.id,
                                          Number(e.target.value) || 0
                                        )
                                      }
                                      className="w-24 px-2 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 font-mono text-right text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600"
                                    />
                                  </div>
                                )}
                              </div>
                            </div>
                          </td>
                        </tr>
                      )}
                    </React.Fragment>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
