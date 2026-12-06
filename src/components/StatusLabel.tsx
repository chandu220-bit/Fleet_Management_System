import React from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Navigation,
  Wrench,
  XCircle,
} from 'lucide-react';
import {
  DriverStatus,
  PaymentStatus,
  TripStatus,
  VehicleStatus,
} from '../types/fleet';

export function VehicleStatusLabel({ status }: { status: VehicleStatus }) {
  switch (status) {
    case 'Active':
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700 dark:text-emerald-400 whitespace-nowrap">
          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
          Active
        </span>
      );
    case 'On Trip':
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-blue-700 dark:text-blue-400 whitespace-nowrap">
          <Navigation className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400 shrink-0" />
          On Trip
        </span>
      );
    case 'In Maintenance':
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-amber-700 dark:text-amber-400 whitespace-nowrap">
          <Wrench className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 shrink-0" />
          In Maintenance
        </span>
      );
    case 'Out of Service':
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-red-700 dark:text-red-400 whitespace-nowrap">
          <XCircle className="w-3.5 h-3.5 text-red-600 dark:text-red-400 shrink-0" />
          Out of Service
        </span>
      );
  }
}

export function DriverStatusLabel({ status }: { status: DriverStatus }) {
  switch (status) {
    case 'Available':
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700 dark:text-emerald-400 whitespace-nowrap">
          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
          Available
        </span>
      );
    case 'On Trip':
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-blue-700 dark:text-blue-400 whitespace-nowrap">
          <Navigation className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400 shrink-0" />
          On Trip
        </span>
      );
    case 'Off Duty':
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 dark:text-slate-400 whitespace-nowrap">
          <Clock className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400 shrink-0" />
          Off Duty
        </span>
      );
  }
}

export function TripStatusLabel({ status }: { status: TripStatus }) {
  switch (status) {
    case 'ongoing':
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-700 dark:text-blue-400 whitespace-nowrap">
          <Navigation className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400 shrink-0" />
          Ongoing
        </span>
      );
    case 'scheduled':
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-amber-700 dark:text-amber-400 whitespace-nowrap">
          <Clock className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 shrink-0" />
          Scheduled
        </span>
      );
    case 'completed':
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700 dark:text-emerald-400 whitespace-nowrap">
          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
          Completed
        </span>
      );
    case 'cancelled':
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-red-700 dark:text-red-400 whitespace-nowrap">
          <XCircle className="w-3.5 h-3.5 text-red-600 dark:text-red-400 shrink-0" />
          Cancelled
        </span>
      );
  }
}

export function MaintenanceAlertBadge({
  status,
  days,
}: {
  status: 'overdue' | 'due-soon' | 'ok';
  days: number;
}) {
  if (status === 'overdue') {
    return (
      <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-red-50 dark:bg-red-950/60 border border-red-200 dark:border-red-800/80 text-xs font-semibold text-red-700 dark:text-red-300 whitespace-nowrap">
        <AlertTriangle className="w-3.5 h-3.5 text-red-600 dark:text-red-400 shrink-0" />
        Overdue ({Math.abs(days)}d)
      </span>
    );
  }
  if (status === 'due-soon') {
    return (
      <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-amber-50 dark:bg-amber-950/60 border border-amber-200 dark:border-amber-800/80 text-xs font-semibold text-amber-800 dark:text-amber-300 whitespace-nowrap">
        <AlertTriangle className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 shrink-0" />
        Due in {days === 0 ? 'today' : `${days}d`}
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 dark:text-slate-400 whitespace-nowrap">
      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
      On Schedule
    </span>
  );
}

export function PaymentStatusBadge({ status }: { status: PaymentStatus }) {
  if (status === 'paid') {
    return (
      <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800/80 text-xs font-semibold text-emerald-700 dark:text-emerald-300 whitespace-nowrap">
        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
        Paid
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-amber-50 dark:bg-amber-950/60 border border-amber-200 dark:border-amber-800/80 text-xs font-semibold text-amber-800 dark:text-amber-300 whitespace-nowrap">
      <Clock className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 shrink-0" />
      Unpaid
    </span>
  );
}
