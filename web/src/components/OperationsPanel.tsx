"use client";

import { NERStateData, Vehicle, Incident } from "@/data/nerDemoData";
import { Filter, MapPin, Truck, AlertTriangle, ShieldCheck, Activity } from "lucide-react";

interface OperationsPanelProps {
  states: NERStateData[];
  selectedStateId: string | null;
  onSelectState: (state: NERStateData | null) => void;
  vehicles: Vehicle[];
  incidents: Incident[];
  onSelectVehicle: (v: Vehicle) => void;
  onSelectIncident: (inc: Incident) => void;
  alertTimeline: string[];
}

export function OperationsPanel({
  states,
  selectedStateId,
  onSelectState,
  vehicles,
  incidents,
  onSelectVehicle,
  onSelectIncident,
  alertTimeline
}: OperationsPanelProps) {
  return (
    <div className="w-80 bg-slate-900 border-r border-slate-800 flex flex-col justify-between h-full overflow-hidden text-xs">
      <div className="p-4 space-y-4 overflow-y-auto">
        {/* State Filter Section */}
        <div>
          <div className="flex items-center justify-between text-slate-400 font-semibold mb-2">
            <span className="flex items-center gap-1.5 text-slate-200">
              <Filter className="w-3.5 h-3.5 text-blue-400" />
              Northeast State Scope
            </span>
            {selectedStateId && (
              <button
                onClick={() => onSelectState(null)}
                className="text-[10px] text-blue-400 font-mono hover:underline"
              >
                Reset Scope
              </button>
            )}
          </div>

          <div className="grid grid-cols-2 gap-1.5">
            {states.map((st) => {
              const isSelected = selectedStateId === st.id;
              return (
                <button
                  key={st.id}
                  onClick={() => onSelectState(isSelected ? null : st)}
                  className={`p-2 rounded-lg border text-left transition-all ${
                    isSelected
                      ? "bg-blue-600/20 border-blue-500/50 text-blue-400 font-bold"
                      : "bg-slate-950/60 border-slate-800 text-slate-300 hover:border-slate-700"
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-[11px]">{st.name}</span>
                    <span className={`w-2 h-2 rounded-full ${
                      st.riskLevel === 'CRITICAL' ? 'bg-red-500' : st.riskLevel === 'HIGH' ? 'bg-orange-500' : st.riskLevel === 'MEDIUM' ? 'bg-amber-500' : 'bg-emerald-500'
                    }`} />
                  </div>
                  <div className="text-[10px] text-slate-400 font-mono mt-1">
                    {st.activeVehicles} Trucks • {st.activeIncidents} Hazards
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Fleet Quick Roster */}
        <div>
          <div className="flex items-center justify-between text-slate-400 font-semibold mb-2">
            <span className="flex items-center gap-1.5 text-slate-200">
              <Truck className="w-3.5 h-3.5 text-emerald-400" />
              Active Fleet ({vehicles.length})
            </span>
          </div>

          <div className="space-y-1.5 max-h-48 overflow-y-auto pr-1">
            {vehicles.map((v) => (
              <div
                key={v.id}
                onClick={() => onSelectVehicle(v)}
                className="p-2 bg-slate-950 rounded-lg border border-slate-800 hover:border-blue-500/50 cursor-pointer transition-all flex items-center justify-between"
              >
                <div>
                  <div className="font-mono font-bold text-slate-200 text-[11px]">{v.registration} ({v.driver})</div>
                  <div className="text-[10px] text-slate-400">{v.origin} → {v.destination}</div>
                </div>
                <div className="text-right">
                  <span className={`px-1.5 py-0.5 rounded text-[9px] font-mono font-bold ${
                    v.status === 'EMERGENCY' ? 'bg-red-500/20 text-red-400' : v.status === 'AT_RISK' ? 'bg-orange-500/20 text-orange-400' : 'bg-emerald-500/20 text-emerald-400'
                  }`}>
                    {v.status}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Live Event Timeline Stream */}
        <div>
          <div className="flex items-center justify-between text-slate-400 font-semibold mb-2">
            <span className="flex items-center gap-1.5 text-slate-200">
              <Activity className="w-3.5 h-3.5 text-purple-400" />
              Live Operation Timeline
            </span>
          </div>

          <div className="bg-slate-950 p-2.5 rounded-xl border border-slate-800 space-y-2 max-h-44 overflow-y-auto font-mono text-[10px]">
            {alertTimeline.slice(-6).reverse().map((entry, idx) => (
              <div key={idx} className="flex items-start gap-2 border-b border-slate-900 pb-1.5 text-slate-300">
                <span className="text-blue-400 font-bold">•</span>
                <span>{entry}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="p-3 border-t border-slate-800 bg-slate-950 text-[10px] text-slate-400 font-mono flex items-center justify-between">
        <span>Tri-Source Data Fusion</span>
        <span className="text-emerald-400 font-bold">98.5% ACCURACY</span>
      </div>
    </div>
  );
}
