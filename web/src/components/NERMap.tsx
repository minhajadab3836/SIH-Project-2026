import { useEffect, useRef, useState, useCallback } from "react";
import maplibregl from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import { Navigation2, Loader2, X } from "lucide-react";

const BACKEND_URL = process.env.NEXT_PUBLIC_BACKEND_URL || "http://localhost:8000";

async function nominatimGeocode(place: string): Promise<[number, number] | null> {
  try {
    const res = await fetch(
      `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(place)}&countrycodes=in&format=json&limit=1`,
      { headers: { "Accept-Language": "en" } }
    );
    const data = await res.json();
    if (data && data.length > 0) {
      return [parseFloat(data[0].lon), parseFloat(data[0].lat)];
    }
  } catch (e) {
    console.error("Geocoding failed:", e);
  }
  return null;
}

/** Normalize a raw coord array to guaranteed [lon, lat] pairs, filtering invalid ones. */
function normalizeCoords(raw: any[]): [number, number][] {
  return raw
    .map((c: any): [number, number] | null => {
      if (!Array.isArray(c) || c.length < 2) return null;
      let [a, b] = [Number(c[0]), Number(c[1])];
      if (isNaN(a) || isNaN(b)) return null;
      // If second value > 90, it looks like longitude — swap [lat,lon] → [lon,lat]
      if (Math.abs(b) > 90 && Math.abs(a) <= 90) [a, b] = [b, a];
      if (a < -180 || a > 180 || b < -90 || b > 90) return null;
      return [a, b];
    })
    .filter((c): c is [number, number] => c !== null);
}

export default function NERMap(props: {
  vehicles?: any;
  incidents?: any;
  roadSegments?: any;
  emergencyResources?: any;
  selectedVehicle?: any;
  selectedIncident?: any;
  selectedStateCenter?: any;
  selectedStateZoom?: any;
  onSelectVehicle?: (v: any) => void;
  onSelectIncident?: (i: any) => void;
  routeGeometry?: any;
  missions?: any[];
}) {
  const mapContainer = useRef<HTMLDivElement>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const mapLoaded = useRef(false);

  // Route planner state
  const [origin, setOrigin] = useState("");
  const [destination, setDestination] = useState("");
  const [isRouting, setIsRouting] = useState(false);
  const [routeError, setRouteError] = useState<string | null>(null);
  const [routeInfo, setRouteInfo] = useState<{ points: number } | null>(null);

  // ── Core helper: draw any route onto the map ──────────────────
  const drawRoute = useCallback((rawCoords: any[], sourceId: string, color: string) => {
    const m = mapRef.current;
    if (!m || !mapLoaded.current) {
      console.warn("[NERMap] drawRoute called before map ready, sourceId:", sourceId);
      return;
    }

    const coords = normalizeCoords(rawCoords);
    console.log(`[NERMap] drawRoute(${sourceId}): ${coords.length} valid coords`);
    if (coords.length < 2) return;

    const geojson: GeoJSON.Feature<GeoJSON.LineString> = {
      type: "Feature",
      properties: {},
      geometry: { type: "LineString", coordinates: coords },
    };

    // Update existing source or create new source + layers
    if (m.getSource(sourceId)) {
      (m.getSource(sourceId) as maplibregl.GeoJSONSource).setData(geojson);
    } else {
      m.addSource(sourceId, { type: "geojson", data: geojson });
      // Casing first (underneath), then colored line on top
      m.addLayer({
        id: `${sourceId}-casing`,
        type: "line",
        source: sourceId,
        layout: { "line-join": "round", "line-cap": "round" },
        paint: { "line-color": "#ffffff", "line-width": 10, "line-opacity": 0.6 },
      });
      m.addLayer({
        id: `${sourceId}-line`,
        type: "line",
        source: sourceId,
        layout: { "line-join": "round", "line-cap": "round" },
        paint: { "line-color": color, "line-width": 6, "line-opacity": 1 },
      });
    }

    // Zoom map to show the full route
    try {
      const bounds = new maplibregl.LngLatBounds(coords[0], coords[0]);
      coords.forEach((c) => bounds.extend(c));
      m.fitBounds(bounds, { padding: 80, maxZoom: 14, duration: 1000 });
    } catch (e) {
      // Fallback: fly to first coordinate
      m.flyTo({ center: coords[0], zoom: 10 });
      console.warn("[NERMap] fitBounds failed, flew to start:", e);
    }
  }, []);

  // ── Clear a named route from the map ─────────────────────────
  const clearRoute = useCallback((sourceId: string) => {
    const m = mapRef.current;
    if (!m) return;
    [`${sourceId}-casing`, `${sourceId}-line`].forEach((id) => {
      if (m.getLayer(id)) m.removeLayer(id);
    });
    if (m.getSource(sourceId)) m.removeSource(sourceId);
  }, []);

  // ── 1. Map initialization ─────────────────────────────────────
  useEffect(() => {
    if (mapRef.current || !mapContainer.current) return;
    const m = new maplibregl.Map({
      container: mapContainer.current,
      style: "https://tiles.openfreemap.org/styles/liberty",
      center: [91.7362, 26.1445],
      zoom: 7,
    });
    mapRef.current = m;
    m.addControl(new maplibregl.NavigationControl(), "top-right");
    m.addControl(new maplibregl.ScaleControl(), "bottom-right");
    m.on("load", () => {
      mapLoaded.current = true;
      console.log("[NERMap] Map loaded ✓");

      // Draw anything already queued via props
      if (props.routeGeometry) {
        drawRoute(props.routeGeometry, "prop-route", "#2563eb");
      }
      // Hazards
      if (!m.getSource("hazards")) {
        // Add cache buster ?v=2 to force browser to load the new file
        m.addSource("hazards", { type: "geojson", data: "/demo_hazards.geojson?v=2" });
        
        // Polygons (Flood, Landslide, Violence) - Fill
        m.addLayer({
          id: "hazards-fill",
          type: "fill",
          source: "hazards",
          filter: ["==", ["geometry-type"], "Polygon"],
          paint: {
            "fill-color": [
              "match", ["get", "hazard_type"],
              "flood", "#3b82f6",     // Blue
              "landslide", "#f97316", // Orange
              "violence", "#a855f7",  // Purple
              "#ef4444"               // Default Red
            ],
            "fill-opacity": 0.35
          }
        });

        // Polygons - Outline
        m.addLayer({
          id: "hazards-line",
          type: "line",
          source: "hazards",
          filter: ["==", ["geometry-type"], "Polygon"],
          paint: {
            "line-color": [
              "match", ["get", "hazard_type"],
              "flood", "#1d4ed8",     // Darker Blue
              "landslide", "#c2410c", // Darker Orange
              "violence", "#7e22ce",  // Darker Purple
              "#dc2626"               // Default Dark Red
            ],
            "line-width": 2
          }
        });

        // LineStrings (Muddy Roads, etc.) - Dashed Line
        m.addLayer({
          id: "hazards-muddy-road",
          type: "line",
          source: "hazards",
          filter: ["==", ["geometry-type"], "LineString"],
          paint: {
            "line-color": "#d97706", // Amber/Brown
            "line-width": 4,
            "line-dasharray": [2, 2]
          }
        });
      }
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ── 2. Fly to selected state center ──────────────────────────
  useEffect(() => {
    if (mapRef.current && props.selectedStateCenter) {
      mapRef.current.flyTo({
        center: [props.selectedStateCenter[1], props.selectedStateCenter[0]],
        zoom: props.selectedStateZoom || 7,
      });
    }
  }, [props.selectedStateCenter, props.selectedStateZoom]);

  // ── 3. Draw route from parent prop ───────────────────────────
  useEffect(() => {
    if (!props.routeGeometry) return;
    if (!mapLoaded.current) {
      console.log("[NERMap] routeGeometry set but map not loaded yet — will draw on load");
      return;
    }
    console.log("[NERMap] routeGeometry prop changed → drawing route");
    drawRoute(props.routeGeometry, "prop-route", "#2563eb");
  }, [props.routeGeometry, drawRoute]);

  // ── 4. Draw missions ─────────────────────────────────────────
  useEffect(() => {
    const m = mapRef.current;
    if (!m || !mapLoaded.current || !props.missions) return;
    const features = props.missions
      .filter((mi) => mi.assignedRouteLabel)
      .map((mi) => {
        const route = mi.routeOptions?.find((o: any) => o.label === mi.assignedRouteLabel);
        if (!route) return null;
        const coords = normalizeCoords(route.geometry);
        if (coords.length < 2) return null;
        return { type: "Feature", properties: {}, geometry: { type: "LineString", coordinates: coords } };
      })
      .filter(Boolean);

    const geojson: any = { type: "FeatureCollection", features };
    if (m.getSource("missions-source")) {
      (m.getSource("missions-source") as maplibregl.GeoJSONSource).setData(geojson);
    } else {
      m.addSource("missions-source", { type: "geojson", data: geojson });
      m.addLayer({ id: "missions-line", type: "line", source: "missions-source",
        layout: { "line-join": "round", "line-cap": "round" },
        paint: { "line-color": "#f59e0b", "line-width": 4, "line-dasharray": [2, 2] } });
    }
  }, [props.missions]);

  // ── Route planner: geocode → backend → draw ───────────────────
  const handleCalculateRoute = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!origin.trim() || !destination.trim()) return;
    setIsRouting(true);
    setRouteError(null);
    setRouteInfo(null);

    try {
      const [originCoords, destCoords] = await Promise.all([
        nominatimGeocode(origin),
        nominatimGeocode(destination),
      ]);
      if (!originCoords) throw new Error(`Could not find: "${origin}"`);
      if (!destCoords) throw new Error(`Could not find: "${destination}"`);

      // Place start/end markers
      const m = mapRef.current;
      if (m) {
        new maplibregl.Marker({ color: "#22c55e" }).setLngLat(originCoords)
          .setPopup(new maplibregl.Popup().setText(`Start: ${origin}`)).addTo(m);
        new maplibregl.Marker({ color: "#ef4444" }).setLngLat(destCoords)
          .setPopup(new maplibregl.Popup().setText(`End: ${destination}`)).addTo(m);
      }

      const res = await fetch(`${BACKEND_URL}/api/v1/optimize_route`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ origin: originCoords, destination: destCoords, stops: [] }),
      });
      if (!res.ok) { const err = await res.json(); throw new Error(err.detail || "Backend error"); }

      const geojson = await res.json();
      const rawCoords = geojson.geometry?.coordinates ?? [];
      if (rawCoords.length < 2) throw new Error("No route found between these points.");

      clearRoute("user-route");
      drawRoute(rawCoords, "user-route", "#2563eb");
      setRouteInfo({ points: rawCoords.length });
    } catch (err: any) {
      setRouteError(err.message || "Routing failed.");
    } finally {
      setIsRouting(false);
    }
  };

  return (
    <div className="relative w-full h-full min-h-[400px]">
      {/* Route Planner Panel */}
      <div className="absolute top-3 left-3 z-10 w-72 bg-white rounded-xl shadow-lg border border-slate-200 overflow-hidden">
        <div className="px-3 py-2 bg-slate-900 text-white text-xs font-bold font-mono flex items-center gap-2">
          <Navigation2 className="w-3.5 h-3.5 text-blue-400" />
          ROUTE PLANNER
        </div>
        <form onSubmit={handleCalculateRoute} className="p-3 space-y-2">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-green-500 shrink-0" />
              <input type="text" placeholder="Origin (e.g. Guwahati)"
                className="flex-1 text-xs border border-slate-200 rounded-lg px-2.5 py-1.5 outline-none focus:ring-2 focus:ring-blue-500 text-slate-800"
                value={origin} onChange={(e) => setOrigin(e.target.value)} />
            </div>
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-red-500 shrink-0" />
              <input type="text" placeholder="Destination (e.g. Shillong)"
                className="flex-1 text-xs border border-slate-200 rounded-lg px-2.5 py-1.5 outline-none focus:ring-2 focus:ring-blue-500 text-slate-800"
                value={destination} onChange={(e) => setDestination(e.target.value)} />
            </div>
          </div>
          <div className="flex gap-2">
            <button type="submit" disabled={isRouting || !origin || !destination}
              className="flex-1 flex items-center justify-center gap-1.5 bg-blue-600 hover:bg-blue-500 disabled:bg-blue-300 text-white text-xs font-bold rounded-lg py-1.5 transition-colors">
              {isRouting
                ? <><Loader2 className="w-3.5 h-3.5 animate-spin" />Routing…</>
                : <><Navigation2 className="w-3.5 h-3.5" />Get Safe Route</>}
            </button>
            {routeInfo && (
              <button type="button" onClick={() => { clearRoute("user-route"); setRouteInfo(null); setRouteError(null); }}
                className="px-2.5 py-1.5 bg-slate-100 hover:bg-slate-200 rounded-lg text-slate-600 transition-colors">
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
          {routeError && (
            <div className="text-[11px] text-red-600 bg-red-50 border border-red-200 rounded-lg px-2.5 py-1.5">{routeError}</div>
          )}
          {routeInfo && (
            <div className="text-[11px] text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-lg px-2.5 py-1.5 flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-emerald-500" />
              Safe route drawn · {routeInfo.points} waypoints · Hazards avoided
            </div>
          )}
        </form>
      </div>

      {/* Map Container */}
      <div ref={mapContainer} className="w-full h-full rounded-xl" />
    </div>
  );
}
