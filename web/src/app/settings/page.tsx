"use client";

import { Navbar } from "@/components/Navbar";
import { Settings, Server, Database, MessageSquare, HardDrive } from "lucide-react";

export default function SettingsPage() {
  return (
    <div className="flex-1 flex flex-col min-w-0 bg-[#f4f6f9]">
      <Navbar
        title="System Configuration"
        description="FastAPI Core Engine, Spatial GIS Database, and Offline SMS Protocol Settings."
      />

      <main className="p-6 space-y-6 overflow-y-auto max-w-5xl mx-auto w-full">
        <div className="bg-white border border-black/[0.06] rounded-2xl p-6 space-y-4 shadow-sm">
          <div className="flex items-center gap-2 border-b border-black/[0.06] pb-3">
            <Server className="w-4 h-4 text-blue-600" />
            <h3 className="font-bold text-slate-900 text-sm">
              Backend Architecture & Protocol Gateway
            </h3>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs font-mono">
            <div className="p-4 bg-slate-50 rounded-xl border border-black/[0.06]">
              <div className="flex items-center gap-2 text-slate-500 mb-1">
                <Server className="w-3.5 h-3.5 text-blue-500" />
                <span>API Endpoint Gateway</span>
              </div>
              <div className="text-blue-700 font-bold">http://localhost:3000/api/v1</div>
            </div>

            <div className="p-4 bg-slate-50 rounded-xl border border-black/[0.06]">
              <div className="flex items-center gap-2 text-slate-500 mb-1">
                <Database className="w-3.5 h-3.5 text-emerald-500" />
                <span>Database Engine</span>
              </div>
              <div className="text-emerald-700 font-bold">PostgreSQL 16 + PostGIS Spatial Engine</div>
            </div>

            <div className="p-4 bg-slate-50 rounded-xl border border-black/[0.06]">
              <div className="flex items-center gap-2 text-slate-500 mb-1">
                <MessageSquare className="w-3.5 h-3.5 text-amber-500" />
                <span>Compact SMS Protocol</span>
              </div>
              <div className="text-amber-700 font-bold">NER|INC|v1|TRK-204|CRC16 Enabled</div>
            </div>

            <div className="p-4 bg-slate-50 rounded-xl border border-black/[0.06]">
              <div className="flex items-center gap-2 text-slate-500 mb-1">
                <HardDrive className="w-3.5 h-3.5 text-purple-500" />
                <span>Offline Store</span>
              </div>
              <div className="text-purple-700 font-bold">IndexedDB Persistent Client Store</div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
