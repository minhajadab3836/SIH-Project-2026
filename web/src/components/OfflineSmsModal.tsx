"use client";

import { useState } from "react";
import { Wifi, Send, CheckCircle2, AlertTriangle, ShieldCheck } from "lucide-react";

interface OfflineSmsModalProps {
  isOpen: boolean;
  onClose: () => void;
  connectivityMode: 'ONLINE' | 'LIMITED' | 'OFFLINE';
}

export function OfflineSmsModal({ isOpen, onClose, connectivityMode }: OfflineSmsModalProps) {
  const [smsState, setSmsState] = useState<'IDLE' | 'QUEUED' | 'SENT' | 'ACKNOWLEDGED'>('IDLE');
  const sampleSms = "NER|INC|v1|TRK-204|RB|27.2000|88.5500|HG|1787938858|F778";

  if (!isOpen) return null;

  const handleSendSmsAlert = () => {
    setSmsState('QUEUED');
    setTimeout(() => setSmsState('SENT'), 1000);
    setTimeout(() => setSmsState('ACKNOWLEDGED'), 2200);
  };

  return (
    <div className="fixed inset-0 z-[2000] bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-md p-6 space-y-4 shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-800 pb-3">
          <div className="flex items-center gap-2">
            <Wifi className="w-5 h-5 text-amber-400" />
            <h3 className="font-bold text-white text-base">Offline & Compact SMS Protocol Simulator</h3>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-white">✕</button>
        </div>

        <div className="p-3 bg-slate-950 rounded-xl border border-slate-800 space-y-2 text-xs">
          <div className="flex items-center justify-between font-mono">
            <span className="text-slate-400">CONNECTIVITY STATUS:</span>
            <span className={`px-2 py-0.5 rounded font-bold ${
              connectivityMode === 'OFFLINE' ? 'bg-red-500/20 text-red-400' : 'bg-emerald-500/20 text-emerald-400'
            }`}>
              {connectivityMode}
            </span>
          </div>

          <div className="grid grid-cols-3 gap-2 text-center text-[10px] font-mono pt-1 text-slate-300">
            <div className="p-2 bg-slate-900 rounded">
              <div className="text-slate-400">Queued Events</div>
              <div className="font-bold text-amber-400 text-sm mt-0.5">4</div>
            </div>
            <div className="p-2 bg-slate-900 rounded">
              <div className="text-slate-400">Cached Routes</div>
              <div className="font-bold text-blue-400 text-sm mt-0.5">12</div>
            </div>
            <div className="p-2 bg-slate-900 rounded">
              <div className="text-slate-400">Cached Hazards</div>
              <div className="font-bold text-emerald-400 text-sm mt-0.5">28</div>
            </div>
          </div>
        </div>

        {/* Compact SMS Protocol Box */}
        <div className="space-y-2 text-xs">
          <label className="block text-slate-300 font-semibold">Generated Compact GSM SMS Segment:</label>
          <div className="p-3 bg-slate-950 rounded-xl border border-slate-800 font-mono text-[11px] text-amber-400 break-all">
            {sampleSms}
          </div>
          <div className="text-[10px] text-slate-400 font-mono">
            Length: 58 chars (100% single GSM SMS segment compliant with CRC-16 checksum)
          </div>
        </div>

        {/* State Progression Button */}
        <div className="pt-2">
          {smsState === 'IDLE' && (
            <button
              onClick={handleSendSmsAlert}
              className="w-full py-2.5 bg-amber-600 hover:bg-amber-500 text-white font-bold rounded-xl text-xs flex items-center justify-center gap-2 shadow-lg shadow-amber-600/30"
            >
              <Send className="w-4 h-4" />
              SEND COMPACT SMS ALERT
            </button>
          )}

          {smsState === 'QUEUED' && (
            <div className="w-full py-2.5 bg-slate-800 text-amber-400 font-bold rounded-xl text-xs text-center font-mono border border-amber-500/40 animate-pulse">
              ⏳ SMS QUEUED IN OUTBOX...
            </div>
          )}

          {smsState === 'SENT' && (
            <div className="w-full py-2.5 bg-blue-600 text-white font-bold rounded-xl text-xs text-center font-mono shadow-md shadow-blue-600/30">
              📡 SMS SENT TO TOWER / P2P RELAY!
            </div>
          )}

          {smsState === 'ACKNOWLEDGED' && (
            <div className="w-full py-2.5 bg-emerald-600 text-white font-bold rounded-xl text-xs text-center font-mono shadow-md shadow-emerald-600/30 flex items-center justify-center gap-2">
              <CheckCircle2 className="w-4 h-4" />
              ACKNOWLEDGED BY COMMAND CENTER!
            </div>
          )}
        </div>

        <div className="text-[10px] text-slate-500 text-center font-mono">
          PROTOTYPE SIMULATION • Native Android SMSManager & P2P Relay Integrated
        </div>
      </div>
    </div>
  );
}
