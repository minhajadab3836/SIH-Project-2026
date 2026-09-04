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

@app.post("/api/v1/optimize_route")
async def optimize_route(req: RouteRequest):
    locations = [{"lon": req.origin[0], "lat": req.origin[1], "type": "break"}]
    for stop in req.stops:
        locations.append({"lon": stop[0], "lat": stop[1], "type": "break"})
    locations.append({"lon": req.destination[0], "lat": req.destination[1], "type": "break"})

    current_avoid_polygons = load_avoid_polygons()

    # Valhalla 3.x uses "exclude_polygons" (not "avoid_polygons")
    payload = {
        "locations": locations,
        "costing": "auto",
        "exclude_polygons": current_avoid_polygons
    }

    # Use /optimized_route if there are intermediate stops, otherwise /route
    endpoint = "/optimized_route" if len(req.stops) > 0 else "/route"

    async with httpx.AsyncClient(timeout=30.0) as client:
        try:
            res = await client.post(f"{VALHALLA_URL}{endpoint}", json=payload)
            data = res.json()

            if data.get("error_code") == 442:
                raise HTTPException(
                    status_code=400,
                    detail="No safe route found due to critical hazards completely blocking the path. "
                           "The route is genuinely impassable. The shipment needs to be rescheduled "
                           "or other modes of transport need to be urgently assigned."
                )

            if "error_code" in data:
                raise HTTPException(status_code=400, detail=f"Valhalla error {data.get('error_code')}: {data.get('error')}")

        except HTTPException:
            raise
        except Exception as e:
            raise HTTPException(status_code=500, detail=f"Valhalla routing failed: {str(e)}. Make sure Valhalla is running on port 8002.")

    # Extract shape from response and decode it
    all_coordinates = []
    if "trip" in data and "legs" in data["trip"]:
        for leg in data["trip"]["legs"]:
            shape = leg.get("shape", "")
            coords = decode_polyline6(shape)
            all_coordinates.extend(coords)
            
    return {
        "type": "Feature",
        "properties": {"name": "Optimized Safe Route", "distance": len(all_coordinates)},
        "geometry": {
            "type": "LineString",
            "coordinates": all_coordinates
        }
    }

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
