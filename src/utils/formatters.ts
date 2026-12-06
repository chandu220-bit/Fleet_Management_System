import { PageId, RouteHub, UserRole } from '../types/fleet';

export function formatCurrency(amount: number): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount);
}

export function formatNumber(value: number): string {
  return new Intl.NumberFormat('en-US').format(value);
}

export function formatDate(dateStr: string): string {
  if (!dateStr) return '—';
  const parsed = new Date(dateStr.includes('T') ? dateStr : `${dateStr}T12:00:00`);
  if (Number.isNaN(parsed.getTime())) return dateStr;
  return parsed.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function formatDateTime(dateStr: string): string {
  if (!dateStr) return '—';
  const parsed = new Date(dateStr);
  if (Number.isNaN(parsed.getTime())) return dateStr;
  return parsed.toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

export function getDaysUntil(dateStr: string): number {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const target = new Date(`${dateStr.slice(0, 10)}T00:00:00`);
  const diffMs = target.getTime() - today.getTime();
  return Math.round(diffMs / (1000 * 60 * 60 * 24));
}

export function isDueSoonOrOverdue(dateStr: string, windowDays = 14): {
  status: 'overdue' | 'due-soon' | 'ok';
  days: number;
} {
  const days = getDaysUntil(dateStr);
  if (days < 0) return { status: 'overdue', days };
  if (days <= windowDays) return { status: 'due-soon', days };
  return { status: 'ok', days };
}

export function isInCurrentMonth(dateStr: string): boolean {
  if (!dateStr) return false;
  const now = new Date();
  const d = new Date(dateStr.includes('T') ? dateStr : `${dateStr}T12:00:00`);
  return d.getFullYear() === now.getFullYear() && d.getMonth() === now.getMonth();
}

export function toYyyyMmDd(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function toIsoLocalMinute(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  const hh = String(date.getHours()).padStart(2, '0');
  const mm = String(date.getMinutes()).padStart(2, '0');
  return `${y}-${m}-${d}T${hh}:${mm}`;
}

export interface RolePermissionConfig {
  label: string;
  description: string;
  allowedPages: PageId[];
  defaultPage: PageId;
  canManageVehicles: boolean;
  canManageDrivers: boolean;
  canDispatchTrips: boolean;
  canDriveTrips: boolean;
  canManageMaintenance: boolean;
  canLogFuel: boolean;
  canManageBilling: boolean;
}

export const ROLE_CONFIGS: Record<UserRole, RolePermissionConfig> = {
  Administrator: {
    label: 'Administrator',
    description: 'Full fleet oversight, user roles, operations, maintenance, fuel, and billing.',
    allowedPages: [
      'dashboard',
      'live-map',
      'vehicles',
      'drivers',
      'trips',
      'maintenance',
      'fuel-log',
      'billing',
    ],
    defaultPage: 'dashboard',
    canManageVehicles: true,
    canManageDrivers: true,
    canDispatchTrips: true,
    canDriveTrips: false,
    canManageMaintenance: true,
    canLogFuel: true,
    canManageBilling: true,
  },
  'Fleet Manager': {
    label: 'Fleet Manager',
    description: 'Manage fleet vehicles, driver rosters, active trips, maintenance, and fuel logs.',
    allowedPages: [
      'dashboard',
      'live-map',
      'vehicles',
      'drivers',
      'trips',
      'maintenance',
      'fuel-log',
    ],
    defaultPage: 'dashboard',
    canManageVehicles: true,
    canManageDrivers: true,
    canDispatchTrips: true,
    canDriveTrips: false,
    canManageMaintenance: true,
    canLogFuel: true,
    canManageBilling: false,
  },
  Dispatcher: {
    label: 'Dispatcher',
    description: 'Assign trips to drivers and vehicles, monitor live GPS routes, and track schedules.',
    allowedPages: ['dashboard', 'live-map', 'trips', 'vehicles', 'drivers'],
    defaultPage: 'trips',
    canManageVehicles: false,
    canManageDrivers: false,
    canDispatchTrips: true,
    canDriveTrips: false,
    canManageMaintenance: false,
    canLogFuel: false,
    canManageBilling: false,
  },
  Driver: {
    label: 'Driver',
    description: 'Field tablet view for assigned trips, starting/ending routes, fuel receipts, and vehicle issues.',
    allowedPages: ['dashboard', 'trips', 'live-map', 'fuel-log'],
    defaultPage: 'trips',
    canManageVehicles: false,
    canManageDrivers: false,
    canDispatchTrips: false,
    canDriveTrips: true,
    canManageMaintenance: false,
    canLogFuel: true,
    canManageBilling: false,
  },
  'Maintenance Staff': {
    label: 'Maintenance Staff',
    description: 'Track service schedules, upcoming due alerts, repair costs, and driver issue reports.',
    allowedPages: ['dashboard', 'maintenance', 'vehicles', 'live-map'],
    defaultPage: 'maintenance',
    canManageVehicles: false,
    canManageDrivers: false,
    canDispatchTrips: false,
    canDriveTrips: false,
    canManageMaintenance: true,
    canLogFuel: false,
    canManageBilling: false,
  },
  Accountant: {
    label: 'Accountant',
    description: 'Audit per-vehicle expense bills (fuel, maintenance, tolls) and manage payment status.',
    allowedPages: ['dashboard', 'billing', 'fuel-log', 'maintenance'],
    defaultPage: 'billing',
    canManageVehicles: false,
    canManageDrivers: false,
    canDispatchTrips: false,
    canDriveTrips: false,
    canManageMaintenance: false,
    canLogFuel: false,
    canManageBilling: true,
  },
};

// Interpolates a point along a polyline given normalized t in [0, 1]
export function interpolateAlongWaypoints(
  points: { x: number; y: number; lat: number; lng: number }[],
  t: number
): { x: number; y: number; lat: number; lng: number; angleDeg: number } {
  if (points.length === 0) {
    return { x: 500, y: 300, lat: 37.7749, lng: -122.4194, angleDeg: 0 };
  }
  if (points.length === 1) {
    return { ...points[0], angleDeg: 0 };
  }

  const clampedT = Math.max(0, Math.min(1, t));
  const segLengths: number[] = [];
  let totalLength = 0;

  for (let i = 0; i < points.length - 1; i++) {
    const dx = points[i + 1].x - points[i].x;
    const dy = points[i + 1].y - points[i].y;
    const len = Math.hypot(dx, dy);
    segLengths.push(len);
    totalLength += len;
  }

  if (totalLength === 0) {
    return { ...points[0], angleDeg: 0 };
  }

  let targetDist = clampedT * totalLength;
  for (let i = 0; i < segLengths.length; i++) {
    const segLen = segLengths[i];
    if (targetDist <= segLen || i === segLengths.length - 1) {
      const localT = segLen === 0 ? 0 : Math.min(1, Math.max(0, targetDist / segLen));
      const p0 = points[i];
      const p1 = points[i + 1];
      const angleDeg = (Math.atan2(p1.y - p0.y, p1.x - p0.x) * 180) / Math.PI;
      return {
        x: p0.x + (p1.x - p0.x) * localT,
        y: p0.y + (p1.y - p0.y) * localT,
        lat: p0.lat + (p1.lat - p0.lat) * localT,
        lng: p0.lng + (p1.lng - p0.lng) * localT,
        angleDeg,
      };
    }
    targetDist -= segLen;
  }

  const last = points[points.length - 1];
  return { ...last, angleDeg: 0 };
}

export function buildRouteWaypoints(
  startLocation: string,
  endLocation: string,
  hubs: RouteHub[]
): { x: number; y: number; lat: number; lng: number }[] {
  const startHub =
    hubs.find((h) => h.name === startLocation) ?? hubs[0];
  const endHub =
    hubs.find((h) => h.name === endLocation) ?? hubs[hubs.length - 1];

  if (startHub.id === endHub.id) {
    return [
      { x: startHub.x, y: startHub.y, lat: startHub.lat, lng: startHub.lng },
    ];
  }

  // Create realistic gentle highway curve waypoints between start and end
  const midX = (startHub.x + endHub.x) / 2;
  const midY = (startHub.y + endHub.y) / 2;
  const dx = endHub.x - startHub.x;
  const dy = endHub.y - startHub.y;
  // Deterministic slight highway bend perpendicular to vector
  const bend = ((startHub.x + endHub.y) % 2 === 0 ? 1 : -1) * 0.14;

  const wp1 = {
    x: startHub.x + dx * 0.33 - dy * bend,
    y: startHub.y + dy * 0.33 + dx * bend,
    lat: startHub.lat + (endHub.lat - startHub.lat) * 0.33,
    lng: startHub.lng + (endHub.lng - startHub.lng) * 0.33,
  };
  const wp2 = {
    x: midX - dy * (bend * 0.8),
    y: midY + dx * (bend * 0.8),
    lat: (startHub.lat + endHub.lat) / 2,
    lng: (startHub.lng + endHub.lng) / 2,
  };
  const wp3 = {
    x: startHub.x + dx * 0.68 - dy * (bend * 0.4),
    y: startHub.y + dy * 0.68 + dx * (bend * 0.4),
    lat: startHub.lat + (endHub.lat - startHub.lat) * 0.68,
    lng: startHub.lng + (endHub.lng - startHub.lng) * 0.68,
  };

  return [
    { x: startHub.x, y: startHub.y, lat: startHub.lat, lng: startHub.lng },
    wp1,
    wp2,
    wp3,
    { x: endHub.x, y: endHub.y, lat: endHub.lat, lng: endHub.lng },
  ];
}

export function downloadCsv(filename: string, rows: string[][]): void {
  const csvContent = rows
    .map((row) =>
      row
        .map((cell) => {
          const escaped = String(cell ?? '').replace(/"/g, '""');
          return `"${escaped}"`;
        })
        .join(',')
    )
    .join('\n');

  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
