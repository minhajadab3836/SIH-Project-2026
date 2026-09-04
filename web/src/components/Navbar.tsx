"use client";

import { Bell, Wifi, WifiOff, ChevronDown } from "lucide-react";
import { useApp } from "@/context/AppContext";

interface NavbarProps {
  title: string;
  description?: string;
  actions?: React.ReactNode;
}

export function Navbar({ title, description, actions }: NavbarProps) {
  const { connectivityMode, incidents } = useApp();
  const criticalCount = incidents.filter(i => i.active && i.severity === "CRITICAL").length;

  return (
    <header className="h-14 bg-white border-b border-black/[0.06] px-6 flex items-center justify-between sticky top-0 z-40 shadow-[0_1px_4px_rgba(0,0,0,0.04)]">
      <div>
        <h1 className="text-[15px] font-semibold text-slate-900 leading-tight">{title}</h1>
        {description && <p className="text-xs text-slate-400 leading-none mt-0.5">{description}</p>}
      </div>

      <div className="flex items-center gap-3">
        {actions}

        {/* Connectivity indicator */}
        <div className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium border ${
          connectivityMode === "ONLINE"
            ? "bg-emerald-50 text-emerald-700 border-emerald-200"
            : connectivityMode === "LIMITED"
            ? "bg-amber-50 text-amber-700 border-amber-200"
            : "bg-red-50 text-red-700 border-red-200"
        }`}>
          {connectivityMode === "ONLINE"
            ? <><div className="w-1.5 h-1.5 rounded-full bg-emerald-500" />Connected</>
            : connectivityMode === "LIMITED"
            ? <><div className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-pulse" />Limited</>
            : <><WifiOff className="w-3 h-3" />Offline — Sync pending</>
          }
        </div>

        {/* Notifications */}
        <button className="relative p-1.5 rounded-lg hover:bg-slate-100 text-slate-500 hover:text-slate-900 transition-colors">
          <Bell className="w-4 h-4" strokeWidth={1.75} />
          {criticalCount > 0 && (
            <span className="absolute -top-0.5 -right-0.5 w-3.5 h-3.5 bg-red-500 text-white text-[9px] font-bold rounded-full flex items-center justify-center">
              {criticalCount}
            </span>
          )}
        </button>

        {/* User */}
        <button className="flex items-center gap-2 pl-3 border-l border-slate-200 hover:opacity-80 transition-opacity">
          <div className="w-7 h-7 rounded-full bg-blue-600 flex items-center justify-center text-white text-[11px] font-bold shadow-sm">
            AR
          </div>
          <div className="text-left hidden sm:block">
            <div className="text-xs font-semibold text-slate-900 leading-none">Anirban Roy</div>
            <div className="text-[10px] text-slate-400 leading-none mt-0.5">Regional Manager</div>
          </div>
          <ChevronDown className="w-3.5 h-3.5 text-slate-400 hidden sm:block" />
        </button>
      </div>
    </header>
  );
}
