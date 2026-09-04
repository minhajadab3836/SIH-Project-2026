"use client";

import { useState } from "react";
import { Navbar } from "@/components/Navbar";
import { Route as RouteIcon, Navigation2, CheckCircle2, AlertTriangle, ShieldAlert } from "lucide-react";

export default function RoutesPage() {
  const [rainfall, setRainfall] = useState(25.0);

  const routes = [
    {
      id: "r1",
      name: "Route A: Primary Highway Corridor (NH-10)",
      distance_km: 104.2,
      eta_minutes: 145,
      accessibility: 12,
      status: "BLOCKED",
      reasons: ["Active Landslide Blockage near Dikchu pass", "Heavy rainfall 25.0 mm/h reported"]
    },
    {
      id: "r2",
      name: "Route B: Southern Lowland Bypass Expressway",
      distance_km: 118.6,
      eta_minutes: 132,
      accessibility: 91,
      status: "ACCESSIBLE",
      reasons: ["Road open and clear", "Suitable for 2.6m vehicle width", "Optimal slope clearance"]
    },
    {
      id: "r3",
      name: "Route C: Northern Hill Pass (Narrow Clearance)",
      distance_km: 98.4,
      eta_minutes: 175,
      accessibility: 58,
      status: "RISKY",
      reasons: ["Steep mountain gradient (32°)", "Narrow road clearance limit"]
    }
  ];

  return (
    <div className="flex-1 flex flex-col min-w-0 bg-[#f4f6f9]">
      <Navbar
        title="Road Accessibility Intelligence"
        description="Dynamic passability scoring based on truck physical dimensions, load, weather, and active hazard data."
      />

      <main className="p-6 space-y-6 overflow-y-auto max-w-7xl mx-auto w-full">
        {/* Monsoon Rainfall Simulation Control */}
        <div className="bg-white border border-black/[0.06] p-5 rounded-2xl flex flex-wrap items-center justify-between gap-4 shadow-sm">
          <div className="space-y-1">
            <div className="text-xs font-semibold text-slate-800">Simulate Monsoon Rainfall Intensity</div>
            <div className="text-[11px] text-slate-400 font-mono">Dynamic hydraulic & landslide risk re-evaluation</div>
          </div>
          <div className="flex items-center gap-4">
            <input 
              type="range" 
              min="0" 
              max="100" 
              value={rainfall} 
              onChange={(e) => setRainfall(Number(e.target.value))}
              className="w-48 sm:w-64 accent-blue-600" 
            />
            <span className="text-sm font-mono font-bold text-blue-600 px-3 py-1 bg-blue-50 border border-blue-200 rounded-lg">{rainfall} mm/h</span>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {routes.map((rt) => (
            <div 
              key={rt.id}
              className={`p-6 rounded-2xl border flex flex-col justify-between space-y-4 bg-white shadow-sm transition-all ${
                rt.status === "ACCESSIBLE" 
                  ? "border-emerald-300 ring-1 ring-emerald-300/40" 
                  : rt.status === "RISKY"
                  ? "border-amber-300"
                  : "border-red-300"
              }`}
            >
              <div>
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-mono font-bold text-blue-700 uppercase tracking-wider">
                    {rt.status === "ACCESSIBLE" ? "RECOMMENDED" : "CANDIDATE CORRIDOR"}
                  </span>
                  <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold border ${
                    rt.status === "ACCESSIBLE" ? "bg-emerald-50 text-emerald-700 border-emerald-200" :
                    rt.status === "RISKY" ? "bg-amber-50 text-amber-700 border-amber-200" : "bg-red-50 text-red-700 border-red-200"
                  }`}>
                    Accessibility {rt.accessibility}%
                  </span>
                </div>

                <h3 className="font-bold text-slate-900 text-sm mt-3">{rt.name}</h3>

                <div className="mt-4 grid grid-cols-2 gap-2 text-xs text-slate-700 bg-slate-50 p-3 rounded-xl border border-black/[0.04] font-mono">
                  <div>
                    <div className="text-[10px] text-slate-400">Distance</div>
                    <div className="font-bold text-slate-900">{rt.distance_km} km</div>
                  </div>
                  <div>
                    <div className="text-[10px] text-slate-400">Est. ETA</div>
                    <div className="font-bold text-slate-900">{rt.eta_minutes} min</div>
                  </div>
                </div>

                <div className="mt-4 space-y-1.5">
                  <div className="text-[11px] font-semibold text-slate-500">Evaluated Constraints:</div>
                  {rt.reasons.map((r, rIdx) => (
                    <div key={rIdx} className="text-xs text-slate-600 flex items-start gap-1.5">
                      <span className="text-blue-500 font-bold">•</span>
                      <span>{r}</span>
                    </div>
                  ))}
                </div>
              </div>

              <button 
                className={`w-full py-2.5 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-2 ${
                  rt.status === "ACCESSIBLE"
                    ? "btn-primary"
                    : "btn-secondary"
                }`}
              >
                <Navigation2 className="w-3.5 h-3.5" />
                <span>{rt.status === "ACCESSIBLE" ? "Dispatch Route to Driver" : "Select Alternate"}</span>
              </button>
            </div>
          ))}
        </div>
      </main>
    </div>
  );
}
