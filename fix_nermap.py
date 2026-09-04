import re

with open("web/src/components/NERMap.tsx", "r") as f:
    content = f.read()

# 1. Update Props
content = content.replace("routeGeometry?: any;", "routeGeometry?: any;\n  missions?: any[];")

# 2. Add useEffect for hazards
hazard_effect = """
  // 5. Draw Hazards
  useEffect(() => {
    if (!map.current) return;
    const addHazards = () => {
      if (map.current!.getSource('hazards')) return;
      map.current!.addSource('hazards', { type: 'geojson', data: '/demo_hazards.geojson' });
      map.current!.addLayer({
        id: 'hazards-fill', type: 'fill', source: 'hazards',
        paint: { 'fill-color': '#ef4444', 'fill-opacity': 0.3 }
      });
      map.current!.addLayer({
        id: 'hazards-line', type: 'line', source: 'hazards',
        paint: { 'line-color': '#dc2626', 'line-width': 2 }
      });
    };
    if (!map.current.isStyleLoaded()) {
      map.current.on('style.load', addHazards);
    } else {
      addHazards();
    }
  }, []);

  // 6. Draw Missions
  useEffect(() => {
    if (!map.current || !props.missions) return;
    
    const drawMissions = () => {
      // Collect all assigned routes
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
      
      if (map.current!.getSource('missions-source')) {
        (map.current!.getSource('missions-source') as mapboxgl.GeoJSONSource).setData(geojson);
      } else {
        map.current!.addSource('missions-source', { type: 'geojson', data: geojson });
        map.current!.addLayer({
          id: 'missions-line', type: 'line', source: 'missions-source',
          layout: { 'line-join': 'round', 'line-cap': 'round' },
          paint: { 'line-color': '#f59e0b', 'line-width': 4, 'line-dasharray': [2, 2] }
        });
      }
    };

    if (!map.current.isStyleLoaded()) {
      map.current.once('styledata', drawMissions);
    } else {
      drawMissions();
    }
  }, [props.missions]);

  return (
"""
content = content.replace("  return (", hazard_effect)

with open("web/src/components/NERMap.tsx", "w") as f:
    f.write(content)
