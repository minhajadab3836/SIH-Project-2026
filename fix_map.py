import re

# 1. Update MissionPlannerModal.tsx
with open("web/src/components/MissionPlannerModal.tsx", "r") as f:
    modal_content = f.read()

modal_content = modal_content.replace(
    "interface Props { onClose: () => void; inline?: boolean; }",
    "interface Props { onClose: () => void; inline?: boolean; onRouteSelected?: (geometry: any) => void; }"
)

analyze_str = """
      if (routes.length > 0) {
        setAiRoutes(routes);
        setSelectedRouteLabel(routes[0].label);
        if (props.onRouteSelected) props.onRouteSelected(routes[0].geometry);
      } else {
"""
modal_content = modal_content.replace("""
      if (routes.length > 0) {
        setAiRoutes(routes);
        setSelectedRouteLabel(routes[0].label);
      } else {""", analyze_str)

with open("web/src/components/MissionPlannerModal.tsx", "w") as f:
    f.write(modal_content)

# 2. Update NERMap.tsx
with open("web/src/components/NERMap.tsx", "r") as f:
    map_content = f.read()

map_content = map_content.replace(
    "onSelectIncident?: (i: any) => void;",
    "onSelectIncident?: (i: any) => void;\n  routeGeometry?: any;"
)

use_effect = """
  // 4. Draw Route Geometry
  useEffect(() => {
    if (!map.current || !props.routeGeometry) return;
    const sourceId = 'optimized-route';
    const geojson: any = {
      type: "Feature",
      geometry: { type: "LineString", coordinates: props.routeGeometry }
    };
    
    // Check if style is loaded
    if (!map.current.isStyleLoaded()) {
       map.current.once('styledata', () => {
         drawRoute(geojson, sourceId);
       });
    } else {
       drawRoute(geojson, sourceId);
    }
    
    function drawRoute(geo: any, id: string) {
      if (map.current!.getSource(id)) {
        (map.current!.getSource(id) as mapboxgl.GeoJSONSource).setData(geo);
      } else {
        map.current!.addSource(id, { type: 'geojson', data: geo });
        map.current!.addLayer({
          id: 'route-line', type: 'line', source: id,
          layout: { 'line-join': 'round', 'line-cap': 'round' },
          paint: { 'line-color': '#3b82f6', 'line-width': 5 }
        });
      }
      try {
        const bounds = new mapboxgl.LngLatBounds(geo.geometry.coordinates[0], geo.geometry.coordinates[0]);
        geo.geometry.coordinates.forEach((c: any) => bounds.extend(c));
        map.current!.fitBounds(bounds, { padding: 40 });
      } catch(e) {}
    }
  }, [props.routeGeometry]);

  return (
"""
map_content = map_content.replace("  return (", use_effect)

with open("web/src/components/NERMap.tsx", "w") as f:
    f.write(map_content)

# 3. Update plan/page.tsx
with open("web/src/app/plan/page.tsx", "r") as f:
    plan_content = f.read()

plan_content = plan_content.replace(
    "const [showForm, setShowForm] = useState(true);",
    "const [showForm, setShowForm] = useState(true);\n  const [routeGeometry, setRouteGeometry] = useState<any>(null);"
)

plan_content = plan_content.replace(
    "<MissionPlannerModal inline={true} onClose={() => {}} />",
    "<MissionPlannerModal inline={true} onClose={() => {}} onRouteSelected={setRouteGeometry} />"
)

plan_content = plan_content.replace(
    "<NERMap />",
    "<NERMap routeGeometry={routeGeometry} />"
)

with open("web/src/app/plan/page.tsx", "w") as f:
    f.write(plan_content)

