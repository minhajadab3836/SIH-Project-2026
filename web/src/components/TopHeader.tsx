"use client";

import { Activity, Play, Pause, RotateCcw, SkipForward, ShieldAlert, Radio, FileText, Wifi } from "lucide-react";

interface TopHeaderProps {
  isDemoRunning: boolean;
  demoStep: number;
  totalSteps: number;
  onToggleDemo: () => void;
  onResetDemo: () => void;
  onStepDemo: () => void;
  onOpenFieldReport: () => void;
  onOpenOfflineModal: () => void;
  connectivityMode: 'ONLINE' | 'LIMITED' | 'OFFLINE';
  onToggleConnectivity: () => void;
}

export function TopHeader({
  isDemoRunning,
  demoStep,
  totalSteps,
  onToggleDemo,
  onResetDemo,
  onStepDemo,
  onOpenFieldReport,
  onOpenOfflineModal,
  connectivityMode,
  onToggleConnectivity
}: TopHeaderProps) {
  return (
    <header className="bg-slate-900 border-b border-slate-800 px-6 py-3 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-4">
        {/* Title & Branding */}
        <div className="flex items-center gap-3">
          <div className="bg-blue-600 p-2 rounded-xl text-white shadow-lg shadow-blue-600/30">
            <Radio className="w-5 h-5 animate-pulse" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="font-extrabold text-white tracking-wide text-base">
                NER LOGISTICS & DISASTER COMMAND CENTER
              </h1>
              <span className="bg-emerald-500/20 text-emerald-400 border border-emerald-500/40 text-[10px] font-mono px-2 py-0.5 rounded font-bold">
                SYSTEM OPERATIONAL
              </span>
            </div>
            <p className="text-xs text-slate-400 font-mono">
              AI Accessibility Intelligence Platform • Team The Alchemists | 28 AUG 2026
            </p>
          </div>
        </div>

        {/* Demo Controller & Actions */}
        <div className="flex items-center gap-3">
          {/* Connectivity Mode Toggle */}
          <button
            onClick={onToggleConnectivity}
            className={`px-3 py-1.5 rounded-lg border text-xs font-mono font-bold flex items-center gap-1.5 transition-all ${
              connectivityMode === 'ONLINE'
                ? 'bg-emerald-500/20 text-emerald-400 border-emerald-500/40 hover:bg-emerald-500/30'
                : connectivityMode === 'LIMITED'
                ? 'bg-amber-500/20 text-amber-400 border-amber-500/40 hover:bg-amber-500/30'
                : 'bg-red-500/20 text-red-400 border-red-500/40 hover:bg-red-500/30 animate-pulse'
            }`}
          >
            <Wifi className="w-3.5 h-3.5" />
            <span>MODE: {connectivityMode}</span>
          </button>

          {/* Offline / SMS Simulation Modal Button */}
          <button
            onClick={onOpenOfflineModal}
            className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 rounded-lg text-xs font-mono font-bold flex items-center gap-1.5"
          >
            <span>📱 SMS / Offline Sync</span>
          </button>

          {/* Field Officer Report Modal Button */}
          <button
            onClick={onOpenFieldReport}
            className="px-3 py-1.5 bg-amber-600 hover:bg-amber-500 text-white rounded-lg text-xs font-bold flex items-center gap-1.5 shadow-md shadow-amber-600/30"
          >
            <FileText className="w-3.5 h-3.5" />
            <span>+ Report Incident</span>
          </button>

          {/* SIH Storyline Demo Controller */}
          <div className="bg-slate-950 p-1.5 rounded-xl border border-slate-800 flex items-center gap-2">
            <button
              onClick={onToggleDemo}
              className={`px-3 py-1 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-all ${
                isDemoRunning
                  ? "bg-amber-500 text-black hover:bg-amber-400"
                  : "bg-blue-600 text-white hover:bg-blue-500 shadow-md shadow-blue-600/30"
              }`}
            >
              {isDemoRunning ? <Pause className="w-3.5 h-3.5 fill-current" /> : <Play className="w-3.5 h-3.5 fill-current" />}
              <span>{isDemoRunning ? "PAUSE DEMO" : "START DEMO"}</span>
            </button>

            <button
              onClick={onStepDemo}
              title="Next Demo Step"
              className="p-1 bg-slate-800 text-slate-300 rounded-lg hover:bg-slate-700"
            >
              <SkipForward className="w-4 h-4" />
            </button>

            <button
              onClick={onResetDemo}
              title="Reset Demo"
              className="p-1 bg-slate-800 text-slate-300 rounded-lg hover:bg-slate-700"
            >
              <RotateCcw className="w-4 h-4" />
            </button>

            <div className="px-2 text-[11px] font-mono text-slate-400 border-l border-slate-800">
              Step <span className="text-blue-400 font-bold">{demoStep}</span> / {totalSteps}
            </div>
          </div>
        </div>
      </div>
    </header>
  );
}
