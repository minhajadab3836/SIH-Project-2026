"use client";

import { useState, useEffect, useMemo } from "react";
import { Truck, MapPin, Weight, ArrowRight, RotateCcw, CheckCircle2, ShieldAlert, Navigation2, Info } from "lucide-react";
import { INITIAL_VEHICLES } from "@/data/nerDemoData";
import { useApp } from "@/context/AppContext";

export interface PersonalizedRouteResult {
  routeLabel: string;
  routeName: string;
  distanceKm: number;
  estimatedHours: string;
  riskLevel: "Low Risk" | "Moderate Risk" | "High Risk";
  fleetSuitability: string;
  suitabilityBadge: string;
  geometry: [number, number][];
  center: [number, number];
  zoom: number;
  alternativeRoute?: {
    routeLabel: string;
    routeName: string;
    distanceKm: number;
    estimatedHours: string;
    reason: string;
  };
}

interface Props {
  onRouteCalculated: (result: PersonalizedRouteResult | null) => void;
}

// ── India-wide & NER Corridors Database ──────────────────────────
const KNOWN_LOCATIONS: Record<string, [number, number]> = {
  "Guwahati": [26.1445, 91.7362],
  "Tawang": [27.5855, 91.8683],
  "Shillong": [25.5788, 91.8933],
  "Siliguri": [26.7271, 88.3953],
  "Gangtok": [27.3389, 88.6065],
  "Imphal": [24.8170, 93.9368],
  "Kohima": [25.6751, 94.1086],
  "Aizawl": [23.7271, 92.7176],
  "Silchar": [24.8170, 92.7976],
  "Itanagar": [27.0844, 93.6053],
  "Bomdila": [27.2657, 92.4057],
  "Tezpur": [26.6528, 92.7926],
  "Kolkata": [22.5726, 88.3639],
  "Delhi": [28.6139, 77.2090],
};

const SUGGESTED_ORIGINS = ["Guwahati", "Siliguri", "Shillong", "Imphal", "Kolkata", "Delhi"];
const SUGGESTED_DESTS = ["Tawang", "Gangtok", "Shillong", "Kohima", "Bomdila", "Silchar"];

export default function PersonalizedFleetPanel({ onRouteCalculated }: Props) {
  const { missions } = useApp();
  const [origin, setOrigin] = useState("Guwahati");
  const [destination, setDestination] = useState("Tawang");
  const [truckCount, setTruckCount] = useState<number>(10);
  const [avgLoadTonnes, setAvgLoadTonnes] = useState<number>(12);
  const [isActive, setIsActive] = useState<boolean>(true);
  const [osrmRouteGeometry, setOsrmRouteGeometry] = useState<[number, number][] | null>(null);

  // Helper: decode OSRM polyline5 in browser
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

  // Fetch real road route from OSRM for any custom origin/destination pair
  useEffect(() => {
    let isMounted = true;
    const fetchOsrm = async () => {
      const origCoord = KNOWN_LOCATIONS[origin] || [26.1445, 91.7362];
      const destCoord = KNOWN_LOCATIONS[destination] || [27.5855, 91.8683];
      // lon, lat format for OSRM URL
      const osrmUrl = `https://router.project-osrm.org/route/v1/driving/${origCoord[1]},${origCoord[0]};${destCoord[1]},${destCoord[0]}?overview=full&geometries=polyline&steps=false`;
      try {
        const res = await fetch(osrmUrl);
        const data = await res.json();
        if (isMounted && data?.code === "Ok" && data?.routes?.length > 0) {
          const coords = decodePolyline(data.routes[0].geometry);
          if (coords.length > 5) {
            setOsrmRouteGeometry(coords);
          }
        }
      } catch (e) {
        console.error("[PersonalizedFleetPanel] OSRM fetch failed", e);
      }
    };
    fetchOsrm();
    return () => { isMounted = false; };
  }, [origin, destination]);

  const totalFleetLoad = useMemo(() => {
    const count = Number(truckCount) || 0;
    const load = Number(avgLoadTonnes) || 0;
    return count * load;
  }, [truckCount, avgLoadTonnes]);

  // ── Fleet Specific Route Intelligence ──────────────────────────
  const evaluatedRoute = useMemo((): PersonalizedRouteResult => {
    const count = Math.max(1, Number(truckCount) || 1);
    const load = Math.max(1, Number(avgLoadTonnes) || 1);
    const totalLoad = count * load;

    const normOrigin = origin.trim().toLowerCase();
    const normDest = destination.trim().toLowerCase();

    // High resolution road geometries from presets
    const gwaTawangA = missions?.[0]?.routeOptions?.[0]?.geometry || INITIAL_VEHICLES[0]?.route || [];
    const gwaTawangB = missions?.[0]?.routeOptions?.[1]?.geometry || INITIAL_VEHICLES[1]?.route || [];
    const gwaTawangC = missions?.[0]?.routeOptions?.[2]?.geometry || INITIAL_VEHICLES[2]?.route || [];
    const silGangtok  = INITIAL_VEHICLES[2]?.route || [];
    const gwaShillong = INITIAL_VEHICLES[0]?.route || [];
    const tezItanagar = INITIAL_VEHICLES[1]?.route || [];

    // 1. GUWAHATI -> TAWANG (Primary Demonstration Corridor)
    if (
      (normOrigin.includes("guwahati") || normOrigin.includes("gauhati")) &&
      (normDest.includes("tawang") || normDest.includes("bomdila"))
    ) {
      // Light fleet: <= 5 trucks AND <= 8 tonnes per truck
      if (count <= 5 && load <= 8 && totalLoad <= 40) {
        return {
          routeLabel: "Route A",
          routeName: "Bhalukpong–Bomdila–Sela Pass Highway (NH-13)",
          distanceKm: 485,
          estimatedHours: "14h 00m",
          riskLevel: "Moderate Risk",
          fleetSuitability: "Suitable for Light Fleet (<8t/truck). Steep gradient & narrow Sela pass section.",
          suitabilityBadge: "Suitable for Light Fleet",
          geometry: osrmRouteGeometry || gwaTawangA,
          center: [26.85, 92.3],
          zoom: 8,
          alternativeRoute: {
            routeLabel: "Route B",
            routeName: "Tezpur–Bhalukpong–Dirang Alternate",
            distanceKm: 524,
            estimatedHours: "14h 20m",
            reason: "Lower altitude, wider carriageway (adds 39 km)"
          }
        };
      }
      // Very heavy or oversized fleet: > 18 tonnes per truck OR > 20 trucks (total load >= 250t)
      else if (load > 18 || count > 20 || totalLoad >= 250) {
        return {
          routeLabel: "Route C",
          routeName: "Guwahati–Bongaigaon Plains Bypass (Heavy Corridor)",
          distanceKm: 680,
          estimatedHours: "19h 30m",
          riskLevel: "Low Risk",
          fleetSuitability: "Recommended for Extreme Heavy Fleet (>18t/truck) — 0% high pass exposure, 4-lane compliant.",
          suitabilityBadge: "Heavy Convoy Compliant",
          geometry: osrmRouteGeometry || gwaTawangC,
          center: [26.85, 91.5],
          zoom: 8,
          alternativeRoute: {
            routeLabel: "Route B",
            routeName: "Tezpur–Dirang Alternate",
            distanceKm: 524,
            estimatedHours: "14h 20m",
            reason: "Shorter but steeper pass for heavy multi-axle trailers"
          }
        };
      }
      // Standard commercial / heavy fleet: (Default 10 trucks x 12 tonnes = 120 tonnes)
      else {
        return {
          routeLabel: "Route B",
          routeName: "Tezpur–Bhalukpong–Dirang Alternate Corridor",
          distanceKm: 524,
          estimatedHours: "14h 20m",
          riskLevel: "Moderate Risk",
          fleetSuitability: "Highly Suitable for Fleet — Wide carriageway, accommodates heavy axle load & multi-truck convoys, avoids Sela single-lane bottleneck.",
          suitabilityBadge: "Highly Suitable for Fleet",
          geometry: osrmRouteGeometry || gwaTawangB,
          center: [26.85, 92.3],
          zoom: 8,
          alternativeRoute: {
            routeLabel: "Route A",
            routeName: "Bhalukpong–Bomdila Highway (NH-13)",
            distanceKm: 485,
            estimatedHours: "14h 00m",
            reason: "Restricted for heavy multi-truck convoys due to single-lane pass"
          }
        };
      }
    }

    // 2. SILIGURI -> GANGTOK
    if (
      (normOrigin.includes("siliguri") || normOrigin.includes("kolkata")) &&
      (normDest.includes("gangtok") || normDest.includes("sikkim"))
    ) {
      if (load <= 7 && count <= 4) {
        return {
          routeLabel: "Route A",
          routeName: "NH-10 Siliguri–Rangpo–Gangtok Direct",
          distanceKm: 120,
          estimatedHours: "4h 00m",
          riskLevel: "High Risk",
          fleetSuitability: "Direct access for small convoys (<7t/truck). Active landslide caution on NH-10.",
          suitabilityBadge: "Light Trucks Only",
          geometry: osrmRouteGeometry || silGangtok,
          center: [27.0, 88.5],
          zoom: 9,
          alternativeRoute: {
            routeLabel: "Route B",
            routeName: "Kalimpong–Pedong Bypass",
            distanceKm: 165,
            estimatedHours: "5h 45m",
            reason: "Safe bypass avoiding Teesta landslide zone"
          }
        };
      } else {
        return {
          routeLabel: "Route B",
          routeName: "Kalimpong–Pedong–Sevoke Road Alternate",
          distanceKm: 165,
          estimatedHours: "5h 45m",
          riskLevel: "Moderate Risk",
          fleetSuitability: "Highly Suitable for Fleet — Bypasses Teesta/Dikchu landslide zone, safe bridge clearances for heavy cargo.",
          suitabilityBadge: "Highly Suitable for Fleet",
          geometry: osrmRouteGeometry || silGangtok,
          center: [27.0, 88.5],
          zoom: 9,
          alternativeRoute: {
            routeLabel: "Route A",
            routeName: "NH-10 Direct",
            distanceKm: 120,
            estimatedHours: "4h 00m",
            reason: "Active landslide blockage — unsafe for heavy fleet"
          }
        };
      }
    }

    // 3. GUWAHATI -> SHILLONG
    if (
      (normOrigin.includes("guwahati") || normOrigin.includes("gauhati")) &&
      (normDest.includes("shillong") || normDest.includes("meghalaya"))
    ) {
      return {
        routeLabel: load > 14 || count > 12 ? "Route B" : "Route A",
        routeName: load > 14 || count > 12 ? "Guwahati–Byrnihat–Shillong via NH-6 (Heavy Bypass)" : "NH-40 Guwahati–Jorabat–Shillong 4-Lane",
        distanceKm: load > 14 || count > 12 ? 125 : 103,
        estimatedHours: load > 14 || count > 12 ? "3h 45m" : "2h 50m",
        riskLevel: "Low Risk",
        fleetSuitability: "Optimal 4-lane corridor for truck fleets.",
        suitabilityBadge: "Optimal Corridor",
        geometry: osrmRouteGeometry || gwaShillong,
        center: [25.85, 91.85],
        zoom: 9,
        alternativeRoute: {
          routeLabel: load > 14 || count > 12 ? "Route A" : "Route B",
          routeName: load > 14 || count > 12 ? "NH-40 Direct" : "NH-6 Heavy Bypass",
          distanceKm: load > 14 || count > 12 ? 103 : 125,
          estimatedHours: load > 14 || count > 12 ? "2h 50m" : "3h 45m",
          reason: "Alternative gradient option"
        }
      };
    }

    // 4. IMPHAL -> KOHIMA / TEZPUR -> ITANAGAR
    if (normOrigin.includes("tezpur") && normDest.includes("itanagar")) {
      return {
        routeLabel: "Route A",
        routeName: "NH-15 Tezpur–Itanagar Expressway Corridor",
        distanceKm: 215,
        estimatedHours: "5h 15m",
        riskLevel: "Low Risk",
        fleetSuitability: "Highly Suitable for Fleet — Direct national highway.",
        suitabilityBadge: "Highly Suitable for Fleet",
        geometry: osrmRouteGeometry || tezItanagar,
        center: [26.85, 93.15],
        zoom: 9
      };
    }

    // 5. GENERIC INDIA-WIDE / DYNAMIC CORRIDOR
    const origCoord: [number, number] = KNOWN_LOCATIONS[origin] || [26.1445, 91.7362];
    const destCoord: [number, number] = KNOWN_LOCATIONS[destination] || [27.5855, 91.8683];
    const midLat = (origCoord[0] + destCoord[0]) / 2;
    const midLng = (origCoord[1] + destCoord[1]) / 2;

    const approxDist = Math.round(
      Math.sqrt(Math.pow((origCoord[0] - destCoord[0]) * 111, 2) + Math.pow((origCoord[1] - destCoord[1]) * 111, 2)) * 1.35
    );
    const approxHours = Math.max(2, Math.round(approxDist / 38));

    return {
      routeLabel: totalLoad > 100 ? "Route B" : "Route A",
      routeName: `${origin}–${destination} Heavy Freight Corridor`,
      distanceKm: approxDist || 490,
      estimatedHours: `${approxHours}h 15m`,
      riskLevel: totalLoad > 100 ? "Moderate Risk" : "Low Risk",
      fleetSuitability: `Calculated for ${count} trucks (${totalLoad} tonnes total load) — heavy vehicle corridor routing.`,
      suitabilityBadge: "Fleet Optimized",
      geometry: osrmRouteGeometry || gwaTawangA,
      center: [midLat, midLng],
      zoom: 7,
      alternativeRoute: {
        routeLabel: totalLoad > 100 ? "Route A" : "Route B",
        routeName: `${origin}–${destination} Alternate Bypass`,
        distanceKm: Math.round(approxDist * 1.15),
        estimatedHours: `${approxHours + 2}h 10m`,
        reason: "Alternative secondary highway"
      }
    };
  }, [origin, destination, truckCount, avgLoadTonnes, osrmRouteGeometry, missions]);

  // Push updates to parent/map whenever evaluatedRoute changes and panel is active
  useEffect(() => {
    if (isActive) {
      onRouteCalculated(evaluatedRoute);
    } else {
      onRouteCalculated(null);
    }
  }, [evaluatedRoute, isActive, onRouteCalculated]);

  const handleShowRoute = (e: React.FormEvent) => {
    e.preventDefault();
    setIsActive(true);
    onRouteCalculated(evaluatedRoute);
  };

  const handleReset = () => {
    setOrigin("Guwahati");
    setDestination("Tawang");
    setTruckCount(10);
    setAvgLoadTonnes(12);
    setIsActive(true);
  };

  return (
    <div className="bg-white border border-black/[0.07] rounded-2xl shadow-sm flex flex-col overflow-hidden">
      {/* ── PANEL HEADER ── */}
      <div className="px-4 py-3.5 border-b border-black/[0.06] bg-slate-50/70 flex items-center justify-between">
        <div>
          <h2 className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center gap-1.5">
            <Truck className="w-3.5 h-3.5 text-blue-600" />
            PERSONALIZE YOUR FLEET
          </h2>
          <p className="text-[11px] text-slate-500 mt-0.5">
            Set your fleet preferences to see the most suitable route.
          </p>
        </div>
        <button
          type="button"
          onClick={handleReset}
          className="text-[11px] font-semibold text-slate-500 hover:text-slate-900 flex items-center gap-1 px-2 py-1 rounded-md hover:bg-slate-100 transition-colors"
          title="Reset to default preferences"
        >
          <RotateCcw className="w-3 h-3" />
          Reset
        </button>
      </div>

      {/* ── INPUTS FORM ── */}
      <form onSubmit={handleShowRoute} className="p-4 space-y-3.5 text-xs">
        {/* Origin & Destination Inputs */}
        <div className="grid grid-cols-2 gap-2.5">
          <div className="space-y-1">
            <label className="text-[10px] font-bold text-slate-600 uppercase tracking-wider flex items-center gap-1">
              <MapPin className="w-3 h-3 text-blue-600" /> Starting Point
            </label>
            <input
              type="text"
              value={origin}
              onChange={(e) => setOrigin(e.target.value)}
              placeholder="e.g. Guwahati"
              className="w-full px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-lg font-mono text-slate-900 text-xs focus:outline-none focus:border-blue-500 focus:bg-white transition-all"
            />
            {/* Quick origin suggestions */}
            <div className="flex gap-1 flex-wrap pt-0.5">
              {SUGGESTED_ORIGINS.slice(0, 3).map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => setOrigin(s)}
                  className={`text-[9px] px-1.5 py-0.5 rounded border transition-colors ${
                    origin.toLowerCase() === s.toLowerCase()
                      ? "bg-blue-50 text-blue-700 border-blue-300 font-bold"
                      : "bg-slate-50 text-slate-500 border-slate-200 hover:text-slate-800"
                  }`}
                >
                  {s}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-1">
            <label className="text-[10px] font-bold text-slate-600 uppercase tracking-wider flex items-center gap-1">
              <MapPin className="w-3 h-3 text-red-500" /> Destination
            </label>
            <input
              type="text"
              value={destination}
              onChange={(e) => setDestination(e.target.value)}
              placeholder="e.g. Tawang"
              className="w-full px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-lg font-mono text-slate-900 text-xs focus:outline-none focus:border-blue-500 focus:bg-white transition-all"
            />
            {/* Quick dest suggestions */}
            <div className="flex gap-1 flex-wrap pt-0.5">
              {SUGGESTED_DESTS.slice(0, 3).map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => setDestination(s)}
                  className={`text-[9px] px-1.5 py-0.5 rounded border transition-colors ${
                    destination.toLowerCase() === s.toLowerCase()
                      ? "bg-blue-50 text-blue-700 border-blue-300 font-bold"
                      : "bg-slate-50 text-slate-500 border-slate-200 hover:text-slate-800"
                  }`}
                >
                  {s}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Trucks & Average Load Inputs */}
        <div className="grid grid-cols-2 gap-2.5">
          <div className="space-y-1">
            <label className="text-[10px] font-bold text-slate-600 uppercase tracking-wider flex items-center gap-1">
              <Truck className="w-3 h-3 text-slate-500" /> Number of Trucks
            </label>
            <div className="flex items-center">
              <input
                type="number"
                min={1}
                max={100}
                value={truckCount}
                onChange={(e) => setTruckCount(Math.max(1, parseInt(e.target.value) || 1))}
                className="w-full px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-lg font-mono text-slate-900 text-xs font-bold focus:outline-none focus:border-blue-500 focus:bg-white"
              />
            </div>
          </div>

          <div className="space-y-1">
            <label className="text-[10px] font-bold text-slate-600 uppercase tracking-wider flex items-center gap-1">
              <Weight className="w-3 h-3 text-slate-500" /> Average Load
            </label>
            <div className="flex items-center">
              <input
                type="number"
                min={1}
                max={50}
                value={avgLoadTonnes}
                onChange={(e) => setAvgLoadTonnes(Math.max(1, parseFloat(e.target.value) || 1))}
                className="w-full px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-lg font-mono text-slate-900 text-xs font-bold focus:outline-none focus:border-blue-500 focus:bg-white"
              />
              <span className="text-[11px] text-slate-400 font-mono ml-1.5 shrink-0">tonnes</span>
            </div>
          </div>
        </div>

        {/* Total Fleet Load Strip */}
        <div className="bg-blue-50/70 border border-blue-200/80 rounded-xl px-3.5 py-2.5 flex items-center justify-between">
          <div className="flex items-center gap-2 text-[11px] text-blue-900">
            <Weight className="w-3.5 h-3.5 text-blue-600 shrink-0" />
            <span>Total Fleet Load:</span>
          </div>
          <span className="font-mono font-bold text-xs text-blue-700">
            {totalFleetLoad} tonnes
          </span>
        </div>

        {/* SHOW ROUTE ACTION BUTTON */}
        <button
          type="submit"
          className="btn-primary w-full py-2.5 text-xs flex items-center justify-center gap-2 shadow-sm font-bold"
        >
          <Navigation2 className="w-3.5 h-3.5" />
          <span>SHOW ROUTE</span>
        </button>
      </form>

      {/* ── RESULT PANEL: RECOMMENDED FOR YOUR FLEET ── */}
      {isActive && evaluatedRoute && (
        <div className="border-t border-black/[0.06] bg-slate-50/40 p-4 space-y-3">
          <div className="flex items-center justify-between">
            <div className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">
              RECOMMENDED FOR YOUR FLEET
            </div>
            <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-bold bg-emerald-100 text-emerald-800 border border-emerald-200">
              {evaluatedRoute.routeLabel}
            </span>
          </div>

          <div className="bg-white border border-black/[0.06] rounded-xl p-3 shadow-xs space-y-2">
            <div className="font-bold text-xs text-slate-900 leading-tight">
              {evaluatedRoute.routeName}
            </div>

            {/* Metrics */}
            <div className="grid grid-cols-3 gap-2 pt-1 border-t border-black/[0.04] text-[11px] font-mono">
              <div>
                <span className="text-[10px] text-slate-400 block">Distance</span>
                <span className="font-bold text-slate-900">{evaluatedRoute.distanceKm} km</span>
              </div>
              <div>
                <span className="text-[10px] text-slate-400 block">Est. Time</span>
                <span className="font-bold text-slate-900">{evaluatedRoute.estimatedHours}</span>
              </div>
              <div>
                <span className="text-[10px] text-slate-400 block">Risk</span>
                <span className={`font-bold ${
                  evaluatedRoute.riskLevel === "Low Risk" ? "text-emerald-600" :
                  evaluatedRoute.riskLevel === "Moderate Risk" ? "text-amber-600" : "text-red-600"
                }`}>
                  {evaluatedRoute.riskLevel}
                </span>
              </div>
            </div>

            {/* Fleet Suitability */}
            <div className="pt-2 border-t border-black/[0.04]">
              <div className="text-[10px] font-semibold text-blue-600 mb-0.5">
                Fleet Suitability:
              </div>
              <p className="text-[11px] text-slate-600 leading-relaxed">
                {evaluatedRoute.fleetSuitability}
              </p>
            </div>
          </div>

          {/* Optional Alternative shown subtly below */}
          {evaluatedRoute.alternativeRoute && (
            <div className="bg-slate-100/70 border border-slate-200/80 rounded-xl px-3 py-2 text-[11px] text-slate-600 flex items-start gap-2">
              <Info className="w-3.5 h-3.5 text-slate-400 mt-0.5 shrink-0" />
              <div className="flex-1 min-w-0">
                <span className="font-semibold text-slate-800">
                  Alternative ({evaluatedRoute.alternativeRoute.routeLabel}):
                </span>{" "}
                <span className="text-slate-500">
                  {evaluatedRoute.alternativeRoute.distanceKm} km · {evaluatedRoute.alternativeRoute.estimatedHours} — {evaluatedRoute.alternativeRoute.reason}
                </span>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
