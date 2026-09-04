"use client";

import { useState } from "react";
import Link from "next/link";
import dynamic from "next/dynamic";
import { ArrowLeft, MapPin } from "lucide-react";
import { Navbar } from "@/components/Navbar";

// We will render the MissionPlanner form inline here
import MissionPlannerModal from "@/components/MissionPlannerModal";

const NERMap = dynamic(() => import("@/components/NERMap"), { ssr: false });

export default function PlanPage() {
  const [showForm, setShowForm] = useState(true);
  const [routeGeometry, setRouteGeometry] = useState<any>(null);

  return (
    <div className="h-screen flex flex-col bg-slate-50">
      <Navbar
        title="Plan Fleet"
        description="Plan future trips and dispatch vehicles."
        actions={
          <Link href="/dashboard" className="btn-secondary flex items-center gap-1.5 text-xs font-bold px-3 py-1.5 bg-slate-200 rounded">
            <ArrowLeft className="w-3.5 h-3.5" />
            Back to Dashboard
          </Link>
        }
      />

      <div className="flex-1 flex overflow-hidden">
        {/* Left Half: Planner Module */}
        <div className="w-1/2 flex flex-col border-r border-slate-200 bg-white overflow-y-auto p-0 relative">
           <div className="relative h-full w-full">
             <MissionPlannerModal inline={true} onClose={() => {}} onRouteSelected={setRouteGeometry} />
           </div>
        </div>

        {/* Right Half: Map and Insights */}
        <div className="w-1/2 flex flex-col bg-slate-100">
          <div className="h-2/3 border-b border-slate-200 relative">
             <NERMap routeGeometry={routeGeometry} />
          </div>
          <div className="h-1/3 p-6 overflow-y-auto bg-white">
             <h3 className="font-extrabold text-slate-900 mb-2 flex items-center gap-2">
               <MapPin className="w-4 h-4 text-blue-600" />
               Route Insights
             </h3>
             <p className="text-xs text-slate-500 mb-4">Select a route in the planner to see detailed GIS insights and terrain data here.</p>
             <div className="grid grid-cols-2 gap-4">
                <div className="p-3 bg-slate-50 rounded-xl border border-slate-100">
                  <div className="text-[10px] font-bold text-slate-400 uppercase">Weather</div>
                  <div className="text-xs font-semibold text-slate-800 mt-1">Clear — No disruption expected</div>
                </div>
                <div className="p-3 bg-slate-50 rounded-xl border border-slate-100">
                  <div className="text-[10px] font-bold text-slate-400 uppercase">Terrain Risk</div>
                  <div className="text-xs font-semibold text-slate-800 mt-1">Low — Gradient limits ok</div>
                </div>
             </div>
          </div>
        </div>
      </div>
    </div>
  );
}
