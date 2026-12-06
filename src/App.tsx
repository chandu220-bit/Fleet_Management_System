import React, { useEffect, useMemo, useState } from 'react';
import {
  INITIAL_BILLING,
  INITIAL_DRIVERS,
  INITIAL_FUEL_LOGS,
  INITIAL_ISSUES,
  INITIAL_MAINTENANCE,
  INITIAL_TRIPS,
  INITIAL_VEHICLES,
} from './data/seedData';
import {
  Driver,
  FuelLog,
  MaintenanceRecord,
  PageId,
  Trip,
  TripStatus,
  UserRole,
  Vehicle,
  VehicleBillingRecord,
  VehicleIssue,
} from './types/fleet';
import {
  isDueSoonOrOverdue,
  ROLE_CONFIGS,
  toYyyyMmDd,
} from './utils/formatters';
import { RoleLoginScreen } from './components/RoleLoginScreen';
import { Sidebar } from './components/Sidebar';
import { TopBar } from './components/TopBar';
import { DashboardHome } from './components/DashboardHome';
import { LiveMapView } from './components/LiveMapView';
import { VehiclesPage } from './components/VehiclesPage';
import { DriversPage } from './components/DriversPage';
import { TripsPage } from './components/TripsPage';
import { MaintenancePage } from './components/MaintenancePage';
import { FuelLogPage } from './components/FuelLogPage';
import { BillingPage } from './components/BillingPage';

const STORAGE_KEY = 'northstar_fleet_demo_v1';
const THEME_STORAGE_KEY = 'northstar_fleet_theme';

function loadInitialTheme(): 'light' | 'dark' {
  try {
    const saved = localStorage.getItem(THEME_STORAGE_KEY);
    if (saved === 'dark' || saved === 'light') return saved;
    if (
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-color-scheme: dark)').matches
    ) {
      return 'dark';
    }
  } catch {
    // Ignore storage errors
  }
  return 'light';
}

interface PersistedFleetState {
  vehicles: Vehicle[];
  drivers: Driver[];
  trips: Trip[];
  maintenance: MaintenanceRecord[];
  fuelLogs: FuelLog[];
  issues: VehicleIssue[];
  billingRecords: VehicleBillingRecord[];
}

function loadInitialState(): PersistedFleetState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<PersistedFleetState>;
      if (
        Array.isArray(parsed.vehicles) &&
        Array.isArray(parsed.drivers) &&
        Array.isArray(parsed.trips)
      ) {
        return {
          vehicles: parsed.vehicles,
          drivers: parsed.drivers,
          trips: parsed.trips,
          maintenance: parsed.maintenance ?? INITIAL_MAINTENANCE,
          fuelLogs: parsed.fuelLogs ?? INITIAL_FUEL_LOGS,
          issues: parsed.issues ?? INITIAL_ISSUES,
          billingRecords: parsed.billingRecords ?? INITIAL_BILLING,
        };
      }
    }
  } catch {
    // Fallback to seed data if storage is unavailable or malformed
  }
  return {
    vehicles: INITIAL_VEHICLES,
    drivers: INITIAL_DRIVERS,
    trips: INITIAL_TRIPS,
    maintenance: INITIAL_MAINTENANCE,
    fuelLogs: INITIAL_FUEL_LOGS,
    issues: INITIAL_ISSUES,
    billingRecords: INITIAL_BILLING,
  };
}

export default function App() {
  const [initial] = useState<PersistedFleetState>(() => loadInitialState());

  const [vehicles, setVehicles] = useState<Vehicle[]>(initial.vehicles);
  const [drivers, setDrivers] = useState<Driver[]>(initial.drivers);
  const [trips, setTrips] = useState<Trip[]>(initial.trips);
  const [maintenance, setMaintenance] = useState<MaintenanceRecord[]>(
    initial.maintenance
  );
  const [fuelLogs, setFuelLogs] = useState<FuelLog[]>(initial.fuelLogs);
  const [issues, setIssues] = useState<VehicleIssue[]>(initial.issues);
  const [billingRecords, setBillingRecords] = useState<VehicleBillingRecord[]>(
    initial.billingRecords
  );

  // Auth / Role Demo State
  const [role, setRole] = useState<UserRole | null>(null);
  const [activeDriverId, setActiveDriverId] = useState<string>(
    initial.drivers[0]?.id ?? 'drv-1'
  );
  const [currentPage, setCurrentPage] = useState<PageId>('dashboard');
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);

  // Theme State
  const [theme, setTheme] = useState<'light' | 'dark'>(() => loadInitialTheme());

  // Live GPS Simulation Controls
  const [isSimulating, setIsSimulating] = useState(true);
  const [simSpeed, setSimSpeed] = useState<1 | 2 | 5>(1);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
    try {
      localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {
      // Ignore storage errors
    }
  }, [theme]);

  const handleToggleTheme = () => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  };

  // Persist changes to localStorage
  useEffect(() => {
    try {
      const payload: PersistedFleetState = {
        vehicles,
        drivers,
        trips,
        maintenance,
        fuelLogs,
        issues,
        billingRecords,
      };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // Ignore storage quota errors
    }
  }, [
    vehicles,
    drivers,
    trips,
    maintenance,
    fuelLogs,
    issues,
    billingRecords,
  ]);

  // Simulate moving GPS coordinates for all ongoing trips
  useEffect(() => {
    if (!isSimulating) return;
    const interval = window.setInterval(() => {
      setTrips((prevTrips) => {
        let changed = false;
        const next = prevTrips.map((trip) => {
          if (trip.status !== 'ongoing') return trip;
          changed = true;
          const step = 0.008 * simSpeed;
          const nextProgress = trip.progress + step;
          // Keep active trip looping smoothly along route until explicitly ended
          const wrappedProgress = nextProgress >= 0.99 ? 0.04 : nextProgress;
          const jitter = Math.round((Math.random() - 0.5) * 2);
          const nextSpeed = Math.max(46, Math.min(68, (trip.speedMph || 58) + jitter));
          return {
            ...trip,
            progress: wrappedProgress,
            speedMph: nextSpeed,
          };
        });
        return changed ? next : prevTrips;
      });
    }, 900);

    return () => window.clearInterval(interval);
  }, [isSimulating, simSpeed]);

  const activeDriver = useMemo(
    () => drivers.find((d) => d.id === activeDriverId) ?? drivers[0] ?? null,
    [drivers, activeDriverId]
  );

  // Count maintenance alerts (vehicles due within 14d or overdue) + open issues
  const maintenanceAlertCount = useMemo(() => {
    const dueVehicleIds = new Set<string>();
    for (const v of vehicles) {
      const recs = maintenance.filter((m) => m.vehicleId === v.id);
      if (recs.length === 0) continue;
      const soonest = [...recs].sort((a, b) =>
        a.nextDueDate.localeCompare(b.nextDueDate)
      )[0];
      if (isDueSoonOrOverdue(soonest.nextDueDate, 14).status !== 'ok') {
        dueVehicleIds.add(v.id);
      }
    }
    const openIssuesCount = issues.filter((i) => !i.resolved).length;
    return dueVehicleIds.size + openIssuesCount;
  }, [vehicles, maintenance, issues]);

  const ongoingTripCount = useMemo(
    () => trips.filter((t) => t.status === 'ongoing').length,
    [trips]
  );

  // Role login handler
  const handleSelectRole = (selectedRole: UserRole, driverId?: string) => {
    setRole(selectedRole);
    if (driverId) {
      setActiveDriverId(driverId);
    }
    setCurrentPage(ROLE_CONFIGS[selectedRole].defaultPage);
  };

  const handleResetDemo = () => {
    localStorage.removeItem(STORAGE_KEY);
    setVehicles(INITIAL_VEHICLES);
    setDrivers(INITIAL_DRIVERS);
    setTrips(INITIAL_TRIPS);
    setMaintenance(INITIAL_MAINTENANCE);
    setFuelLogs(INITIAL_FUEL_LOGS);
    setIssues(INITIAL_ISSUES);
    setBillingRecords(INITIAL_BILLING);
  };

  // Vehicle CRUD
  const handleAddVehicle = (payload: Omit<Vehicle, 'id'>) => {
    const newId = `veh-${Date.now()}`;
    setVehicles((prev) => [{ ...payload, id: newId }, ...prev]);
    setBillingRecords((prev) => [
      ...prev,
      {
        vehicleId: newId,
        paymentStatus: 'unpaid',
        invoiceNumber: `INV-2026-${String(prev.length + 101)}`,
        tollAdjustment: 0,
      },
    ]);
  };

  const handleUpdateVehicle = (updated: Vehicle) => {
    setVehicles((prev) =>
      prev.map((v) => (v.id === updated.id ? updated : v))
    );
  };

  const handleDeleteVehicle = (id: string) => {
    setVehicles((prev) => prev.filter((v) => v.id !== id));
    setDrivers((prev) =>
      prev.map((d) =>
        d.assignedVehicleId === id ? { ...d, assignedVehicleId: null } : d
      )
    );
  };

  // Driver CRUD
  const handleAddDriver = (payload: Omit<Driver, 'id'>) => {
    const newId = `drv-${Date.now()}`;
    setDrivers((prev) => [{ ...payload, id: newId }, ...prev]);
  };

  const handleUpdateDriver = (updated: Driver) => {
    setDrivers((prev) =>
      prev.map((d) => (d.id === updated.id ? updated : d))
    );
  };

  const handleDeleteDriver = (id: string) => {
    setDrivers((prev) => prev.filter((d) => d.id !== id));
  };

  // Trips workflow
  const handleAssignTrip = (
    payload: Omit<Trip, 'id' | 'referenceCode' | 'progress' | 'speedMph'>
  ) => {
    const nextNumber = 4090 + trips.length + 1;
    const newTrip: Trip = {
      ...payload,
      id: `trp-${Date.now()}`,
      referenceCode: `TRP-${nextNumber}`,
      progress: 0,
      speedMph: 0,
    };
    setTrips((prev) => [newTrip, ...prev]);
  };

  const handleUpdateTripStatus = (tripId: string, nextStatus: TripStatus) => {
    const targetTrip = trips.find((t) => t.id === tripId);
    if (!targetTrip) return;

    const updatedTrips = trips.map((t) => {
      if (t.id !== tripId) return t;
      return {
        ...t,
        status: nextStatus,
        progress:
          nextStatus === 'ongoing'
            ? t.progress > 0 && t.progress < 0.99
              ? t.progress
              : 0.05
            : nextStatus === 'completed'
            ? 1
            : t.progress,
        speedMph: nextStatus === 'ongoing' ? 58 : 0,
      };
    });

    setTrips(updatedTrips);

    // Sync vehicle & driver statuses based on updated trips
    const vehicleStillOngoing = updatedTrips.some(
      (t) => t.vehicleId === targetTrip.vehicleId && t.status === 'ongoing'
    );
    const driverStillOngoing = updatedTrips.some(
      (t) => t.driverId === targetTrip.driverId && t.status === 'ongoing'
    );

    setVehicles((prev) =>
      prev.map((v) => {
        if (v.id !== targetTrip.vehicleId) return v;
        if (nextStatus === 'ongoing') {
          return { ...v, status: 'On Trip' };
        }
        if (!vehicleStillOngoing && v.status === 'On Trip') {
          return { ...v, status: 'Active' };
        }
        return v;
      })
    );

    setDrivers((prev) =>
      prev.map((d) => {
        if (d.id !== targetTrip.driverId) return d;
        if (nextStatus === 'ongoing') {
          return { ...d, status: 'On Trip' };
        }
        if (!driverStillOngoing && d.status === 'On Trip') {
          return { ...d, status: 'Available' };
        }
        return d;
      })
    );
  };

  // Reported issues
  const handleReportIssue = (
    payload: Omit<VehicleIssue, 'id' | 'reportedAt' | 'resolved'>
  ) => {
    const newIssue: VehicleIssue = {
      ...payload,
      id: `iss-${Date.now()}`,
      reportedAt: new Date().toISOString(),
      resolved: false,
    };
    setIssues((prev) => [newIssue, ...prev]);
  };

  const handleResolveIssue = (issueId: string) => {
    setIssues((prev) =>
      prev.map((i) => (i.id === issueId ? { ...i, resolved: true } : i))
    );
  };

  // Maintenance CRUD
  const handleAddMaintenance = (payload: Omit<MaintenanceRecord, 'id'>) => {
    setMaintenance((prev) => [
      { ...payload, id: `mnt-${Date.now()}` },
      ...prev,
    ]);
  };

  const handleUpdateMaintenance = (updated: MaintenanceRecord) => {
    setMaintenance((prev) =>
      prev.map((m) => (m.id === updated.id ? updated : m))
    );
  };

  const handleDeleteMaintenance = (id: string) => {
    setMaintenance((prev) => prev.filter((m) => m.id !== id));
  };

  // Fuel Log CRUD
  const handleAddFuelLog = (payload: Omit<FuelLog, 'id'>) => {
    setFuelLogs((prev) => [{ ...payload, id: `fuel-${Date.now()}` }, ...prev]);
  };

  const handleDeleteFuelLog = (id: string) => {
    setFuelLogs((prev) => prev.filter((f) => f.id !== id));
  };

  // Billing actions
  const handleTogglePaymentStatus = (vehicleId: string) => {
    setBillingRecords((prev) => {
      const exists = prev.some((b) => b.vehicleId === vehicleId);
      if (!exists) {
        return [
          ...prev,
          {
            vehicleId,
            paymentStatus: 'paid',
            paidAt: toYyyyMmDd(new Date()),
            invoiceNumber: `INV-2026-${prev.length + 101}`,
            tollAdjustment: 0,
          },
        ];
      }
      return prev.map((b) => {
        if (b.vehicleId !== vehicleId) return b;
        const nextStatus = b.paymentStatus === 'paid' ? 'unpaid' : 'paid';
        return {
          ...b,
          paymentStatus: nextStatus,
          paidAt: nextStatus === 'paid' ? toYyyyMmDd(new Date()) : undefined,
        };
      });
    });
  };

  const handleUpdateTollAdjustment = (
    vehicleId: string,
    adjustment: number
  ) => {
    setBillingRecords((prev) => {
      const exists = prev.some((b) => b.vehicleId === vehicleId);
      if (!exists) {
        return [
          ...prev,
          {
            vehicleId,
            paymentStatus: 'unpaid',
            invoiceNumber: `INV-2026-${prev.length + 101}`,
            tollAdjustment: adjustment,
          },
        ];
      }
      return prev.map((b) =>
        b.vehicleId === vehicleId ? { ...b, tollAdjustment: adjustment } : b
      );
    });
  };

  // Render Role Selection Login Screen if no role chosen
  if (!role) {
    return (
      <RoleLoginScreen
        drivers={drivers}
        theme={theme}
        onToggleTheme={handleToggleTheme}
        onSelectRole={handleSelectRole}
      />
    );
  }

  const roleCfg = ROLE_CONFIGS[role];
  const safePage: PageId = roleCfg.allowedPages.includes(currentPage)
    ? currentPage
    : roleCfg.defaultPage;

  // Contextual header primary action button
  const primaryAction =
    safePage === 'dashboard' && roleCfg.allowedPages.includes('live-map')
      ? {
          label: 'Open Live Map',
          onClick: () => setCurrentPage('live-map'),
        }
      : undefined;

  return (
    <div className="min-h-screen flex bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100">
      <Sidebar
        role={role}
        activeDriver={activeDriver}
        drivers={drivers}
        currentPage={safePage}
        onNavigate={setCurrentPage}
        onSwitchRole={() => setRole(null)}
        onChangeDriver={(id) => setActiveDriverId(id)}
        onResetDemo={handleResetDemo}
        maintenanceAlertCount={maintenanceAlertCount}
        ongoingTripCount={ongoingTripCount}
        mobileOpen={mobileSidebarOpen}
        onCloseMobile={() => setMobileSidebarOpen(false)}
      />

      <div className="flex-1 flex flex-col min-w-0">
        <TopBar
          role={role}
          currentPage={safePage}
          theme={theme}
          onToggleTheme={handleToggleTheme}
          onOpenMobileSidebar={() => setMobileSidebarOpen(true)}
          primaryAction={primaryAction}
        />

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1440px] w-full mx-auto">
          {safePage === 'dashboard' && (
            <DashboardHome
              role={role}
              activeDriver={activeDriver}
              vehicles={vehicles}
              drivers={drivers}
              trips={trips}
              maintenance={maintenance}
              fuelLogs={fuelLogs}
              issues={issues}
              onNavigate={setCurrentPage}
            />
          )}

          {safePage === 'live-map' && (
            <LiveMapView
              role={role}
              activeDriver={activeDriver}
              vehicles={vehicles}
              drivers={drivers}
              trips={trips}
              isSimulating={isSimulating}
              simSpeed={simSpeed}
              onToggleSim={() => setIsSimulating((v) => !v)}
              onChangeSimSpeed={setSimSpeed}
            />
          )}

          {safePage === 'vehicles' && (
            <VehiclesPage
              role={role}
              vehicles={vehicles}
              onAddVehicle={handleAddVehicle}
              onUpdateVehicle={handleUpdateVehicle}
              onDeleteVehicle={handleDeleteVehicle}
            />
          )}

          {safePage === 'drivers' && (
            <DriversPage
              role={role}
              drivers={drivers}
              vehicles={vehicles}
              onAddDriver={handleAddDriver}
              onUpdateDriver={handleUpdateDriver}
              onDeleteDriver={handleDeleteDriver}
            />
          )}

          {safePage === 'trips' && (
            <TripsPage
              role={role}
              activeDriver={activeDriver}
              trips={trips}
              vehicles={vehicles}
              drivers={drivers}
              issues={issues}
              onAssignTrip={handleAssignTrip}
              onUpdateTripStatus={handleUpdateTripStatus}
              onReportIssue={handleReportIssue}
              onNavigate={setCurrentPage}
            />
          )}

          {safePage === 'maintenance' && (
            <MaintenancePage
              role={role}
              vehicles={vehicles}
              drivers={drivers}
              maintenance={maintenance}
              issues={issues}
              onAddMaintenance={handleAddMaintenance}
              onUpdateMaintenance={handleUpdateMaintenance}
              onDeleteMaintenance={handleDeleteMaintenance}
              onResolveIssue={handleResolveIssue}
            />
          )}

          {safePage === 'fuel-log' && (
            <FuelLogPage
              role={role}
              activeDriver={activeDriver}
              vehicles={vehicles}
              drivers={drivers}
              fuelLogs={fuelLogs}
              onAddFuelLog={handleAddFuelLog}
              onDeleteFuelLog={handleDeleteFuelLog}
            />
          )}

          {safePage === 'billing' && (
            <BillingPage
              role={role}
              vehicles={vehicles}
              fuelLogs={fuelLogs}
              maintenance={maintenance}
              trips={trips}
              billingRecords={billingRecords}
              onTogglePaymentStatus={handleTogglePaymentStatus}
              onUpdateTollAdjustment={handleUpdateTollAdjustment}
            />
          )}
        </main>
      </div>
    </div>
  );
}
