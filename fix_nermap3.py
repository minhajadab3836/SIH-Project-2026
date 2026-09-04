import re

with open("web/src/components/NERMap.tsx", "r") as f:
    content = f.read()

# 1. Add mapLoaded state
content = content.replace("const [searchResults, setSearchResults] = useState<any[]>([]);", 
                          "const [searchResults, setSearchResults] = useState<any[]>([]);\n  const [mapLoaded, setMapLoaded] = useState(false);")

# 2. Update init to setMapLoaded
content = content.replace("map.current.on('load', () => {", "map.current.on('load', () => {\n      setMapLoaded(true);")

# 3. Rewrite block 4, 5, 6 to depend on mapLoaded
block_4_old = r"// 4\. Draw Route Geometry.*?(?=\s*// 5\. Draw Hazards)"
block_4_new = """// 4. Draw Route Geometry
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
  }, [props.routeGeometry, mapLoaded]);"""
content = re.sub(block_4_old, block_4_new, content, flags=re.DOTALL)

block_5_old = r"// 5\. Draw Hazards.*?(?=\s*// 6\. Draw Missions)"
block_5_new = """// 5. Draw Hazards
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
  }, [mapLoaded]);"""
content = re.sub(block_5_old, block_5_new, content, flags=re.DOTALL)


block_6_old = r"// 6\. Draw Missions.*?(?=\s*return \()"
block_6_new = """// 6. Draw Missions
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
  }, [props.missions, mapLoaded]);"""
content = re.sub(block_6_old, block_6_new, content, flags=re.DOTALL)

with open("web/src/components/NERMap.tsx", "w") as f:
    f.write(content)
