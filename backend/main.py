import json
import math
import httpx
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from contextlib import asynccontextmanager

VALHALLA_URL = "http://localhost:8002"

# ---------------------------------------------------------------------------
# Polyline decoders
# ---------------------------------------------------------------------------

def decode_polyline6(polyline_str: str, precision: int = 6) -> list:
    """Decode Valhalla polyline6."""
    index, lat, lng = 0, 0, 0
    coordinates = []
    factor = 10 ** precision
    while index < len(polyline_str):
        for unit in ["latitude", "longitude"]:
            shift, result = 0, 0
            while True:
                if index >= len(polyline_str):
                    break
                byte = ord(polyline_str[index]) - 63
                index += 1
                result |= (byte & 0x1F) << shift
                shift += 5
                if byte < 0x20:
                    break
            delta = ~(result >> 1) if (result & 1) else (result >> 1)
            if unit == "latitude":
                lat += delta
            else:
                lng += delta
        coordinates.append([lng / factor, lat / factor])
    return coordinates


def decode_polyline5(encoded: str) -> list:
    """Decode OSRM polyline5 into [[lon, lat], ...] pairs."""
    index, lat, lng = 0, 0, 0
    coordinates = []
    while index < len(encoded):
        for is_lng in (False, True):
            shift, result = 0, 0
            while True:
                byte = ord(encoded[index]) - 63
                index += 1
                result |= (byte & 0x1F) << shift
                shift += 5
                if byte < 0x20:
                    break
            delta = ~(result >> 1) if (result & 1) else (result >> 1)
            if not is_lng:
                lat += delta
            else:
                lng += delta
        coordinates.append([lng / 1e5, lat / 1e5])
    return coordinates


# ---------------------------------------------------------------------------
# Geometry helpers
# ---------------------------------------------------------------------------

def point_in_polygon(lon: float, lat: float, ring: list) -> bool:
    """Ray-casting point-in-polygon test."""
    inside = False
    n = len(ring)
    j = n - 1
    for i in range(n):
        xi, yi = ring[i][0], ring[i][1]
        xj, yj = ring[j][0], ring[j][1]
        if ((yi > lat) != (yj > lat)) and \
                (lon < (xj - xi) * (lat - yi) / ((yj - yi) or 1e-12) + xi):
            inside = not inside
        j = i
    return inside


def polygon_bbox(ring: list) -> tuple:
    lons = [p[0] for p in ring]
    lats = [p[1] for p in ring]
    return min(lons), min(lats), max(lons), max(lats)


def route_hits_polygon(coords: list, ring: list, sample_step: int = 3) -> bool:
    """
    Return True if any sampled point of the route falls inside the ring.
    Also checks a broad bbox pass first for speed.
    """
    min_lon, min_lat, max_lon, max_lat = polygon_bbox(ring)
    # Expand bbox slightly for edge cases
    pad = 0.05
    for lon, lat in coords[::sample_step]:
        if (min_lon - pad) <= lon <= (max_lon + pad) and \
                (min_lat - pad) <= lat <= (max_lat + pad):
            if point_in_polygon(lon, lat, ring):
                return True
    return False


def make_detour_waypoints(ring: list, before: list, after: list) -> list:
    """
    Given a hazard ring and the route segment [before → hazard → after],
    produce 1-2 waypoints that steer around the hazard.
    Strategy: place a waypoint 0.4° north AND south of the hazard center,
    then pick the one that is closer to the great-circle path
    (before → after) but NOT inside the hazard.
    """
    min_lon, min_lat, max_lon, max_lat = polygon_bbox(ring)
    cx = (min_lon + max_lon) / 2
    cy = (min_lat + max_lat) / 2
    half_w = (max_lon - min_lon) / 2 + 0.3
    half_h = (max_lat - min_lat) / 2 + 0.3

    candidates = [
        [cx,          cy + half_h],   # north
        [cx,          cy - half_h],   # south
        [cx + half_w, cy],            # east
        [cx - half_w, cy],            # west
    ]

    # Direction vector before → after
    dx = after[0] - before[0]
    dy = after[1] - before[1]

    # Score = perpendicular distance from the before→after line (pick farthest)
    def perp_dist(wp):
        # Cross product magnitude / length gives distance from infinite line
        ex = wp[0] - before[0]
        ey = wp[1] - before[1]
        length = math.sqrt(dx * dx + dy * dy) or 1e-9
        cross = abs(dx * ey - dy * ex) / length
        return cross

    # Filter out candidates inside the hazard polygon
    safe = [c for c in candidates if not point_in_polygon(c[0], c[1], ring)]
    if not safe:
        safe = candidates  # fallback: use anyway

    # Pick the two safest (perpendicular detour)
    safe.sort(key=perp_dist, reverse=True)
    return [safe[0]]


# ---------------------------------------------------------------------------
# Hazard loading
# ---------------------------------------------------------------------------

def load_hazard_rings() -> list:
    """Return all polygon rings from demo_hazards.geojson."""
    rings = []
    try:
        with open("demo_hazards.geojson", "r") as f:
            hazards = json.load(f)
        for feature in hazards.get("features", []):
            geom = feature.get("geometry", {})
            geom_type = geom.get("type")
            coords = geom.get("coordinates", [])
            if geom_type == "Polygon":
                rings.append(coords[0])
            elif geom_type == "MultiPolygon":
                for poly in coords:
                    rings.append(poly[0])
            elif geom_type == "LineString":
                # Buffer linestring into a bbox polygon
                eps = 0.01
                lons = [p[0] for p in coords]
                lats = [p[1] for p in coords]
                ring = [
                    [min(lons) - eps, min(lats) - eps],
                    [max(lons) + eps, min(lats) - eps],
                    [max(lons) + eps, max(lats) + eps],
                    [min(lons) - eps, max(lats) + eps],
                    [min(lons) - eps, min(lats) - eps],
                ]
                rings.append(ring)
    except Exception as e:
        print(f"Failed to load demo_hazards.geojson: {e}")
    return rings


def load_avoid_polygons() -> list:
    """Return polygon rings formatted for Valhalla's exclude_polygons."""
    return load_hazard_rings()


# ---------------------------------------------------------------------------
# OSRM routing with iterative hazard avoidance
# ---------------------------------------------------------------------------

async def _osrm_fetch(waypoints: list, client: httpx.AsyncClient) -> dict:
    coords_str = ";".join(f"{pt[0]},{pt[1]}" for pt in waypoints)
    url = (
        f"https://router.project-osrm.org/route/v1/driving/{coords_str}"
        f"?overview=full&geometries=polyline&steps=false"
    )
    res = await client.get(url)
    return res.json()


def find_hazard_for_point(lon: float, lat: float, hazard_rings: list) -> list | None:
    """Return the hazard ring that contains this point, or None."""
    for ring in hazard_rings:
        min_lon, min_lat, max_lon, max_lat = polygon_bbox(ring)
        if (min_lon - 0.05) <= lon <= (max_lon + 0.05) and \
                (min_lat - 0.05) <= lat <= (max_lat + 0.05):
            if point_in_polygon(lon, lat, ring):
                return ring
    return None


# Haflong is the key waypoint on the NH-54 corridor —
# the safe hill route between Lumding and Silchar
HAFLONG = [93.0167, 25.1683]


async def route_via_osrm(req: "RouteRequest") -> dict:
    """
    Route via public OSRM with iterative hazard-avoidance detours.

    Special case: if the destination is itself inside a hazard zone (e.g. Silchar
    flooded), we insert Haflong as a mandatory waypoint to force the safer
    NH-54 hill corridor approach, and add a warning to the response properties.

    Algorithm:
      1. Check if destination is in a hazard zone → inject Haflong waypoint.
      2. Fetch route from OSRM.
      3. For each hazard polygon, check if the decoded route passes through it.
      4. If yes, insert detour waypoint(s) around that hazard.
      5. Re-fetch with updated waypoints.
      6. Repeat up to MAX_ITER times until route is clean or limit reached.
    """
    MAX_ITER = 6
    hazard_rings = load_hazard_rings()
    waypoints = [req.origin] + list(req.stops) + [req.destination]

    # ── Special case: destination is in a hazard zone ──────────────────────
    dest_hazard_ring = find_hazard_for_point(req.destination[0], req.destination[1], hazard_rings)
    destination_warned = dest_hazard_ring is not None
    if destination_warned:
        # Insert Haflong as a forced waypoint before the destination
        # so OSRM uses the NH-54 hill corridor instead of the valley road
        haflong_wp = HAFLONG
        insert_pos = len(waypoints) - 1   # just before destination
        waypoints.insert(insert_pos, haflong_wp)
        print(f"[OSRM] Destination {req.destination} is in a hazard zone — "
              f"injecting Haflong waypoint for safer approach via NH-54")

    async with httpx.AsyncClient(timeout=30.0) as client:
        for iteration in range(MAX_ITER):
            data = await _osrm_fetch(waypoints, client)

            if data.get("code") != "Ok" or not data.get("routes"):
                raise HTTPException(status_code=400, detail="OSRM could not find a route.")

            coords = decode_polyline5(data["routes"][0]["geometry"])
            print(f"[OSRM iter {iteration}] {len(coords)} pts, {len(waypoints)} waypoints")

            # Find the first hazard the route still passes through
            # (skip destination ring if destination itself is in a hazard)
            hit_ring = None
            for ring in hazard_rings:
                if ring is dest_hazard_ring:
                    continue   # destination is there — allow approach
                if route_hits_polygon(coords, ring):
                    hit_ring = ring
                    break

            if hit_ring is None:
                dist_km = round(data["routes"][0].get("distance", 0) / 1000, 2)
                name = "Alternate Safe Route via Haflong (NH-54)" if destination_warned else "Optimized Safe Route"
                warning = (
                    "⚠️ Destination area is affected by flooding. "
                    "Route diverted via Haflong (NH-54 hill corridor) for safer approach."
                    if destination_warned else None
                )
                print(f"[OSRM] Clean route found after {iteration} iteration(s), {dist_km} km")
                result = {
                    "type": "Feature",
                    "properties": {
                        "name": name,
                        "distance": dist_km,
                        "engine": "OSRM",
                    },
                    "geometry": {"type": "LineString", "coordinates": coords},
                }
                if warning:
                    result["properties"]["warning"] = warning
                return result

            # Find where in the route the hazard is first encountered
            min_lon, min_lat, max_lon, max_lat = polygon_bbox(hit_ring)
            entry_idx = 0
            for i, (lon, lat) in enumerate(coords):
                if (min_lon - 0.1) <= lon <= (max_lon + 0.1) and \
                        (min_lat - 0.1) <= lat <= (max_lat + 0.1):
                    entry_idx = i
                    break

            # Points before and after the hazard zone
            before_pt = list(coords[max(0, entry_idx - 20)])
            after_pt  = list(coords[min(len(coords) - 1, entry_idx + 20)])

            detours = make_detour_waypoints(hit_ring, before_pt, after_pt)
            bbox_center = [(min_lon + max_lon) / 2, (min_lat + max_lat) / 2]
            print(f"[OSRM iter {iteration}] Hazard at ~{bbox_center}, inserting detour {detours}")

            # Insert detour waypoint(s) in the best gap of the waypoints list
            for wp in detours:
                best_gap = 1
                best_dist = float("inf")
                for i in range(len(waypoints) - 1):
                    a, b = waypoints[i], waypoints[i + 1]
                    mx = (a[0] + b[0]) / 2
                    my = (a[1] + b[1]) / 2
                    d = (wp[0] - mx) ** 2 + (wp[1] - my) ** 2
                    if d < best_dist:
                        best_dist = d
                        best_gap = i + 1
                waypoints.insert(best_gap, wp)

    # Exhausted iterations — return whatever we have
    dist_km = round(data["routes"][0].get("distance", 0) / 1000, 2)
    name = "Alternate Route via Haflong (some hazards may remain)" if destination_warned else "Best Available Route (hazard near route)"
    result = {
        "type": "Feature",
        "properties": {
            "name": name,
            "distance": dist_km,
            "engine": "OSRM",
        },
        "geometry": {"type": "LineString", "coordinates": coords},
    }
    if destination_warned:
        result["properties"]["warning"] = (
            "⚠️ Destination area is affected by flooding. "
            "Route diverted via Haflong (NH-54 hill corridor) for safer approach."
        )
    return result


# ---------------------------------------------------------------------------
# App setup
# ---------------------------------------------------------------------------

@asynccontextmanager
async def lifespan(app: FastAPI):
    yield

app = FastAPI(lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)


class RouteRequest(BaseModel):
    origin: list[float]
    destination: list[float]
    stops: list[list[float]] = []


# ---------------------------------------------------------------------------
# Route endpoint
# ---------------------------------------------------------------------------

@app.post("/api/v1/optimize_route")
async def optimize_route(req: RouteRequest):
    locations = [{"lon": req.origin[0], "lat": req.origin[1], "type": "break"}]
    for stop in req.stops:
        locations.append({"lon": stop[0], "lat": stop[1], "type": "break"})
    locations.append({"lon": req.destination[0], "lat": req.destination[1], "type": "break"})

    avoid_polygons = load_avoid_polygons()
    payload = {
        "locations": locations,
        "costing": "auto",
        "exclude_polygons": avoid_polygons,
    }
    endpoint = "/optimized_route" if req.stops else "/route"

    async with httpx.AsyncClient(timeout=10.0) as client:
        try:
            res = await client.post(f"{VALHALLA_URL}{endpoint}", json=payload)
            data = res.json()

            if data.get("error_code") == 442:
                raise HTTPException(
                    status_code=400,
                    detail=(
                        "No safe route found — hazards completely block the path. "
                        "The shipment needs to be rescheduled or rerouted by another mode."
                    ),
                )
            if "error_code" in data:
                raise HTTPException(
                    status_code=400,
                    detail=f"Valhalla error: {data.get('error')}",
                )

            # Valhalla success — decode and return
            all_coordinates = []
            if "trip" in data and "legs" in data["trip"]:
                for leg in data["trip"]["legs"]:
                    all_coordinates.extend(decode_polyline6(leg.get("shape", "")))

            dist = data["trip"].get("summary", {}).get("length", len(all_coordinates))
            return {
                "type": "Feature",
                "properties": {"name": "Optimized Safe Route", "distance": dist, "engine": "Valhalla"},
                "geometry": {"type": "LineString", "coordinates": all_coordinates},
            }

        except HTTPException:
            raise
        except Exception as e:
            print(f"Valhalla unavailable ({e}), falling back to OSRM with hazard avoidance...")
            return await route_via_osrm(req)


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
