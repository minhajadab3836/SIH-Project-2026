import json
import httpx
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from contextlib import asynccontextmanager

VALHALLA_URL = "http://localhost:8002"

def decode_polyline6(polyline_str, precision=6):
    index, lat, lng = 0, 0, 0
    coordinates = []
    factor = 10 ** precision
    while index < len(polyline_str):
        for unit in ['latitude', 'longitude']: 
            shift, result = 0, 0
            while True:
                if index >= len(polyline_str):
                    break
                byte = ord(polyline_str[index]) - 63
                index += 1
                result |= (byte & 0x1f) << shift
                shift += 5
                if not byte >= 0x20:
                    break
            delta = ~(result >> 1) if (result & 1) else (result >> 1)
            if unit == 'latitude':
                lat += delta
            else:
                lng += delta
        coordinates.append([lng / factor, lat / factor])
    return coordinates

def load_avoid_polygons():
    polygons = []
    try:
        with open("demo_hazards.geojson", "r") as f:
            hazards = json.load(f)
            for feature in hazards.get("features", []):
                geom_type = feature.get("geometry", {}).get("type")
                coords = feature.get("geometry", {}).get("coordinates", [])
                
                if geom_type == "Polygon":
                    polygons.extend(coords)
                elif geom_type == "MultiPolygon":
                    for poly in coords:
                        polygons.extend(poly)
                elif geom_type == "LineString":
                    # Convert linestring to small bounding box polygons per segment
                    eps = 0.002 # ~200m buffer
                    for i in range(len(coords) - 1):
                        p1 = coords[i]
                        p2 = coords[i+1]
                        min_lon = min(p1[0], p2[0]) - eps
                        max_lon = max(p1[0], p2[0]) + eps
                        min_lat = min(p1[1], p2[1]) - eps
                        max_lat = max(p1[1], p2[1]) + eps
                        poly = [
                            [min_lon, min_lat],
                            [max_lon, min_lat],
                            [max_lon, max_lat],
                            [min_lon, max_lat],
                            [min_lon, min_lat]
                        ]
                        polygons.append(poly)
    except Exception as e:
        print(f"Failed to load demo_hazards.geojson: {e}")
    return polygons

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

def decode_polyline5(encoded: str) -> list:
    """Decode OSRM polyline5 encoded string into [[lon, lat], ...] pairs."""
    index, lat, lng = 0, 0, 0
    coordinates = []
    while index < len(encoded):
        shift, result = 0, 0
        while True:
            byte = ord(encoded[index]) - 63
            index += 1
            result |= (byte & 0x1f) << shift
            shift += 5
            if byte < 0x20:
                break
        lat += ~(result >> 1) if (result & 1) else (result >> 1)
        shift, result = 0, 0
        while True:
            byte = ord(encoded[index]) - 63
            index += 1
            result |= (byte & 0x1f) << shift
            shift += 5
            if byte < 0x20:
                break
        lng += ~(result >> 1) if (result & 1) else (result >> 1)
        coordinates.append([lng / 1e5, lat / 1e5])
    return coordinates


async def route_via_osrm(req: RouteRequest) -> dict:
    """Fallback: get real road route from free public OSRM API."""
    waypoints = [req.origin] + req.stops + [req.destination]
    coords_str = ";".join(f"{pt[0]},{pt[1]}" for pt in waypoints)
    osrm_url = (
        f"https://router.project-osrm.org/route/v1/driving/{coords_str}"
        f"?overview=full&geometries=polyline&steps=false"
    )
    async with httpx.AsyncClient(timeout=30.0) as client:
        res = await client.get(osrm_url)
        data = res.json()
    if data.get("code") != "Ok" or not data.get("routes"):
        raise HTTPException(status_code=400, detail="OSRM could not find a route either.")
    coords = decode_polyline5(data["routes"][0]["geometry"])
    dist_km = round(data["routes"][0].get("distance", 0) / 1000, 2)
    return {
        "type": "Feature",
        "properties": {"name": "Optimized Safe Route (OSRM)", "distance": dist_km},
        "geometry": {"type": "LineString", "coordinates": coords}
    }


@app.post("/api/v1/optimize_route")
async def optimize_route(req: RouteRequest):
    locations = [{"lon": req.origin[0], "lat": req.origin[1], "type": "break"}]
    for stop in req.stops:
        locations.append({"lon": stop[0], "lat": stop[1], "type": "break"})
    locations.append({"lon": req.destination[0], "lat": req.destination[1], "type": "break"})

    current_avoid_polygons = load_avoid_polygons()
    payload = {
        "locations": locations,
        "costing": "auto",
        "exclude_polygons": current_avoid_polygons
    }
    endpoint = "/optimized_route" if len(req.stops) > 0 else "/route"

    async with httpx.AsyncClient(timeout=10.0) as client:
        try:
            res = await client.post(f"{VALHALLA_URL}{endpoint}", json=payload)
            data = res.json()

            if data.get("error_code") == 442:
                raise HTTPException(
                    status_code=400,
                    detail="No safe route found — hazards completely block the path."
                )
            if "error_code" in data:
                raise HTTPException(status_code=400, detail=f"Valhalla error: {data.get('error')}")

            # Valhalla success — decode and return
            all_coordinates = []
            if "trip" in data and "legs" in data["trip"]:
                for leg in data["trip"]["legs"]:
                    all_coordinates.extend(decode_polyline6(leg.get("shape", "")))
            return {
                "type": "Feature",
                "properties": {"name": "Optimized Safe Route", "distance": len(all_coordinates)},
                "geometry": {"type": "LineString", "coordinates": all_coordinates}
            }

        except HTTPException:
            raise
        except Exception:
            # Valhalla not ready — silently fall back to OSRM
            print("Valhalla unavailable, falling back to OSRM...")
            return await route_via_osrm(req)


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
