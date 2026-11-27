# Frontend — NER Logistics Command Center (Next.js)

> Runs on **http://localhost:3000**

---

## Overview

A **Next.js 14** (App Router) web application that provides:
- An interactive MapLibre map with live hazard polygon overlays
- A Mission Planner modal for route planning with geocoding
- A Fleet dashboard showing vehicle status, risk alerts, and planned missions
- Real-time route visualisation with automatic hazard-avoidance warnings

---

## Setup

```bash
cd web
npm install
cp .env.local.example .env.local   # add your Mapbox/MapTiler token
npm run dev                         # http://localhost:3000
```

For a production build:
```bash
npm run build
npm start
```

---

## Environment variables (`.env.local`)

```env
NEXT_PUBLIC_MAPBOX_TOKEN=your_maptiler_or_mapbox_token
NEXT_PUBLIC_BACKEND_URL=http://localhost:8000
```

---

## Dependencies

```json
{
  "next": "14.x",
  "react": "18.x",
  "react-dom": "18.x",
  "typescript": "5.x",
  "maplibre-gl": "4.x",
  "lucide-react": "latest",
  "tailwindcss": "3.x"
}
```

---

## File structure

```
web/
├── src/
│   ├── app/                        # Next.js App Router
│   │   ├── layout.tsx              # Root layout
│   │   ├── page.tsx                # Landing / redirect
│   │   ├── dashboard/page.tsx      # Fleet operations overview
│   │   ├── missions/page.tsx       # Mission management list
│   │   ├── plan/page.tsx           # Dedicated mission planner page
│   │   └── routes/page.tsx         # Route explorer
│   │
│   ├── components/
│   │   ├── NERMap.tsx              # Core MapLibre map component
│   │   ├── MissionPlannerModal.tsx # Route planning form + route preview
│   │   └── IntelligencePanel.tsx   # Risk intelligence sidebar
│   │
│   ├── context/
│   │   └── AppContext.tsx          # Global state (fleet, missions, hazards)
│   │
│   └── services/
│       └── routingEngine.ts        # Backend API calls
│
├── public/
│   └── demo_hazards.geojson        # Hazard polygons served statically
│
├── .env.local                      # Environment config (not committed)
├── next.config.js
├── tailwind.config.ts
├── tsconfig.json
└── package.json
```

---

## Key components

### `NERMap.tsx`
The main map component built on **MapLibre GL JS**.

**What it does:**
- Renders a base map using a MapTiler/Mapbox style
- Loads `demo_hazards.geojson` as a GeoJSON source (`"hazards"`)
- Renders three layers:
  | Layer ID | Type | Purpose |
  |----------|------|---------|
  | `hazards-fill` | `fill` | Coloured polygon fill (blue=flood, orange=landslide, etc.) |
  | `hazards-line` | `line` | Polygon outlines for crisp borders |
  | `hazards-muddy-road` | `line` | Dashed overlay for muddy road segments |
- Draws route GeoJSON returned from the backend as a `LineString` layer in `#2563eb` (blue)
- Accepts a `routeGeometry` prop — when it changes, calls `drawRoute()` to update the map

**Hazard colour mapping:**
```
flood       → #3b82f6 (blue)
landslide   → #f97316 (orange)
muddy_road  → #92400e (brown)
violence    → #ef4444 (red)
```

---

### `MissionPlannerModal.tsx`
Form-based mission planning UI.

**Flow:**
1. User enters origin, destination, stops, vehicle, cargo type, departure date/time.
2. On submit → `fetchValhallaRoute()` is called:
   - Geocodes all place names via **Nominatim** (OSM geocoder).
   - `POST /api/v1/optimize_route` to the FastAPI backend.
   - If the backend fails → direct OSRM call as browser-side fallback.
3. The route GeoJSON is passed to `NERMap` via `onRouteSelected` prop.
4. If `properties.warning` is present in the response, a warning banner is shown.

**Key helper function:**
```typescript
async function fetchValhallaRoute(
  originName: string,
  destName: string,
  stops: string[]
): Promise<{ coordinates: [number,number][]; distanceKm: number } | null>
```

---

### `AppContext.tsx`
React context providing global state:
- `vehicles` — fleet vehicle list with status (NORMAL / DELAYED / AT_RISK)
- `missions` — planned missions with risk alerts
- `addMission()` / `assignMissionRoute()` — state mutators

---

### `routingEngine.ts`
Thin wrapper around the backend API:
```typescript
fetchApi('/optimize_route', { origin, destination, stops })
```
Returns the GeoJSON Feature from the backend.

---

## Routing in the browser

The frontend geocodes place names using the **Nominatim** API:
```
https://nominatim.openstreetmap.org/search?q=<place>&format=json&limit=1
```

Coordinates returned are `[longitude, latitude]` (GeoJSON order) and sent directly to the FastAPI backend.

If the backend is unreachable (e.g., server not started), the frontend falls back to calling OSRM directly — but this fallback has **no hazard avoidance**. Always keep the backend running for safe routing.

---

## Hazard visualisation

Hazards are served as a static file from `public/demo_hazards.geojson` — the map loads it via:
```javascript
map.addSource("hazards", {
  type: "geojson",
  data: "/demo_hazards.geojson?v=5"   // cache-bust version param
});
```

To update hazards on the map:
1. Edit `web/public/demo_hazards.geojson`
2. Bump the `?v=N` query param in `NERMap.tsx` (line ~129) to force browser cache refresh
3. The map will reload the new polygons on next page load

---

## Scripts

| Command | Description |
|---------|-------------|
| `npm run dev` | Start development server with hot reload |
| `npm run build` | Production build |
| `npm start` | Start production server |
| `npm run lint` | Run ESLint |

---

## Tools & Libraries

| Library | Purpose |
|---------|---------|
| **Next.js 14** | React framework with App Router, SSR, and static export |
| **React 18** | Component-based UI |
| **TypeScript** | Static typing for safer code |
| **MapLibre GL JS** | Open-source interactive map rendering (WebGL) |
| **Tailwind CSS** | Utility-first CSS framework |
| **Lucide React** | Clean SVG icon set |
| **Nominatim (OSM)** | Free geocoding API — converts city names to coordinates |
| **OSRM (browser fallback)** | Direct routing if backend is unreachable |
