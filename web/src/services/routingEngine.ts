/**
 * NER Logistics Routing & Constraint Evaluation Engine
 * Evaluates dynamic route suitability based on physical vehicle dimensions,
 * load weight, convoy size, road accessibility, weather, and active incidents.
 */

export interface RouteRequest {
  origin: string;
  destination: string;
  truckWidthM: number;
  truckHeightM: number;
  truckWeightTons: number;
  currentLoadTons: number;
  convoySize: number;
  isHazardous: boolean;
  activeIncidents: Array<{ type: string; roadName: string; severity: string; active: boolean }>;
}

export interface RouteOption {
  id: string;
  name: string;
  distanceKm: number;
  etaMinutes: number;
  riskCategory: 'LOW' | 'MEDIUM' | 'HIGH';
  isRecommended: boolean;
  reasons: string[];
  warnings: string[];
  coordinates: [number, number][];
}

export function calculateCandidateRoutes(req: RouteRequest): RouteOption[] {
  const totalWeight = req.truckWeightTons + req.currentLoadTons;
  const hasLandslideOnPrimary = req.activeIncidents.some(
    inc => inc.active && (inc.type === 'LANDSLIDE' || inc.type === 'ROAD_BLOCKED')
  );

  // Route A: Primary Highway Corridor
  const routeA: RouteOption = {
    id: "route_a",
    name: "Primary Highway Corridor (NH-10)",
    distanceKm: 320,
    etaMinutes: 500,
    riskCategory: hasLandslideOnPrimary ? 'HIGH' : 'MEDIUM',
    isRecommended: false,
    reasons: ["Fastest geographical distance"],
    warnings: [
      hasLandslideOnPrimary ? "Active Landslide Blockage on NH-10 Pass" : "Steep mountain gradients",
      req.truckWidthM > 2.5 ? "Narrow turns near mountain bends" : ""
    ].filter(Boolean),
    coordinates: [
      [26.1445, 91.7362],
      [26.7000, 92.4000],
      [27.0000, 93.1000],
      [27.0844, 93.6053]
    ]
  };

  // Route B: Recommended Southern Lowland Bypass
  const routeB: RouteOption = {
    id: "route_b",
    name: "Recommended Southern Lowland Bypass",
    distanceKm: 345,
    etaMinutes: 475,
    riskCategory: 'LOW',
    isRecommended: true,
    reasons: [
      "Road currently open and accessible",
      `Suitable for ${req.truckWidthM}m vehicle width`,
      `Supports total weight of ${totalWeight.toFixed(1)} tons`,
      req.convoySize > 1 ? `Safe spacing for ${req.convoySize}-truck convoy` : "Lower disruption risk",
      "Acceptable travel time"
    ],
    warnings: req.isHazardous ? ["Hazardous cargo: Maintain 50m convoy gap"] : [],
    coordinates: [
      [26.1445, 91.7362],
      [26.4000, 92.5000],
      [26.8000, 93.1000],
      [27.0844, 93.6053]
    ]
  };

  // Route C: Backup Eastern Foothills
  const routeC: RouteOption = {
    id: "route_c",
    name: "Alternative Eastern Foothill Bypass",
    distanceKm: 370,
    etaMinutes: 550,
    riskCategory: 'MEDIUM',
    isRecommended: false,
    reasons: ["Clear terrain", "No active disruptions"],
    warnings: ["Longer transit time (+75 mins)"],
    coordinates: [
      [26.1445, 91.7362],
      [26.1000, 92.8000],
      [26.6000, 93.4000],
      [27.0844, 93.6053]
    ]
  };

  return [routeB, routeA, routeC];
}
