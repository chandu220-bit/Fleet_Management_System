export type UserRole =
  | 'Administrator'
  | 'Fleet Manager'
  | 'Dispatcher'
  | 'Driver'
  | 'Maintenance Staff'
  | 'Accountant';

export type PageId =
  | 'dashboard'
  | 'live-map'
  | 'vehicles'
  | 'drivers'
  | 'trips'
  | 'maintenance'
  | 'fuel-log'
  | 'billing';

export type VehicleType =
  | 'Box Truck'
  | 'Semi-Truck'
  | 'Cargo Van'
  | 'Refrigerated Van'
  | 'Utility Pickup';

export type VehicleStatus =
  | 'Active'
  | 'On Trip'
  | 'In Maintenance'
  | 'Out of Service';

export interface Vehicle {
  id: string;
  registrationNumber: string;
  make: string;
  model: string;
  year: number;
  type: VehicleType;
  status: VehicleStatus;
  insuranceExpiry: string; // YYYY-MM-DD
  homeHub: string;
  odometerMiles: number;
}

export type DriverStatus = 'Available' | 'On Trip' | 'Off Duty';

export interface Driver {
  id: string;
  name: string;
  licenseNumber: string;
  phone: string;
  status: DriverStatus;
  assignedVehicleId: string | null;
}

export type TripStatus = 'scheduled' | 'ongoing' | 'completed' | 'cancelled';

export interface MapPoint {
  x: number; // 0..1000 SVG canvas
  y: number; // 0..600 SVG canvas
}

export interface RouteHub {
  id: string;
  name: string;
  code: string;
  x: number;
  y: number;
  lat: number;
  lng: number;
}

export interface Trip {
  id: string;
  referenceCode: string;
  driverId: string;
  vehicleId: string;
  startLocation: string;
  endLocation: string;
  startTime: string; // ISO datetime-local or ISO string
  endTime: string;
  status: TripStatus;
  progress: number; // 0 to 1 for live GPS route simulation
  speedMph: number;
  tollCost: number;
  cargoNote?: string;
}

export interface MaintenanceRecord {
  id: string;
  vehicleId: string;
  serviceType: string;
  date: string; // YYYY-MM-DD
  cost: number;
  nextDueDate: string; // YYYY-MM-DD
  notes?: string;
  completed: boolean;
}

export interface FuelLog {
  id: string;
  vehicleId: string;
  driverId: string;
  gallons: number;
  cost: number;
  date: string; // YYYY-MM-DD
  station?: string;
  odometerMiles?: number;
}

export type IssueSeverity = 'Low' | 'Medium' | 'Critical';

export interface VehicleIssue {
  id: string;
  vehicleId: string;
  driverId: string;
  tripId?: string;
  category: string;
  severity: IssueSeverity;
  description: string;
  reportedAt: string;
  resolved: boolean;
}

export type PaymentStatus = 'paid' | 'unpaid';

export interface VehicleBillingRecord {
  vehicleId: string;
  paymentStatus: PaymentStatus;
  paidAt?: string;
  invoiceNumber: string;
  tollAdjustment: number;
}
