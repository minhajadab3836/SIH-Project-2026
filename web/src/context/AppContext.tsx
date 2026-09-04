"use client";

import React, { createContext, useContext, useState } from "react";
import {
  Vehicle,
  Incident,
  RoadSegment,
  INITIAL_VEHICLES,
  INITIAL_INCIDENTS,
  ROAD_SEGMENTS,
} from "@/data/nerDemoData";

// =====================================================
// MISSION PLANNER TYPES
// =====================================================

export type MissionStatus = 'PLANNED' | 'ASSIGNED' | 'IN_TRANSIT' | 'COMPLETE' | 'CANCELLED';
export type CargoCategory = 'MEDICAL' | 'FOOD_GRAIN' | 'FUEL' | 'CONSTRUCTION' | 'MILITARY' | 'HUMANITARIAN' | 'GENERAL';
export type RouteFeasibility = 'CLEAR' | 'RISK_ACCEPTABLE' | 'HIGH_RISK' | 'AVOID';

export interface MissionRouteOption {
  label: string;
  name: string;
  distanceKm: number;
  estimatedHours: number;
  geometry: [number, number][];
  feasibility: RouteFeasibility;
  riskScore: number;
  reasons: string[];
  isRecommended: boolean;
}

export interface Mission {
  id: string;
  missionCode: string;
  vehicleRegistration: string;
  driverName: string;
  origin: string;
  originCoords: [number, number];
  destination: string;
  destinationCoords: [number, number];
  departureDatetime: string;
  cargoType: CargoCategory;
  cargoDescription: string;
  priority: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  status: MissionStatus;
  routeOptions: MissionRouteOption[];
  assignedRouteLabel: string | null;
  routeVersion: number;
  missionRiskAlert: string | null;
  createdAt: string;
}

// ── Demo initial missions ──────────────────────────────────────────
const GUWAHATI: [number, number] = [26.1445, 91.7362];
const TAWANG: [number, number] = [27.5855, 91.8683];
const SILIGURI: [number, number] = [26.7271, 88.3953];
const GANGTOK: [number, number] = [27.3389, 88.6065];

const INITIAL_MISSIONS: Mission[] = [
  {
    id: 'msn_1',
    missionCode: 'MSN-2041',
    vehicleRegistration: 'TRK-101',
    driverName: 'Biren Das',
    origin: 'Guwahati Cargo Depot',
    originCoords: GUWAHATI,
    destination: 'Tawang (Arunachal Pradesh)',
    destinationCoords: TAWANG,
    departureDatetime: '2026-09-02T06:00:00',
    cargoType: 'MEDICAL',
    cargoDescription: 'Essential vaccines & cold-chain medical supplies',
    priority: 'CRITICAL',
    status: 'ASSIGNED',
    assignedRouteLabel: 'Route B',
    routeVersion: 2,
    missionRiskAlert: null,
    createdAt: '2026-08-29T08:00:00',
    routeOptions: [
      {
        label: 'Route A',
        name: 'Bhalukpong–Bomdila–Tawang Highway (NH-13)',
        distanceKm: 485,
        estimatedHours: 14,
        geometry: [GUWAHATI, [26.8, 92.5], [27.1, 92.1], [27.3, 91.9], TAWANG],
        feasibility: 'HIGH_RISK',
        riskScore: 72,
        reasons: [
          'LANDSLIDE history on Sela Pass (4,170m) in September',
          'Monsoon forecast: 55mm/h rainfall on departure day',
          'Single-lane section near Jaswant Garh vulnerable to washouts',
        ],
        isRecommended: false,
      },
      {
        label: 'Route B',
        name: 'Tezpur–Bhalukpong–Dirang–Tawang Alternate',
        distanceKm: 520,
        estimatedHours: 16,
        geometry: [GUWAHATI, [26.65, 92.8], [26.9, 92.6], [27.1, 92.3], [27.4, 91.95], TAWANG],
        feasibility: 'RISK_ACCEPTABLE',
        riskScore: 38,
        reasons: [
          'Lower altitude entry via Tezpur reduces landslide exposure significantly',
          'No active incidents on Dirang corridor as of planning date',
          'Wider road on Tezpur–Bhalukpong segment suits cold-chain truck width',
        ],
        isRecommended: true,
      },
      {
        label: 'Route C',
        name: 'Guwahati–Bongaigaon Long Plains Bypass',
        distanceKm: 680,
        estimatedHours: 20,
        geometry: [GUWAHATI, [26.0, 91.8], [26.2, 90.5], [26.65, 92.8], [27.4, 91.95], TAWANG],
        feasibility: 'CLEAR',
        riskScore: 18,
        reasons: [
          'Avoids all mountain passes above 2,500m entirely',
          'Plains corridor with very low monsoon disruption probability',
          'Adds 195 km — suitable only when time is not critical',
        ],
        isRecommended: false,
      },
    ],
  },
  {
    id: 'msn_2',
    missionCode: 'MSN-3108',
    vehicleRegistration: 'TRK-204',
    driverName: 'Karma Bhutia',
    origin: 'Gangtok Depot',
    originCoords: GANGTOK,
    destination: 'Siliguri Railhead',
    destinationCoords: SILIGURI,
    departureDatetime: '2026-09-05T04:30:00',
    cargoType: 'FOOD_GRAIN',
    cargoDescription: 'Perishable food grain — 18.5 tons',
    priority: 'HIGH',
    status: 'PLANNED',
    assignedRouteLabel: null,
    routeVersion: 1,
    missionRiskAlert: 'LANDSLIDE reported on NH-10 near Dikchu — planned route may be affected. Review and re-assign.',
    createdAt: '2026-08-29T09:30:00',
    routeOptions: [
      {
        label: 'Route A',
        name: 'NH-10 Gangtok–Rangpo–Siliguri',
        distanceKm: 120,
        estimatedHours: 4,
        geometry: [GANGTOK, [27.2, 88.55], [27.05, 88.45], SILIGURI],
        feasibility: 'AVOID',
        riskScore: 88,
        reasons: [
          'CRITICAL LANDSLIDE active on NH-10 near Dikchu bend — all lanes blocked',
          'Clearance ETA: 4+ hours from current time',
          'River Teesta flood advisory currently in effect',
        ],
        isRecommended: false,
      },
      {
        label: 'Route B',
        name: 'Kalimpong–Sevoke Road Alternate',
        distanceKm: 165,
        estimatedHours: 6,
        geometry: [GANGTOK, [27.06, 88.47], [26.9, 88.42], [26.73, 88.4], SILIGURI],
        feasibility: 'RISK_ACCEPTABLE',
        riskScore: 42,
        reasons: [
          'Avoids Dikchu landslide zone entirely via Kalimpong detour',
          'Road condition: moderate — 2 pothole sections flagged but passable',
          'Suitable for heavy cargo under 20 tons with normal clearance',
        ],
        isRecommended: true,
      },
    ],
  },
];

// =====================================================
// DRIVER JOURNEY TYPE
// =====================================================

export interface DriverJourney {
  driverName: string;
  driverId: string;
  driverPhone: string;
  emergencyContact: string;
  truckNumber: string;
  truckType: string;
  truckLengthM: number;
  truckWidthM: number;
  truckHeightM: number;
  truckWeightTons: number;
  maxLoadTons: number;
  currentLoadTons: number;
  axlesCount: number;
  cargoType: string;
  cargoDescription: string;
  cargoWeight: number;
  isHazardous: boolean;
  hazardType?: string;
  unNumber?: string;
  convoySize: number;
  convoyId?: string;
  isLeadVehicle: boolean;
  origin: string;
  destination: string;
  originCoords: [number, number];
  destinationCoords: [number, number];
  journeyDate: string;
  startTime: string;
  status: 'NOT_STARTED' | 'IN_TRANSIT' | 'DELAYED' | 'REROUTED' | 'ARRIVED';
  activeRouteName: string;
  activeRouteGeometry: [number, number][];
  riskScore: number;
  etaMinutes: number;
  speedKmh: number;
  distanceRemainingKm: number;
  nextTurnAction: string;
  hazardAhead?: {
    type: string;
    distanceKm: number;
    severity: string;
  };
}

// =====================================================
// CONTEXT TYPE
// =====================================================

interface AppContextType {
  vehicles: Vehicle[];
  incidents: Incident[];
  roadSegments: RoadSegment[];
  journey: DriverJourney | null;
  alertTimeline: string[];
  connectivityMode: 'ONLINE' | 'LIMITED' | 'OFFLINE';
  isDemoRunning: boolean;
  demoStep: number;
  offlineIncidents: Partial<Incident>[];
  missions: Mission[];

  // Journey actions
  setConnectivityMode: (mode: 'ONLINE' | 'LIMITED' | 'OFFLINE') => void;
  startDriverJourney: (newJourney: DriverJourney) => void;
  updateJourneyStatus: (status: DriverJourney['status']) => void;
  updateJourneyRoute: (vehicleId: string, routeName: string, geometry: [number, number][], riskScore: number, etaMin: number) => void;
  reportIncidentFromDriver: (inc: Incident) => void;
  addOfflineIncident: (inc: Partial<Incident>) => void;
  syncOfflineIncidents: () => void;
  triggerDriverSOS: (emergencyPayload: any) => void;
  setIsDemoRunning: (running: boolean) => void;
  setDemoStep: (step: number) => void;
  stepDemoScenario: () => void;
  resetDemoScenario: () => void;

  // Mission Planner actions
  addMission: (m: Mission) => void;
  assignMissionRoute: (missionId: string, routeLabel: string) => void;
  updateMissionRoute: (missionId: string, routeLabel: string) => void;
}

// =====================================================
// DEFAULT JOURNEY
// =====================================================

const defaultJourney: DriverJourney = {
  driverName: "Rahul Das",
  driverId: "DRV-204",
  driverPhone: "+91 98320 11223",
  emergencyContact: "+91 98000 11223",
  truckNumber: "AS-01-GC-4921",
  truckType: "Heavy Truck",
  truckLengthM: 11.5,
  truckWidthM: 2.6,
  truckHeightM: 3.8,
  truckWeightTons: 26.0,
  maxLoadTons: 30.0,
  currentLoadTons: 18.5,
  axlesCount: 4,
  cargoType: "Medicine",
  cargoDescription: "Essential Medical Supplies & Vaccines",
  cargoWeight: 4.2,
  isHazardous: false,
  convoySize: 1,
  isLeadVehicle: true,
  origin: "Guwahati (Assam)",
  destination: "Itanagar (Arunachal Pradesh)",
  originCoords: [26.1445, 91.7362],
  destinationCoords: [27.0844, 93.6053],
  journeyDate: "2026-08-28",
  startTime: "06:30 AM",
  status: "IN_TRANSIT",
  activeRouteName: "Recommended Southern Lowland Bypass",
  activeRouteGeometry: [
    [26.1445, 91.7362],
    [26.4000, 92.5000],
    [26.8000, 93.1000],
    [27.0844, 93.6053]
  ],
  riskScore: 28,
  etaMinutes: 475,
  speedKmh: 42,
  distanceRemainingKm: 345,
  nextTurnAction: "Turn left in 1.2 km on NH-15 Bypass"
};

// =====================================================
// CONTEXT + PROVIDER
// =====================================================

const AppContext = createContext<AppContextType | undefined>(undefined);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [vehicles, setVehicles] = useState<Vehicle[]>(INITIAL_VEHICLES);
  const [incidents, setIncidents] = useState<Incident[]>(INITIAL_INCIDENTS);
  const [roadSegments] = useState<RoadSegment[]>(ROAD_SEGMENTS);
  const [journey, setJourney] = useState<DriverJourney | null>(defaultJourney);
  const [connectivityMode, setConnectivityMode] = useState<'ONLINE' | 'LIMITED' | 'OFFLINE'>('ONLINE');
  const [offlineIncidents, setOfflineIncidents] = useState<Partial<Incident>[]>([]);
  const [isDemoRunning, setIsDemoRunning] = useState(false);
  const [demoStep, setDemoStep] = useState(1);
  const [missions, setMissions] = useState<Mission[]>(INITIAL_MISSIONS);
  const [alertTimeline, setAlertTimeline] = useState<string[]>([
    "22:30 - System initialized across 8 Northeast States",
    "22:35 - Fleet GPS telemetry active: 10 vehicles connected",
    "22:40 - Driver TRK-204 (Rahul Das) active on Guwahati → Itanagar Corridor"
  ]);

  // ── Journey actions ──────────────────────────────────────────────

  const startDriverJourney = (newJourney: DriverJourney) => {
    setJourney(newJourney);
    setAlertTimeline(prev => [
      ...prev,
      `NEW JOURNEY STARTED: Driver ${newJourney.driverName} (${newJourney.truckNumber}) from ${newJourney.origin} to ${newJourney.destination}`
    ]);
  };

  const updateJourneyStatus = (status: DriverJourney['status']) => {
    setJourney(prev => prev ? { ...prev, status } : null);
  };

  const updateJourneyRoute = (vehicleId: string, routeName: string, geometry: [number, number][], riskScore: number, etaMin: number) => {
    setJourney(prev => prev ? {
      ...prev,
      activeRouteName: routeName,
      activeRouteGeometry: geometry,
      riskScore,
      etaMinutes: etaMin,
      status: 'REROUTED',
      hazardAhead: undefined
    } : null);

    setVehicles(prev => prev.map(v => v.id === vehicleId ? {
      ...v,
      currentRoad: routeName,
      route: geometry,
      riskScore,
      status: 'NORMAL'
    } : v));
  };

  const reportIncidentFromDriver = (inc: Incident) => {
    setIncidents(prev => [inc, ...prev]);
  };

  const addOfflineIncident = (inc: Partial<Incident>) => {
    if (connectivityMode === 'OFFLINE') {
      setOfflineIncidents(prev => [...prev, inc]);
    } else {
      const fullInc: Incident = {
        id: `inc_drv_${Date.now()}`,
        uuidShort: `INC-DRV-${Math.floor(1000 + Math.random() * 9000)}`,
        type: (inc.type as any) || "LANDSLIDE",
        severity: inc.severity || "HIGH",
        roadName: inc.roadName || "NH-10 Corridor",
        corridor: inc.roadName || "NH-10 Corridor",
        location: inc.location || [25.4410, 92.1950],
        state: "Assam",
        detectedTime: "Just now",
        source: "DRIVER",
        verificationStatus: "CORROBORATED",
        active: true,
        description: inc.description || "Driver field report",
        affectedVehiclesCount: 3,
        estimatedClearanceHours: 4
      };
      setIncidents(prev => [fullInc, ...prev]);
    }
  };

  const syncOfflineIncidents = () => {
    const synced = offlineIncidents.map((inc, i) => ({
      id: `inc_sync_${Date.now()}_${i}`,
      uuidShort: `INC-SYNC-${Math.floor(1000 + Math.random() * 9000)}`,
      type: (inc.type as any) || "LANDSLIDE",
      severity: inc.severity || "HIGH",
      roadName: inc.roadName || "NH-10 Corridor",
      corridor: inc.roadName || "NH-10 Corridor",
      location: inc.location || [25.4410, 92.1950],
      state: "Assam",
      detectedTime: "Synchronized just now",
      source: "DRIVER" as const,
      verificationStatus: "VERIFIED" as const,
      active: true,
      description: inc.description || "Synchronized offline report",
      affectedVehiclesCount: 3,
      estimatedClearanceHours: 4
    }));

    setIncidents(prev => [...synced, ...prev]);
    setOfflineIncidents([]);
  };

  const triggerDriverSOS = (_emergencyPayload: any) => {
    setJourney(prev => prev ? { ...prev, status: 'DELAYED', riskScore: 95 } : null);
    setVehicles(prev => prev.map(v => v.registration === 'AS-01-GC-4921' ? { ...v, status: 'EMERGENCY', riskScore: 95 } : v));
  };

  const stepDemoScenario = () => {};
  const resetDemoScenario = () => {};

  // ── Mission Planner actions ──────────────────────────────────────

  const addMission = (m: Mission) => {
    setMissions(prev => [m, ...prev]);
    setAlertTimeline(prev => [
      ...prev,
      `MISSION PLANNED: ${m.missionCode} — ${m.origin} → ${m.destination} on ${new Date(m.departureDatetime).toLocaleDateString('en-IN', { day: '2-digit', month: 'short' })}`
    ]);
  };

  const assignMissionRoute = (missionId: string, routeLabel: string) => {
    let missionCode = '';
    let vehicleReg = '';
    setMissions(prev => prev.map(m => {
      if (m.id !== missionId) return m;
      missionCode = m.missionCode;
      vehicleReg = m.vehicleRegistration;
      return {
        ...m,
        assignedRouteLabel: routeLabel,
        status: 'ASSIGNED' as MissionStatus,
        missionRiskAlert: null,
      };
    }));
    if (missionCode) {
      setAlertTimeline(prev => [
        ...prev,
        `ROUTE ASSIGNED: ${missionCode} → ${routeLabel} approved for ${vehicleReg}`
      ]);
    }
  };

  const updateMissionRoute = (missionId: string, routeLabel: string) => {
    let missionCode = '';
    let vehicleReg = '';
    let newVersion = 1;
    setMissions(prev => prev.map(m => {
      if (m.id !== missionId) return m;
      missionCode = m.missionCode;
      vehicleReg = m.vehicleRegistration;
      newVersion = m.routeVersion + 1;
      return {
        ...m,
        assignedRouteLabel: routeLabel,
        status: 'ASSIGNED' as MissionStatus,
        routeVersion: newVersion,
        missionRiskAlert: null,
      };
    }));
    if (missionCode) {
      setAlertTimeline(prev => [
        ...prev,
        `ROUTE UPDATED: ${missionCode} → ${routeLabel} (v${newVersion}) approved — driver map updated`
      ]);
    }
  };

  return (
    <AppContext.Provider value={{
      vehicles,
      incidents,
      roadSegments,
      journey,
      alertTimeline,
      connectivityMode,
      isDemoRunning,
      demoStep,
      offlineIncidents,
      missions,
      setConnectivityMode,
      startDriverJourney,
      updateJourneyStatus,
      updateJourneyRoute,
      reportIncidentFromDriver,
      addOfflineIncident,
      syncOfflineIncidents,
      triggerDriverSOS,
      setIsDemoRunning,
      setDemoStep,
      stepDemoScenario,
      resetDemoScenario,
      addMission,
      assignMissionRoute,
      updateMissionRoute,
    }}>
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error("useApp must be used within an AppProvider");
  }
  return context;
}
