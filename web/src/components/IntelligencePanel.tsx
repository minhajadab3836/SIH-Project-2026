"use client";

import { useState } from "react";
import { Vehicle, Incident, NERStateData, WEATHER_DATA, TERRAIN_PROFILES, EMERGENCY_RESOURCES } from "@/data/nerDemoData";
import { 
  Truck, 
  AlertTriangle, 
  Route, 
  ShieldAlert, 
  CloudRain, 
  Mountain, 
  CheckCircle2, 
  Navigation,
  PhoneCall,
  Zap,
  ArrowRight,
  ShieldCheck
} from "lucide-react";

interface IntelligencePanelProps {
  selectedVehicle: Vehicle | null;
  selectedIncident: Incident | null;
  selectedState: NERStateData | null;
  onDispatchAlternateRoute: (vehicleId: string, alternateRouteName: string) => void;
  onTriggerRescueAction: (actionName: string) => void;
  onClose: () => void;
}

export function IntelligencePanel({
  selectedVehicle,
  selectedIncident,
  selectedState,
  onDispatchAlternateRoute,
  onTriggerRescueAction,
  onClose
}: IntelligencePanelProps) {
  const [activeTab, setActiveTab] = useState<"DETAILS" | "WEATHER" | "TERRAIN" | "EMERGENCY">("DETAILS");

  // Determine contextual title
  const panelTitle = selectedVehicle
    ? `Vehicle Intelligence: ${selectedVehicle.registration}`
    : selectedIncident
    ? `Hazard Intelligence: ${selectedIncident.uuidShort}`
    : selectedState
    ? `Regional Scope: ${selectedState.name}`
    : "Regional Accessibility Intelligence";

  // Mock alternate route recommendations
  const alternateRoutes = selectedVehicle ? [
    { name: "Option A: Primary Corridor", dist: "320 km", eta: "8h 20m", risk: selectedVehicle.riskScore, status: "AVOID", isBest: false, reason: "Direct exposure to active landslide corridor" },
    { name: "Option B: Southern Lowland Bypass", dist: "345 km", eta: "7h 55m", risk: 28, status: "RECOMMENDED", isBest: true, reason: "56% lower landslide exposure, road open, 32mm/h lower rainfall" },
    { name: "Option C: Eastern Foothill Bypass", dist: "370 km", eta: "9h 10m", risk: 42, status: "BACKUP", isBest: false, reason: "Clear terrain, 25 minutes longer transit time" }
  ] : [];

  return (
    <div className="w-96 bg-slate-900 border-l border-slate-800 flex flex-col justify-between h-full overflow-hidden text-xs">
      <div>
        {/* Panel Header */}
        <div className="p-4 border-b border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Zap className="w-4 h-4 text-blue-400" />
            <h3 className="font-bold text-slate-100 text-sm">{panelTitle}</h3>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-white text-base">✕</button>
        </div>

        {/* Dynamic Contextual Tabs */}
        <div className="flex border-b border-slate-800 bg-slate-950 font-mono text-[10px]">
          {(["DETAILS", "WEATHER", "TERRAIN", "EMERGENCY"] as const).map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`flex-1 py-2 text-center font-bold transition-all ${
                activeTab === tab
                  ? "bg-slate-900 text-blue-400 border-b-2 border-blue-500"
                  : "text-slate-400 hover:text-slate-200"
              }`}
            >
              {tab}
            </button>
          ))}
        </div>

        <div className="p-4 space-y-4 max-h-[520px] overflow-y-auto">
          {/* TAB 1: DETAILS */}
          {activeTab === "DETAILS" && (
            <>
              {/* VEHICLE INTEL */}
              {selectedVehicle && (
                <div className="space-y-3">
                  <div className="bg-slate-950 p-3 rounded-xl border border-slate-800 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="font-mono font-bold text-blue-400 text-sm">{selectedVehicle.registration}</span>
                      <span className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold ${
                        selectedVehicle.status === 'EMERGENCY' ? 'bg-red-500/20 text-red-400 border border-red-500/40' :
                        selectedVehicle.status === 'AT_RISK' ? 'bg-orange-500/20 text-orange-400 border border-orange-500/40' : 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/40'
                      }`}>
                        {selectedVehicle.status}
                      </span>
                    </div>

                    <div className="grid grid-cols-2 gap-2 text-slate-300 text-[11px] pt-1 border-t border-slate-850">
                      <div>Driver: <strong className="text-white">{selectedVehicle.driver}</strong></div>
                      <div>Phone: <span className="font-mono text-blue-400">{selectedVehicle.driverPhone}</span></div>
                      <div>Speed: <span className="font-mono text-white">{selectedVehicle.speedKmh} km/h</span></div>
                      <div>ETA: <span className="font-mono text-white">{selectedVehicle.etaMinutes} min</span></div>
                      <div>Cargo: <span className="text-slate-300">{(selectedVehicle as any).cargo || "General Freight"}</span></div>
                      <div>Mode: <span className="font-mono text-amber-400">{selectedVehicle.connectivity}</span></div>
                    </div>
                  </div>

                  {/* AI RISK ENGINE SCORE CARD */}
                  <div className="bg-slate-950 p-3 rounded-xl border border-slate-800 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-slate-200 text-xs">AI RISK SCORE</span>
                      <span className="text-[10px] font-mono text-amber-400 bg-amber-500/10 px-2 py-0.5 rounded border border-amber-500/20">
                        AI SIMULATION
                      </span>
                    </div>
                    
                    <div className="flex items-center gap-3">
                      <div className={`text-2xl font-extrabold font-mono ${
                        selectedVehicle.riskScore > 75 ? 'text-red-400' : selectedVehicle.riskScore > 50 ? 'text-orange-400' : 'text-emerald-400'
                      }`}>
                        {selectedVehicle.riskScore} / 100
                      </div>
                      <div className="text-[10px] text-slate-400 space-y-0.5">
                        <div>Rainfall: <strong className="text-slate-200">HIGH</strong></div>
                        <div>Slope: <strong className="text-slate-200">26° Steeep</strong></div>
                      </div>
                    </div>
                  </div>

                  {/* AI CONSTRAINED ROUTE OPTIMIZATION COMPARISON */}
                  <div className="space-y-2">
                    <div className="font-bold text-slate-200 text-xs flex items-center gap-1.5">
                      <Route className="w-3.5 h-3.5 text-emerald-400" />
                      AI Route Optimization Engine
                    </div>

                    {alternateRoutes.map((rt, idx) => (
                      <div
                        key={idx}
                        className={`p-3 rounded-xl border text-xs space-y-1.5 ${
                          rt.isBest
                            ? "bg-slate-950 border-emerald-500/60 shadow-lg shadow-emerald-500/10"
                            : "bg-slate-950 border-slate-800"
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <span className={`font-bold font-mono text-[11px] ${rt.isBest ? "text-emerald-400" : "text-slate-300"}`}>
                            {rt.name}
                          </span>
                          <span className={`px-1.5 py-0.5 rounded text-[9px] font-mono font-bold ${
                            rt.status === 'RECOMMENDED' ? 'bg-emerald-500/20 text-emerald-400' : 'bg-slate-800 text-slate-400'
                          }`}>
                            {rt.status}
                          </span>
                        </div>

                        <div className="flex items-center justify-between text-[10px] text-slate-400 font-mono">
                          <span>{rt.dist}</span>
                          <span>ETA: {rt.eta}</span>
                          <span className="text-amber-400 font-bold">Risk: {rt.risk}%</span>
                        </div>

                        <div className="text-[10px] text-slate-300 flex items-start gap-1">
                          <strong className="text-emerald-400">WHY?</strong> {rt.reason}
                        </div>

                        {rt.isBest && (
                          <button
                            onClick={() => onDispatchAlternateRoute(selectedVehicle.id, rt.name)}
                            className="mt-2 w-full py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-lg text-xs flex items-center justify-center gap-1 shadow-md shadow-emerald-600/30"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            DISPATCH RECOMMENDED ROUTE
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* INCIDENT INTEL */}
              {selectedIncident && (
                <div className="space-y-3">
                  <div className="bg-slate-950 p-3 rounded-xl border border-slate-800 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="font-mono font-bold text-amber-400 text-sm">{selectedIncident.uuidShort}</span>
                      <span className="px-2 py-0.5 rounded bg-red-500/20 text-red-400 border border-red-500/40 text-[10px] font-bold">
                        {selectedIncident.severity}
                      </span>
                    </div>

                    <h4 className="font-bold text-white text-sm">{selectedIncident.type}</h4>
                    <p className="text-xs text-slate-300">{selectedIncident.description}</p>

                    <div className="grid grid-cols-2 gap-2 text-slate-300 text-[11px] pt-2 border-t border-slate-850 font-mono">
                      <div>Road: <span className="text-white">{selectedIncident.roadName}</span></div>
                      <div>Detected: <span className="text-white">{selectedIncident.detectedTime}</span></div>
                      <div>Affected Trucks: <span className="text-red-400 font-bold">{selectedIncident.affectedVehiclesCount}</span></div>
                      <div>Est Clearance: <span className="text-amber-400 font-bold">{selectedIncident.estimatedClearanceHours} hrs</span></div>
                      <div>Source: <span className="text-blue-400">{selectedIncident.source}</span></div>
                      <div>Verification: <span className="text-emerald-400">{selectedIncident.verificationStatus}</span></div>
                    </div>
                  </div>
                </div>
              )}

              {/* DEFAULT REGIONAL OVERVIEW */}
              {!selectedVehicle && !selectedIncident && (
                <div className="space-y-3 text-slate-300">
                  <div className="bg-slate-950 p-3 rounded-xl border border-slate-800 space-y-2">
                    <h4 className="font-bold text-white text-xs">REGIONAL LOGISTICS MATRIX</h4>
                    <p className="text-xs text-slate-400">Click any truck marker or hazard icon on the interactive Leaflet GIS map to inspect live intelligence.</p>
                  </div>
                </div>
              )}
            </>
          )}

          {/* TAB 2: WEATHER INTELLIGENCE */}
          {activeTab === "WEATHER" && (
            <div className="space-y-3">
              <div className="bg-slate-950 p-3 rounded-xl border border-slate-800 space-y-2">
                <div className="flex items-center gap-2 text-blue-400 font-bold text-xs">
                  <CloudRain className="w-4 h-4" />
                  <span>Monsoon Rainfall Layer (Sikkim / Meghalaya)</span>
                </div>
                <div className="grid grid-cols-2 gap-2 font-mono text-[11px] pt-1 text-slate-300">
                  <div>Rainfall: <strong className="text-blue-400">78.5 mm/h</strong></div>
                  <div>Temp: <strong className="text-slate-100">14.2°C</strong></div>
                  <div>Wind: <strong className="text-slate-100">35 km/h</strong></div>
                  <div>Visibility: <strong className="text-red-400">0.8 km</strong></div>
                </div>
                <div className="p-2 bg-red-950/20 border border-red-500/40 rounded text-red-400 text-[10px] font-mono">
                  IMPACT: Road Risk +38% • Landslide Probability +45%
                </div>
              </div>
            </div>
          )}

          {/* TAB 3: TERRAIN INTELLIGENCE */}
          {activeTab === "TERRAIN" && (
            <div className="space-y-3">
              <div className="bg-slate-950 p-3 rounded-xl border border-slate-800 space-y-2">
                <div className="flex items-center gap-2 text-amber-400 font-bold text-xs">
                  <Mountain className="w-4 h-4" />
                  <span>NER Mountain Slope Profile</span>
                </div>
                <div className="space-y-1 font-mono text-[11px] text-slate-300 pt-1">
                  <div>Avg Elevation: <strong className="text-white">1,750 m</strong></div>
                  <div>Max Slope Angle: <strong className="text-red-400">32° Steep</strong></div>
                  <div>River Crossings: <strong className="text-blue-400">5 Bridges</strong></div>
                  <div>Landslide Hazard Exposure: <strong className="text-red-400">SEVERE</strong></div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 4: EMERGENCY RESPONSE */}
          {activeTab === "EMERGENCY" && (
            <div className="space-y-3">
              <div className="bg-slate-950 p-3 rounded-xl border border-slate-800 space-y-2">
                <div className="flex items-center gap-2 text-red-400 font-bold text-xs">
                  <ShieldAlert className="w-4 h-4" />
                  <span>Emergency Dispatch & Rescue Protocol</span>
                </div>
                <p className="text-[10px] text-slate-400">Nearby rescue units & medical facilities identified via spatial proximity:</p>
                <div className="space-y-2">
                  {EMERGENCY_RESOURCES.slice(0, 3).map((res) => (
                    <div key={res.id} className="p-2 bg-slate-900 rounded border border-slate-800 text-[11px]">
                      <div className="font-bold text-slate-200">{res.name}</div>
                      <div className="text-[10px] text-slate-400 font-mono">Distance: {res.distanceKm} km • {res.contact}</div>
                    </div>
                  ))}
                </div>

                <div className="grid grid-cols-2 gap-2 pt-2">
                  <button
                    onClick={() => onTriggerRescueAction("REQUEST RESCUE")}
                    className="py-1.5 bg-red-600 hover:bg-red-500 text-white font-bold text-[10px] rounded"
                  >
                    REQUEST RESCUE
                  </button>
                  <button
                    onClick={() => onTriggerRescueAction("NOTIFY AUTHORITY")}
                    className="py-1.5 bg-blue-600 hover:bg-blue-500 text-white font-bold text-[10px] rounded"
                  >
                    NOTIFY AUTHORITY
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      <div className="p-3 border-t border-slate-800 bg-slate-950 text-[10px] text-slate-400 text-center font-mono">
        SIH 2026 AI Accessibility Engine Active
      </div>
    </div>
  );
}
