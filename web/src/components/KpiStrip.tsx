"use client";

import { Truck, AlertTriangle, Zap, ShieldAlert, Navigation, Eye } from "lucide-react";

interface KpiStripProps {
  liveVehiclesCount: number;
  atRiskVehiclesCount: number;
  activeIncidentsCount: number;
  blockedRoadsCount: number;
  predictedRisksCount: number;
  sosAlertsCount: number;
}

export function KpiStrip({
  liveVehiclesCount,
  atRiskVehiclesCount,
  activeIncidentsCount,
  blockedRoadsCount,
  predictedRisksCount,
  sosAlertsCount
}: KpiStripProps) {
  return (
    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3 px-6 py-2 bg-slate-950 border-b border-slate-800">
      <div className="bg-slate-900 border border-slate-800 px-4 py-2.5 rounded-xl flex items-center justify-between">
        <div>
          <div className="text-[11px] text-slate-400 font-medium">LIVE VEHICLES</div>
          <div className="text-xl font-bold text-slate-100 mt-0.5">{liveVehiclesCount}</div>
        </div>
        <div className="p-2 bg-blue-500/10 rounded-lg text-blue-400">
          <Truck className="w-4 h-4" />
        </div>
      </div>

      <div className="bg-slate-900 border border-slate-800 px-4 py-2.5 rounded-xl flex items-center justify-between">
        <div>
          <div className="text-[11px] text-slate-400 font-medium">VEHICLES AT RISK</div>
          <div className="text-xl font-bold text-orange-400 mt-0.5">{atRiskVehiclesCount}</div>
        </div>
        <div className="p-2 bg-orange-500/10 rounded-lg text-orange-400">
          <AlertTriangle className="w-4 h-4" />
        </div>
      </div>

      <div className="bg-slate-900 border border-slate-800 px-4 py-2.5 rounded-xl flex items-center justify-between">
        <div>
          <div className="text-[11px] text-slate-400 font-medium">ACTIVE HAZARDS</div>
          <div className="text-xl font-bold text-amber-400 mt-0.5">{activeIncidentsCount}</div>
        </div>
        <div className="p-2 bg-amber-500/10 rounded-lg text-amber-400">
          <Zap className="w-4 h-4" />
        </div>
      </div>

      <div className="bg-slate-900 border border-slate-800 px-4 py-2.5 rounded-xl flex items-center justify-between">
        <div>
          <div className="text-[11px] text-slate-400 font-medium">BLOCKED ROADS</div>
          <div className="text-xl font-bold text-red-400 mt-0.5">{blockedRoadsCount}</div>
        </div>
        <div className="p-2 bg-red-500/10 rounded-lg text-red-400">
          <Navigation className="w-4 h-4" />
        </div>
      </div>

      <div className="bg-slate-900 border border-slate-800 px-4 py-2.5 rounded-xl flex items-center justify-between">
        <div>
          <div className="text-[11px] text-slate-400 font-medium">PREDICTED RISKS</div>
          <div className="text-xl font-bold text-purple-400 mt-0.5">{predictedRisksCount}</div>
        </div>
        <div className="p-2 bg-purple-500/10 rounded-lg text-purple-400">
          <Eye className="w-4 h-4" />
        </div>
      </div>

      <div className={`bg-slate-900 border px-4 py-2.5 rounded-xl flex items-center justify-between transition-all ${
        sosAlertsCount > 0 ? "border-red-500/60 bg-red-950/20" : "border-slate-800"
      }`}>
        <div>
          <div className="text-[11px] text-red-400 font-medium">EMERGENCY SOS</div>
          <div className="text-xl font-bold text-red-400 mt-0.5">{sosAlertsCount}</div>
        </div>
        <div className="p-2 bg-red-500/20 rounded-lg text-red-400 animate-pulse">
          <ShieldAlert className="w-4 h-4" />
        </div>
      </div>
    </div>
  );
}
