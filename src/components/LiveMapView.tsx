import React, { useMemo, useState } from 'react';
import {
  Clock,
  Compass,
  MapPin,
  Navigation,
  Pause,
  Play,
  Truck,
} from 'lucide-react';
import { Driver, Trip, UserRole, Vehicle } from '../types/fleet';
import { ROUTE_HUBS } from '../data/seedData';
import {
  buildRouteWaypoints,
  formatDateTime,
  interpolateAlongWaypoints,
} from '../utils/formatters';
import { TripStatusLabel, VehicleStatusLabel } from './StatusLabel';

interface LiveMapViewProps {
  role: UserRole;
  activeDriver: Driver | null;
  vehicles: Vehicle[];
  drivers: Driver[];
  trips: Trip[];
  isSimulating: boolean;
  simSpeed: 1 | 2 | 5;
  onToggleSim: () => void;
  onChangeSimSpeed: (speed: 1 | 2 | 5) => void;
}

export function LiveMapView({
  role,
  activeDriver,
  vehicles,
  drivers,
  trips,
  isSimulating,
  simSpeed,
  onToggleSim,
  onChangeSimSpeed,
}: LiveMapViewProps) {
  const visibleTrips = useMemo(() => {
    const active = trips.filter(
      (t) => t.status === 'ongoing' || t.status === 'scheduled'
    );
    if (role === 'Driver' && activeDriver) {
      return active.filter((t) => t.driverId === activeDriver.id);
    }
    return active;
  }, [trips, role, activeDriver]);

  const ongoingTrips = visibleTrips.filter((t) => t.status === 'ongoing');
  const [selectedTripId, setSelectedTripId] = useState<string | null>(
    ongoingTrips[0]?.id ?? visibleTrips[0]?.id ?? null
  );
  const [showScheduledRoutes, setShowScheduledRoutes] = useState(true);

  const selectedTrip =
    visibleTrips.find((t) => t.id === selectedTripId) ??
    ongoingTrips[0] ??
    visibleTrips[0] ??
    null;

  const ongoingVehicleIds = new Set(
    trips.filter((t) => t.status === 'ongoing').map((t) => t.vehicleId)
  );
  const idleVehicles =
    role === 'Driver' && activeDriver
      ? vehicles.filter(
          (v) =>
            v.id === activeDriver.assignedVehicleId &&
            !ongoingVehicleIds.has(v.id)
        )
      : vehicles.filter(
          (v) =>
            (v.status === 'Active' || v.status === 'In Maintenance') &&
            !ongoingVehicleIds.has(v.id)
        );

  const tripPositions = useMemo(() => {
    return visibleTrips.map((trip) => {
      const waypoints = buildRouteWaypoints(
        trip.startLocation,
        trip.endLocation,
        ROUTE_HUBS
      );
      const pos = interpolateAlongWaypoints(waypoints, trip.progress);
      return {
        trip,
        waypoints,
        pos,
      };
    });
  }, [visibleTrips]);

  const selectedData = tripPositions.find(
    (tp) => tp.trip.id === selectedTrip?.id
  );
  const selectedVehicle = selectedData
    ? vehicles.find((v) => v.id === selectedData.trip.vehicleId)
    : null;
  const selectedDriver = selectedData
    ? drivers.find((d) => d.id === selectedData.trip.driverId)
    : null;

  return (
    <div className="space-y-4">
      {/* Control bar */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3 flex-wrap">
          <div className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-slate-100">
            <Navigation className="w-4 h-4 text-blue-600 dark:text-blue-400" />
            <span>
              {ongoingTrips.length} Active GPS{' '}
              {ongoingTrips.length === 1 ? 'Unit' : 'Units'}
            </span>
          </div>
          <span
            className="text-slate-300 dark:text-slate-700 hidden sm:inline"
            aria-hidden="true"
          >
            ·
          </span>
          <span className="text-xs text-slate-500 dark:text-slate-400">
            Northern California Corridor · Simulated Telemetry
          </span>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <button
            type="button"
            onClick={() => setShowScheduledRoutes((v) => !v)}
            className={`min-h-[36px] px-3 py-1.5 rounded-lg border text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
              showScheduledRoutes
                ? 'bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 border-slate-900 dark:border-slate-100'
                : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700'
            }`}
          >
            {showScheduledRoutes ? 'Showing Scheduled' : 'Hide Scheduled'}
          </button>

          <div className="flex items-center bg-slate-100 dark:bg-slate-800 p-1 rounded-lg">
            {([1, 2, 5] as const).map((spd) => (
              <button
                key={spd}
                type="button"
                onClick={() => onChangeSimSpeed(spd)}
                className={`px-2.5 py-1 rounded-md text-xs font-mono font-semibold transition-colors cursor-pointer ${
                  simSpeed === spd
                    ? 'bg-white dark:bg-slate-700 text-blue-700 dark:text-blue-300 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                }`}
              >
                {spd}x
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={onToggleSim}
            className="min-h-[36px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-700 hover:bg-blue-800 dark:bg-blue-600 dark:hover:bg-blue-500 text-white text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer"
          >
            {isSimulating ? (
              <>
                <Pause className="w-3.5 h-3.5" />
                <span>Pause GPS</span>
              </>
            ) : (
              <>
                <Play className="w-3.5 h-3.5" />
                <span>Resume GPS</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Main Map + Telemetry Drawer */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-5 items-stretch">
        {/* SVG Map Canvas */}
        <div className="xl:col-span-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden flex flex-col">
          <div className="relative bg-slate-100 dark:bg-slate-950 flex-1 min-h-[380px] sm:min-h-[480px]">
            <svg
              viewBox="0 0 920 580"
              className="w-full h-full block select-none"
              role="img"
              aria-label="Live fleet GPS tracking map"
            >
              <defs>
                <pattern
                  id="grid"
                  width="40"
                  height="40"
                  patternUnits="userSpaceOnUse"
                >
                  <path
                    d="M 40 0 L 0 0 0 40"
                    fill="none"
                    className="stroke-blue-100 dark:stroke-slate-800/80"
                    strokeWidth="1"
                  />
                </pattern>
              </defs>

              {/* Landmass & Grid background */}
              <rect
                width="920"
                height="580"
                className="fill-slate-50 dark:fill-slate-950"
              />
              <rect width="920" height="580" fill="url(#grid)" />

              {/* Stylized Pacific Ocean & Bay water */}
              <path
                d="M 0 0 L 145 0 L 155 170 L 140 275 L 185 320 L 210 420 L 245 500 L 180 580 L 0 580 Z"
                className="fill-blue-100 dark:fill-blue-950/70"
              />
              <path
                d="M 155 245 Q 230 225 275 265 Q 320 340 375 430 Q 345 450 295 410 Q 245 340 165 290 Z"
                className="fill-blue-100 dark:fill-blue-950/70"
              />

              {/* Regional highway backbone lines */}
              <g
                className="stroke-slate-300 dark:stroke-slate-700"
                strokeWidth="3"
                fill="none"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M 165 285 L 285 262 L 395 175 L 695 118" />
                <path d="M 285 262 L 335 365 L 550 350 L 750 315" />
                <path d="M 695 118 L 735 220 L 750 315" />
                <path d="M 165 285 L 245 395 L 405 495" />
                <path d="M 335 365 L 405 495" />
                <path d="M 285 262 L 270 105" />
              </g>

              {/* Highway route shields */}
              <g fontSize="10" fontFamily="JetBrains Mono, monospace">
                <rect
                  x="495"
                  y="138"
                  width="34"
                  height="18"
                  rx="4"
                  className="fill-white dark:fill-slate-900 stroke-slate-300 dark:stroke-slate-700"
                />
                <text
                  x="512"
                  y="151"
                  textAnchor="middle"
                  className="fill-slate-500 dark:fill-slate-400"
                >
                  I-80
                </text>

                <rect
                  x="525"
                  y="338"
                  width="40"
                  height="18"
                  rx="4"
                  className="fill-white dark:fill-slate-900 stroke-slate-300 dark:stroke-slate-700"
                />
                <text
                  x="545"
                  y="351"
                  textAnchor="middle"
                  className="fill-slate-500 dark:fill-slate-400"
                >
                  I-580
                </text>

                <rect
                  x="712"
                  y="205"
                  width="30"
                  height="18"
                  rx="4"
                  className="fill-white dark:fill-slate-900 stroke-slate-300 dark:stroke-slate-700"
                />
                <text
                  x="727"
                  y="218"
                  textAnchor="middle"
                  className="fill-slate-500 dark:fill-slate-400"
                >
                  I-5
                </text>

                <rect
                  x="275"
                  y="420"
                  width="44"
                  height="18"
                  rx="4"
                  className="fill-white dark:fill-slate-900 stroke-slate-300 dark:stroke-slate-700"
                />
                <text
                  x="297"
                  y="433"
                  textAnchor="middle"
                  className="fill-slate-500 dark:fill-slate-400"
                >
                  US-101
                </text>
              </g>

              {/* Trip routes */}
              {tripPositions.map(({ trip, waypoints }) => {
                if (trip.status === 'scheduled' && !showScheduledRoutes) {
                  return null;
                }
                const isSelected = trip.id === selectedTrip?.id;
                const d = waypoints
                  .map((p, idx) => `${idx === 0 ? 'M' : 'L'} ${p.x} ${p.y}`)
                  .join(' ');

                return (
                  <g key={`route-${trip.id}`}>
                    <path
                      d={d}
                      fill="none"
                      stroke={
                        trip.status === 'ongoing'
                          ? isSelected
                            ? '#2563eb'
                            : '#3b82f6'
                          : '#64748b'
                      }
                      strokeWidth={isSelected ? 4.5 : 2.5}
                      strokeDasharray={
                        trip.status === 'scheduled' ? '6 6' : undefined
                      }
                      strokeOpacity={
                        trip.status === 'ongoing' ? (isSelected ? 0.95 : 0.65) : 0.55
                      }
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </g>
                );
              })}

              {/* City / Hub Nodes */}
              {ROUTE_HUBS.map((hub) => (
                <g key={hub.id} transform={`translate(${hub.x}, ${hub.y})`}>
                  <circle
                    r="6"
                    className="fill-white dark:fill-slate-900 stroke-slate-700 dark:stroke-slate-300"
                    strokeWidth="2.5"
                  />
                  <rect
                    x="10"
                    y="-12"
                    width={hub.name.length * 6.3 + 12}
                    height="22"
                    rx="5"
                    className="fill-white/95 dark:fill-slate-900/95 stroke-slate-300 dark:stroke-slate-700"
                    strokeWidth="1"
                  />
                  <text
                    x="16"
                    y="3"
                    fontSize="11"
                    fontWeight="600"
                    className="fill-slate-800 dark:fill-slate-200"
                    fontFamily="DM Sans, sans-serif"
                  >
                    {hub.name}
                  </text>
                </g>
              ))}

              {/* Idle / Parked Vehicles at Home Hubs */}
              {idleVehicles.map((veh, idx) => {
                const hub =
                  ROUTE_HUBS.find((h) => h.name === veh.homeHub) ??
                  ROUTE_HUBS[0];
                const offsetX = -16 + (idx % 3) * 14;
                const offsetY = 18 + Math.floor(idx / 3) * 14;
                return (
                  <g
                    key={`idle-${veh.id}`}
                    transform={`translate(${hub.x + offsetX}, ${hub.y + offsetY})`}
                  >
                    <circle
                      r="6"
                      fill={
                        veh.status === 'In Maintenance' ? '#f59e0b' : '#64748b'
                      }
                      className="stroke-white dark:stroke-slate-900"
                      strokeWidth="2"
                    />
                    <title>
                      {veh.registrationNumber} ({veh.status}) at {hub.name}
                    </title>
                  </g>
                );
              })}

              {/* Moving Ongoing Vehicle Markers */}
              {tripPositions
                .filter(({ trip }) => trip.status === 'ongoing')
                .map(({ trip, pos }) => {
                  const vehicle = vehicles.find((v) => v.id === trip.vehicleId);
                  const isSelected = trip.id === selectedTrip?.id;

                  return (
                    <g
                      key={`marker-${trip.id}`}
                      transform={`translate(${pos.x}, ${pos.y})`}
                      onClick={() => setSelectedTripId(trip.id)}
                      className="cursor-pointer"
                    >
                      {isSelected && (
                        <circle
                          r="20"
                          fill="#3b82f6"
                          fillOpacity="0.22"
                          stroke="#3b82f6"
                          strokeWidth="1.5"
                        />
                      )}
                      <g transform={`rotate(${pos.angleDeg})`}>
                        <circle
                          r="12"
                          fill={isSelected ? '#2563eb' : '#0f172a'}
                          className="stroke-white dark:stroke-slate-200"
                          strokeWidth="2.5"
                        />
                        <path
                          d="M -3 -4 L 5 0 L -3 4 L -1 0 Z"
                          fill="#ffffff"
                        />
                      </g>
                      <g transform="translate(0, -20)">
                        <rect
                          x="-44"
                          y="-14"
                          width="88"
                          height="18"
                          rx="4"
                          fill={isSelected ? '#2563eb' : '#1e293b'}
                        />
                        <text
                          x="0"
                          y="-2"
                          textAnchor="middle"
                          fontSize="10"
                          fontWeight="600"
                          fill="#ffffff"
                          fontFamily="JetBrains Mono, monospace"
                        >
                          {vehicle?.registrationNumber ?? trip.referenceCode}
                        </text>
                      </g>
                    </g>
                  );
                })}
            </svg>

            {/* Map legend overlay */}
            <div className="px-4 py-2.5 bg-white/95 dark:bg-slate-900/95 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between gap-4 flex-wrap text-xs text-slate-600 dark:text-slate-400">
              <div className="flex items-center gap-4 flex-wrap">
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-3 h-3 rounded-full bg-blue-600 inline-block" />
                  Ongoing Trip
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-3 h-0.5 border-t-2 border-dashed border-slate-400 dark:border-slate-500 inline-block" />
                  Scheduled Route
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-slate-500 inline-block" />
                  Parked Active
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-amber-500 inline-block" />
                  In Maintenance
                </span>
              </div>
              <div className="font-mono text-slate-500 dark:text-slate-400 tabular-nums">
                {isSimulating ? `Live Telemetry (${simSpeed}x)` : 'Paused'}
              </div>
            </div>
          </div>
        </div>

        {/* Right Side: Selected Telemetry + Active Units List */}
        <div className="flex flex-col gap-4">
          {/* Selected Vehicle Telemetry */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
            {selectedData && selectedVehicle ? (
              <div className="space-y-4">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="font-mono text-xs font-semibold text-blue-700 dark:text-blue-400">
                      {selectedData.trip.referenceCode}
                    </div>
                    <h2 className="text-base font-bold text-slate-900 dark:text-slate-100 mt-0.5">
                      {selectedVehicle.registrationNumber}
                    </h2>
                    <div className="text-xs text-slate-500 dark:text-slate-400">
                      {selectedVehicle.make} {selectedVehicle.model} ·{' '}
                      {selectedVehicle.type}
                    </div>
                  </div>
                  <TripStatusLabel status={selectedData.trip.status} />
                </div>

                <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-800 space-y-2 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="text-slate-500 dark:text-slate-400">
                      Origin
                    </span>
                    <span className="font-medium text-slate-900 dark:text-slate-100">
                      {selectedData.trip.startLocation}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-500 dark:text-slate-400">
                      Destination
                    </span>
                    <span className="font-medium text-slate-900 dark:text-slate-100">
                      {selectedData.trip.endLocation}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-500 dark:text-slate-400">
                      Driver
                    </span>
                    <span className="font-medium text-slate-900 dark:text-slate-100">
                      {selectedDriver?.name ?? '—'}
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="p-3 rounded-lg border border-slate-200 dark:border-slate-800">
                    <div className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
                      <MapPin className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
                      <span>Coordinates</span>
                    </div>
                    <div className="mt-1 font-mono text-xs font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
                      {selectedData.pos.lat.toFixed(4)}° N
                      <br />
                      {Math.abs(selectedData.pos.lng).toFixed(4)}° W
                    </div>
                  </div>
                  <div className="p-3 rounded-lg border border-slate-200 dark:border-slate-800">
                    <div className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
                      <Compass className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
                      <span>Speed & Progress</span>
                    </div>
                    <div className="mt-1 font-mono text-sm font-bold text-slate-900 dark:text-slate-100 tabular-nums">
                      {selectedData.trip.status === 'ongoing'
                        ? `${selectedData.trip.speedMph} mph`
                        : '0 mph'}
                    </div>
                    <div className="text-xs font-mono text-blue-700 dark:text-blue-400 tabular-nums">
                      {Math.round(selectedData.trip.progress * 100)}% complete
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 pt-1 border-t border-slate-100 dark:border-slate-800">
                  <span className="inline-flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5" />
                    Est. Arrival
                  </span>
                  <span className="font-medium text-slate-800 dark:text-slate-200">
                    {formatDateTime(selectedData.trip.endTime)}
                  </span>
                </div>
              </div>
            ) : (
              <div className="py-6 text-center text-sm text-slate-500 dark:text-slate-400">
                Select an ongoing or scheduled trip to inspect live telemetry.
              </div>
            )}
          </div>

          {/* Active & Parked Fleet Selector */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden flex-1 flex flex-col">
            <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Tracked Units
              </h3>
              <span className="text-xs font-mono text-slate-500 dark:text-slate-400 tabular-nums">
                {visibleTrips.length} routes · {idleVehicles.length} parked
              </span>
            </div>
            <div className="divide-y divide-slate-100 dark:divide-slate-800 max-h-[280px] overflow-y-auto">
              {visibleTrips.map((trip) => {
                const vehicle = vehicles.find((v) => v.id === trip.vehicleId);
                const driver = drivers.find((d) => d.id === trip.driverId);
                const isSelected = trip.id === selectedTrip?.id;

                return (
                  <button
                    key={trip.id}
                    type="button"
                    onClick={() => setSelectedTripId(trip.id)}
                    className={`w-full text-left px-4 py-3 flex items-center justify-between gap-3 transition-colors cursor-pointer ${
                      isSelected
                        ? 'bg-blue-50/70 dark:bg-blue-950/40'
                        : 'hover:bg-slate-50 dark:hover:bg-slate-800/50'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-xs font-semibold text-slate-900 dark:text-slate-100">
                          {vehicle?.registrationNumber ?? trip.referenceCode}
                        </span>
                        <TripStatusLabel status={trip.status} />
                      </div>
                      <div className="text-xs text-slate-600 dark:text-slate-300 truncate mt-0.5">
                        {trip.startLocation} → {trip.endLocation}
                      </div>
                      <div className="text-xs text-slate-400 dark:text-slate-500 truncate">
                        {driver?.name ?? '—'}
                      </div>
                    </div>
                    <div className="font-mono text-xs font-semibold text-blue-700 dark:text-blue-400 tabular-nums shrink-0">
                      {Math.round(trip.progress * 100)}%
                    </div>
                  </button>
                );
              })}

              {idleVehicles.map((veh) => (
                <div
                  key={veh.id}
                  className="px-4 py-2.5 flex items-center justify-between gap-3 bg-slate-50/40 dark:bg-slate-800/30"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <Truck className="w-3.5 h-3.5 text-slate-400 dark:text-slate-500 shrink-0" />
                      <span className="font-mono text-xs font-medium text-slate-800 dark:text-slate-200">
                        {veh.registrationNumber}
                      </span>
                    </div>
                    <div className="text-xs text-slate-500 dark:text-slate-400 truncate mt-0.5">
                      Parked at {veh.homeHub}
                    </div>
                  </div>
                  <VehicleStatusLabel status={veh.status} />
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
