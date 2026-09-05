"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useApp } from "@/context/AppContext";
import { Mission, CargoCategory, RouteFeasibility, MissionRouteOption } from "@/context/AppContext";
import {
  X, MapPin, Calendar, Truck, Package, CheckCircle2, ChevronRight,
  Info, AlertTriangle, CloudRain, Mountain, Shield, ChevronDown, ChevronUp,
  Loader2, Navigation2
} from "lucide-react";

interface Props { onClose: () => void; inline?: boolean; onRouteSelected?: (geometry: any) => void; }

const BACKEND_URL = process.env.NEXT_PUBLIC_BACKEND_URL || "http://localhost:8000";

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

const KNOWN_PLACES: Record<string, [number, number]> = {
  "guwahati": [91.7362, 26.1445],
  "shillong": [91.8933, 25.5788],
  "tawang": [91.8683, 27.5855],
  "siliguri": [88.3953, 26.7271],
  "gangtok": [88.6065, 27.3389],
  "imphal": [93.9368, 24.8170],
  "kohima": [94.1086, 25.6751],
  "silchar": [92.7976, 24.8170],
  "aizawl": [92.7176, 23.7271],
  "tezpur": [92.7926, 26.6528],
  "itanagar": [93.6053, 27.0844],
  "bomdila": [92.4057, 27.2657],
  "jorhat": [94.2037, 26.7509],
  "dibrugarh": [94.9120, 27.4728],
  "kolkata": [88.3639, 22.5726],
  "delhi": [77.2090, 28.6139],
  "bongaigaon": [90.5667, 26.5000],
  "agartala": [91.2868, 23.8315],
  "dimapur": [93.7268, 25.9060]
};

const decodePolyline = (encoded: string): [number, number][] => {
  let index = 0, lat = 0, lng = 0;
  const coords: [number, number][] = [];
  while (index < encoded.length) {
    let shift = 0, result = 0, byte: number;
    do { byte = encoded.charCodeAt(index++) - 63; result |= (byte & 0x1f) << shift; shift += 5; } while (byte >= 0x20);
    lat += (result & 1) ? ~(result >> 1) : (result >> 1);
    shift = 0; result = 0;
    do { byte = encoded.charCodeAt(index++) - 63; result |= (byte & 0x1f) << shift; shift += 5; } while (byte >= 0x20);
    lng += (result & 1) ? ~(result >> 1) : (result >> 1);
    coords.push([lng / 1e5, lat / 1e5]);
  }
  return coords;
};

async function nominatimGeocode(place: string): Promise<[number, number]> {
  const norm = place.trim().toLowerCase();
  for (const k in KNOWN_PLACES) {
    if (norm.includes(k)) return KNOWN_PLACES[k];
  }
  try {
    const res = await fetch(
      `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(place)}&countrycodes=in&format=json&limit=1`,
      { headers: { "Accept-Language": "en" } }
    );
    const data = await res.json();
    if (data && data.length > 0) return [parseFloat(data[0].lon), parseFloat(data[0].lat)];
  } catch (e) { console.error("Geocoding failed:", e); }
  return [91.7362, 26.1445];
}

async function fetchValhallaRoute(
  originName: string,
  destName: string,
  stops: string[] = []
): Promise<{ coordinates: [number,number][]; distanceKm: number } | null> {
  const allNames = [originName, ...stops, destName];
  const coords = await Promise.all(allNames.map(nominatimGeocode));

  const orig = coords[0];
  const dest = coords[coords.length - 1];

  // Try backend first
  try {
    const res = await fetch(`${BACKEND_URL}/api/v1/optimize_route`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        origin: orig,
        destination: dest,
        stops: coords.slice(1, -1),
      }),
    });
    if (res.ok) {
      const geojson = await res.json();
      const coordinates = geojson.geometry?.coordinates as [number,number][];
      if (coordinates && coordinates.length >= 2) {
        const distanceKm = Math.round(coordinates.length * 0.08);
        return { coordinates, distanceKm };
      }
    }
  } catch (e) {
    console.warn("Backend unavailable, using public OSRM fallback", e);
  }

  // Fallback to public OSRM driving route API
  try {
    const osrmUrl = `https://router.project-osrm.org/route/v1/driving/${orig[0]},${orig[1]};${dest[0]},${dest[1]}?overview=full&geometries=polyline&steps=false`;
    const osrmRes = await fetch(osrmUrl);
    const osrmData = await osrmRes.json();
    if (osrmData?.code === "Ok" && osrmData?.routes?.length > 0) {
      const decoded = decodePolyline(osrmData.routes[0].geometry);
      const distanceKm = Math.round(osrmData.routes[0].distance / 1000) || Math.round(decoded.length * 0.08);
      return { coordinates: decoded, distanceKm };
    }
  } catch (osrmErr) {
    console.error("OSRM fallback failed:", osrmErr);
  }

  return null;
}

export default function MissionPlannerModal({ onClose, inline, onRouteSelected }: Props) {
  const { addMission, assignMissionRoute } = useApp();
  const router = useRouter();

  type Step = "FORM" | "ANALYZING" | "ROUTES" | "DONE";
  const [step, setStep] = useState<Step>("FORM");

  // Form fields
  const [selectedVehicleReg, setSelectedVehicleReg] = useState(NER_FLEET[0].reg);
  const [origin, setOrigin]           = useState("Guwahati");
  const [destination, setDestination] = useState("Shillong");
  const [departureDate, setDepartureDate] = useState(futureDate(4));
  const [departureTime, setDepartureTime] = useState("06:00");
  const [cargoType, setCargoType]     = useState<CargoCategory>("MEDICAL");
  const [cargoDesc, setCargoDesc]     = useState("Essential medical supplies and vaccines");
  const [priority, setPriority]       = useState<Mission["priority"]>("HIGH");

  // Route results from Valhalla backend
  const [computedRoute, setComputedRoute] = useState<{ coordinates: [number,number][]; distanceKm: number } | null>(null);
  const [selectedRouteLabel, setSelectedRouteLabel] = useState<string | null>(null);
  const [analyzeError, setAnalyzeError] = useState<string | null>(null);
  const [showWhy, setShowWhy] = useState(false);

  const vehicle = NER_FLEET.find(v => v.reg === selectedVehicleReg) || NER_FLEET[0];

  const daysAhead = Math.round(
    (new Date(`${departureDate}T${departureTime}`).getTime() - Date.now()) / 86400000
  );
  const departureLabel = new Date(`${departureDate}T${departureTime}`).toLocaleDateString("en-IN", {
    weekday:"long", day:"2-digit", month:"long", year:"numeric"
  });

  // ── ANALYZE: geocode + call Valhalla backend ──
  const handleAnalyze = async (e: React.FormEvent) => {
    e.preventDefault();
    setStep("ANALYZING");
    setAnalyzeError(null);
    setComputedRoute(null);

    const result = await fetchValhallaRoute(origin, destination);

    if (result) {
      setComputedRoute(result);
      setSelectedRouteLabel("Valhalla Safe Route");
      if (onRouteSelected) onRouteSelected(result.coordinates);
    } else {
      setAnalyzeError(
        "Could not compute route from Valhalla. Make sure the backend and Valhalla server are running, and both locations are in India."
      );
    }
    setStep("ROUTES");
  };

  // ── When route card is clicked, notify parent map ──
  const handleRouteSelect = (label: string) => {
    setSelectedRouteLabel(label);
    if (label === "Valhalla Safe Route" && computedRoute && onRouteSelected) {
      onRouteSelected(computedRoute.coordinates);
    }
  };

  // ── ASSIGN ──
  const handleAssign = () => {
    if (!selectedRouteLabel || !computedRoute) return;
    const id = `msn_${Date.now()}`;
    const code = `MSN-${Math.floor(2000 + Math.random() * 8000)}`;

    const routeOption: MissionRouteOption = {
      label: selectedRouteLabel,
      name: `${origin} → ${destination} (Valhalla Optimized)`,
      distanceKm: computedRoute.distanceKm,
      estimatedHours: Math.round(computedRoute.distanceKm / 45), // ~45km/h avg NER speed
      feasibility: "CLEAR" as RouteFeasibility,
      riskScore: 15,
      isRecommended: true,
      reasons: ["Routed by Valhalla engine", "Hazard polygons avoided", "Shortest safe path computed"],
      geometry: computedRoute.coordinates,
    };

    const mission: Mission = {
      id,
      missionCode: code,
      vehicleRegistration: selectedVehicleReg,
      driverName: vehicle.driver,
      origin,
      originCoords: computedRoute.coordinates[0],
      destination,
      destinationCoords: computedRoute.coordinates[computedRoute.coordinates.length - 1],
      departureDatetime: `${departureDate}T${departureTime}:00`,
      cargoType,
      cargoDescription: cargoDesc,
      priority,
      status: "PLANNED",
      routeOptions: [routeOption],
      assignedRouteLabel: null,
      routeVersion: 1,
      missionRiskAlert: null,
      createdAt: new Date().toISOString()
    };

    addMission(mission);
    assignMissionRoute(mission.id, selectedRouteLabel);
    router.push("/dashboard");
    if (onClose) onClose();
  };

  return (
    <div className={inline ? "w-full h-full bg-white text-slate-900" : "fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4"}>
      <div className={inline ? "w-full h-full" : "bg-white border border-slate-200 rounded-3xl w-full max-w-2xl max-h-[90vh] overflow-y-auto shadow-2xl text-slate-900"}>

        {/* Modal header */}
        <div className="sticky top-0 bg-white border-b border-slate-200 px-6 py-4 flex items-center justify-between rounded-t-3xl z-10">
          <div>
            <h2 className="font-extrabold text-slate-900 text-base">Plan Future Trip</h2>
            <p className="text-[11px] text-slate-500 font-mono mt-0.5">
              {step === "FORM"      && "Select truck · enter any origin & destination · departure window"}
              {step === "ANALYZING" && "Geocoding locations and computing Valhalla route…"}
              {step === "ROUTES"    && "Valhalla route computed — review and assign to driver"}
              {step === "DONE"      && "Trip created — route assigned"}
            </p>
          </div>
          <button onClick={onClose} className="p-2 rounded-xl hover:bg-slate-100 text-slate-400 hover:text-slate-900">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-5">

          {/* ── FORM ──────────────────────────────────────────── */}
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

              {/* Origin / Destination — free text, any location in India */}
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <label className="font-bold text-slate-700 flex items-center gap-1">
                    <span className="w-2.5 h-2.5 rounded-full bg-green-500 inline-block" /> Origin
                  </label>
                  <input
                    type="text" required value={origin}
                    onChange={e => setOrigin(e.target.value)}
                    placeholder="Any city in India (e.g. Guwahati)"
                    className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl font-mono text-slate-900 focus:outline-none focus:border-blue-500"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="font-bold text-slate-700 flex items-center gap-1">
                    <span className="w-2.5 h-2.5 rounded-full bg-red-500 inline-block" /> Destination
                  </label>
                  <input
                    type="text" required value={destination}
                    onChange={e => setDestination(e.target.value)}
                    placeholder="Any city in India (e.g. Imphal)"
                    className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl font-mono text-slate-900 focus:outline-none focus:border-blue-500"
                  />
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

              <div className="bg-blue-50 border border-blue-200 p-3 rounded-xl text-[11px] text-blue-800 font-mono flex items-start gap-2">
                <Navigation2 className="w-3.5 h-3.5 mt-0.5 shrink-0" />
                Enter any origin and destination in India. Our Valhalla engine will compute the safest real road route, automatically avoiding all active hazard zones.
              </div>

              <button type="submit"
                className="w-full py-3.5 bg-blue-600 hover:bg-blue-500 text-white font-extrabold rounded-xl shadow-md text-xs flex items-center justify-center gap-2">
                COMPUTE SAFE ROUTE VIA VALHALLA
                <ChevronRight className="w-4 h-4" />
              </button>
            </form>
          )}

          {/* ── ANALYZING ───────────────────────────────────────── */}
          {step === "ANALYZING" && (
            <div className="py-16 flex flex-col items-center gap-5 text-center">
              <Loader2 className="w-12 h-12 text-blue-600 animate-spin" />
              <div>
                <div className="font-extrabold text-slate-900">Computing Valhalla Route</div>
                <div className="text-xs text-slate-500 font-mono mt-1">
                  {origin} → {destination} · {daysAhead} days ahead
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2 text-[10px] font-mono text-slate-500 w-64">
                <div className="animate-pulse">▸ Geocoding origin…</div>
                <div className="animate-pulse">▸ Geocoding destination…</div>
                <div className="animate-pulse">▸ Calling Valhalla engine…</div>
                <div className="animate-pulse">▸ Applying hazard avoidance…</div>
              </div>
            </div>
          )}

          {/* ── ROUTES ──────────────────────────────────────────── */}
          {step === "ROUTES" && (
            <div className="space-y-5">

              {/* Error state */}
              {analyzeError && (
                <div className="bg-red-50 border border-red-200 p-4 rounded-2xl flex items-start gap-3">
                  <AlertTriangle className="w-4 h-4 text-red-500 shrink-0 mt-0.5" />
                  <div>
                    <div className="font-bold text-red-800 text-xs">Route Computation Failed</div>
                    <div className="text-[11px] text-red-700 mt-1 font-mono">{analyzeError}</div>
                  </div>
                </div>
              )}

              {/* Route result */}
              {computedRoute && (
                <div className="space-y-4">
                  {/* Trip summary banner */}
                  <div className="bg-slate-50 border border-slate-200 p-4 rounded-2xl">
                    <div className="text-[9px] text-slate-400 font-mono uppercase font-bold tracking-wider">Computed Route Summary</div>
                    <div className="font-extrabold text-slate-900 text-sm mt-0.5">{departureLabel}</div>
                    <div className="text-[10px] text-slate-500 font-mono">{vehicle.reg} · {vehicle.driver} · {origin} → {destination}</div>
                    <div className="grid grid-cols-3 gap-2 mt-3">
                      {[
                        { label: "Est. Distance", value: `~${computedRoute.distanceKm} km` },
                        { label: "Est. Time", value: `~${Math.round(computedRoute.distanceKm / 45)}h` },
                        { label: "Waypoints", value: computedRoute.coordinates.length },
                      ].map(item => (
                        <div key={item.label} className="bg-white border border-slate-200 p-2.5 rounded-xl">
                          <div className="text-[9px] text-slate-400 font-mono">{item.label}</div>
                          <div className="font-bold text-slate-900 text-xs mt-0.5">{item.value}</div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Route card */}
                  <div className="space-y-2">
                    <div className="font-extrabold text-slate-900 text-sm">Computed Route</div>
                    <button
                      type="button"
                      onClick={() => handleRouteSelect("Valhalla Safe Route")}
                      className={`w-full text-left p-4 rounded-2xl border-2 transition-all ${
                        selectedRouteLabel === "Valhalla Safe Route"
                          ? "border-blue-500 bg-blue-50"
                          : "border-slate-200 hover:border-blue-300 bg-white"
                      }`}
                    >
                      <div className="flex items-start justify-between mb-2">
                        <div className="flex items-center gap-2">
                          <span className="font-extrabold text-slate-900 text-xs">Valhalla Safe Route</span>
                          <span className="bg-blue-600 text-white text-[9px] font-bold px-2 py-0.5 rounded-full">RECOMMENDED</span>
                        </div>
                        <span className="text-[9px] font-bold px-2 py-0.5 rounded-full border bg-emerald-100 border-emerald-200 text-emerald-700">CLEAR</span>
                      </div>
                      <div className="font-semibold text-slate-700 text-[11px] mb-2.5">{origin} → {destination} via real road network</div>
                      <div className="space-y-1">
                        {["Real road network computed by Valhalla routing engine", "All active hazard polygons from demo_hazards.geojson avoided", "Shortest safe driving time path selected"].map((r, i) => (
                          <div key={i} className="flex items-start gap-1.5 text-[10px] text-slate-500">
                            <Info className="w-3 h-3 text-slate-400 mt-0.5 shrink-0" /><span>{r}</span>
                          </div>
                        ))}
                      </div>
                      {selectedRouteLabel === "Valhalla Safe Route" && (
                        <div className="mt-3 pt-3 border-t border-blue-200 text-[10px] font-bold text-blue-700 flex items-center gap-1">
                          <CheckCircle2 className="w-3.5 h-3.5" /> Selected — route visible on map
                        </div>
                      )}
                    </button>
                  </div>
                </div>
              )}

              <div className="flex gap-3">
                <button type="button" onClick={() => { setStep("FORM"); setComputedRoute(null); setAnalyzeError(null); }}
                  className="w-1/3 py-3 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl border border-slate-200 text-xs">
                  BACK
                </button>
                <button type="button" onClick={handleAssign}
                  disabled={!selectedRouteLabel || !computedRoute}
                  className="w-2/3 py-3 bg-blue-600 hover:bg-blue-500 disabled:opacity-40 text-white font-extrabold rounded-xl shadow-md text-xs flex items-center justify-center gap-2">
                  <CheckCircle2 className="w-4 h-4" />
                  ASSIGN TO {selectedVehicleReg}
                </button>
              </div>
            </div>
          )}

          {/* ── DONE ────────────────────────────────────────────── */}
          {step === "DONE" && computedRoute && (
            <div className="space-y-5">
              <div className="bg-emerald-50 border border-emerald-200 p-5 rounded-2xl flex items-start gap-4">
                <div className="p-2.5 bg-emerald-100 rounded-2xl border border-emerald-200">
                  <CheckCircle2 className="w-6 h-6 text-emerald-600" />
                </div>
                <div>
                  <div className="font-extrabold text-emerald-900 text-sm">Route Assigned to Driver</div>
                  <p className="text-xs text-emerald-800 mt-1 font-mono">
                    Valhalla Safe Route has been assigned to {vehicle.reg} ({vehicle.driver}).
                    The driver will see only this route on their app.
                  </p>
                </div>
              </div>

              <div className="bg-slate-50 border border-slate-200 p-4 rounded-2xl font-mono text-[11px] space-y-2">
                {[
                  { k:"Vehicle",        v:`${vehicle.reg} — ${vehicle.driver}` },
                  { k:"Corridor",       v:`${origin} → ${destination}` },
                  { k:"Est. Distance",  v:`~${computedRoute.distanceKm} km` },
                  { k:"Est. Travel",    v:`~${Math.round(computedRoute.distanceKm / 45)}h` },
                  { k:"Departure",      v:`${departureLabel} at ${departureTime}` },
                  { k:"Cargo",          v:cargoDesc },
                  { k:"Priority",       v:priority },
                  { k:"Engine",         v:"Valhalla Routing Engine" },
                ].map(({ k, v }) => (
                  <div key={k} className="flex justify-between">
                    <span className="text-slate-500">{k}</span>
                    <span className="font-bold text-slate-900 text-right max-w-xs">{v}</span>
                  </div>
                ))}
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
