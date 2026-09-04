"use client";

import { useApp } from "@/context/AppContext";
import { Navbar } from "@/components/Navbar";
import { AlertTriangle, User, Building, Users, CheckCircle2, Navigation2 } from "lucide-react";

const SEV_BADGE: Record<string, string> = {
  LOW:      "bg-emerald-50 text-emerald-700 border border-emerald-200",
  MEDIUM:   "bg-amber-50 text-amber-700 border border-amber-200",
  HIGH:     "bg-orange-50 text-orange-700 border border-orange-200",
  CRITICAL: "bg-red-50 text-red-700 border border-red-200",
};
const SEV_DOT: Record<string, string> = {
  LOW: "bg-emerald-500", MEDIUM: "bg-amber-500", HIGH: "bg-orange-500", CRITICAL: "bg-red-500",
};
const SOURCE_ICON: Record<string, React.ReactNode> = {
  DRIVER:       <User className="w-3 h-3" />,
  GOVERNMENT:   <Building className="w-3 h-3" />,
  FIELD_OFFICER:<Users className="w-3 h-3" />,
  COMMUNITY:    <Users className="w-3 h-3" />,
};

export default function IncidentsPage() {
  const { incidents } = useApp();
  const active   = incidents.filter(i => i.active);
  const critical = incidents.filter(i => i.severity === "CRITICAL");
  const byDriver = incidents.filter(i => i.source === "DRIVER");
  const byGov    = incidents.filter(i => i.source === "GOVERNMENT");
  const byField  = incidents.filter(i => i.source === "FIELD_OFFICER" || i.source === "COMMUNITY");

  return (
    <div className="flex-1 flex flex-col min-w-0 overflow-y-auto bg-[#f4f6f9]">
      <Navbar
        title="Incidents"
        description="Active road disruptions verified from driver reports, SDMA feeds, and field officers."
      />

      <div className="p-6 space-y-5 max-w-5xl mx-auto w-full">

        {/* Source summary */}
        <div className="grid grid-cols-3 gap-3">
          {[
            { label: "Driver Reports", count: byDriver.length, icon: <User className="w-4 h-4 text-blue-500" />, sub: "Submitted via Driver App" },
            { label: "SDMA Feeds",     count: byGov.length,    icon: <Building className="w-4 h-4 text-emerald-500" />, sub: "State Disaster Management Authority" },
            { label: "Field Officers", count: byField.length,  icon: <Users className="w-4 h-4 text-amber-500" />, sub: "Field officer & community reports" },
          ].map(s => (
            <div key={s.label} className="bg-white border border-black/[0.06] rounded-xl p-4 shadow-sm">
              <div className="flex items-center gap-2 mb-2">
                {s.icon}
                <span className="text-xs font-semibold text-slate-600">{s.label}</span>
              </div>
              <div className="text-xl font-bold text-slate-900">{s.count} <span className="text-sm text-slate-400 font-normal">active</span></div>
              <div className="text-[10px] text-slate-400 mt-0.5">{s.sub}</div>
            </div>
          ))}
        </div>

        {/* Critical alert banner */}
        {critical.length > 0 && (
          <div className="bg-red-50 border border-red-200 rounded-xl px-4 py-3 flex items-center gap-3">
            <AlertTriangle className="w-4 h-4 text-red-600 shrink-0" />
            <div className="flex-1">
              <span className="text-sm font-semibold text-red-900">{critical.length} critical incident{critical.length > 1 ? "s" : ""} active</span>
              <p className="text-xs text-red-700 mt-0.5">
                {critical.map(c => c.roadName).join(", ")} — immediate attention required
              </p>
            </div>
          </div>
        )}

        {/* Incident list */}
        <div className="bg-white border border-black/[0.06] rounded-2xl shadow-sm overflow-hidden">
          <div className="px-5 py-3.5 border-b border-black/[0.06] flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-amber-500" strokeWidth={1.75} />
            <span className="text-sm font-semibold text-slate-900">Active Disruptions ({active.length})</span>
          </div>

          {active.length === 0 ? (
            <div className="py-16 text-center">
              <CheckCircle2 className="w-8 h-8 text-emerald-200 mx-auto mb-3" strokeWidth={1.5} />
              <div className="text-sm font-semibold text-slate-900">All routes clear</div>
              <p className="text-xs text-slate-400 mt-1">No active road disruptions on monitored corridors.</p>
            </div>
          ) : (
            <div className="divide-y divide-black/[0.04]">
              {incidents.map(inc => (
                <div key={inc.id} className="px-5 py-4 hover:bg-slate-50/60 transition-colors">
                  <div className="flex items-start gap-4">
                    <div className={`w-2 h-2 rounded-full shrink-0 mt-1.5 ${SEV_DOT[inc.severity] || "bg-slate-300"}`} />

                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-4 mb-1">
                        <div>
                          <span className="text-sm font-semibold text-slate-900">{inc.type.replace(/_/g, " ")}</span>
                          <span className="text-xs text-slate-400 ml-2 font-mono">{inc.uuidShort}</span>
                        </div>
                        <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-md shrink-0 ${SEV_BADGE[inc.severity]}`}>
                          {inc.severity}
                        </span>
                      </div>

                      <div className="text-xs text-slate-600 mb-2">{inc.roadName} · {inc.state}</div>
                      <p className="text-[11px] text-slate-500 leading-relaxed mb-2">{inc.description}</p>

                      <div className="flex items-center gap-4 text-[10px] text-slate-400 flex-wrap">
                        <span className="flex items-center gap-1">
                          {SOURCE_ICON[inc.source] || <User className="w-3 h-3" />}
                          {inc.source.replace(/_/g, " ")}
                        </span>
                        <span>{inc.verificationStatus}</span>
                        <span>Est. clearance: ~{inc.estimatedClearanceHours}h</span>
                        <span>{inc.affectedVehiclesCount} vehicles affected</span>
                      </div>
                    </div>

                    <button className="btn-secondary text-[11px] shrink-0 flex items-center gap-1 py-1.5">
                      <Navigation2 className="w-3 h-3" /> Reroute
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
