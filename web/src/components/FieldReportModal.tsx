"use client";

import { useState } from "react";
import { FileText, MapPin, AlertTriangle, CheckCircle2 } from "lucide-react";
import { Incident } from "@/data/nerDemoData";

interface FieldReportModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmitIncident: (newInc: Incident) => void;
}

export function FieldReportModal({ isOpen, onClose, onSubmitIncident }: FieldReportModalProps) {
  const [type, setType] = useState<Incident["type"]>("LANDSLIDE");
  const [severity, setSeverity] = useState<Incident["severity"]>("HIGH");
  const [roadName, setRoadName] = useState("NH-06 Jowai Pass");
  const [description, setDescription] = useState("Fresh mudslide triggered by morning rainfall.");
  const [lat, setLat] = useState(25.4410);
  const [lon, setLon] = useState(92.1950);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const newInc: Incident = {
      id: `field_inc_${Date.now()}`,
      uuidShort: `INC-${Math.floor(1000 + Math.random() * 9000)}`,
      type,
      severity,
      location: [lat, lon],
      roadName,
      corridor: `${roadName} Corridor`,
      detectedTime: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      affectedVehiclesCount: 4,
      estimatedClearanceHours: 3,
      source: 'FIELD_OFFICER',
      verificationStatus: 'VERIFIED',
      description,
      state: 'Meghalaya',
      active: true
    };
    onSubmitIncident(newInc);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-[2000] bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-md p-6 space-y-4 shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-800 pb-3">
          <div className="flex items-center gap-2">
            <FileText className="w-5 h-5 text-amber-400" />
            <h3 className="font-bold text-white text-base">Field Officer Incident Report</h3>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-white">✕</button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 text-xs">
          <div>
            <label className="block text-slate-300 font-semibold mb-1">Hazard Type</label>
            <select
              value={type}
              onChange={(e) => setType(e.target.value as Incident["type"])}
              className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2.5 text-white"
            >
              <option value="LANDSLIDE">Landslide</option>
              <option value="FLOOD">Flooded Road</option>
              <option value="ROAD_BLOCKED">Road Blocked</option>
              <option value="ACCIDENT">Accident</option>
              <option value="BRIDGE_DAMAGE">Bridge Damage</option>
              <option value="HEAVY_RAIN">Heavy Rain</option>
            </select>
          </div>

          <div>
            <label className="block text-slate-300 font-semibold mb-1">Severity Level</label>
            <div className="grid grid-cols-4 gap-2">
              {(["LOW", "MEDIUM", "HIGH", "CRITICAL"] as const).map((sev) => (
                <button
                  type="button"
                  key={sev}
                  onClick={() => setSeverity(sev)}
                  className={`py-2 rounded-lg font-mono font-bold text-[10px] transition-all ${
                    severity === sev
                      ? "bg-amber-600 text-white border border-amber-400"
                      : "bg-slate-950 text-slate-400 border border-slate-800"
                  }`}
                >
                  {sev}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-slate-300 font-semibold mb-1">Road Name / Corridor</label>
            <input
              type="text"
              value={roadName}
              onChange={(e) => setRoadName(e.target.value)}
              className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2.5 text-white font-mono"
            />
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-slate-300 font-semibold mb-1">Latitude</label>
              <input
                type="number"
                step="0.0001"
                value={lat}
                onChange={(e) => setLat(parseFloat(e.target.value))}
                className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2 text-white font-mono"
              />
            </div>
            <div>
              <label className="block text-slate-300 font-semibold mb-1">Longitude</label>
              <input
                type="number"
                step="0.0001"
                value={lon}
                onChange={(e) => setLon(parseFloat(e.target.value))}
                className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2 text-white font-mono"
              />
            </div>
          </div>

          <div>
            <label className="block text-slate-300 font-semibold mb-1">Field Observations</label>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2 text-white"
            />
          </div>

          <div className="pt-2 flex gap-3">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 py-2.5 bg-slate-800 text-slate-300 font-semibold rounded-lg hover:bg-slate-700"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="flex-1 py-2.5 bg-blue-600 hover:bg-blue-500 text-white font-bold rounded-lg shadow-lg shadow-blue-600/30 flex items-center justify-center gap-1.5"
            >
              <CheckCircle2 className="w-4 h-4" />
              SUBMIT & SYNC
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
