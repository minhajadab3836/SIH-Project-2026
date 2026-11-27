# Backend — FastAPI Hazard-Aware Routing Service

> Runs on **http://localhost:8000**

---

## Overview

This FastAPI service exposes a single routing endpoint that:
1. **Tries Valhalla** (Docker container) with native `exclude_polygons` support.
2. **Falls back to public OSRM** when Valhalla is unavailable — with a custom Python-implemented hazard-avoidance layer on top.

---

## Setup

```bash
cd backend
python3 -m venv venv
source venv/bin/activate      # Windows: venv\Scripts\activate
pip install -r requirements.txt
python main.py                # or: uvicorn main:app --reload --port 8000
```

The server starts on `http://0.0.0.0:8000`.

---

## Dependencies (`requirements.txt`)

```
fastapi
uvicorn[standard]
httpx
pydantic
```

---

## File structure

```
backend/
├── main.py                  # All routing logic lives here
├── demo_hazards.geojson     # 24 hazard polygons for NE India
├── requirements.txt
└── README.md
```

---

## `main.py` — Module breakdown

### Polyline decoders
| Function | Description |
|----------|-------------|
| `decode_polyline6(s)` | Decodes Valhalla's polyline6-encoded shape into `[[lon, lat]]` pairs |
| `decode_polyline5(s)` | Decodes OSRM's polyline5-encoded geometry into `[[lon, lat]]` pairs |

### Geometry helpers
| Function | Description |
|----------|-------------|
| `point_in_polygon(lon, lat, ring)` | Ray-casting algorithm — returns `True` if the point is inside the polygon ring |
| `polygon_bbox(ring)` | Returns `(min_lon, min_lat, max_lon, max_lat)` for fast pre-filtering |
| `route_hits_polygon(coords, ring)` | Samples the route every 3 points and tests each against the polygon; uses bbox pre-filter for speed |
| `make_detour_waypoints(ring, before, after)` | Generates 1 safe waypoint N/S/E/W of the hazard bounding box to steer around it |
| `find_hazard_for_point(lon, lat, rings)` | Returns the hazard ring that contains the given point, or `None` |

### Hazard loading
| Function | Description |
|----------|-------------|
| `load_hazard_rings()` | Reads `demo_hazards.geojson`, extracts all outer polygon rings; converts LineStrings to bbox polygons |
| `load_avoid_polygons()` | Thin wrapper — returns rings formatted for Valhalla's `exclude_polygons` |

### Routing
| Function | Description |
|----------|-------------|
| `_osrm_fetch(waypoints, client)` | Calls the public OSRM API and returns raw JSON |
| `route_via_osrm(req)` | Full hazard-aware OSRM routing (see algorithm below) |
| `optimize_route(req)` | FastAPI endpoint handler — tries Valhalla first, then OSRM |

---

## Routing algorithm (OSRM fallback)

```
1. Check if destination is in a hazard zone
       Yes → insert HAFLONG [93.0167, 25.1683] as forced waypoint
              (forces NH-54 hill corridor approach)
              set destination_warned = True

2. Loop up to 6 times:
   a. Call OSRM with current waypoints
   b. Decode polyline5 → coords[]
   c. For each hazard ring (skip dest ring if destination_warned):
        route_hits_polygon(coords, ring)?
          Yes → make_detour_waypoints(ring, before, after)
                insert detour waypoint into waypoints[]
                break (re-loop)
   d. No hazard hit → route is clean, return result

3. Return result with:
   - properties.name  (descriptive, e.g. "Alternate Safe Route via Haflong")
   - properties.distance  (km)
   - properties.engine  ("OSRM" or "Valhalla")
   - properties.warning  (only when destination is in hazard zone)
```

---

## API Endpoint

### `POST /api/v1/optimize_route`

**Request**
```json
{
  "origin": [91.7362, 26.1445],
  "destination": [92.7176, 23.7307],
  "stops": []
}
```
> Coordinates are `[longitude, latitude]` (GeoJSON order).

**Success response** (`200 OK`)
```json
{
  "type": "Feature",
  "properties": {
    "name": "Alternate Safe Route via Haflong (NH-54)",
    "distance": 342.5,
    "engine": "OSRM",
    "warning": "⚠️ Destination area is affected by flooding…"
  },
  "geometry": {
    "type": "LineString",
    "coordinates": [[lon, lat], ...]
  }
}
```

**Error responses**
| HTTP Code | Trigger |
|-----------|---------|
| `400` | Valhalla error 442 (route fully blocked), OSRM returns no route |
| `500` | Unexpected exception |

---

## Hazard data (`demo_hazards.geojson`)

24 features covering NE India:

| `hazard_type` | Count | Examples |
|---------------|-------|---------|
| `flood` | 6 | Silchar, Shillong, Dhemaji, Kaziranga, Imphal Valley, Teesta |
| `landslide` | 12 | Sela Pass, NH-10 Dikchu, Bomdila, Cherrapunji, Gangtok, … |
| `muddy_road` | 4 | NH-27 Jiribam, Aizawl-Champhai, Tuting, Assam-Meghalaya |
| `violence` | 2 | Churachandpur, Mokokchung-Wokha |

### Schema for a new feature
```json
{
  "type": "Feature",
  "properties": {
    "hazard_type": "flood",        // flood | landslide | muddy_road | violence
    "severity": "CRITICAL",        // CRITICAL | HIGH | MEDIUM
    "name": "My Flood Zone",
    "road": "NH-XX",
    "state": "Assam"
  },
  "geometry": {
    "type": "Polygon",
    "coordinates": [[ [lon,lat], [lon,lat], [lon,lat], [lon,lat] ]]
  }
}
```

---

## Environment

No `.env` file is needed for the backend itself.  
The Valhalla URL is hardcoded to `http://localhost:8002` (see `VALHALLA_URL` in `main.py`).  
The public OSRM URL is `https://router.project-osrm.org`.

---

## Running Valhalla (optional)

```bash
docker run -d --name valhalla_server \
  -p 8002:8002 \
  -v $PWD/../valhalla_data:/custom_files \
  ghcr.io/gis-ops/docker-valhalla/valhalla:latest
```

Pre-built tiles (`valhalla_tiles.tar`, ~719 MB) are already in `valhalla_data/`.  
If the container fails to start, the backend silently falls back to OSRM.
