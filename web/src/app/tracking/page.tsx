"use client";

import { useState, useCallback, useMemo, useEffect } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useApp } from "@/context/AppContext";
import { Navbar } from "@/components/Navbar";
import {
  Vehicle, Incident, EMERGENCY_RESOURCES,
  getVehicleRiskCategory, getVehicleRiskCause, FleetRiskCategory
} from "@/data/nerDemoData";
import {
  Truck, CheckCircle2, Clock, ArrowRight,
  Navigation2, CalendarClock, ShieldAlert, RefreshCw, Layers,
  Phone, MessageSquare, Radio, WifiOff, MapPin, Gauge, Send, X, Shield, Fuel, Activity, AlertTriangle, Info
} from "lucide-react";

const NERMap = dynamic(() => import("@/components/NERMap"), {
  ssr: false,
  loading: () => (
    <div className="w-full h-full min-h-[480px] bg-slate-100 rounded-xl flex items-center justify-center text-slate-400 text-sm">
      <div className="text-center space-y-2">
        <div className="w-6 h-6 border-2 border-slate-300 border-t-blue-600 rounded-full animate-spin mx-auto" />
        <div className="text-xs font-medium">Loading Live Fleet Map…</div>
      </div>
    </div>
  )
});

// ── ENTERPRISE PASTEL STATUS THEMES (FULL CARD BACKGROUND SYSTEM) ────
function getVehicleCardTheme(cat: FleetRiskCategory) {
  switch (cat) {
    case "NORMAL":
      return {
        bg: "bg-[#f0fdf4]", // Very light pastel green
        border: "border-[#bbf7d0]",
        hoverBorder: "hover:border-[#86efac]",
        selectedRing: "ring-2 ring-emerald-600 border-emerald-600 shadow-sm",
        badge: "bg-emerald-100 text-emerald-900 border-emerald-300 font-semibold",
        textPrimary: "text-emerald-950",
        textSecondary: "text-emerald-800",
        textMuted: "text-emerald-700/80",
        whyBoxBg: "bg-white/85 border-emerald-200 text-emerald-950",
        telemetryBoxBg: "bg-white/85 border-emerald-200/90",
        label: "ACTIVE",
        accentHex: "#16a34a"
      };
    case "LOW_RISK":
      return {
        bg: "bg-[#fefce8]", // Very light pastel yellow
        border: "border-[#fef08a]",
        hoverBorder: "hover:border-[#fde047]",
        selectedRing: "ring-2 ring-yellow-600 border-yellow-600 shadow-sm",
        badge: "bg-yellow-100 text-yellow-900 border-yellow-300 font-semibold",
        textPrimary: "text-yellow-950",
        textSecondary: "text-yellow-850",
        textMuted: "text-yellow-750",
        whyBoxBg: "bg-white/85 border-yellow-200 text-yellow-950",
        telemetryBoxBg: "bg-white/85 border-yellow-200/90",
        label: "CAUTION",
        accentHex: "#ca8a04"
      };
    case "MODERATE_RISK":
      return {
        bg: "bg-[#fff7ed]", // Very light pastel orange
        border: "border-[#fed7aa]",
        hoverBorder: "hover:border-[#fdba74]",
        selectedRing: "ring-2 ring-orange-600 border-orange-600 shadow-sm",
        badge: "bg-orange-100 text-orange-950 border-orange-300 font-semibold",
        textPrimary: "text-orange-950",
        textSecondary: "text-orange-900",
        textMuted: "text-orange-800/80",
        whyBoxBg: "bg-white/85 border-orange-200 text-orange-950",
        telemetryBoxBg: "bg-white/85 border-orange-200/90",
        label: "AT RISK",
        accentHex: "#ea580c"
      };
    case "HIGH_RISK":
      return {
        bg: "bg-[#fef2f2]", // Very light pastel red
        border: "border-[#fecdd3]",
        hoverBorder: "hover:border-[#fda4af]",
        selectedRing: "ring-2 ring-rose-600 border-rose-600 shadow-sm",
        badge: "bg-rose-100 text-rose-950 border-rose-300 font-bold",
        textPrimary: "text-rose-950",
        textSecondary: "text-rose-900 font-medium",
        textMuted: "text-rose-800/80",
        whyBoxBg: "bg-white/95 border-rose-300 text-rose-950",
        telemetryBoxBg: "bg-white/90 border-rose-200/90",
        label: "HIGH RISK",
        accentHex: "#dc2626"
      };
    case "OFFLINE":
      return {
        bg: "bg-[#f1f5f9]", // Very light pastel blue-grey
        border: "border-[#cbd5e1]",
        hoverBorder: "hover:border-[#94a3b8]",
        selectedRing: "ring-2 ring-slate-600 border-slate-600 shadow-sm",
        badge: "bg-slate-200 text-slate-800 border-slate-300 font-semibold",
        textPrimary: "text-slate-900",
        textSecondary: "text-slate-700",
        textMuted: "text-slate-500",
        whyBoxBg: "bg-white/85 border-slate-200 text-slate-900",
        telemetryBoxBg: "bg-white/80 border-slate-200",
        label: "OFFLINE",
        accentHex: "#64748b"
      };
    case "EMERGENCY":
      return {
        bg: "bg-[#fff1f2]", // Very light pastel rose with subtle pulse
        border: "border-red-400",
        hoverBorder: "hover:border-red-500",
        selectedRing: "ring-2 ring-red-600 border-red-600 shadow-md animate-pulse",
        badge: "bg-red-200 text-red-950 border-red-400 font-bold",
        textPrimary: "text-red-950",
        textSecondary: "text-red-900 font-semibold",
        textMuted: "text-red-800/80",
        whyBoxBg: "bg-white/95 border-red-300 text-red-950",
        telemetryBoxBg: "bg-white/95 border-red-300",
        label: "EMERGENCY SOS",
        accentHex: "#ef4444"
      };
  }
}

export default function LiveFleetPage() {
  const {
    vehicles, incidents, roadSegments, updateJourneyRoute
  } = useApp();

  // Dynamic live vehicles state with periodic realistic telemetry stream
  const [liveVehicles, setLiveVehicles] = useState<Vehicle[]>(vehicles);

  useEffect(() => {
    setLiveVehicles(vehicles);
  }, [vehicles]);

  // Subtle realistic live telemetry stream
  useEffect(() => {
    const interval = setInterval(() => {
      setLiveVehicles(prev => prev.map(v => {
        if (v.connectivity === "OFFLINE" || v.status === "EMERGENCY") return v;
        const speedDelta = (Math.random() - 0.5) * 2;
        const newSpeed = Math.max(15, Math.min(65, Math.round(v.speedKmh + speedDelta)));
        return {
          ...v,
          speedKmh: newSpeed
        };
      }));
    }, 4000);
    return () => clearInterval(interval);
  }, []);

  // Selected vehicle (Default: v1 / TRK-101 for immediate interactivity)
  const [selectedVehicleId, setSelectedVehicleId] = useState<string | null>("v1");
  const [selectedIncident, setSelectedIncident] = useState<Incident | null>(null);

  // Communication & Action Modals state
  const [smsModalOpen, setSmsModalOpen] = useState(false);
  const [smsText, setSmsText] = useState("Caution: Approaching connectivity gap near mountain pass. Maintain standard convoy speed.");
  const [smsSentSuccess, setSmsSentSuccess] = useState(false);
  const [callModalOpen, setCallModalOpen] = useState(false);
  const [rerouteNotice, setRerouteNotice] = useState<string | null>(null);

  // Active selected vehicle derived from liveVehicles
  const selectedVehicle = useMemo(() => {
    if (!selectedVehicleId) return null;
    return liveVehicles.find(v => v.id === selectedVehicleId) || null;
  }, [liveVehicles, selectedVehicleId]);

  // ── KPI Overview Calculations ──────────────────────────────────────
  const lowRiskCount = useMemo(() => liveVehicles.filter(v => getVehicleRiskCategory(v) === "LOW_RISK").length, [liveVehicles]);
  const modRiskCount = useMemo(() => liveVehicles.filter(v => getVehicleRiskCategory(v) === "MODERATE_RISK").length, [liveVehicles]);
  const highRiskCount = useMemo(() => liveVehicles.filter(v => getVehicleRiskCategory(v) === "HIGH_RISK" || getVehicleRiskCategory(v) === "EMERGENCY").length, [liveVehicles]);
  const offlineCount = useMemo(() => liveVehicles.filter(v => getVehicleRiskCategory(v) === "OFFLINE").length, [liveVehicles]);

  const atRiskTotal = lowRiskCount + modRiskCount + highRiskCount; // 23 in reference
  const totalFleet = 126;
  const activeVehicles = 100;
  const delayedVehicles = 20;

  // Selected vehicle theme & derived risk cause
  const selectedRiskCat: FleetRiskCategory | null = selectedVehicle ? getVehicleRiskCategory(selectedVehicle) : null;
  const selectedTheme = selectedRiskCat ? getVehicleCardTheme(selectedRiskCat) : null;
  const selectedRiskCause = selectedVehicle ? getVehicleRiskCause(selectedVehicle, incidents) : null;

  // Dynamic Map Center & Zoom focused on selected vehicle
  const mapCenter: [number, number] = selectedVehicle
    ? selectedVehicle.location
    : selectedIncident
    ? selectedIncident.location
    : [26.0000, 92.5000];

  const mapZoom = (selectedVehicle || selectedIncident) ? 9 : 7;

  // Contextual POIs (Hospitals, Fuel Stations, Police) along or near the selected truck route
  const nearbyPois = useMemo(() => {
    if (!selectedVehicle) return EMERGENCY_RESOURCES.slice(0, 4);
    const [vLat, vLon] = selectedVehicle.location;
    return EMERGENCY_RESOURCES.filter(er => {
      const dLat = Math.abs(er.location[0] - vLat);
      const dLon = Math.abs(er.location[1] - vLon);
      return dLat < 1.6 && dLon < 1.6;
    });
  }, [selectedVehicle]);

  // Handle Reroute — fetch real road route from OSRM
  const handleTriggerReroute = async () => {
    if (!selectedVehicle) return;

    // Helper: decode OSRM polyline5 in the browser
    const decodePolyline = (encoded: string): [number, number][] => {
      let index = 0, lat = 0, lng = 0;
      const coords: [number, number][] = [];
      while (index < encoded.length) {
        let shift = 0, result = 0, byte: number;
        do { byte = encoded.charCodeAt(index++) - 63; result |= (byte & 0x1f) << shift; shift += 5; } while (byte >= 0x20);
        lat += (result & 1) ? ~(result >> 1) : (result >> 1);
        shift = 0; result = 0;
        do { byte = encoded.charCodeAt(index++) - 63; result |= (byte & 0x1f) << shift; shift += 5; } while (byte >= 0x20);
        lng += (result & 1) ? ~(result >> 1) : (result >> 1);
        coords.push([lng / 1e5, lat / 1e5]);
      }
      return coords;
    };

    try {
      // Try backend first (Valhalla/OSRM)
      const currentLon = selectedVehicle.location[1];
      const currentLat = selectedVehicle.location[0];
      const destCoord = selectedVehicle.route[selectedVehicle.route.length - 1];
      const osrmUrl = `https://router.project-osrm.org/route/v1/driving/${currentLon},${currentLat};${destCoord[0]},${destCoord[1]}?overview=full&geometries=polyline&steps=false`;
      const osrmRes = await fetch(osrmUrl);
      const osrmData = await osrmRes.json();
      if (osrmData?.code === "Ok" && osrmData?.routes?.length > 0) {
        const coords = decodePolyline(osrmData.routes[0].geometry);
        updateJourneyRoute(selectedVehicle.id, "Road-based Bypass Corridor", coords, 28, 420);
      } else {
        // Fallback: keep vehicle's existing real road route
        updateJourneyRoute(selectedVehicle.id, "Current Road Route", selectedVehicle.route, 30, 440);
      }
    } catch {
      updateJourneyRoute(selectedVehicle.id, "Current Road Route", selectedVehicle.route, 30, 440);
    }
    setRerouteNotice(`Reroute command dispatched to ${selectedVehicle.registration} (${selectedVehicle.driver})`);
    setTimeout(() => setRerouteNotice(null), 4500);
  };

  const handleSendSms = (e: React.FormEvent) => {
    e.preventDefault();
    setSmsSentSuccess(true);
    setTimeout(() => {
      setSmsSentSuccess(false);
      setSmsModalOpen(false);
    }, 1800);
  };

  return (
    <div className="flex-1 flex flex-col min-w-0 overflow-y-auto bg-[#f8fafc]">
      <Navbar
        title="Live Fleet & GIS Tracking"
        description="Real-time GPS telemetry, corridor risk synchronization, and proactive offline intelligence across Northeast India."
        actions={
          <Link href="/plan" className="btn-primary flex items-center gap-1.5 text-xs font-bold">
            <CalendarClock className="w-3.5 h-3.5" strokeWidth={2} />
            Plan Fleet
          </Link>
        }
      />

      <div className="p-4 sm:p-5 space-y-4 max-w-[1600px] mx-auto w-full">

        {/* ── 1. LIVE FLEET HEADER + VISIBLE 5-KPI OVERVIEW STRIP ─── */}
        <div className="space-y-2.5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-blue-600 animate-pulse" />
              <h1 className="text-base font-extrabold text-slate-900 uppercase tracking-tight">Live Fleet</h1>
            </div>
            <div className="flex items-center gap-1.5 text-xs text-slate-500 font-mono">
              <Activity className="w-3.5 h-3.5 text-emerald-600 animate-pulse" />
              <span>Fleet Telemetry Stream Active</span>
            </div>
          </div>

          {/* EXACT FIVE KPI BOXES ABOVE THE MAP */}
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
            {/* 1. TOTAL FLEET */}
            <div className="bg-white border border-slate-200/90 rounded-2xl p-4 shadow-xs">
              <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">TOTAL FLEET</div>
              <div className="text-2xl sm:text-3xl font-black text-slate-900 mt-1">{totalFleet}</div>
              <div className="text-[10px] text-slate-500 font-mono mt-0.5">Commercial fleet</div>
            </div>

            {/* 2. ACTIVE VEHICLES */}
            <div className="bg-[#f0fdf4] border border-[#bbf7d0] rounded-2xl p-4 shadow-xs">
              <div className="text-[10px] font-bold text-emerald-800 uppercase tracking-wider">ACTIVE VEHICLES</div>
              <div className="text-2xl sm:text-3xl font-black text-emerald-700 mt-1">{activeVehicles}</div>
              <div className="text-[10px] text-emerald-800/80 font-mono mt-0.5">En route on corridor</div>
            </div>

            {/* 3. AT RISK (SUM OF 3 TYPES OF RISK: LOW + MODERATE + HIGH RISK) */}
            <div className="bg-[#fff7ed] border border-[#fed7aa] rounded-2xl p-4 shadow-xs relative">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-bold text-orange-900 uppercase tracking-wider">AT RISK</span>
                <span className="text-[9px] font-mono font-bold px-1.5 py-0.5 rounded-full bg-orange-200 text-orange-950" title="Sum of 3 types of risk: Low Risk + Moderate Risk + High Risk">
                  Σ 3 Types
                </span>
              </div>
              <div className="text-2xl sm:text-3xl font-black text-orange-600 mt-1">{atRiskTotal}</div>
              <div className="text-[10px] text-orange-850 font-mono mt-0.5">
                {lowRiskCount} Caution + {modRiskCount} At Risk + {highRiskCount} High Risk
              </div>
            </div>

            {/* 4. DELAYED */}
            <div className="bg-[#fefce8] border border-[#fef08a] rounded-2xl p-4 shadow-xs">
              <div className="text-[10px] font-bold text-yellow-900 uppercase tracking-wider">DELAYED</div>
              <div className="text-2xl sm:text-3xl font-black text-yellow-700 mt-1">{delayedVehicles}</div>
              <div className="text-[10px] text-yellow-850 font-mono mt-0.5">Bottleneck delays</div>
            </div>

            {/* 5. OFFLINE */}
            <div className="bg-[#f1f5f9] border border-[#cbd5e1] rounded-2xl p-4 shadow-xs">
              <div className="text-[10px] font-bold text-slate-600 uppercase tracking-wider">OFFLINE</div>
              <div className="text-2xl sm:text-3xl font-black text-slate-700 mt-1">{offlineCount || 4}</div>
              <div className="text-[10px] text-slate-500 font-mono mt-0.5">SMS / P2P fallback</div>
            </div>
          </div>
        </div>

        {/* ── REROUTE NOTICE BANNER ─── */}
        {rerouteNotice && (
          <div className="bg-[#f0fdf4] border border-[#86efac] rounded-xl px-4 py-2.5 flex items-center justify-between text-xs text-emerald-950 shadow-sm animate-fadeIn">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              <span className="font-bold">{rerouteNotice}</span>
            </div>
            <span className="font-mono text-[10px] text-emerald-800">Map route updated</span>
          </div>
        )}

        {/* ── 2. CENTRAL COMPONENT: EXISTING MAP (LEFT) + FULLY TINTED TELEMETRY CARD (RIGHT) ─── */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">

          {/* ── CENTRAL MAP COMPONENT (2 COLS) ─── */}
          <div className="lg:col-span-2 flex flex-col bg-white border border-slate-200/90 rounded-2xl p-3.5 shadow-sm space-y-3">
            <div className="flex items-center justify-between px-1">
              <div className="flex items-center gap-2">
                <Navigation2 className="w-4 h-4 text-blue-600" />
                <span className="text-xs font-bold text-slate-900">NER Regional Live Map</span>
                <span className="text-[11px] text-slate-400 font-mono">
                  {selectedVehicle ? `• Selected: ${selectedVehicle.registration} (${selectedVehicle.driver})` : "• Click any vehicle marker to view its route"}
                </span>
              </div>
              {selectedVehicle && (
                <button
                  onClick={() => setSelectedVehicleId(null)}
                  className="text-[11px] text-slate-400 hover:text-slate-700 underline font-mono"
                >
                  Clear Route Selection
                </button>
              )}
            </div>

            <div className="h-[530px] rounded-xl overflow-hidden relative surface-raised border border-slate-200">
              <NERMap
                vehicles={liveVehicles}
                incidents={incidents}
                roadSegments={roadSegments}
                emergencyResources={nearbyPois}
                selectedVehicle={selectedVehicle}
                selectedIncident={selectedIncident}
                selectedStateCenter={mapCenter}
                selectedStateZoom={mapZoom}
                onSelectVehicle={(v) => {
                  setSelectedVehicleId(v.id);
                  setSelectedIncident(null);
                }}
                onSelectIncident={(inc) => {
                  setSelectedIncident(inc);
                }}
              />
            </div>
          </div>

          {/* ── 3. LIVE FLEET TELEMETRY PANEL — FULL PASTEL STATUS BACKGROUND CONTAINER ─── */}
          <div className={`flex flex-col ${selectedTheme?.bg || "bg-white"} border ${selectedTheme?.border || "border-slate-200"} rounded-2xl p-4 shadow-sm space-y-3.5 overflow-y-auto max-h-[590px] transition-colors duration-200`}>
            
            {/* Header */}
            <div className={`flex items-center justify-between border-b ${selectedTheme?.border || "border-slate-200"} pb-2.5`}>
              <div className="flex items-center gap-2">
                <Truck className="w-4 h-4 text-blue-600" />
                <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider">LIVE FLEET TELEMETRY</h3>
              </div>
              <span className={`text-[10px] font-mono px-2 py-0.5 rounded-full border ${selectedTheme?.badge || "bg-slate-100 text-slate-700 border-slate-300"}`}>
                {selectedTheme?.label || "No Selection"}
              </span>
            </div>

            {!selectedVehicle ? (
              <div className="py-24 text-center space-y-2 text-slate-400">
                <Truck className="w-8 h-8 mx-auto text-slate-300" />
                <p className="text-xs font-semibold text-slate-600">Select a vehicle on the map to view live telemetry.</p>
                <p className="text-[11px] text-slate-400">Click any colored marker on the map or select a fleet card below.</p>
              </div>
            ) : (
              <div className="space-y-3 text-xs">

                {/* Primary Telemetry Grid Container */}
                <div className={`p-3.5 rounded-xl border ${selectedTheme?.telemetryBoxBg || "bg-white/80 border-slate-200"} space-y-2.5 shadow-2xs`}>
                  <div className="flex items-center justify-between border-b border-black/[0.04] pb-2">
                    <div>
                      <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">VEHICLE ID</div>
                      <div className={`text-base font-black font-mono tracking-tight ${selectedTheme?.textPrimary || "text-slate-900"}`}>{selectedVehicle.registration}</div>
                    </div>
                    <div className="text-right">
                      <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">OPERATIONAL STATUS</div>
                      <span className={`text-[10px] px-2 py-0.5 rounded-md border font-mono ${selectedTheme?.badge}`}>
                        {selectedTheme?.label}
                      </span>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2 text-[11px]">
                    <div>
                      <span className="text-slate-400 block text-[10px]">DRIVER</span>
                      <span className="font-bold text-slate-900">{selectedVehicle.driver}</span>
                    </div>
                    <div>
                      <span className="text-slate-400 block text-[10px]">CONTACT</span>
                      <span className="font-mono text-blue-700 font-semibold">{selectedVehicle.driverPhone}</span>
                    </div>
                    <div className="col-span-2">
                      <span className="text-slate-400 block text-[10px]">CURRENT CORRIDOR</span>
                      <span className="font-semibold text-slate-900">{selectedVehicle.origin} <span className="text-slate-400">→</span> {selectedVehicle.destination}</span>
                    </div>
                    <div className="col-span-2">
                      <span className="text-slate-400 block text-[10px]">CURRENT LOCATION</span>
                      <span className="font-mono text-slate-800 font-semibold truncate block">{selectedVehicle.currentRoad}</span>
                    </div>
                    <div>
                      <span className="text-slate-400 block text-[10px]">SPEED</span>
                      <span className="font-mono font-bold text-slate-900">{selectedVehicle.speedKmh} km/h</span>
                    </div>
                    <div>
                      <span className="text-slate-400 block text-[10px]">EST. ETA</span>
                      <span className="font-mono font-bold text-slate-900">{selectedVehicle.etaMinutes} min</span>
                    </div>
                  </div>
                </div>

                {/* ── ROUTE-BASED RISK REASON / CURRENT CONDITION SECTION (CRITICAL) ── */}
                {selectedRiskCause && (
                  <div className={`p-3 rounded-xl border ${selectedTheme?.whyBoxBg} space-y-1.5 shadow-2xs`}>
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-bold uppercase tracking-wider flex items-center gap-1.5">
                        <AlertTriangle className={`w-3.5 h-3.5 ${selectedRiskCause.isDisrupted ? "text-amber-600" : "text-emerald-600"}`} />
                        <span>CURRENT CONDITION</span>
                      </span>
                      <span className={`text-[9px] font-mono font-semibold px-1.5 py-0.2 rounded ${selectedRiskCause.isDisrupted ? "bg-amber-100 text-amber-900" : "bg-emerald-100 text-emerald-900"}`}>
                        {selectedRiskCause.isDisrupted ? "HAZARD ACTIVE" : "ROUTE CLEAR"}
                      </span>
                    </div>

                    <div className="text-[12px] font-bold leading-snug">
                      <span className="text-slate-400 text-[10px] font-semibold block uppercase">WHY</span>
                      {selectedRiskCause.why}
                    </div>

                    <div className="text-[10.5px] text-slate-600 font-mono leading-tight pt-0.5 border-t border-black/[0.04]">
                      {selectedRiskCause.proximity}
                    </div>
                  </div>
                )}

                {/* Emergency SOS Banner (if vehicle is in Emergency) */}
                {selectedVehicle.status === "EMERGENCY" && (
                  <div className="bg-[#fee2e2] border border-red-300 p-3 rounded-xl space-y-2 animate-pulse">
                    <div className="flex items-center gap-1.5 text-xs font-bold text-red-950">
                      <ShieldAlert className="w-4 h-4 text-red-600" />
                      <span>EMERGENCY SOS TRIGGERED</span>
                    </div>
                    <p className="text-[11px] text-red-900 leading-tight">
                      Vehicle transmitted emergency SOS signal near {selectedVehicle.currentRoad}.
                    </p>
                    <div className="flex gap-2 pt-1">
                      <button
                        onClick={() => setCallModalOpen(true)}
                        className="btn-danger text-xs flex-1 py-1.5 font-bold"
                      >
                        CALL DRIVER
                      </button>
                      <button
                        onClick={handleTriggerReroute}
                        className="btn-secondary text-xs flex-1 py-1.5 font-bold border-red-300 text-red-800"
                      >
                        REROUTE
                      </button>
                    </div>
                  </div>
                )}

                {/* Proactive Offline Connectivity Alert (e.g. for TRK-101 / approaching gap) */}
                {(selectedVehicle.registration === "TRK-101" || selectedVehicle.connectivity === "SMS_ONLY" || selectedVehicle.connectivity === "PEER_RELAY") && (
                  <div className="bg-[#fef9c3] border border-yellow-300 p-3 rounded-xl space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-bold text-yellow-950 uppercase tracking-wider flex items-center gap-1">
                        <WifiOff className="w-3.5 h-3.5 text-yellow-800" /> CONNECTIVITY ALERT
                      </span>
                      <span className="text-[10px] font-mono font-bold px-1.5 py-0.2 rounded bg-yellow-200 text-yellow-950">
                        23 min
                      </span>
                    </div>
                    <p className="text-[11px] text-yellow-950 leading-relaxed">
                      Vehicle <strong>{selectedVehicle.registration}</strong> is expected to enter an offline-prone area in approximately <strong>23 minutes</strong>.
                    </p>
                    <div className="text-[10px] text-yellow-900 font-semibold">
                      Recommended action: Contact driver before entering the connectivity gap.
                    </div>
                    <div className="flex gap-2 pt-1">
                      <button
                        onClick={() => { setSmsModalOpen(true); }}
                        className="bg-yellow-700 hover:bg-yellow-800 text-white font-bold text-xs py-1.5 px-3 rounded-lg flex-1 flex items-center justify-center gap-1 shadow-xs"
                      >
                        <MessageSquare className="w-3 h-3" /> SMS
                      </button>
                      <button
                        onClick={() => setCallModalOpen(true)}
                        className="bg-white hover:bg-yellow-50 text-yellow-950 border border-yellow-300 font-bold text-xs py-1.5 px-3 rounded-lg flex-1 flex items-center justify-center gap-1"
                      >
                        <Phone className="w-3 h-3" /> CALL
                      </button>
                    </div>
                  </div>
                )}

                {/* Quick Communication Actions (SMS, CALL, REROUTE) */}
                <div className="space-y-1.5 pt-1">
                  <div className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">QUICK COMMUNICATION</div>
                  <div className="grid grid-cols-3 gap-2">
                    <button
                      onClick={() => setSmsModalOpen(true)}
                      className="btn-secondary py-2 text-xs font-bold flex items-center justify-center gap-1 bg-white hover:bg-blue-50 hover:text-blue-700 hover:border-blue-300 shadow-2xs"
                    >
                      <MessageSquare className="w-3.5 h-3.5 text-blue-600" />
                      <span>SMS</span>
                    </button>
                    <button
                      onClick={() => setCallModalOpen(true)}
                      className="btn-secondary py-2 text-xs font-bold flex items-center justify-center gap-1 bg-white hover:bg-emerald-50 hover:text-emerald-700 hover:border-emerald-300 shadow-2xs"
                    >
                      <Phone className="w-3.5 h-3.5 text-emerald-600" />
                      <span>CALL</span>
                    </button>
                    <button
                      onClick={handleTriggerReroute}
                      className="btn-secondary py-2 text-xs font-bold flex items-center justify-center gap-1 bg-white hover:bg-amber-50 hover:text-amber-800 hover:border-amber-300 shadow-2xs"
                    >
                      <RefreshCw className="w-3.5 h-3.5 text-amber-600" />
                      <span>REROUTE</span>
                    </button>
                  </div>
                </div>

                {/* Nearby Route POIs (Hospitals, Fuel Stations) */}
                {nearbyPois.length > 0 && (
                  <div className={`p-2.5 rounded-xl border ${selectedTheme?.telemetryBoxBg || "bg-white/80 border-slate-200"} space-y-1.5 shadow-2xs`}>
                    <div className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">
                      Nearby Route POIs
                    </div>
                    <div className="space-y-1">
                      {nearbyPois.slice(0, 3).map(er => (
                        <div key={er.id} className="flex items-center justify-between text-[11px] py-1 border-b border-black/[0.04] last:border-0">
                          <div className="flex items-center gap-1.5">
                            {er.type === "HOSPITAL" ? <Shield className="w-3 h-3 text-red-500" /> : er.type === "FUEL_STATION" ? <Fuel className="w-3 h-3 text-blue-500" /> : <ShieldAlert className="w-3 h-3 text-indigo-500" />}
                            <span className="font-semibold text-slate-800 truncate max-w-[140px]">{er.name}</span>
                          </div>
                          <span className="text-[10px] font-mono text-slate-500">{er.distanceKm} km</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

              </div>
            )}
          </div>

        </div>

        {/* ── 4. FLEET VEHICLE CARDS — FULL PASTEL STATUS + "WHY" REASON SYSTEM ─── */}
        <div className="bg-white border border-slate-200/90 rounded-2xl p-4 shadow-sm space-y-3">
          <div className="flex items-center justify-between border-b border-slate-200/60 pb-2.5">
            <div className="flex items-center gap-2">
              <Truck className="w-4 h-4 text-blue-600" />
              <h2 className="text-xs font-bold text-slate-900 uppercase tracking-wide">
                Fleet Roster & Operational Cards ({liveVehicles.length} Trucks Monitored)
              </h2>
            </div>
            <span className="text-[11px] text-slate-400 font-mono">
              Click card to select truck, focus map & display route
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
            {liveVehicles.map((v) => {
              const cat = getVehicleRiskCategory(v);
              const theme = getVehicleCardTheme(cat);
              const cause = getVehicleRiskCause(v, incidents);
              const isSelected = selectedVehicle?.id === v.id;

              return (
                <button
                  key={v.id}
                  type="button"
                  onClick={() => {
                    setSelectedVehicleId(v.id);
                    setSelectedIncident(null);
                  }}
                  className={`text-left p-3.5 rounded-2xl border transition-all relative ${theme.bg} ${theme.border} ${theme.hoverBorder} ${
                    isSelected ? theme.selectedRing : "shadow-xs hover:shadow-sm"
                  } flex flex-col justify-between`}
                >
                  <div className="space-y-2">
                    {/* Row 1: Vehicle ID & Operational Status */}
                    <div className="flex items-center justify-between">
                      <span className={`font-mono font-bold text-xs tracking-tight ${theme.textPrimary}`}>
                        {v.registration}
                      </span>
                      <span className={`text-[9px] font-mono px-2 py-0.5 rounded-md border ${theme.badge}`}>
                        {theme.label}
                      </span>
                    </div>

                    {/* Row 2: Driver Name & Corridor */}
                    <div>
                      <div className={`text-[12px] font-bold truncate ${theme.textPrimary}`}>
                        {v.driver}
                      </div>
                      <div className={`text-[10px] truncate ${theme.textSecondary}`}>
                        {v.origin.split(" ")[0]} → {v.destination.split(" ")[0]} · <span className="font-mono">{v.currentRoad}</span>
                      </div>
                    </div>

                    {/* Row 3: "WHY" / Current Condition Box */}
                    <div className={`p-2 rounded-xl border ${theme.whyBoxBg} space-y-0.5 shadow-2xs`}>
                      <div className="text-[9px] font-bold text-slate-400 uppercase tracking-wider flex items-center justify-between">
                        <span>WHY</span>
                        <span className={`w-1.5 h-1.5 rounded-full ${cause.isDisrupted ? "bg-amber-500" : "bg-emerald-500"}`} />
                      </div>
                      <div className="text-[11px] font-bold leading-snug line-clamp-1">
                        {cause.why}
                      </div>
                      <div className="text-[9.5px] text-slate-500 font-mono truncate">
                        {cause.proximity}
                      </div>
                    </div>
                  </div>

                  {/* Row 4: Compact Telemetry Row */}
                  <div className="flex items-center justify-between text-[10px] font-mono pt-2 mt-2 border-t border-black/[0.05] text-slate-600">
                    <div>
                      <span className="text-slate-400 text-[9px] block">Speed</span>
                      <strong className="text-slate-900">{v.speedKmh} km/h</strong>
                    </div>
                    <div>
                      <span className="text-slate-400 text-[9px] block">ETA</span>
                      <strong className="text-slate-900">{v.etaMinutes}m</strong>
                    </div>
                    <div className="text-right">
                      <span className="text-slate-400 text-[9px] block">Signal</span>
                      <strong className="text-blue-700">{v.connectivity}</strong>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

      </div>

      {/* ── SMS COMPOSITION MODAL ─── */}
      {smsModalOpen && selectedVehicle && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-2xl w-full max-w-md shadow-2xl p-5 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <div className="flex items-center gap-2">
                <MessageSquare className="w-4 h-4 text-blue-600" />
                <h3 className="text-sm font-bold text-slate-900">Dispatch SMS to Driver</h3>
              </div>
              <button
                onClick={() => setSmsModalOpen(false)}
                className="text-slate-400 hover:text-slate-700 p-1 rounded-lg text-lg leading-none"
              >
                ×
              </button>
            </div>

            <div className="bg-slate-50 rounded-xl p-3 text-xs space-y-1 font-mono">
              <div>Recipient: <strong className="text-slate-900">{selectedVehicle.driver}</strong> ({selectedVehicle.driverPhone})</div>
              <div>Truck ID: <strong className="text-blue-700">{selectedVehicle.registration}</strong></div>
              <div>Current Location: <span className="text-slate-600">{selectedVehicle.currentRoad}</span></div>
            </div>

            <form onSubmit={handleSendSms} className="space-y-3 text-xs">
              <label className="font-bold text-slate-700 block">SMS Message Payload</label>
              <textarea
                value={smsText}
                onChange={(e) => setSmsText(e.target.value)}
                rows={3}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-mono text-slate-900 focus:outline-none focus:border-blue-500 focus:bg-white resize-none"
              />

              <div className="flex gap-1.5 flex-wrap">
                <button
                  type="button"
                  onClick={() => setSmsText("Caution: Approaching connectivity gap near mountain pass. Maintain standard convoy speed.")}
                  className="text-[10px] px-2 py-1 rounded bg-slate-100 text-slate-600 border border-slate-200 hover:bg-slate-200"
                >
                  Offline Warning Preset
                </button>
                <button
                  type="button"
                  onClick={() => setSmsText("Advisory: Heavy monsoon rainfall ahead. Reduce speed and confirm checkpoint arrival.")}
                  className="text-[10px] px-2 py-1 rounded bg-slate-100 text-slate-600 border border-slate-200 hover:bg-slate-200"
                >
                  Weather Advisory Preset
                </button>
              </div>

              {smsSentSuccess && (
                <div className="bg-emerald-50 text-emerald-800 border border-emerald-200 rounded-lg p-2.5 text-center font-bold text-xs flex items-center justify-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  SMS Transmitted & Synchronized via Gateway Outbox!
                </div>
              )}

              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setSmsModalOpen(false)}
                  className="btn-secondary flex-1 py-2 font-bold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="btn-primary flex-1 py-2 font-bold flex items-center justify-center gap-1.5"
                >
                  <Send className="w-3.5 h-3.5" />
                  Transmit SMS
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ── DIRECT CALL DIALOG ─── */}
      {callModalOpen && selectedVehicle && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-2xl w-full max-w-sm shadow-2xl p-5 space-y-4 text-center">
            <div className="w-12 h-12 rounded-full bg-emerald-50 border border-emerald-200 flex items-center justify-center text-emerald-600 mx-auto">
              <Phone className="w-6 h-6" />
            </div>

            <div>
              <h3 className="text-sm font-bold text-slate-900">Direct Driver Voice Line</h3>
              <p className="text-xs text-slate-500 mt-0.5">Connecting to {selectedVehicle.driver}</p>
            </div>

            <div className="bg-slate-50 border border-slate-200 p-3 rounded-xl font-mono text-sm font-bold text-slate-900">
              {selectedVehicle.driverPhone}
            </div>

            <div className="text-[11px] text-slate-500 font-mono">
              Vehicle: {selectedVehicle.registration} · Corridor: {selectedVehicle.currentRoad}
            </div>

            <div className="flex gap-2 pt-2">
              <button
                onClick={() => setCallModalOpen(false)}
                className="btn-secondary flex-1 py-2 text-xs font-bold"
              >
                Close
              </button>
              <a
                href={`tel:${selectedVehicle.driverPhone.replace(/\s+/g, '')}`}
                onClick={() => setCallModalOpen(false)}
                className="btn-primary flex-1 py-2 text-xs font-bold flex items-center justify-center gap-1"
              >
                <Phone className="w-3.5 h-3.5" />
                Call Now
              </a>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
