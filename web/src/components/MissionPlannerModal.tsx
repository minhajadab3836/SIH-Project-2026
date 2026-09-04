"use client";

import { useState } from "react";
import { useApp } from "@/context/AppContext";
import { Mission, CargoCategory, RouteFeasibility, MissionRouteOption } from "@/context/AppContext";
import {
  X, MapPin, Calendar, Truck, Package, CheckCircle2, ChevronRight,
  Info, AlertTriangle, CloudRain, Mountain, Shield, ChevronDown, ChevronUp
} from "lucide-react";

interface Props { onClose: () => void; inline?: boolean; onRouteSelected?: (geometry: any) => void; }

// ── NER Fleet Data ──────────────────────────────────────────────────
export const NER_FLEET = [
  { reg: "TRK-101", driver: "Biren Das",      type: "Heavy Cargo",  phone: "+91 98640 12345", location: "Guwahati", status: "AVAILABLE"  as const },
  { reg: "TRK-118", driver: "Tashi Lepcha",   type: "Medium Cargo", phone: "+91 97330 98765", location: "Tezpur",   status: "AVAILABLE"  as const },
  { reg: "TRK-204", driver: "Karma Bhutia",   type: "Heavy Cargo",  phone: "+91 98320 11223", location: "Gangtok",  status: "IN_TRANSIT" as const },
  { reg: "TRK-302", driver: "Lalmuan Puii",   type: "Tanker",       phone: "+91 98621 99887", location: "Imphal",   status: "AVAILABLE"  as const },
  { reg: "TRK-421", driver: "Zoramdina",      type: "Refrigerated", phone: "+91 98565 11002", location: "Aizawl",   status: "AVAILABLE"  as const },
  { reg: "TRK-509", driver: "Nipen Kalita",   type: "Fuel Tanker",  phone: "+91 98642 77665", location: "Guwahati", status: "AVAILABLE"  as const },
  { reg: "TRK-612", driver: "Premjit Singh",  type: "Heavy Cargo",  phone: "+91 98561 33221", location: "Jiribam",  status: "OFFLINE"    as const },
  { reg: "TRK-720", driver: "Tage Rick",      type: "Flatbed",      phone: "+91 97334 88776", location: "Pasighat", status: "AVAILABLE"  as const },
];

// ── Corridor Templates ──────────────────────────────────────────────
type PredictedConditions = {
  rainfallRisk: string; landslideProb: number; floodRisk: string;
  roadDisruptionProb: number; accessibility: number; terrainGrade: string;
};
type RouteTemplate = {
  originCoords: [number, number];
  destCoords: [number, number];
  predictedConditions: PredictedConditions;
  options: MissionRouteOption[];
};

const CORRIDORS: Record<string, RouteTemplate> = {
  "Guwahati → Tawang": {
    originCoords: [26.1445, 91.7362], destCoords: [27.5855, 91.8683],
    predictedConditions: { rainfallRisk:"MODERATE", landslideProb:34, floodRisk:"LOW", roadDisruptionProb:28, accessibility:72, terrainGrade:"SEVERE" },
    options: [
      { label:"Route A", name:"Bhalukpong–Bomdila–Sela Pass–Tawang (NH-13)", distanceKm:485, estimatedHours:14,
        geometry:[[26.1445,91.7362],[26.5,92.2],[26.8,92.5],[27.1,92.1],[27.3,91.9],[27.5855,91.8683]],
        feasibility:"HIGH_RISK" as RouteFeasibility, riskScore:72,
        reasons:["LANDSLIDE history on Sela Pass (4,170m) — September high-risk window","Monsoon forecast: 55mm/h rainfall on departure window","Single-lane section near Jaswant Garh restricts heavy vehicles","River Kameng crossing: elevated flood advisory active"],
        isRecommended:false },
      { label:"Route B", name:"Tezpur–Bhalukpong–Dirang–Tawang Alternate", distanceKm:520, estimatedHours:16,
        geometry:[[26.1445,91.7362],[26.65,92.8],[26.9,92.6],[27.1,92.3],[27.4,91.95],[27.5855,91.8683]],
        feasibility:"RISK_ACCEPTABLE" as RouteFeasibility, riskScore:38,
        reasons:["Lower altitude entry via Tezpur reduces landslide exposure by ~38%","No active incidents on Dirang sector as of planning date","Wider carriageway on Tezpur–Bhalukpong segment suits heavy trucks","4G coverage available on 85% of route length"],
        isRecommended:true },
      { label:"Route C", name:"Guwahati–Bongaigaon Plains Bypass (Long Route)", distanceKm:680, estimatedHours:20,
        geometry:[[26.1445,91.7362],[26.0,91.8],[26.2,90.5],[26.65,92.8],[27.4,91.95],[27.5855,91.8683]],
        feasibility:"CLEAR" as RouteFeasibility, riskScore:18,
        reasons:["Completely avoids all mountain passes above 2,500m","Plains corridor — very low monsoon disruption probability","Full cellular coverage throughout route","Adds 195 km — use only when deadline allows extra time"],
        isRecommended:false },
    ],
  },
  "Guwahati → Shillong": {
    originCoords: [26.1445, 91.7362], destCoords: [25.5788, 91.8933],
    predictedConditions: { rainfallRisk:"HIGH", landslideProb:18, floodRisk:"MODERATE", roadDisruptionProb:15, accessibility:84, terrainGrade:"MODERATE" },
    options: [
      { label:"Route A", name:"NH-40 Guwahati–Jorabat–Shillong Direct", distanceKm:103, estimatedHours:3,
        geometry:[[26.1445,91.7362],[25.9,91.8],[25.7,91.85],[25.5788,91.8933]],
        feasibility:"RISK_ACCEPTABLE" as RouteFeasibility, riskScore:42,
        reasons:["Heavy rainfall warning on Meghalaya plateau — reduced visibility","Jorabat ghat section: steep gradient in wet conditions","Moderate congestion near Nongpoh expected on departure day"],
        isRecommended:true },
      { label:"Route B", name:"Guwahati–Byrnihat–Shillong via NH-6", distanceKm:125, estimatedHours:4,
        geometry:[[26.1445,91.7362],[25.95,91.9],[25.75,91.9],[25.5788,91.8933]],
        feasibility:"CLEAR" as RouteFeasibility, riskScore:28,
        reasons:["Avoids steepest Jorabat ghat section","Better road surface — recently resurfaced (2025)","Lower traffic density on Byrnihat bypass"],
        isRecommended:false },
    ],
  },
  "Siliguri → Gangtok": {
    originCoords: [26.7271, 88.3953], destCoords: [27.3389, 88.6065],
    predictedConditions: { rainfallRisk:"HIGH", landslideProb:52, floodRisk:"HIGH", roadDisruptionProb:48, accessibility:56, terrainGrade:"SEVERE" },
    options: [
      { label:"Route A", name:"NH-10 Siliguri–Rangpo–Gangtok Direct", distanceKm:120, estimatedHours:4,
        geometry:[[26.7271,88.3953],[27.05,88.45],[27.2,88.55],[27.3389,88.6065]],
        feasibility:"AVOID" as RouteFeasibility, riskScore:88,
        reasons:["CRITICAL LANDSLIDE on NH-10 near Dikchu — all lanes blocked","River Teesta flood advisory: 3 bridge crossings at risk","Estimated clearance: 4+ hours — departure timing compromised"],
        isRecommended:false },
      { label:"Route B", name:"Kalimpong–Pedong–Sevoke Road Alternate", distanceKm:165, estimatedHours:6,
        geometry:[[26.7271,88.3953],[26.73,88.4],[26.9,88.42],[27.06,88.47],[27.3389,88.6065]],
        feasibility:"RISK_ACCEPTABLE" as RouteFeasibility, riskScore:44,
        reasons:["Bypasses Dikchu landslide zone via Kalimpong loop","2 pothole sections flagged but passable for standard trucks","Suitable for cargo ≤20 tons with normal vehicle clearances"],
        isRecommended:true },
    ],
  },
  "Imphal → Kohima": {
    originCoords: [24.817, 93.9368], destCoords: [25.6751, 94.1086],
    predictedConditions: { rainfallRisk:"MODERATE", landslideProb:22, floodRisk:"LOW", roadDisruptionProb:18, accessibility:81, terrainGrade:"HIGH" },
    options: [
      { label:"Route A", name:"NH-02 Imphal–Senapati–Kohima", distanceKm:210, estimatedHours:6,
        geometry:[[24.817,93.9368],[25.2,94.0],[25.6751,94.1086]],
        feasibility:"RISK_ACCEPTABLE" as RouteFeasibility, riskScore:45,
        reasons:["Road blockage flagged near Mao Gate — clearance expected by departure","Moderate landslide risk on Senapati hill section","SMS-only connectivity between Senapati and Mao (80km gap)"],
        isRecommended:false },
      { label:"Route B", name:"Imphal–Kangpokpi–Kohima (NH-37 Diversion)", distanceKm:265, estimatedHours:8,
        geometry:[[24.817,93.9368],[24.98,93.96],[25.3,94.05],[25.6751,94.1086]],
        feasibility:"CLEAR" as RouteFeasibility, riskScore:22,
        reasons:["No current incidents on Kangpokpi diversion","Better road surface — suitable for heavy cargo","Full BSNL cellular coverage throughout corridor"],
        isRecommended:true },
    ],
  },
  "Aizawl → Silchar": {
    originCoords: [23.7271, 92.7176], destCoords: [24.817, 92.7976],
    predictedConditions: { rainfallRisk:"HIGH", landslideProb:28, floodRisk:"MODERATE", roadDisruptionProb:22, accessibility:78, terrainGrade:"HIGH" },
    options: [
      { label:"Route A", name:"NH-54 Aizawl–Jiribam–Silchar", distanceKm:310, estimatedHours:9,
        geometry:[[23.7271,92.7176],[24.2,92.75],[24.817,92.7976]],
        feasibility:"RISK_ACCEPTABLE" as RouteFeasibility, riskScore:48,
        reasons:["Flash flood risk on Barak Valley near Jiribam","Road narrows to single lane at 3 bridge crossings","~1.8 incidents/week on this corridor during monsoon season"],
        isRecommended:false },
      { label:"Route B", name:"Aizawl–Lunglei–Cachar District Road", distanceKm:385, estimatedHours:12,
        geometry:[[23.7271,92.7176],[22.8,92.75],[24.0,92.8],[24.817,92.7976]],
        feasibility:"CLEAR" as RouteFeasibility, riskScore:28,
        reasons:["Avoids Jiribam flood-prone zone entirely","Recently resurfaced Lunglei–Cachar segment (2025)","Adds 75 km but significantly more reliable in monsoon season"],
        isRecommended:true },
    ],
  },
  "Itanagar → Bomdila": {
    originCoords: [27.0844, 93.6053], destCoords: [27.2657, 92.4057],
    predictedConditions: { rainfallRisk:"HIGH", landslideProb:42, floodRisk:"MODERATE", roadDisruptionProb:38, accessibility:64, terrainGrade:"SEVERE" },
    options: [
      { label:"Route A", name:"NH-13 Itanagar–Seppa–Bomdila", distanceKm:295, estimatedHours:9,
        geometry:[[27.0844,93.6053],[27.1,93.0],[27.2657,92.4057]],
        feasibility:"HIGH_RISK" as RouteFeasibility, riskScore:68,
        reasons:["Seppa district: active heavy rainfall warning — road erosion likely","Two river crossings flagged as structurally stressed","Poor cellular coverage Seppa–Bomdila (80km gap)"],
        isRecommended:false },
      { label:"Route B", name:"Itanagar–Bhalukpong–Tezpur–Bomdila Loop", distanceKm:410, estimatedHours:13,
        geometry:[[27.0844,93.6053],[26.9,93.0],[26.65,92.8],[27.0,92.5],[27.2657,92.4057]],
        feasibility:"RISK_ACCEPTABLE" as RouteFeasibility, riskScore:34,
        reasons:["Plains route via Tezpur avoids mountain erosion zones","Full 4G connectivity on Tezpur–Bomdila segment","Suitable for all cargo types including hazardous"],
        isRecommended:true },
    ],
  },
};

const ORIGINS = Array.from(new Set(Object.keys(CORRIDORS).map(k => k.split(" → ")[0])));
const DEST_MAP: Record<string, string[]> = {};
Object.keys(CORRIDORS).forEach(k => {
  const [o, d] = k.split(" → ");
  if (!DEST_MAP[o]) DEST_MAP[o] = [];
  DEST_MAP[o].push(d);
});

const CARGO_OPTIONS: { value: CargoCategory; label: string }[] = [
  { value:"MEDICAL",      label:"Medical" },
  { value:"FOOD_GRAIN",   label:"Food / Grain" },
  { value:"FUEL",         label:"Fuel" },
  { value:"CONSTRUCTION", label:"Construction" },
  { value:"MILITARY",     label:"Military" },
  { value:"HUMANITARIAN", label:"Humanitarian" },
  { value:"GENERAL",      label:"General" },
];

const FEASIBILITY_BADGE: Record<RouteFeasibility, { bg: string; text: string; label: string }> = {
  CLEAR:           { bg:"bg-emerald-100 border-emerald-200", text:"text-emerald-700", label:"CLEAR"            },
  RISK_ACCEPTABLE: { bg:"bg-amber-100 border-amber-200",    text:"text-amber-700",   label:"RISK ACCEPTABLE"  },
  HIGH_RISK:       { bg:"bg-orange-100 border-orange-200",  text:"text-orange-700",  label:"HIGH RISK"        },
  AVOID:           { bg:"bg-red-100 border-red-200",        text:"text-red-700",     label:"AVOID"            },
};

function safetyScore(risk: number) { return 100 - risk; }
function safetyColor(ss: number) {
  if (ss >= 75) return "text-emerald-600";
  if (ss >= 55) return "text-amber-600";
  return "text-red-600";
}
function futureDate(days: number) {
  const d = new Date(); d.setDate(d.getDate() + days);
  return d.toISOString().split("T")[0];
}

export default function MissionPlannerModal({ onClose, inline, onRouteSelected }: Props) {
  const { addMission, assignMissionRoute } = useApp();

  type Step = "FORM" | "ANALYZING" | "ROUTES" | "DONE";
  const [step, setStep] = useState<Step>("FORM");

  // Form fields
  const [selectedVehicleReg, setSelectedVehicleReg] = useState(NER_FLEET[0].reg);
  const [origin, setOrigin]           = useState("Guwahati");
  const [destination, setDestination] = useState("Tawang");
  const [departureDate, setDepartureDate] = useState(futureDate(4));
  const [departureTime, setDepartureTime] = useState("06:00");
  const [cargoType, setCargoType]     = useState<CargoCategory>("MEDICAL");
  const [cargoDesc, setCargoDesc]     = useState("Essential medical supplies and vaccines");
  const [priority, setPriority]       = useState<Mission["priority"]>("HIGH");

  // Route selection
  const [selectedRouteLabel, setSelectedRouteLabel] = useState<string | null>(null);
  const [showWhy, setShowWhy]         = useState(false);

  const corridorKey = `${origin} → ${destination}`;
    const template    = CORRIDORS[corridorKey] || {
    originCoords: [91.7362, 26.1445], destCoords: [91.8683, 27.5855],
    predictedConditions: { rainfallRisk:"MODERATE", landslideProb:34, floodRisk:"LOW", roadDisruptionProb:28, accessibility:72, terrainGrade:"MODERATE" },
    options: []
  };
  const vehicle     = NER_FLEET.find(v => v.reg === selectedVehicleReg) || NER_FLEET[0];
  const availDests  = DEST_MAP[origin] || [];
  const recommended = template?.options.find(o => o.isRecommended);
  const selectedOpt = template?.options.find(o => o.label === selectedRouteLabel);

  const daysAhead = Math.round(
    (new Date(`${departureDate}T${departureTime}`).getTime() - Date.now()) / 86400000
  );
  const departureLabel = new Date(`${departureDate}T${departureTime}`).toLocaleDateString("en-IN", {
    weekday:"long", day:"2-digit", month:"long", year:"numeric"
  });

  
  const [aiRoutes, setAiRoutes] = useState<MissionRouteOption[]>([]);

  const handleAnalyze = async (e: React.FormEvent) => {
    e.preventDefault();
    setStep("ANALYZING");

    try {
      const { calculateCandidateRoutes } = await import("@/services/routingEngine");
      const routes = await calculateCandidateRoutes({
        origin, destination, 
        truckWidthM: 2.5, truckHeightM: 3.5, truckWeightTons: 15, currentLoadTons: 10,
        convoySize: 1, isHazardous: false, activeIncidents: []
      });
      if (routes.length > 0) {
        setAiRoutes(routes);
        setSelectedRouteLabel(routes[0].label);
        if (onRouteSelected) onRouteSelected(routes[0].geometry);
      } else {

        setSelectedRouteLabel(recommended?.label || template?.options[0]?.label || null);
      }
    } catch(err) {
      setSelectedRouteLabel(recommended?.label || template?.options[0]?.label || null);
    }
    setStep("ROUTES");
  };

    const handleAssign = () => {
    if (!selectedRouteLabel) return;
    const id = `msn_${Date.now()}`;
    const code = `MSN-${Math.floor(2000 + Math.random() * 8000)}`;
    
    const assignedOpt = currentOptions.find(o => o.label === selectedRouteLabel);
    if (!assignedOpt) return;

    const mission: Mission = {
      id,
      missionCode: code,
      vehicleRegistration: selectedVehicleReg,
      driverName: vehicle.driver,
      origin,
      originCoords: assignedOpt.geometry[0] as [number, number],
      destination,
      destinationCoords: assignedOpt.geometry[assignedOpt.geometry.length - 1] as [number, number],
      departureDatetime: `${departureDate}T${departureTime}:00`,
      cargoType,
      cargoDescription: cargoDesc,
      priority,
      status: "PLANNED",
      routeOptions: currentOptions,
      assignedRouteLabel: null,
      routeVersion: 1,
      missionRiskAlert: null,
      createdAt: new Date().toISOString()
    };
    
    addMission(mission);
    assignMissionRoute(mission.id, selectedRouteLabel);
    setStep("DONE");
  };

  const currentOptions = aiRoutes.length > 0 ? aiRoutes : template.options;

  return (
    <div className={inline ? "w-full h-full bg-white text-slate-900" : "fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4"}>
      <div className={inline ? "w-full h-full" : "bg-white border border-slate-200 rounded-3xl w-full max-w-2xl max-h-[90vh] overflow-y-auto shadow-2xl text-slate-900"}>

        {/* Modal header */}
        <div className="sticky top-0 bg-white border-b border-slate-200 px-6 py-4 flex items-center justify-between rounded-t-3xl z-10">
          <div>
            <h2 className="font-extrabold text-slate-900 text-base">Plan Future Trip</h2>
            <p className="text-[11px] text-slate-500 font-mono mt-0.5">
              {step === "FORM"      && "Select truck · corridor · departure window"}
              {step === "ANALYZING" && "Analyzing predicted road conditions…"}
              {step === "ROUTES"    && "Route comparison — select and assign to driver"}
              {step === "DONE"      && "Trip created — route assigned"}
            </p>
          </div>
          <button onClick={onClose} className="p-2 rounded-xl hover:bg-slate-100 text-slate-400 hover:text-slate-900">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-5">

          {/* ── FORM ────────────────────────────────────────────── */}
          {step === "FORM" && (
            <form onSubmit={handleAnalyze} className="space-y-5 text-xs">

              {/* Truck selector */}
              <div className="space-y-2">
                <label className="font-bold text-slate-700 flex items-center gap-1.5 text-xs">
                  <Truck className="w-3.5 h-3.5 text-blue-600" /> Select Truck
                </label>
                <div className="space-y-1.5 max-h-44 overflow-y-auto">
                  {NER_FLEET.map(v => (
                    <button key={v.reg} type="button" onClick={() => setSelectedVehicleReg(v.reg)}
                      disabled={v.status === "OFFLINE"}
                      className={`w-full flex items-center justify-between p-3 rounded-2xl border-2 text-left transition-all ${
                        selectedVehicleReg === v.reg
                          ? "border-blue-500 bg-blue-50"
                          : "border-slate-200 hover:border-blue-300 bg-slate-50"
                      } ${v.status === "OFFLINE" ? "opacity-40 cursor-not-allowed" : ""}`}>
                      <div>
                        <div className="font-extrabold text-slate-900 font-mono">{v.reg}</div>
                        <div className="text-[10px] text-slate-500">{v.driver} · {v.type} · {v.location}</div>
                      </div>
                      <span className={`text-[9px] font-bold px-2 py-0.5 rounded-full border font-mono ${
                        v.status === "AVAILABLE"  ? "bg-emerald-100 text-emerald-700 border-emerald-200" :
                        v.status === "IN_TRANSIT" ? "bg-amber-100 text-amber-700 border-amber-200" :
                        "bg-slate-100 text-slate-400 border-slate-200"
                      }`}>{v.status}</span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Origin / Destination */}
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <label className="font-bold text-slate-700 flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5 text-blue-600" /> Origin
                  </label>
                  <input type="text" value={origin} onChange={e => setOrigin(e.target.value)} placeholder="e.g. Guwahati" className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl font-mono text-slate-900 focus:outline-none focus:border-blue-500" />
                </div>
                <div className="space-y-1.5">
                  <label className="font-bold text-slate-700 flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5 text-slate-400" /> Destination
                  </label>
                  <input type="text" value={destination} onChange={e => setDestination(e.target.value)} placeholder="e.g. Shillong" className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl font-mono text-slate-900 focus:outline-none focus:border-blue-500" />
                </div>
              </div>

              {/* Date / Time */}
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <label className="font-bold text-slate-700 flex items-center gap-1">
                    <Calendar className="w-3.5 h-3.5 text-blue-600" /> Departure Date
                  </label>
                  <input type="date" value={departureDate} min={futureDate(1)}
                    onChange={e => setDepartureDate(e.target.value)}
                    className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl font-mono text-slate-900 focus:outline-none focus:border-blue-500" />
                </div>
                <div className="space-y-1.5">
                  <label className="font-bold text-slate-700">Departure Time</label>
                  <input type="time" value={departureTime} onChange={e => setDepartureTime(e.target.value)}
                    className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl font-mono text-slate-900 focus:outline-none focus:border-blue-500" />
                </div>
              </div>

              {/* Cargo */}
              <div className="space-y-1.5">
                <label className="font-bold text-slate-700 flex items-center gap-1">
                  <Package className="w-3.5 h-3.5 text-blue-600" /> Cargo Type
                </label>
                <div className="grid grid-cols-4 gap-1.5">
                  {CARGO_OPTIONS.map(c => (
                    <button key={c.value} type="button" onClick={() => setCargoType(c.value)}
                      className={`py-2 rounded-xl text-[10px] font-bold border transition-all ${
                        cargoType === c.value
                          ? "bg-blue-600 text-white border-blue-600"
                          : "bg-slate-50 text-slate-600 border-slate-200 hover:border-blue-300"
                      }`}>{c.label}</button>
                  ))}
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="font-bold text-slate-700">Cargo Description</label>
                <input type="text" value={cargoDesc} onChange={e => setCargoDesc(e.target.value)}
                  className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl font-mono text-slate-900 focus:outline-none focus:border-blue-500" />
              </div>

              {/* Priority */}
              <div className="space-y-1.5">
                <label className="font-bold text-slate-700">Mission Priority</label>
                <div className="grid grid-cols-4 gap-2">
                  {(["LOW","MEDIUM","HIGH","CRITICAL"] as Mission["priority"][]).map(p => (
                    <button key={p} type="button" onClick={() => setPriority(p)}
                      className={`py-2 rounded-xl text-[10px] font-bold border transition-all ${
                        priority === p
                          ? p === "CRITICAL" ? "bg-red-600 text-white border-red-600"
                            : p === "HIGH"   ? "bg-orange-500 text-white border-orange-500"
                            : "bg-blue-600 text-white border-blue-600"
                          : "bg-slate-50 text-slate-600 border-slate-200 hover:border-blue-300"
                      }`}>{p}</button>
                  ))}
                </div>
              </div>

              {!template && (
                <div className="bg-amber-50 border border-amber-200 p-3 rounded-xl text-amber-800 text-[11px] font-mono">
                  Select a supported origin–destination corridor to enable route analysis.
                </div>
              )}

              <button type="submit" disabled={!template}
                className="w-full py-3.5 bg-blue-600 hover:bg-blue-500 disabled:opacity-40 text-white font-extrabold rounded-xl shadow-md text-xs flex items-center justify-center gap-2">
                ANALYZE PREDICTED CONDITIONS
                <ChevronRight className="w-4 h-4" />
              </button>
            </form>
          )}

          {/* ── ANALYZING ───────────────────────────────────────── */}
          {step === "ANALYZING" && (
            <div className="py-16 flex flex-col items-center gap-5 text-center">
              <div className="w-12 h-12 border-4 border-blue-600 border-t-transparent rounded-full animate-spin" />
              <div>
                <div className="font-extrabold text-slate-900">Analyzing predicted conditions</div>
                <div className="text-xs text-slate-500 font-mono mt-1">
                  {origin} → {destination} · Forecast window: {daysAhead} days ahead
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2 text-[10px] font-mono text-slate-500 w-64">
                <div className="animate-pulse">▸ Historical disruptions…</div>
                <div className="animate-pulse">▸ Terrain profile…</div>
                <div className="animate-pulse">▸ Monsoon forecast…</div>
                <div className="animate-pulse">▸ Road accessibility…</div>
              </div>
            </div>
          )}

          {/* ── ROUTES ──────────────────────────────────────────── */}
          {step === "ROUTES" && template && (
            <div className="space-y-5">

              {/* Forecast banner */}
              <div className="bg-slate-50 border border-slate-200 p-4 rounded-2xl">
                <div className="text-[9px] text-slate-400 font-mono uppercase font-bold tracking-wider">Trip Forecast Window</div>
                <div className="font-extrabold text-slate-900 text-sm mt-0.5">{departureLabel}</div>
                <div className="text-[10px] text-slate-500 font-mono">
                  {vehicle.reg} · {vehicle.driver} · {origin} → {destination} · {daysAhead} days ahead
                </div>
                <div className="grid grid-cols-4 gap-2 mt-3">
                  {[
                    { label:"Rainfall Risk",    value: template.predictedConditions.rainfallRisk,
                      icon: <CloudRain className="w-3 h-3" />,
                      color: template.predictedConditions.rainfallRisk==="HIGH"?"text-red-600":template.predictedConditions.rainfallRisk==="MODERATE"?"text-amber-600":"text-emerald-600" },
                    { label:"Landslide Prob.",  value: template.predictedConditions.landslideProb+"%",
                      icon: <Mountain className="w-3 h-3" />,
                      color: template.predictedConditions.landslideProb>35?"text-red-600":template.predictedConditions.landslideProb>18?"text-amber-600":"text-emerald-600" },
                    { label:"Accessibility",    value: template.predictedConditions.accessibility+"%",
                      icon: <Shield className="w-3 h-3" />,
                      color: template.predictedConditions.accessibility>75?"text-emerald-600":template.predictedConditions.accessibility>55?"text-amber-600":"text-red-600" },
                    { label:"Disruption Risk",  value: template.predictedConditions.roadDisruptionProb+"%",
                      icon: <AlertTriangle className="w-3 h-3" />,
                      color: template.predictedConditions.roadDisruptionProb>35?"text-red-600":template.predictedConditions.roadDisruptionProb>18?"text-amber-600":"text-emerald-600" },
                  ].map(item => (
                    <div key={item.label} className="bg-white border border-slate-200 p-2.5 rounded-xl">
                      <div className={`flex items-center gap-1 ${item.color} mb-1`}>
                        {item.icon}<span className="font-bold text-[10px]">{item.value}</span>
                      </div>
                      <div className="text-[9px] text-slate-400 font-mono">{item.label}</div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Route cards */}
              <div className="space-y-3">
                <div className="font-extrabold text-slate-900 text-sm">Route Comparison</div>
                {currentOptions.map(opt => {
                  const badge = FEASIBILITY_BADGE[opt.feasibility];
                  const ss    = safetyScore(opt.riskScore);
                  const delay = opt.feasibility==="AVOID"?"+3h 30m":opt.feasibility==="HIGH_RISK"?"+2h 15m":opt.feasibility==="RISK_ACCEPTABLE"?"+45 min":"On time";
                  const isSelected = selectedRouteLabel === opt.label;
                  const currentOptions = aiRoutes.length > 0 ? aiRoutes : template.options;

  return (
                    <button key={opt.label} type="button" onClick={() => setSelectedRouteLabel(opt.label)}
                      className={`w-full text-left p-4 rounded-2xl border-2 transition-all ${
                        isSelected ? "border-blue-500 bg-blue-50" : "border-slate-200 hover:border-blue-300 bg-white"
                      }`}>
                      <div className="flex items-start justify-between mb-2">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-extrabold text-slate-900 text-xs">{opt.label}</span>
                          {opt.isRecommended && (
                            <span className="bg-blue-600 text-white text-[9px] font-bold px-2 py-0.5 rounded-full">RECOMMENDED</span>
                          )}
                        </div>
                        <span className={`text-[9px] font-bold px-2 py-0.5 rounded-full border ${badge.bg} ${badge.text}`}>{badge.label}</span>
                      </div>
                      <div className="font-semibold text-slate-700 text-[11px] mb-2.5">{opt.name}</div>
                      <div className="grid grid-cols-4 gap-2 mb-3 font-mono text-[10px]">
                        {[
                          { k:"Safety",   v:<span className={`font-bold ${safetyColor(ss)}`}>{ss}/100</span> },
                          { k:"Distance", v:<span className="font-bold text-slate-900">{opt.distanceKm} km</span> },
                          { k:"Est. Time",v:<span className="font-bold text-slate-900">{opt.estimatedHours}h</span> },
                          { k:"Exp. Delay",v:<span className={`font-bold ${delay==="On time"?"text-emerald-600":"text-amber-600"}`}>{delay}</span> },
                        ].map(c => (
                          <div key={c.k} className="bg-slate-50 border border-slate-200 p-2 rounded-xl">
                            <div className="text-slate-400 text-[9px]">{c.k}</div>
                            {c.v}
                          </div>
                        ))}
                      </div>
                      <div className="space-y-1">
                        {opt.reasons.map((r, i) => (
                          <div key={i} className="flex items-start gap-1.5 text-[10px] text-slate-500">
                            <Info className="w-3 h-3 text-slate-400 mt-0.5 shrink-0" /><span>{r}</span>
                          </div>
                        ))}
                      </div>
                      {isSelected && (
                        <div className="mt-3 pt-3 border-t border-blue-200 text-[10px] font-bold text-blue-700 flex items-center gap-1">
                          <CheckCircle2 className="w-3.5 h-3.5" /> Selected for assignment
                        </div>
                      )}
                    </button>
                  );
                })}
              </div>

              {/* Why recommended */}
              {recommended && (
                <div className="border border-blue-200 rounded-2xl overflow-hidden">
                  <button onClick={() => setShowWhy(p => !p)}
                    className="w-full flex items-center justify-between px-4 py-3 bg-blue-50 text-xs font-extrabold text-blue-900">
                    <span>Why is {recommended.label} recommended?</span>
                    {showWhy ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                  </button>
                  {showWhy && (
                    <div className="px-4 py-3 space-y-1.5 bg-white">
                      {recommended.reasons.map((r, i) => (
                        <div key={i} className="flex items-start gap-2 text-[11px] text-slate-700">
                          <span className="text-blue-500 font-bold mt-0.5">•</span><span>{r}</span>
                        </div>
                      ))}
                      <div className="pt-2 mt-1 border-t border-slate-200 text-[11px] font-bold text-blue-800">
                        Recommendation: Proceed with {recommended.label}
                      </div>
                    </div>
                  )}
                </div>
              )}

              <div className="flex gap-3">
                <button type="button" onClick={() => setStep("FORM")}
                  className="w-1/3 py-3 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl border border-slate-200 text-xs">
                  BACK
                </button>
                <button type="button" onClick={handleAssign} disabled={!selectedRouteLabel}
                  className="w-2/3 py-3 bg-blue-600 hover:bg-blue-500 disabled:opacity-40 text-white font-extrabold rounded-xl shadow-md text-xs flex items-center justify-center gap-2">
                  <CheckCircle2 className="w-4 h-4" />
                  ASSIGN {selectedRouteLabel} TO {selectedVehicleReg}
                </button>
              </div>
            </div>
          )}

          {/* ── DONE ────────────────────────────────────────────── */}
          {step === "DONE" && selectedOpt && (
            <div className="space-y-5">
              <div className="bg-emerald-50 border border-emerald-200 p-5 rounded-2xl flex items-start gap-4">
                <div className="p-2.5 bg-emerald-100 rounded-2xl border border-emerald-200">
                  <CheckCircle2 className="w-6 h-6 text-emerald-600" />
                </div>
                <div>
                  <div className="font-extrabold text-emerald-900 text-sm">Route Assigned to Driver</div>
                  <p className="text-xs text-emerald-800 mt-1 font-mono">
                    {selectedRouteLabel} has been assigned to {vehicle.reg} ({vehicle.driver}).
                    The driver will see only this route on their app.
                  </p>
                </div>
              </div>

              <div className="bg-slate-50 border border-slate-200 p-4 rounded-2xl font-mono text-[11px] space-y-2">
                {[
                  { k:"Vehicle",        v:`${vehicle.reg} — ${vehicle.driver}` },
                  { k:"Route",          v:`${selectedRouteLabel}: ${selectedOpt.name}` },
                  { k:"Corridor",       v:`${origin} → ${destination}` },
                  { k:"Distance",       v:`${selectedOpt.distanceKm} km` },
                  { k:"Est. Travel",    v:`${selectedOpt.estimatedHours}h` },
                  { k:"Safety Score",   v:`${safetyScore(selectedOpt.riskScore)}/100` },
                  { k:"Departure",      v:`${departureLabel} at ${departureTime}` },
                  { k:"Route Version",  v:"v1" },
                  { k:"Cargo",          v:cargoDesc },
                  { k:"Priority",       v:priority },
                ].map(({ k, v }) => (
                  <div key={k} className="flex justify-between">
                    <span className="text-slate-500">{k}</span>
                    <span className="font-bold text-slate-900 text-right max-w-xs">{v}</span>
                  </div>
                ))}
              </div>

              <div className="bg-blue-50 border border-blue-200 p-3 rounded-2xl text-[11px] text-blue-800 font-mono">
                The system monitors predicted conditions for this departure window.
                If risk increases, a Mission Risk Alert will appear on the dashboard.
              </div>

              <button onClick={onClose}
                className="w-full py-3 bg-slate-900 hover:bg-slate-700 text-white font-extrabold rounded-xl text-xs">
                CLOSE — VIEW IN MISSION PLANNER
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
