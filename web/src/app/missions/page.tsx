"use client";

import { useState } from "react";
import dynamic from "next/dynamic";
import { useApp } from "@/context/AppContext";
import { Mission, MissionStatus } from "@/context/AppContext";
import { Navbar } from "@/components/Navbar";
import {
  Plus, AlertTriangle, CheckCircle2, ChevronDown, ChevronUp,
  Info, RefreshCw, Zap, ArrowRight, Calendar, Truck, Package
} from "lucide-react";

const MissionPlannerModal = dynamic(() => import("@/components/MissionPlannerModal"), { ssr: false });

const STATUS_BADGE: Record<MissionStatus, string> = {
  PLANNED:    "badge-active",
  ASSIGNED:   "badge-safe",
  IN_TRANSIT: "bg-amber-50 text-amber-700 border border-amber-200",
  COMPLETE:   "badge-muted",
  CANCELLED:  "badge-critical",
};
const STATUS_LABEL: Record<MissionStatus, string> = {
  PLANNED: "Planned", ASSIGNED: "Assigned", IN_TRANSIT: "In Transit", COMPLETE: "Complete", CANCELLED: "Cancelled"
};
const PRIORITY_BADGE: Record<Mission["priority"], string> = {
  LOW: "badge-muted", MEDIUM: "badge-active",
  HIGH: "bg-orange-50 text-orange-700 border border-orange-200",
  CRITICAL: "badge-critical",
};
const FEASIBILITY_DOT: Record<string, string> = {
  CLEAR: "bg-emerald-500", RISK_ACCEPTABLE: "bg-amber-500", HIGH_RISK: "bg-orange-500", AVOID: "bg-red-500"
};

function safetyScore(risk: number) { return 100 - risk; }
function safetyColor(ss: number) {
  return ss >= 75 ? "text-emerald-600" : ss >= 55 ? "text-amber-600" : "text-red-600";
}
function formatDep(dt: string) {
  const d = new Date(dt);
  return d.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" }) +
    ", " + d.toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit", hour12: false });
}

export default function MissionsPage() {
  const { missions, assignMissionRoute, updateMissionRoute } = useApp();

  const [showModal, setShowModal]         = useState(false);
  const [expandedId, setExpandedId]       = useState<string | null>(null);
  const [reroutingId, setReroutingId]     = useState<string | null>(null);
  const [rerouteLabel, setRerouteLabel]   = useState("");
  const [demoActive, setDemoActive]       = useState(false);

  const alerts = missions.filter(m => m.missionRiskAlert && m.status !== "CANCELLED");

  const handleAssign = (missionId: string, label: string) => {
    const m = missions.find(x => x.id === missionId);
    if (!m) return;
    m.assignedRouteLabel ? updateMissionRoute(missionId, label) : assignMissionRoute(missionId, label);
    setReroutingId(null); setRerouteLabel(""); setDemoActive(false);
  };

  return (
    <div className="flex-1 flex flex-col min-w-0 overflow-y-auto bg-[#f4f6f9]">
      <Navbar
        title="Mission Planner"
        description="Plan future trips, analyze route conditions, and assign routes to drivers in advance."
        actions={
          <div className="flex items-center gap-2">
            {missions.filter(m => m.status === "ASSIGNED").length > 0 && !demoActive && (
              <button onClick={() => { setDemoActive(true); setExpandedId(missions.find(m=>m.status==="ASSIGNED")?.id||null); setReroutingId(missions.find(m=>m.status==="ASSIGNED")?.id||null); }}
                className="btn-secondary text-xs flex items-center gap-1.5 text-amber-700 border-amber-200 hover:bg-amber-50">
                <Zap className="w-3.5 h-3.5" strokeWidth={2} />
                Simulate Disruption
              </button>
            )}
            <button onClick={() => setShowModal(true)} className="btn-primary text-xs flex items-center gap-1.5">
              <Plus className="w-3.5 h-3.5" strokeWidth={2.5} />
              Plan Future Trip
            </button>
          </div>
        }
      />

      <div className="p-6 space-y-5 max-w-5xl mx-auto w-full">

        {/* Disruption banner */}
        {demoActive && (
          <div className="bg-red-50 border border-red-200 rounded-xl px-4 py-3 flex items-center gap-3">
            <AlertTriangle className="w-4 h-4 text-red-600 shrink-0" />
            <div className="flex-1">
              <div className="text-sm font-semibold text-red-900">Road Disruption Detected</div>
              <p className="text-xs text-red-700 mt-0.5">Landslide blockage near Bomdila on assigned route. Current route risk is HIGH. Select an alternative below.</p>
            </div>
          </div>
        )}

        {/* Risk alerts */}
        {alerts.map(m => (
          <div key={m.id} className="bg-amber-50 border border-amber-200 rounded-xl px-4 py-3 flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="w-2 h-2 rounded-full bg-amber-500 animate-pulse shrink-0" />
              <div>
                <span className="text-xs font-semibold text-amber-900">{m.missionCode} — Risk updated</span>
                <p className="text-xs text-amber-700 mt-0.5">{m.missionRiskAlert}</p>
              </div>
            </div>
            <button onClick={() => { setExpandedId(m.id); setReroutingId(m.id); }}
              className="btn-secondary text-[11px] text-amber-700 border-amber-200 hover:bg-amber-100 whitespace-nowrap flex items-center gap-1">
              Review <ArrowRight className="w-3 h-3" />
            </button>
          </div>
        ))}

        {/* Stats row */}
        <div className="grid grid-cols-4 gap-3">
          {[
            { label: "Total missions",   v: missions.length,                                              c: "text-slate-900" },
            { label: "Route assigned",   v: missions.filter(m=>m.status==="ASSIGNED"||m.status==="IN_TRANSIT").length, c: "text-emerald-600" },
            { label: "Awaiting route",   v: missions.filter(m=>m.status==="PLANNED").length,              c: "text-blue-600" },
            { label: "Risk alerts",      v: alerts.length,                                                c: alerts.length>0?"text-amber-600":"text-slate-400" },
          ].map(s => (
            <div key={s.label} className="bg-white border border-black/[0.06] rounded-xl px-4 py-3 shadow-sm">
              <div className="text-[10px] text-slate-400 font-medium uppercase tracking-wider">{s.label}</div>
              <div className={`text-xl font-bold mt-0.5 ${s.c}`}>{s.v}</div>
            </div>
          ))}
        </div>

        {/* Missions table */}
        <div className="bg-white border border-black/[0.06] rounded-2xl shadow-sm overflow-hidden">
          <div className="px-5 py-3.5 border-b border-black/[0.06] flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Calendar className="w-4 h-4 text-blue-600" strokeWidth={1.75} />
              <span className="text-sm font-semibold text-slate-900">Upcoming Missions</span>
              <span className="text-[11px] text-slate-400">({missions.length})</span>
            </div>
            <span className="text-[10px] text-slate-400">Drivers see only their assigned route</span>
          </div>

          {missions.length === 0 ? (
            <div className="py-16 text-center">
              <Calendar className="w-8 h-8 text-slate-200 mx-auto mb-3" strokeWidth={1.5} />
              <div className="text-sm font-semibold text-slate-900">No missions planned</div>
              <p className="text-xs text-slate-400 mt-1">Create a future trip to analyze route conditions before dispatch.</p>
              <button onClick={() => setShowModal(true)} className="btn-primary text-xs mt-4 inline-flex items-center gap-1.5">
                <Plus className="w-3.5 h-3.5" /> Plan Future Trip
              </button>
            </div>
          ) : (
            <div className="divide-y divide-black/[0.04]">
              {missions.map(m => {
                const isExpanded  = expandedId === m.id;
                const isRerouting = reroutingId === m.id;
                const assigned    = m.routeOptions.find(o => o.label === m.assignedRouteLabel);
                const ss          = assigned ? safetyScore(assigned.riskScore) : null;

                return (
                  <div key={m.id}>
                    {/* Row */}
                    <div
                      onClick={() => setExpandedId(isExpanded ? null : m.id)}
                      className="px-5 py-4 hover:bg-slate-50/70 cursor-pointer transition-colors">
                      <div className="flex items-center gap-4">
                        {/* Status dot */}
                        <div className={`w-2 h-2 rounded-full shrink-0 ${FEASIBILITY_DOT[assigned?.feasibility||""] || "bg-slate-300"}`} />

                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 flex-wrap mb-1">
                            <span className="font-mono text-xs font-semibold text-blue-700">{m.missionCode}</span>
                            <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-md ${STATUS_BADGE[m.status]}`}>{STATUS_LABEL[m.status]}</span>
                            <span className={`text-[10px] font-medium px-1.5 py-0.5 rounded-md ${PRIORITY_BADGE[m.priority]}`}>{m.priority}</span>
                            {m.missionRiskAlert && <span className="text-[10px] font-semibold px-2 py-0.5 rounded-md badge-warning flex items-center gap-1"><AlertTriangle className="w-2.5 h-2.5" />Risk alert</span>}
                            {demoActive && m.id === missions.find(x=>x.status==="ASSIGNED")?.id && <span className="text-[10px] font-semibold px-2 py-0.5 rounded-md badge-critical flex items-center gap-1"><AlertTriangle className="w-2.5 h-2.5" />Disruption</span>}
                          </div>
                          <div className="text-sm font-semibold text-slate-900">{m.origin} → {m.destination}</div>
                          <div className="flex items-center gap-4 mt-0.5 text-[11px] text-slate-400 flex-wrap">
                            <span className="flex items-center gap-1"><Truck className="w-3 h-3" />{m.vehicleRegistration} · {m.driverName}</span>
                            <span className="flex items-center gap-1"><Calendar className="w-3 h-3" />{formatDep(m.departureDatetime)}</span>
                            <span className="flex items-center gap-1"><Package className="w-3 h-3" />{m.cargoType}</span>
                          </div>
                        </div>

                        <div className="text-right shrink-0">
                          {m.assignedRouteLabel ? (
                            <>
                              <div className="text-xs font-semibold text-slate-900">{m.assignedRouteLabel} {m.routeVersion > 1 && <span className="text-[10px] text-slate-400">v{m.routeVersion}</span>}</div>
                              {ss !== null && <div className={`text-[11px] font-semibold ${safetyColor(ss)}`}>Safety {ss}/100</div>}
                            </>
                          ) : (
                            <span className="text-[11px] text-slate-400">No route assigned</span>
                          )}
                        </div>

                        {isExpanded ? <ChevronUp className="w-4 h-4 text-slate-300 shrink-0" /> : <ChevronDown className="w-4 h-4 text-slate-300 shrink-0" />}
                      </div>
                    </div>

                    {/* Expanded */}
                    {isExpanded && (
                      <div className="bg-slate-50/70 border-t border-black/[0.04] px-5 py-4 space-y-4">

                        {/* Assigned route summary */}
                        {assigned && !isRerouting && (
                          <div className="bg-white border border-emerald-200 rounded-xl p-4 flex items-start justify-between gap-4">
                            <div>
                              <div className="text-[10px] font-semibold text-emerald-600 uppercase tracking-wider mb-1">Assigned Route</div>
                              <div className="text-sm font-semibold text-slate-900">{assigned.label} — {assigned.name}</div>
                              <div className="text-[11px] text-slate-500 font-mono mt-1">{assigned.distanceKm} km · {assigned.estimatedHours}h · Safety {safetyScore(assigned.riskScore)}/100 · v{m.routeVersion}</div>
                            </div>
                            <button onClick={e => { e.stopPropagation(); setReroutingId(m.id); setRerouteLabel(m.assignedRouteLabel||""); }}
                              className="btn-secondary text-xs flex items-center gap-1.5 shrink-0">
                              <RefreshCw className="w-3.5 h-3.5" /> Change Route
                            </button>
                          </div>
                        )}

                        {/* Route comparison */}
                        {(isRerouting || !assigned) && (
                          <div className="space-y-3">
                            <div className="text-xs font-semibold text-slate-700">
                              {isRerouting && m.assignedRouteLabel ? `Select replacement route (current: ${m.assignedRouteLabel})` : "Select & assign route"}
                            </div>

                            {m.routeOptions.map(opt => {
                              const ss2 = safetyScore(opt.riskScore);
                              const isSelected = (rerouteLabel || m.assignedRouteLabel) === opt.label;
                              const delay = opt.feasibility==="AVOID"?"+3h 30m":opt.feasibility==="HIGH_RISK"?"+2h 15m":opt.feasibility==="RISK_ACCEPTABLE"?"+45 min":"On time";

                              return (
                                <button key={opt.label} type="button"
                                  onClick={e => { e.stopPropagation(); setRerouteLabel(opt.label); }}
                                  className={`w-full text-left p-4 rounded-xl border-2 transition-all bg-white ${
                                    isSelected ? "border-blue-400 shadow-sm" : "border-transparent hover:border-slate-200"
                                  } border border-black/[0.06]`}>

                                  <div className="flex items-center justify-between mb-2">
                                    <div className="flex items-center gap-2">
                                      <div className={`w-2 h-2 rounded-full ${FEASIBILITY_DOT[opt.feasibility]}`} />
                                      <span className="text-sm font-semibold text-slate-900">{opt.label}</span>
                                      {opt.isRecommended && <span className="badge-active text-[10px] font-semibold px-1.5 py-0.5 rounded-md">Recommended</span>}
                                      {opt.label === m.assignedRouteLabel && <span className="badge-safe text-[10px] font-semibold px-1.5 py-0.5 rounded-md">Current</span>}
                                    </div>
                                    <span className="text-[10px] text-slate-400 font-mono">{opt.feasibility.replace(/_/g," ")}</span>
                                  </div>

                                  <div className="text-[11px] text-slate-600 mb-3">{opt.name}</div>

                                  <div className="grid grid-cols-4 gap-3 text-[11px]">
                                    <div><span className="text-slate-400">Safety</span><div className={`font-bold ${safetyColor(ss2)}`}>{ss2}/100</div></div>
                                    <div><span className="text-slate-400">Distance</span><div className="font-semibold text-slate-900">{opt.distanceKm} km</div></div>
                                    <div><span className="text-slate-400">Est. time</span><div className="font-semibold text-slate-900">{opt.estimatedHours}h</div></div>
                                    <div><span className="text-slate-400">Delay</span><div className={`font-semibold ${delay==="On time"?"text-emerald-600":"text-amber-600"}`}>{delay}</div></div>
                                  </div>

                                  <div className="mt-3 space-y-0.5">
                                    {opt.reasons.map((r, i) => (
                                      <div key={i} className="flex items-start gap-1.5 text-[10px] text-slate-500">
                                        <Info className="w-3 h-3 shrink-0 mt-0.5 text-slate-300" />{r}
                                      </div>
                                    ))}
                                  </div>
                                </button>
                              );
                            })}

                            <div className="flex gap-2 pt-1">
                              <button onClick={e => { e.stopPropagation(); setReroutingId(null); setRerouteLabel(""); setDemoActive(false); }}
                                className="btn-secondary text-xs w-1/3">Cancel</button>
                              <button
                                onClick={e => {
                                  e.stopPropagation();
                                  handleAssign(m.id, rerouteLabel || m.routeOptions.find(o=>o.isRecommended)?.label || m.routeOptions[0].label);
                                }}
                                className="btn-primary text-xs w-2/3 flex items-center justify-center gap-1.5">
                                <CheckCircle2 className="w-3.5 h-3.5" />
                                {m.assignedRouteLabel ? `Approve new route — driver map updates to v${m.routeVersion+1}` : "Assign route to driver"}
                              </button>
                            </div>
                          </div>
                        )}

                        {/* Metadata */}
                        <div className="grid grid-cols-3 gap-2 text-[11px]">
                          {[{ k:"Cargo", v:m.cargoDescription },{ k:"Created", v:new Date(m.createdAt).toLocaleDateString("en-IN") },{ k:"Code", v:m.missionCode }].map(({k,v}) => (
                            <div key={k} className="bg-white border border-black/[0.06] rounded-lg px-3 py-2">
                              <div className="text-[10px] text-slate-400">{k}</div>
                              <div className="font-semibold text-slate-900 mt-0.5 truncate">{v}</div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <p className="text-[11px] text-slate-400 text-center pb-4">
          Predict → Compare → Decide → Assign → Monitor → Reroute
        </p>
      </div>

      {showModal && <MissionPlannerModal onClose={() => setShowModal(false)} />}
    </div>
  );
}
