"use client";

import Link from "next/link";
import { ArrowRight, Radio, Layers } from "lucide-react";

export default function RootLandingPage() {
  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col justify-between font-sans selection:bg-blue-600 selection:text-white">
      {/* Top Minimal Header */}
      <header className="border-b border-slate-200 px-8 py-4 flex items-center justify-between bg-white shadow-sm">
        <div className="flex items-center gap-3">
          <div className="bg-blue-600 p-2.5 rounded-xl text-white shadow-md shadow-blue-600/20">
            <Radio className="w-5 h-5" />
          </div>
          <div>
            <h1 className="font-extrabold text-slate-900 text-base tracking-wide">NER SAFEROUTE</h1>
            <p className="text-xs text-slate-500 font-mono">Smart Logistics & Accessibility Intelligence Platform for Northeast India</p>
          </div>
        </div>

        <div className="flex items-center gap-3 font-mono text-xs text-slate-500">
          <span className="px-3 py-1 rounded-full bg-emerald-100 text-emerald-700 border border-emerald-200 font-bold flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-emerald-600 animate-pulse" />
            SYSTEM OPERATIONAL
          </span>
          <span>Team The Alchemists • SIH 2026</span>
        </div>
      </header>

      {/* Main Workspace Chooser */}
      <main className="flex-1 flex flex-col items-center justify-center p-6 max-w-5xl mx-auto w-full space-y-10 my-8">
        <div className="text-center space-y-3 max-w-2xl">
          <span className="px-3 py-1 bg-blue-50 border border-blue-200 rounded-full text-blue-700 text-xs font-mono font-bold uppercase tracking-wider">
            Unified Logistics Platform
          </span>
          <h2 className="text-3xl md:text-4xl font-extrabold text-slate-900 tracking-tight">
            Manager Frontend
          </h2>
          <p className="text-slate-600 text-sm leading-relaxed">
            Select your role to access connected route intelligence and live vehicle tracking.
          </p>
        </div>

        {/* Workspace Selection Cards */}
        <div className="grid grid-cols-1 md:grid-cols-1 gap-8 w-full max-w-2xl mx-auto">
          {/* COMMAND CENTER WORKSPACE */}
          <Link
            href="/dashboard"
            className="group relative bg-white border border-slate-200 hover:border-emerald-500 rounded-3xl p-8 transition-all hover:shadow-xl flex flex-col justify-between space-y-6"
          >
            <div className="space-y-4">
              <div className="w-14 h-14 bg-emerald-50 text-emerald-600 border border-emerald-200 rounded-2xl flex items-center justify-center group-hover:scale-105 transition-transform">
                <Layers className="w-7 h-7" />
              </div>
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <h3 className="text-xl font-extrabold text-slate-900 group-hover:text-emerald-600 transition-colors">
                    COMMAND CENTER
                  </h3>
                  <span className="text-xs font-mono bg-emerald-50 text-emerald-700 border border-emerald-200 px-2.5 py-1 rounded-md font-bold">
                    Fleet Operations
                  </span>
                </div>
                <p className="text-slate-600 text-xs leading-relaxed">
                  Monitor fleet telemetry, active disruptions, and road accessibility across 8 Northeast states. Coordinate emergency response and reroutes.
                </p>
              </div>
            </div>

            <div className="pt-4 border-t border-slate-100 flex items-center justify-between text-xs font-bold text-emerald-600 font-mono">
              <span>OPEN COMMAND CENTER WORKSPACE</span>
              <ArrowRight className="w-4 h-4 transform group-hover:translate-x-1 transition-transform" />
            </div>
          </Link>
        </div>
      </main>

      {/* Footer */}
      <footer className="border-t border-slate-200 py-4 px-8 text-center text-slate-500 font-mono text-xs bg-white">
        NER SafeRoute Platform • Smart Accessibility Intelligence System • SIH 2026 Prototype
      </footer>
    </div>
  );
}
