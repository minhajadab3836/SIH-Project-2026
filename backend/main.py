import osmnx as ox
import networkx as nx
import geopandas as gpd
import numpy as np
import pandas as pd
from pyvrp import Model
from pyvrp.stop import MaxRuntime
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
import os
from contextlib import asynccontextmanager

graph = None

@asynccontextmanager
async def lifespan(app: FastAPI):
    global graph
    print("1. Downloading graph...")
    graph = ox.graph_from_point((26.1445, 91.7362), dist=2000, network_type="drive")
    graph = ox.add_edge_speeds(graph)
    graph = ox.add_edge_travel_times(graph)

    print("2. Spatial join with hazards...")
    nodes, edges = ox.graph_to_gdfs(graph)
    try:
        hazards = gpd.read_file("demo_hazards.geojson")
        hazards = hazards.to_crs(edges.crs)
        joined = gpd.sjoin(edges, hazards, how="left", predicate="intersects")
    except Exception as e:
        print(f"Hazard load failed: {e}")
        joined = edges

    print("3. Applying penalties...")
    new_weights = {}
    for index, row in joined.iterrows():
        u, v, key = index
        base_time = row['travel_time']
        if 'hazard_type' in row and pd.notna(row.get('hazard_type')):
            penalty_time = base_time * 9999
        else:
            penalty_time = base_time
        new_weights[(u, v, key)] = penalty_time
    nx.set_edge_attributes(graph, new_weights, "penalized_time")
    yield
    graph = None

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
def optimize_route(req: RouteRequest):
    nodes_list = []
    
    orig_node = ox.distance.nearest_nodes(graph, req.origin[0], req.origin[1])
    nodes_list.append(orig_node)
    
    for stop in req.stops:
        node = ox.distance.nearest_nodes(graph, stop[0], stop[1])
        nodes_list.append(node)
        
    dest_node = ox.distance.nearest_nodes(graph, req.destination[0], req.destination[1])
    nodes_list.append(dest_node)
    
    num_stops = len(nodes_list)
    best_route_nodes = []
    
    if num_stops == 2:
        try:
            best_route_nodes = nx.shortest_path(graph, orig_node, dest_node, weight="penalized_time")
        except nx.NetworkXNoPath:
            best_route_nodes = []
    else:
        cost_matrix = np.zeros((num_stops, num_stops))
        for i in range(num_stops):
            for j in range(num_stops):
                if i == j:
                    cost_matrix[i][j] = 0
                else:
                    try:
                        cost_matrix[i][j] = nx.shortest_path_length(graph, source=nodes_list[i], target=nodes_list[j], weight="penalized_time")
                    except nx.NetworkXNoPath:
                        cost_matrix[i][j] = 9999999
                        
        m = Model()
        m.add_vehicle_type(num_available=1, capacity=100)
        
        locs = [m.add_location(x=0, y=0) for _ in range(num_stops)]
        m.add_depot(location=locs[0])
        for i in range(1, num_stops):
            m.add_client(location=locs[i], delivery=10)
        
        for i in range(num_stops):
            for j in range(num_stops):
                cost_val = int(round(cost_matrix[i][j]))
                m.add_edge(locs[i], locs[j], distance=cost_val, duration=cost_val)
                
        res = m.solve(stop=MaxRuntime(1), display=False)
        best_route = res.best.routes()[0]
        sequence = [0] + [a.idx for a in best_route] + [0]
        
        for i in range(len(sequence) - 1):
            start_idx, end_idx = sequence[i], sequence[i+1]
            try:
                path_segment = nx.shortest_path(graph, source=nodes_list[start_idx], target=nodes_list[end_idx], weight="penalized_time")
                if i < len(sequence) - 2:
                    best_route_nodes.extend(path_segment[:-1])
                else:
                    best_route_nodes.extend(path_segment)
            except nx.NetworkXNoPath:
                pass

    coordinates = []
    for node_id in best_route_nodes:
        lon = graph.nodes[node_id]['x']
        lat = graph.nodes[node_id]['y']
        coordinates.append([lon, lat])
        
    return {
        "type": "Feature",
        "properties": {"name": "Optimized Safe Route", "distance": len(coordinates)},
        "geometry": {
            "type": "LineString",
            "coordinates": coordinates
        }
    }

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
