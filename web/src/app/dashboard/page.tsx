"use client";

import { useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useApp } from "@/context/AppContext";
import { Navbar } from "@/components/Navbar";
import { Vehicle, Incident } from "@/data/nerDemoData";
import {
  Truck, AlertTriangle, CheckCircle2, Clock, ArrowRight,
  Navigation2, CalendarClock, ShieldCheck, RefreshCw
} from "lucide-react";

const NERMap = dynamic(() => import("@/components/NERMap"), {
  ssr: false,
  loading: () => (
    <div className="w-full h-full min-h-[400px] bg-slate-100 rounded-xl flex items-center justify-center text-slate-400 text-sm">
      <div className="text-center space-y-2">
        <div className="w-6 h-6 border-2 border-slate-300 border-t-blue-500 rounded-full animate-spin mx-auto" />
        <div className="text-xs">Loading map…</div>
      </div>
    </div>
  )
});

const STATUS_DOT: Record<string, string> = {
  NORMAL:    "bg-blue-500",
  DELAYED:   "bg-amber-500",
  AT_RISK:   "bg-orange-500",
  EMERGENCY: "bg-red-500",
};

const SEV_COLOR: Record<string, string> = {
  LOW:      "text-emerald-600",
  MEDIUM:   "text-amber-600",
  HIGH:     "text-orange-600",
  CRITICAL: "text-red-600",
};

export default function DashboardPage() {
  const {
    vehicles, incidents, roadSegments, missions,
    updateJourneyRoute
  } = useApp();

  const [selectedVehicle, setSelectedVehicle]   = useState<Vehicle | null>(null);
  const [selectedIncident, setSelectedIncident] = useState<Incident | null>(null);
  const [rerouteConfirmed, setRerouteConfirmed] = useState(false);
  const [isRerouting, setIsRerouting] = useState(false);

  const mapCenter: [number, number] = selectedVehicle
    ? selectedVehicle.location
    : selectedIncident
    ? selectedIncident.location
    : [26.0, 92.5];
  const mapZoom = (selectedVehicle || selectedIncident) ? 9 : 7;

  const atRisk    = vehicles.filter(v => v.status === "AT_RISK" || v.status === "EMERGENCY").length;
  const delayed   = vehicles.filter(v => v.status === "DELAYED").length;
  const available = vehicles.filter(v => v.status === "NORMAL").length;
  const missionAlerts = missions.filter(m => m.missionRiskAlert);
  const activeIncidents = incidents.filter(i => i.active);

  const handleReroute = async () => {
    const target = selectedVehicle || vehicles.find(v => v.status === "AT_RISK" || v.status === "EMERGENCY");
    if (!target) return;
    setIsRerouting(true);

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
      const res = await fetch(`${process.env.NEXT_PUBLIC_BACKEND_URL || "http://localhost:8000"}/api/v1/optimize_route`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          origin: [target.location[1], target.location[0]], // [lon, lat]
          destination: target.route[target.route.length - 1], // [lon, lat]
          stops: []
        }),
      });
      if (res.ok) {
         const geojson = await res.json();
         updateJourneyRoute(target.id, "Dynamic Hazard Bypass", geojson.geometry.coordinates, 25, target.etaMinutes + 45);
      } else {
         throw new Error("Backend unavailable");
      }
    } catch(e) {
         // Fallback: fetch real road route from public OSRM API
         try {
           const currentLon = target.location[1];
           const currentLat = target.location[0];
           const destCoord = target.route[target.route.length - 1];
           const osrmUrl = `https://router.project-osrm.org/route/v1/driving/${currentLon},${currentLat};${destCoord[0]},${destCoord[1]}?overview=full&geometries=polyline&steps=false`;
           const osrmRes = await fetch(osrmUrl);
           const osrmData = await osrmRes.json();
           if (osrmData?.code === "Ok" && osrmData?.routes?.length > 0) {
             const coords = decodePolyline(osrmData.routes[0].geometry);
             updateJourneyRoute(target.id, "Road-based Bypass Route", coords, 30, target.etaMinutes + 50);
           } else {
             throw new Error("OSRM also failed");
           }
         } catch {
           // Last-resort: use vehicle's existing route (no random straight lines)
           updateJourneyRoute(target.id, "Current Route (No Change)", target.route, 40, target.etaMinutes + 30);
         }
    }
    setIsRerouting(false);
    setRerouteConfirmed(true);
    setTimeout(() => setRerouteConfirmed(false), 4000);
  };

  return (
    <div className="flex-1 flex flex-col min-w-0 overflow-hidden bg-[#f4f6f9]">
      <Navbar
        title="Operations Overview"
        description="Monitor fleet movement, road accessibility and route risks across Northeast India."
        actions={
          <Link href="/plan" className="btn-primary flex items-center gap-1.5 text-xs">
            <CalendarClock className="w-3.5 h-3.5" strokeWidth={2} />
            Plan Fleet
          </Link>
        }
      />

      <div className="flex-1 flex min-h-0 overflow-hidden">

        {/* ── LEFT PANEL ─── */}
        <div className="w-64 bg-white border-r border-black/[0.06] flex flex-col overflow-hidden">

          {/* KPI summary */}
          <div className="p-4 border-b border-black/[0.06] space-y-1">
            <div className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider mb-2">Fleet Status</div>
            {[
              { label: "Active vehicles",  value: vehicles.length, className: "text-slate-900" },
              { label: "At risk / delayed", value: atRisk + delayed, className: atRisk + delayed > 0 ? "text-amber-600 font-bold" : "text-slate-900" },
              { label: "Planned missions", value: missions.length, className: "text-blue-600" },
              { label: "Active incidents", value: activeIncidents.length, className: activeIncidents.length > 0 ? "text-orange-600 font-bold" : "text-slate-900" },
            ].map(k => (
              <div key={k.label} className="flex items-center justify-between py-1.5">
                <span className="text-xs text-slate-500">{k.label}</span>
                <span className={`text-sm font-bold ${k.className}`}>{k.value}</span>
              </div>
            ))}
          </div>

          {/* Vehicle list */}
          <div className="flex-1 overflow-y-auto">
            <div className="px-4 py-3 text-[10px] font-semibold text-slate-400 uppercase tracking-wider">
              Vehicles ({vehicles.length})
            </div>
            {vehicles.map(v => {
              const isSelected = selectedVehicle?.id === v.id;
              const assignedMission = missions.find(x => x.vehicleRegistration === v.registration && x.assignedRouteLabel && x.status !== 'COMPLETE');
              let statusText: string = v.status;
              let statusColor = STATUS_DOT[v.status]?.replace("bg-","text-") || "text-slate-400";
              let originDestText = `${v.origin} → ${v.destination}`;
              
              if (assignedMission) {
                const daysAhead = Math.round((new Date(assignedMission.departureDatetime).getTime() - Date.now()) / 86400000);
                statusText = `ASSIGNED (in ${daysAhead}d)`;
                statusColor = "text-emerald-600";
                originDestText = `${assignedMission.origin} → ${assignedMission.destination}`;
              }

              return (
                <button key={v.id} onClick={() => { setSelectedVehicle(isSelected ? null : v); setSelectedIncident(null); }}
                  className={`w-full text-left px-4 py-3 border-b border-black/[0.04] transition-colors ${
                    isSelected ? "bg-blue-50" : "hover:bg-slate-50"
                  }`}>
                  <div className="flex items-center gap-2">
                    <div className={`w-2 h-2 rounded-full shrink-0 ${assignedMission ? "bg-emerald-500" : (STATUS_DOT[v.status] || "bg-slate-300")}`} />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-semibold text-slate-900 font-mono">{v.registration}</span>
                        <span className={`text-[10px] font-medium ${statusColor}`}>
                          {statusText}
                        </span>
                      </div>
                      <div className="text-[11px] text-slate-500 truncate mt-0.5">{v.driver}</div>
                      <div className="text-[10px] text-slate-400 truncate">{originDestText}</div>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Incident list */}
          <div className="border-t border-black/[0.06]">
            <div className="px-4 py-3 text-[10px] font-semibold text-slate-400 uppercase tracking-wider">
              Incidents ({activeIncidents.length})
            </div>
            <div className="max-h-48 overflow-y-auto">
              {activeIncidents.slice(0, 6).map(inc => (
                <button key={inc.id}
                  onClick={() => { setSelectedIncident(selectedIncident?.id === inc.id ? null : inc); setSelectedVehicle(null); }}
                  className={`w-full text-left px-4 py-2.5 border-b border-black/[0.04] transition-colors ${
                    selectedIncident?.id === inc.id ? "bg-amber-50" : "hover:bg-slate-50"
                  }`}>
                  <div className="flex items-center gap-2">
                    <div className="w-1.5 h-1.5 rounded-full bg-amber-500 shrink-0" />
                    <div className="flex-1 min-w-0">
                      <div className="text-[11px] font-semibold text-slate-900 truncate">{inc.type.replace(/_/g," ")}</div>
                      <div className="text-[10px] text-slate-400 truncate">{inc.roadName}</div>
                    </div>
                    <span className={`text-[9px] font-bold shrink-0 ${SEV_COLOR[inc.severity]}`}>{inc.severity}</span>
                  </div>
                </button>
              ))}
              {activeIncidents.length === 0 && (
                <div className="px-4 py-4 text-center">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 mx-auto mb-1" />
                  <div className="text-xs text-slate-400">All routes clear</div>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* ── MAP (CENTER) ─── */}
        <div className="flex-1 relative flex flex-col min-w-0 p-3 gap-3 overflow-hidden">

          {/* Mission risk alerts */}
          {missionAlerts.slice(0,1).map(m => (
            <div key={m.id} className="glass rounded-xl px-4 py-2.5 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-2 h-2 rounded-full bg-amber-500 animate-pulse" />
                <div>
                  <span className="text-xs font-semibold text-amber-900">{m.missionCode} — Risk updated</span>
                  <span className="text-xs text-amber-700 ml-2">{m.missionRiskAlert}</span>
                </div>
              </div>
              <Link href="/plan" className="text-[11px] font-semibold text-amber-700 hover:text-amber-900 flex items-center gap-1">
                Review <ArrowRight className="w-3 h-3" />
              </Link>
            </div>
          ))}

          {/* Reroute confirmation */}
          {rerouteConfirmed && (
            <div className="glass rounded-xl px-4 py-2.5 flex items-center gap-2.5 bg-emerald-50/90">
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              <span className="text-xs font-semibold text-emerald-800">Reroute approved — route updated for driver</span>
            </div>
          )}

          {/* Map */}
          <div className="flex-1 rounded-xl overflow-hidden surface-raised">
            {(() => {
              let routeGeom = null;
              if (selectedVehicle) {
                const assignedMission = missions.find(x => x.vehicleRegistration === selectedVehicle.registration && x.assignedRouteLabel);
                if (assignedMission) {
                  const r = assignedMission.routeOptions.find(o => o.label === assignedMission.assignedRouteLabel);
                  if (r) routeGeom = r.geometry;
                }
              }
              return (
                <NERMap
                  missions={missions}
                  vehicles={vehicles}
                  incidents={incidents}
                  roadSegments={roadSegments}
                  emergencyResources={[]}
                  selectedVehicle={selectedVehicle}
                  selectedIncident={selectedIncident}
                  selectedStateCenter={mapCenter}
                  selectedStateZoom={mapZoom}
                  routeGeometry={routeGeom}
                  onSelectVehicle={v => { setSelectedVehicle(v); setSelectedIncident(null); }}
                  onSelectIncident={inc => { setSelectedIncident(inc); setSelectedVehicle(null); }}
                />
              );
            })()}
          </div>

          {/* Upcoming departures strip */}
          {missions.filter(m => m.assignedRouteLabel).length > 0 && (
            <div className="bg-white rounded-xl border border-black/[0.06] px-4 py-3">
              <div className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider mb-2">Upcoming Assigned Trips</div>
              <div className="flex gap-3 overflow-x-auto pb-1">
                {missions.filter(m => m.assignedRouteLabel).slice(0,4).map(m => (
                  <Link key={m.id} href="/plan"
                    className="shrink-0 flex items-center gap-2.5 px-3 py-2 rounded-lg bg-slate-50 border border-black/[0.06] hover:bg-blue-50 hover:border-blue-200 transition-colors min-w-0">
                    <div className="w-2 h-2 rounded-full bg-blue-500 shrink-0" />
                    <div className="min-w-0">
                      <div className="text-[11px] font-semibold text-slate-900 truncate">{m.origin} → {m.destination}</div>
                      <div className="text-[10px] text-slate-400 font-mono">{m.vehicleRegistration} · {m.assignedRouteLabel}</div>
                    </div>
                  </Link>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* ── RIGHT DETAIL PANEL ─── */}
        {(selectedVehicle || selectedIncident) && (
          <div className="w-64 bg-white border-l border-black/[0.06] flex flex-col overflow-y-auto">
            <div className="px-4 py-3 border-b border-black/[0.06] flex items-center justify-between">
              <span className="text-[13px] font-semibold text-slate-900">
                {selectedVehicle?.registration || selectedIncident?.uuidShort}
              </span>
              <button
                onClick={() => { setSelectedVehicle(null); setSelectedIncident(null); }}
                className="text-slate-400 hover:text-slate-900 text-lg leading-none">×</button>
            </div>

            {selectedVehicle && (
              <div className="p-4 space-y-4">
                <div className="space-y-0">
                  {[
                    { k: "Driver",       v: selectedVehicle.driver },
                    { k: "Phone",        v: selectedVehicle.driverPhone },
                    { k: "Route",        v: `${selectedVehicle.origin} → ${selectedVehicle.destination}` },
                    { k: "Speed",        v: `${selectedVehicle.speedKmh} km/h` },
                    { k: "ETA",          v: `${selectedVehicle.etaMinutes} min` },
                    { k: "Road",         v: selectedVehicle.currentRoad },
                    { k: "Signal",       v: selectedVehicle.connectivity },
                  ].map(({ k, v }) => (
                    <div key={k} className="data-row">
                      <span className="data-label">{k}</span>
                      <span className="data-value">{v}</span>
                    </div>
                  ))}
                </div>

                {/* Mission info */}
                {(() => {
                  const m = missions.find(x => x.vehicleRegistration === selectedVehicle.registration && x.assignedRouteLabel);
                  if (!m) return (
                    <div className="text-xs text-slate-400 py-2">No active mission assigned.</div>
                  );
                  return (
                    <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 space-y-1">
                      <div className="text-[10px] font-semibold text-blue-500 uppercase tracking-wider">Active Mission</div>
                      <div className="text-xs font-semibold text-blue-900">{m.missionCode}</div>
                      <div className="text-[11px] text-blue-700">{m.origin} → {m.destination}</div>
                      <div className="text-[10px] text-blue-600 font-mono">{m.assignedRouteLabel} · v{m.routeVersion}</div>
                    </div>
                  );
                })()}

                <div className="space-y-2">
                  <button onClick={handleReroute} disabled={isRerouting} className="btn-primary w-full text-xs flex items-center justify-center gap-1.5 disabled:opacity-50">
                    <RefreshCw className={`w-3.5 h-3.5 ${isRerouting ? "animate-spin" : ""}`} />
                    {isRerouting ? "Calculating..." : "Approve Reroute"}
                  </button>
                  <Link href="/plan" className="btn-secondary w-full text-xs flex items-center justify-center gap-1.5">
                    <CalendarClock className="w-3.5 h-3.5" />
                    Manage Mission
                  </Link>
                </div>
              </div>
            )}

            {selectedIncident && (
              <div className="p-4 space-y-4">
                <div className="space-y-0">
                  {[
                    { k: "Type",      v: selectedIncident.type.replace(/_/g," ") },
                    { k: "Severity",  v: selectedIncident.severity },
                    { k: "Road",      v: selectedIncident.roadName },
                    { k: "Source",    v: selectedIncident.source.replace(/_/g," ") },
                    { k: "Clearance", v: `~${selectedIncident.estimatedClearanceHours}h` },
                    { k: "Affected",  v: `${selectedIncident.affectedVehiclesCount} vehicles` },
                    { k: "Status",    v: selectedIncident.verificationStatus },
                  ].map(({ k, v }) => (
                    <div key={k} className="data-row">
                      <span className="data-label">{k}</span>
                      <span className="data-value">{v}</span>
                    </div>
                  ))}
                  <div className="pt-3">
                    <p className="text-xs text-slate-600 leading-relaxed">{selectedIncident.description}</p>
                  </div>
                </div>
                <button onClick={handleReroute} disabled={isRerouting} className="btn-primary w-full text-xs flex items-center justify-center gap-1.5 disabled:opacity-50">
                  <Navigation2 className={`w-3.5 h-3.5 ${isRerouting ? "animate-spin" : ""}`} />
                  {isRerouting ? "Routing..." : "Find Alternative Route"}
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
