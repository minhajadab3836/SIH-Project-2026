import { useEffect, useRef, useState } from "react";
import mapboxgl from "mapbox-gl";
import "mapbox-gl/dist/mapbox-gl.css";

// Note: Mapbox token must be provided via env or hardcoded temporarily
mapboxgl.accessToken = process.env.NEXT_PUBLIC_MAPBOX_TOKEN || "pk.eyJ1IjoibWluaGFqMzgzNiIsImEiOiJjbXRkZmZwYTMwbWp5MnpzYzM1eGd3cDVxIn0.WdhCnDAz3JUHaMWOBbsphw";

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
  const map = useRef<mapboxgl.Map | null>(null);
  const [lng, setLng] = useState(91.7362); // Guwahati default
  const [lat, setLat] = useState(26.1445);
  const [zoom, setZoom] = useState(7);
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState<any[]>([]);
  const [mapLoaded, setMapLoaded] = useState(false);

  // 1. Mapbox GL JS Initialization
  useEffect(() => {
    if (map.current || !mapContainer.current) return;
    map.current = new mapboxgl.Map({
      container: mapContainer.current,
      style: "mapbox://styles/mapbox/dark-v11",
      center: [lng, lat],
      zoom: zoom,
    });
    
    map.current.addControl(new mapboxgl.NavigationControl(), "top-right");

    map.current.on('load', () => {
      setMapLoaded(true);
      // 3. Mapbox Tilesets API integration (Example showing how a custom tileset could be loaded)
      if (map.current) {
         // Placeholder for custom uploaded tileset
         // map.current.addSource('custom-terrain', {
         //   type: 'vector',
         //   url: 'mapbox://your-username.your-tileset-id'
         // });
      }
    });
  }, [lat, lng, zoom]);

  // Center update based on props
  useEffect(() => {
    if (map.current && props.selectedStateCenter) {
      map.current.flyTo({
        center: [props.selectedStateCenter[1], props.selectedStateCenter[0]], // [lng, lat]
        zoom: props.selectedStateZoom || 7
      });
    }
  }, [props.selectedStateCenter, props.selectedStateZoom]);

  // 2. Mapbox Geocoding API Search
  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchQuery.trim()) return;
    try {
      const res = await fetch(`https://api.mapbox.com/geocoding/v5/mapbox.places/${encodeURIComponent(searchQuery)}.json?access_token=${mapboxgl.accessToken}&country=IN&proximity=91.7362,26.1445`);
      const data = await res.json();
      setSearchResults(data.features || []);
      if (data.features && data.features.length > 0) {
        const first = data.features[0];
        map.current?.flyTo({ center: first.center, zoom: 10 });
      }
    } catch (err) {
      console.error("Geocoding failed", err);
    }
  };


  // 4. Draw Route Geometry
  useEffect(() => {
    if (!mapLoaded || !map.current || !props.routeGeometry) return;
    const sourceId = 'optimized-route';
    const geojson: any = {
      type: "Feature",
      geometry: { type: "LineString", coordinates: props.routeGeometry }
    };
    if (map.current.getSource(sourceId)) {
      (map.current.getSource(sourceId) as mapboxgl.GeoJSONSource).setData(geojson);
    } else {
      map.current.addSource(sourceId, { type: 'geojson', data: geojson });
      map.current.addLayer({
        id: 'route-line', type: 'line', source: sourceId,
        layout: { 'line-join': 'round', 'line-cap': 'round' },
        paint: { 'line-color': '#3b82f6', 'line-width': 5 }
      });
    }
    try {
      if (geojson.geometry.coordinates.length > 0) {
        const bounds = new mapboxgl.LngLatBounds(geojson.geometry.coordinates[0], geojson.geometry.coordinates[0]);
        geojson.geometry.coordinates.forEach((c: any) => bounds.extend(c));
        map.current.fitBounds(bounds, { padding: 40 });
      }
    } catch(e) {}
  }, [props.routeGeometry, mapLoaded]);


  // 5. Draw Hazards
  useEffect(() => {
    if (!mapLoaded || !map.current) return;
    if (map.current.getSource('hazards')) return;
    map.current.addSource('hazards', { type: 'geojson', data: '/demo_hazards.geojson' });
    map.current.addLayer({
      id: 'hazards-fill', type: 'fill', source: 'hazards',
      paint: { 'fill-color': '#ef4444', 'fill-opacity': 0.3 }
    });
    map.current.addLayer({
      id: 'hazards-line', type: 'line', source: 'hazards',
      paint: { 'line-color': '#dc2626', 'line-width': 2 }
    });
  }, [mapLoaded]);

  // 6. Draw Missions
  useEffect(() => {
    if (!mapLoaded || !map.current || !props.missions) return;
    
    const features = props.missions!.filter(m => m.assignedRouteLabel).map(m => {
      const route = m.routeOptions.find((o: any) => o.label === m.assignedRouteLabel);
      if (!route) return null;
      return {
        type: "Feature",
        properties: { missionCode: m.missionCode, status: m.status },
        geometry: { type: "LineString", coordinates: route.geometry }
      };
    }).filter(Boolean);
    
    const geojson: any = { type: "FeatureCollection", features };
    
    if (map.current.getSource('missions-source')) {
      (map.current.getSource('missions-source') as mapboxgl.GeoJSONSource).setData(geojson);
    } else {
      map.current.addSource('missions-source', { type: 'geojson', data: geojson });
      map.current.addLayer({
        id: 'missions-line', type: 'line', source: 'missions-source',
        layout: { 'line-join': 'round', 'line-cap': 'round' },
        paint: { 'line-color': '#f59e0b', 'line-width': 4, 'line-dasharray': [2, 2] }
      });
    }
  }, [props.missions, mapLoaded]);

  return (


    <div className="relative w-full h-full min-h-[400px]">
      {/* Geocoding Search Bar */}
      <div className="absolute top-4 left-4 z-10 w-64 bg-white rounded-lg shadow-lg overflow-hidden">
        <form onSubmit={handleSearch} className="flex">
          <input 
            type="text" 
            placeholder="Search NER location..." 
            className="w-full px-3 py-2 text-xs outline-none"
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
          />
          <button type="submit" className="bg-blue-600 text-white px-3 text-xs font-bold">Find</button>
        </form>
      </div>
      <div ref={mapContainer} className="w-full h-full rounded-xl" />
    </div>
  );
}
