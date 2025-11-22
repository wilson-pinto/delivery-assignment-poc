# solver-service/main.py
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import List, Dict, Any
import httpx
import os
import math
from ortools.constraint_solver import routing_enums_pb2, pywrapcp

OSRM_URL = os.getenv("OSRM_URL", "http://localhost:5000")  # or docker service name in compose

app = FastAPI(title="VRP Solver API")

# Configure CORS. Use ALLOWED_ORIGINS env var (comma-separated) or '*' to allow all origins.
_allowed_origins = os.getenv("ALLOWED_ORIGINS", "*")
if _allowed_origins.strip() == "*":
    _origins = ["*"]
else:
    _origins = [o.strip() for o in _allowed_origins.split(",") if o.strip()]

app.add_middleware(
    CORSMiddleware,
    allow_origins=_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# --------------------------
# Input data models
# --------------------------
class Location(BaseModel):
    id: str
    lat: float
    lon: float
    demand: int = 1

class Agent(BaseModel):
    id: str
    capacity: int

class SolveRequest(BaseModel):
    depot: Location
    locations: List[Location]  # excluding depot
    agents: List[Agent]
    metric: str = "duration"  # 'duration' or 'distance'

# --------------------------
# Utilities
# --------------------------
def coords_to_osrm_list(points: List[Location]):
    # OSRM expects lon,lat pairs separated by ;
    return ";".join(f"{p.lon},{p.lat}" for p in points)

async def build_matrix_osrm(all_points: List[Location], metric="duration"):
    """
    Query OSRM /table to get NxN matrix for 'duration' or 'distance'.
    Returns matrix (seconds if duration) and list of indices mapping.
    """
    coords = coords_to_osrm_list(all_points)
    url = f"{OSRM_URL}/table/v1/driving/{coords}?annotations=duration,distance"
    async with httpx.AsyncClient(timeout=30.0) as client:
        resp = await client.get(url)
        if resp.status_code != 200:
            raise HTTPException(status_code=500, detail=f"OSRM table failed: {resp.text}")
        data = resp.json()
    key = "durations" if metric == "duration" else "distances"
    if key not in data:
        raise HTTPException(status_code=500, detail=f"OSRM table missing {key}")
    matrix = data[key]
    # OSRM may return null for unreachable pairs; replace with large number
    n = len(all_points)
    large = 10**9
    mat = [[(matrix[i][j] if matrix[i][j] is not None else large) for j in range(n)] for i in range(n)]
    return mat

# --------------------------
# OR-Tools VRP builder & solver
# --------------------------
def solve_cvrp(distance_matrix, demands, vehicle_capacities, depot_index=0, time_limit_seconds=30):
    """
    distance_matrix: 2D list NxN (numeric)
    demands: list of length N (depot demand usually 0)
    vehicle_capacities: list of capacities per vehicle
    depot_index: index of depot in matrix
    Returns: list of routes per vehicle as list of node indices (excluding depot at end)
    """
    from ortools.constraint_solver import routing_enums_pb2, pywrapcp

    manager = pywrapcp.RoutingIndexManager(len(distance_matrix), len(vehicle_capacities), depot_index)
    routing = pywrapcp.RoutingModel(manager)

    def distance_callback(from_index, to_index):
        from_node = manager.IndexToNode(from_index)
        to_node = manager.IndexToNode(to_index)
        # Ensure we return an int (OR-Tools requires integer transit costs)
        return int(distance_matrix[from_node][to_node])

    transit_callback_index = routing.RegisterTransitCallback(distance_callback)
    routing.SetArcCostEvaluatorOfAllVehicles(transit_callback_index)

    # Add capacity constraint
    def demand_callback(from_index):
        from_node = manager.IndexToNode(from_index)
        return int(demands[from_node])

    demand_callback_index = routing.RegisterUnaryTransitCallback(demand_callback)
    routing.AddDimensionWithVehicleCapacity(
        demand_callback_index,
        0,  # null capacity slack
        vehicle_capacities,  # vehicle maximum capacities
        True,  # start cumul to zero
        "Capacity",
    )

    # --- SAFE penalty computation ---
    # exclude sentinel large values used for unreachable (e.g. 1e9) when computing penalty
    sentinel = 10**9
    finite_values = [v for row in distance_matrix for v in row if isinstance(v, (int, float)) and v < sentinel]
    if finite_values:
        base = int(max(finite_values))
    else:
        base = 1
    penalty = max(1, base) * 1000  # make penalty a plain int

    # Allow dropping nodes, penalize heavily
    for node in range(len(distance_matrix)):
        if node == depot_index:
            continue
        routing_index = manager.NodeToIndex(node)
        # cast explicitly to int to avoid binding issues
        routing.AddDisjunction([int(routing_index)], int(penalty))

    # Search parameters
    search_parameters = pywrapcp.DefaultRoutingSearchParameters()
    search_parameters.first_solution_strategy = (routing_enums_pb2.FirstSolutionStrategy.PATH_CHEAPEST_ARC)
    search_parameters.local_search_metaheuristic = routing_enums_pb2.LocalSearchMetaheuristic.GUIDED_LOCAL_SEARCH
    search_parameters.time_limit.seconds = time_limit_seconds
    search_parameters.log_search = False

    solution = routing.SolveWithParameters(search_parameters)
    if solution is None:
        return None

    # extract routes
    routes = []
    for v in range(len(vehicle_capacities)):
        index = routing.Start(v)
        route = []
        while not routing.IsEnd(index):
            node_index = manager.IndexToNode(index)
            if node_index != depot_index:
                route.append(node_index)
            index = solution.Value(routing.NextVar(index))
        routes.append(route)
    return routes

# --------------------------
# API route
# --------------------------
@app.post("/solve")
async def solve_vrp(req: SolveRequest):
    # Build `all_points` list with depot first
    all_points = [req.depot] + req.locations
    # Build matrix from OSRM
    matrix = await build_matrix_osrm(all_points, metric=req.metric)
    # demands: depot has 0
    demands = [0] + [loc.demand for loc in req.locations]
    vehicle_caps = [a.capacity for a in req.agents]
    # Solve
    routes = solve_cvrp(matrix, demands, vehicle_caps, depot_index=0, time_limit_seconds=30)
    if routes is None:
        raise HTTPException(status_code=500, detail="No solution found")
    # Build readable response: for each vehicle, list stops with original data
    response_routes = []
    for vidx, route in enumerate(routes):
        stops = []
        for idx in route:
            # idx is index in all_points (depot=0)
            p = all_points[idx]
            stops.append({"id": p.id, "lat": p.lat, "lon": p.lon, "demand": p.demand})
        response_routes.append({
            "vehicle_index": vidx,
            "vehicle_id": req.agents[vidx].id if vidx < len(req.agents) else f"vehicle_{vidx}",
            "stops": stops
        })
    return {"routes": response_routes}
