"use client";

import { Navbar } from "@/components/Navbar";
import { BarChart3, TrendingUp, Fuel, Clock, Activity, ShieldAlert } from "lucide-react";

export default function AnalyticsPage() {
  return (
    <div className="flex-1 flex flex-col min-w-0 bg-[#f4f6f9]">
      <Navbar
        title="Logistics & Risk Analytics"
        description="Disruption trends, avoided transit bottlenecks, fuel efficiency, and connectivity resilience metrics."
      />

      <main className="p-6 space-y-6 overflow-y-auto max-w-7xl mx-auto w-full">
        {/* KPI Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div className="bg-white border border-black/[0.06] p-5 rounded-2xl space-y-2 shadow-sm">
            <div className="flex items-center justify-between text-xs text-slate-500">
              <span>Fuel Saved</span>
              <Fuel className="w-4 h-4 text-emerald-600" />
            </div>
            <div className="text-2xl font-bold text-slate-900">1,840.5 L</div>
            <p className="text-[11px] text-emerald-600 font-medium">Via Route Hazard Bypass</p>
          </div>

          <div className="bg-white border border-black/[0.06] p-5 rounded-2xl space-y-2 shadow-sm">
            <div className="flex items-center justify-between text-xs text-slate-500">
              <span>Transit Time Saved</span>
              <Clock className="w-4 h-4 text-blue-600" />
            </div>
            <div className="text-2xl font-bold text-slate-900">320.0 hrs</div>
            <p className="text-[11px] text-blue-600 font-medium">Avoided Landslide Bottlenecks</p>
          </div>

          <div className="bg-white border border-black/[0.06] p-5 rounded-2xl space-y-2 shadow-sm">
            <div className="flex items-center justify-between text-xs text-slate-500">
              <span>Disruption Avoidance</span>
              <TrendingUp className="w-4 h-4 text-purple-600" />
            </div>
            <div className="text-2xl font-bold text-slate-900">28.5%</div>
            <p className="text-[11px] text-purple-600 font-medium">Predictive Risk Avoidance Rate</p>
          </div>

          <div className="bg-white border border-black/[0.06] p-5 rounded-2xl space-y-2 shadow-sm">
            <div className="flex items-center justify-between text-xs text-slate-500">
              <span>Connectivity Uptime</span>
              <Activity className="w-4 h-4 text-emerald-600" />
            </div>
            <div className="text-2xl font-bold text-slate-900">94.2%</div>
            <p className="text-[11px] text-emerald-600 font-medium">SMS + Mesh Relay Fallback</p>
          </div>
        </div>

        {/* Breakdown Card */}
        <div className="bg-white border border-black/[0.06] rounded-2xl p-6 space-y-4 shadow-sm">
          <div className="flex items-center justify-between border-b border-black/[0.06] pb-3">
            <h3 className="font-bold text-slate-900 text-sm">Monitored Corridor Vulnerability Distribution</h3>
            <span className="text-xs text-slate-400 font-mono">8 Northeast States</span>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="p-4 bg-slate-50 rounded-xl border border-black/[0.06]">
              <div className="text-xs font-semibold text-slate-600">Landslide Zones</div>
              <div className="text-xl font-bold text-amber-700 mt-1">14 Incidents</div>
              <div className="text-[10px] text-slate-400 mt-1 font-mono">NH-06 & NH-27 Corridor</div>
            </div>
            <div className="p-4 bg-slate-50 rounded-xl border border-black/[0.06]">
              <div className="text-xs font-semibold text-slate-600">Flooded Corridors</div>
              <div className="text-xl font-bold text-red-700 mt-1">9 Incidents</div>
              <div className="text-[10px] text-slate-400 mt-1 font-mono">Barak Valley & Silchar</div>
            </div>
            <div className="p-4 bg-slate-50 rounded-xl border border-black/[0.06]">
              <div className="text-xs font-semibold text-slate-600">Road Blockages</div>
              <div className="text-xl font-bold text-blue-700 mt-1">7 Incidents</div>
              <div className="text-[10px] text-slate-400 mt-1 font-mono">Kohima & Imphal Pass</div>
            </div>
            <div className="p-4 bg-slate-50 rounded-xl border border-black/[0.06]">
              <div className="text-xs font-semibold text-slate-600">Infrastructure Wear</div>
              <div className="text-xl font-bold text-slate-800 mt-1">12 Incidents</div>
              <div className="text-[10px] text-slate-400 mt-1 font-mono">State Highway Secondary</div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
