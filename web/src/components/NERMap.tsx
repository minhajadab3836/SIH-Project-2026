import { useEffect, useRef, useCallback, useState } from "react";
import maplibregl from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";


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
  const [isMapLoaded, setIsMapLoaded] = useState(false);



  const hoverPopup = useRef<maplibregl.Popup | null>(null);


  // ── Core helper: draw any route onto the map ──────────────────
  const drawRoute = useCallback((rawCoords: any[], sourceId: string, color: string) => {
    const m = mapRef.current;
    if (!m || !isMapLoaded) {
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
  }, [isMapLoaded]);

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
      setIsMapLoaded(true);
      console.log("[NERMap] Map loaded ✓");

      // Draw anything already queued via props
      if (props.routeGeometry) {
        drawRoute(props.routeGeometry, "prop-route", "#2563eb");
      }
      // Hazards
      if (!m.getSource("hazards")) {
        // Add cache buster ?v=5 to force browser to load the new file
        m.addSource("hazards", { type: "geojson", data: "/demo_hazards.geojson?v=5" });
        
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
    if (!props.routeGeometry) {
      clearRoute("prop-route");
      return;
    }
    if (!isMapLoaded) {
      console.log("[NERMap] routeGeometry set but map not loaded yet — will draw on load");
      return;
    }
    console.log("[NERMap] routeGeometry prop changed → drawing route");
    drawRoute(props.routeGeometry, "prop-route", "#2563eb");
  }, [props.routeGeometry, drawRoute, clearRoute, isMapLoaded]);

  // ── 4. Draw missions ─────────────────────────────────────────
  useEffect(() => {
    const m = mapRef.current;
    if (!m || !isMapLoaded || !props.missions) return;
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
  }, [props.missions, isMapLoaded]);

  // ── 5. Draw active vehicle routes & locations ───────────────────
  useEffect(() => {
    const m = mapRef.current;
    if (!m || !isMapLoaded || !props.vehicles) return;

    if (!hoverPopup.current) {
      hoverPopup.current = new maplibregl.Popup({
        closeButton: false,
        closeOnClick: false,
        maxWidth: "300px"
      });
    }
    const popup = hoverPopup.current;

    const handleMouseEnter = (e: any) => {
      m.getCanvas().style.cursor = 'pointer';
      const feature = e.features[0];
      const p = feature.properties;
      const html = `
        <div style="padding: 4px; font-family: sans-serif; min-width: 180px;">
          <div style="font-size: 13px; font-weight: bold; margin-bottom: 4px; border-bottom: 1px solid #e2e8f0; padding-bottom: 4px;">
            <span style="display: inline-block; width: 8px; height: 8px; border-radius: 50%; background-color: ${
              p.status === 'NORMAL' ? '#3b82f6' : 
              p.status === 'DELAYED' ? '#f59e0b' : 
              p.status === 'AT_RISK' ? '#f97316' : 
              p.status === 'EMERGENCY' ? '#ef4444' : '#94a3b8'
            }; margin-right: 4px;"></span>
            ${p.registration || 'Unknown'}
          </div>
          <div style="font-size: 11px; margin-bottom: 2px;"><strong>Driver:</strong> ${p.driver || '-'}</div>
          <div style="font-size: 11px; margin-bottom: 2px;"><strong>Route:</strong> ${p.origin || '-'} &rarr; ${p.destination || '-'}</div>
          <div style="font-size: 11px; margin-bottom: 2px;"><strong>Speed:</strong> ${p.speedKmh || 0} km/h</div>
          <div style="font-size: 11px;"><strong>ETA:</strong> ${p.etaMinutes || 0} mins</div>
        </div>
      `;
      if (e.lngLat) popup.setLngLat(e.lngLat).setHTML(html).addTo(m);
    };

    const handleMouseLeave = () => {
      m.getCanvas().style.cursor = '';
      popup.remove();
    };

    // Build routes GeoJSON
    const routeFeatures = props.vehicles
      .filter((v: any) => v.route && v.route.length >= 2)
      .map((v: any) => {
        const coords = normalizeCoords(v.route);
        if (coords.length < 2) return null;
        return {
          type: "Feature",
          properties: { ...v, isVehicleRoute: true },
          geometry: { type: "LineString", coordinates: coords }
        };
      })
      .filter(Boolean);

    const routesGeoJSON: any = { type: "FeatureCollection", features: routeFeatures };

    if (m.getSource("vehicle-routes")) {
      (m.getSource("vehicle-routes") as maplibregl.GeoJSONSource).setData(routesGeoJSON);
    } else {
      m.addSource("vehicle-routes", { type: "geojson", data: routesGeoJSON });
      m.addLayer({
        id: "vehicle-routes-line",
        type: "line",
        source: "vehicle-routes",
        layout: { "line-join": "round", "line-cap": "round" },
        paint: { "line-color": "#3b82f6", "line-width": 4, "line-opacity": 0.6 }
      });
      m.on('mouseenter', 'vehicle-routes-line', handleMouseEnter);
      m.on('mouseleave', 'vehicle-routes-line', handleMouseLeave);
    }

    // Build locations GeoJSON
    const locationFeatures = props.vehicles
      .filter((v: any) => v.location)
      .map((v: any) => {
        const coords = normalizeCoords([v.location]);
        if (coords.length < 1) return null;
        return {
          type: "Feature",
          properties: { ...v, isVehicleMarker: true },
          geometry: { type: "Point", coordinates: coords[0] }
        };
      })
      .filter(Boolean);

    const locGeoJSON: any = { type: "FeatureCollection", features: locationFeatures };

    if (m.getSource("vehicle-locations")) {
      (m.getSource("vehicle-locations") as maplibregl.GeoJSONSource).setData(locGeoJSON);
    } else {
      m.addSource("vehicle-locations", { type: "geojson", data: locGeoJSON });
      
      m.addLayer({
        id: "vehicle-locations-casing",
        type: "circle",
        source: "vehicle-locations",
        paint: { "circle-radius": 8, "circle-color": "#ffffff" }
      });

      m.addLayer({
        id: "vehicle-locations-circle",
        type: "circle",
        source: "vehicle-locations",
        paint: {
          "circle-radius": 6,
          "circle-color": [
            "match", ["get", "status"],
            "NORMAL", "#3b82f6",
            "DELAYED", "#f59e0b",
            "AT_RISK", "#f97316",
            "EMERGENCY", "#ef4444",
            "#94a3b8"
          ]
        }
      });

      m.on('mouseenter', 'vehicle-locations-circle', handleMouseEnter);
      m.on('mouseleave', 'vehicle-locations-circle', handleMouseLeave);
    }
  }, [props.vehicles, isMapLoaded]);




  return (
    <div className="relative w-full h-full min-h-[400px]">


      {/* Map Container */}
      <div ref={mapContainer} className="w-full h-full rounded-xl" />

      {/* Hazards Legend */}
      <div className="absolute bottom-10 right-2 z-10 bg-white/95 backdrop-blur shadow-md border border-slate-200 rounded-lg p-3 w-44 text-[11px] pointer-events-none">
        <div className="font-bold text-slate-800 mb-2 border-b border-slate-100 pb-1 uppercase tracking-wider">Hazard Map</div>
        <div className="space-y-2">
          <div className="flex items-center gap-2.5">
            <span className="w-3 h-3 rounded bg-[#3b82f6] border border-[#1d4ed8] opacity-80 shrink-0"></span>
            <span className="text-slate-600 font-medium">Flood</span>
          </div>
          <div className="flex items-center gap-2.5">
            <span className="w-3 h-3 rounded bg-[#f97316] border border-[#c2410c] opacity-80 shrink-0"></span>
            <span className="text-slate-600 font-medium">Landslide</span>
          </div>
          <div className="flex items-center gap-2.5">
            <span className="w-3 h-3 rounded bg-[#a855f7] border border-[#7e22ce] opacity-80 shrink-0"></span>
            <span className="text-slate-600 font-medium">Violence / Unrest</span>
          </div>
          <div className="flex items-center gap-2.5">
            <span className="w-3 h-3 rounded bg-[#ef4444] border border-[#dc2626] opacity-80 shrink-0"></span>
            <span className="text-slate-600 font-medium">Other Hazard</span>
          </div>
          <div className="flex items-center gap-2.5 pt-1.5 mt-1.5 border-t border-slate-100">
            <span className="w-3 h-0 border-t-[3px] border-dashed border-[#d97706] shrink-0"></span>
            <span className="text-slate-600 font-medium">Muddy / Bad Road</span>
          </div>
        </div>
      </div>
    </div>
  );
}
