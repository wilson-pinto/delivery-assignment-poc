// src/components/RoutesMap.tsx
import React, { useMemo, useState } from "react";
import {
  MapContainer,
  TileLayer,
  Marker,
  Polyline,
  Popup,
  useMapEvents,
} from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { AGENTS, DELIVERY_POINTS, DEPOT } from "../../data";
import { callSolver } from "../../api/solver";

// shadcn + lucide
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Loader2, MapPin, Truck } from "lucide-react";

type Consumer = {
  id: number;
  name: string;
  mobile: string;
  address: string;
  lat: number;
  lon: number;
};

type SolverStop = {
  id: string | number;
  lat: number;
  lon: number;
  demand: number;
};

type SolverRoute = {
  vehicle_index: number;
  vehicle_id: string;
  stops: SolverStop[];
};

type SolverResponse = {
  routes: SolverRoute[];
};

// colors for vehicles (cycle if more vehicles)
const VEHICLE_COLORS = ["#e11d48", "#f59e0b", "#06b6d4", "#10b981", "#8b5cf6"];

// Div icon generator for stops (small numbered bubble)
function makeStopIcon(label: string, color = "#2563eb") {
  return L.divIcon({
    className: "stop-div-icon",
    html: `<div style="
      display:flex;
      align-items:center;
      justify-content:center;
      width:28px;
      height:28px;
      border-radius:50%;
      background:${color};
      color:white;
      font-size:12px;
      font-weight:600;
      border:2px solid #ffffffaa;
      box-shadow: 0 1px 2px rgba(0,0,0,0.35);
    ">${label}</div>`,
    iconSize: [28, 28],
    iconAnchor: [14, 14],
  });
}

function makeCircleIcon(color: string, label?: string) {
  return L.divIcon({
    className: "custom-icon",
    html: `<div style="display:flex;align-items:center;justify-content:center;width:30px;height:30px;border-radius:50%;background:${color};color:#fff;font-size:12px;border:2px solid #fff;">${
      label || ""
    }</div>`,
    iconSize: [30, 30],
    iconAnchor: [15, 15],
  });
}

// Depot icon
const depotIcon = makeCircleIcon("#111827", "D");

function generateRandomMobile() {
  // 10-digit, starting with 9
  const suffix = Math.floor(100000000 + Math.random() * 900000000);
  return "9" + suffix.toString();
}

function createRandomConsumer(prev: Consumer[], lat: number, lon: number): Consumer {
  const nextId = prev.length > 0 ? prev[prev.length - 1].id + 1 : 1;
  return {
    id: nextId,
    name: `Consumer ${nextId}`,
    mobile: generateRandomMobile(),
    address: `Nearby location (${lat.toFixed(4)}, ${lon.toFixed(4)})`,
    lat,
    lon,
  };
}

export default function RoutesMap() {
  // Consumers / orders (seeded from DELIVERY_POINTS + user clicks)
  const [consumerList, setConsumerList] = useState<Consumer[]>(() =>
    DELIVERY_POINTS.map((p: any, idx: number) => ({
      id: p.id ?? idx + 1,
      name: `Consumer ${idx + 1}`,
      mobile: generateRandomMobile(),
      address: `Address near (${p.lat.toFixed(4)}, ${p.lon.toFixed(4)})`,
      lat: p.lat,
      lon: p.lon,
    }))
  );

  const [solverResponse, setSolverResponse] = useState<SolverResponse | null>(
    null
  );
  const [isPlanning, setIsPlanning] = useState(false);
  const [planError, setPlanError] = useState<string | null>(null);
  const [enableAddByClick, setEnableAddByClick] = useState(false);


 function MapClickHandler({ onMapClick }: { onMapClick: (lat: number, lon: number) => void }) {
  useMapEvents({
    click(e) {
      onMapClick(e.latlng.lat, e.latlng.lng);
    },
  });
  return null;
}

  // Handle click on map (conditional based on switch)
  const handleMapClick = (lat: number, lon: number) => {
    if (!enableAddByClick) return;
    setConsumerList((prev) => [...prev, createRandomConsumer(prev, lat, lon)]);

    console.log(consumerList);
    
  };

  // Plan routes using solver API — triggered by button
  const handlePlanRoutes = async () => {
    setPlanError(null);
    setIsPlanning(true);
    try {
      const locations = consumerList.map((c) => ({
        id: c.id.toString(),
        lat: c.lat,
        lon: c.lon,
        demand: 1, // default demand
      }));

      const depot = {
        id: "depot",
        lat: DEPOT.lat,
        lon: DEPOT.lon,
        demand: 0,
      };

      const res = await callSolver(depot, locations, AGENTS);
      setSolverResponse(res);
      console.log("Assign:", res.routes);
    } catch (err: any) {
      console.error(err);
      setSolverResponse(null);
      setPlanError(err?.message || "Failed to plan routes");
    } finally {
      setIsPlanning(false);
    }
  };

  // compute all coordinates to center the map
  const allCoords: [number, number][] = useMemo(() => {
    const coords: [number, number][] = [];
    solverResponse?.routes?.forEach((r: SolverRoute) => {
      r.stops.forEach((s: SolverStop) => coords.push([s.lat, s.lon]));
    });
    if (coords.length === 0) {
      // include depot as default
      coords.push([DEPOT.lat, DEPOT.lon]);
    }
    return coords;
  }, [solverResponse]);

  const center: [number, number] = useMemo(() => {
    if (allCoords.length === 0) return [DEPOT.lat, DEPOT.lon];
    const avgLat =
      allCoords.reduce((sum, c) => sum + c[0], 0) / allCoords.length;
    const avgLon =
      allCoords.reduce((sum, c) => sum + c[1], 0) / allCoords.length;
    return [avgLat, avgLon];
  }, [allCoords]);

  // Helper to match solver stop to consumer data (by approximate lat/lon)
  const findConsumerForStop = (stop: SolverStop): Consumer | undefined => {
    return consumerList.find(
      (c) =>
        Math.abs(c.lat - stop.lat) < 1e-5 && Math.abs(c.lon - stop.lon) < 1e-5
    );
  };

  return (
    <div className="flex flex-col gap-4 bg-slate-50 p-4">
      {/* Header / Controls */}
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-lg font-semibold tracking-tight">
            Delivery Planning
          </h1>
          <p className="text-xs text-muted-foreground">
            Add consumers by clicking on the map, then plan routes for agents.
          </p>
        </div>

        <div className="flex items-center gap-6">
          <div className="flex items-center gap-2">
            <Switch
              id="add-by-click"
              checked={enableAddByClick}
              onCheckedChange={(v) => setEnableAddByClick(v)}
            />
            <Label htmlFor="add-by-click" className="text-xs">
              Add consumers by clicking on map
            </Label>
          </div>
          <Button
            size="sm"
            onClick={handlePlanRoutes}
            disabled={isPlanning || consumerList.length === 0}
          >
            {isPlanning && (
              <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden />
            )}
            Plan routes
          </Button>
        </div>
      </div>

      {/* Error state */}
      {planError && (
        <Alert variant="destructive" className="py-2 text-xs">
          <AlertTitle className="text-xs">Route planning failed</AlertTitle>
          <AlertDescription>{planError}</AlertDescription>
        </Alert>
      )}

      {/* Row 1: Orders table (always visible) */}
      <Card className="flex-1 border-slate-200">
        <CardHeader className="py-3">
          <CardTitle className="flex items-center justify-between text-sm">
            <span>All Orders</span>
            <span className="text-xs font-normal text-muted-foreground">
              {consumerList.length} consumer
              {consumerList.length === 1 ? "" : "s"}
            </span>
          </CardTitle>
        </CardHeader>
        <CardContent className="pt-0">
          <ScrollArea className="h-[70vh] rounded-md border border-slate-100">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-[60px] text-xs">ID</TableHead>
                  <TableHead className="text-xs">Name</TableHead>
                  <TableHead className="text-xs">Mobile</TableHead>
                  <TableHead className="text-xs">Address</TableHead>
                  <TableHead className="text-xs text-right">
                    Lat / Lon
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {consumerList.map((c) => (
                  <TableRow key={c.id}>
                    <TableCell className="text-xs font-medium">
                      {c.id}
                    </TableCell>
                    <TableCell className="text-xs">
                      <div className="flex items-center gap-1">
                        <MapPin className="mr-1 h-3 w-3 text-slate-400" />
                        <span>{c.name}</span>
                      </div>
                    </TableCell>
                    <TableCell className="text-xs">{c.mobile}</TableCell>
                    <TableCell className="text-xs">{c.address}</TableCell>
                    <TableCell className="text-xs text-right text-slate-500">
                      {c.lat.toFixed(4)}, {c.lon.toFixed(4)}
                    </TableCell>
                  </TableRow>
                ))}
                {consumerList.length === 0 && (
                  <TableRow>
                    <TableCell
                      colSpan={5}
                      className="py-6 text-center text-xs text-muted-foreground"
                    >
                      No orders yet. Enable{" "}
                      <span className="font-medium">
                        “Add consumers by clicking on map”
                      </span>{" "}
                      and click on the map to create consumers.
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </ScrollArea>
        </CardContent>
      </Card>

      {/* Row 2: Only show when we have a solver response */}
      {solverResponse && (
        <div className="flex flex-col gap-4 lg:flex-row">
          {/* Column 1: Assigned delivery points with consumer data */}
          <Card className="w-full border-slate-200 lg:w-[30%]">
            <CardHeader className="py-3">
              <CardTitle className="flex items-center gap-2 text-sm">
                <Truck className="h-4 w-4" />
                <span>Assigned Delivery Points</span>
              </CardTitle>
            </CardHeader>
            <CardContent className="pt-0">
              <ScrollArea className="rounded-md border h-[60vh] border-slate-100">
                <div className="space-y-3 p-3">
                  {solverResponse.routes.map((route, idx) => (
                    <div
                      key={route.vehicle_id}
                      className="rounded-md border border-slate-100 bg-white p-3 text-xs"
                    >
                      <div className="mb-2 flex items-center gap-2">
                        <div
                          className="h-2 w-6 rounded-full"
                          style={{
                            backgroundColor:
                              VEHICLE_COLORS[idx % VEHICLE_COLORS.length],
                          }}
                        />
                        <span className="font-semibold">
                          {route.vehicle_id}
                        </span>
                        <span className="ml-auto text-[10px] text-muted-foreground">
                          {route.stops.length} stops
                        </span>
                      </div>

                      <div className="space-y-2">
                        {route.stops.map((s, i) => {
                          const isDepot = s.demand === 0;
                          const consumer = !isDepot
                            ? findConsumerForStop(s)
                            : undefined;

                          return (
                            <div
                              key={`${route.vehicle_id}-${s.id}-${i}`}
                              className="flex items-start gap-2 rounded border border-slate-100 bg-slate-50/60 p-2"
                            >
                              <Badge
                                variant="outline"
                                className="border-slate-200 px-1 text-[10px]"
                              >
                                {isDepot ? "Depot" : `Stop ${s.id}`}
                              </Badge>
                              <div className="flex-1">
                                {isDepot ? (
                                  <div className="font-medium">
                                    Depot - Mangalore Center
                                  </div>
                                ) : consumer ? (
                                  <>
                                    <div className="font-medium">
                                      {consumer.name}
                                    </div>
                                    <div className="text-[11px] text-slate-500">
                                      {consumer.address}
                                    </div>
                                    <div className="mt-1 text-[11px] text-slate-500">
                                      {consumer.mobile}
                                    </div>
                                  </>
                                ) : (
                                  <>
                                    <div className="font-medium">
                                      Unknown consumer
                                    </div>
                                    <div className="text-[11px] text-slate-500">
                                      No matching consumer found for this stop.
                                    </div>
                                  </>
                                )}

                                <div className="mt-1 text-[10px] text-slate-400">
                                  Lat: {s.lat.toFixed(5)}, Lon:{" "}
                                  {s.lon.toFixed(5)} | Demand: {s.demand}
                                </div>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  ))}

                  {solverResponse.routes.length === 0 && (
                    <div className="py-4 text-center text-xs text-muted-foreground">
                      No routes returned from solver.
                    </div>
                  )}
                </div>
              </ScrollArea>
            </CardContent>
          </Card>

          {/* Column 2: Map */}
          <Card className="w-full border-slate-200 lg:w-[70%]">
            <CardHeader className="py-3">
              <CardTitle className="text-sm">Map View</CardTitle>
            </CardHeader>
            <CardContent className="pt-0">
              <div className="w-full h-[60vh] overflow-hidden rounded-md border border-slate-100">
                <MapContainer
                  center={center as any}
                  zoom={13}
                  className="h-full w-full"
                  
                  // click-to-add-consumer
                >
                   <MapClickHandler onMapClick={(lat, lon) => handleMapClick(lat, lon)} />
                  <TileLayer
                    url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                    attribution="&copy; OpenStreetMap contributors"
                  />

                  {/* For each route, draw polyline and markers */}
                  {solverResponse.routes.map((route: SolverRoute, ridx) => {
                    const color =
                      VEHICLE_COLORS[ridx % VEHICLE_COLORS.length];
                    const latlngs = route.stops.map(
                      (s) => [s.lat, s.lon] as [number, number]
                    );

                    return (
                      <React.Fragment key={route.vehicle_id}>
                        <Polyline
                          positions={latlngs as any}
                          pathOptions={{ color, weight: 5, opacity: 0.85 }}
                        />
                        {route.stops.map((s, i) => {
                          const isDepot = s.demand === 0;
                          const icon = isDepot
                            ? depotIcon
                            : makeStopIcon(String(s.id), color);
                          const consumer = !isDepot
                            ? findConsumerForStop(s)
                            : undefined;

                          return (
                            <Marker
                              key={`${route.vehicle_id}-${s.id}-${i}`}
                              position={[s.lat, s.lon]}
                              icon={icon}
                            >
                              <Popup>
                                <div className="space-y-1 text-xs">
                                  <div className="font-semibold">
                                    {isDepot
                                      ? "Depot - Mangalore Center"
                                      : consumer?.name || `Stop ${s.id}`}
                                  </div>
                                  {consumer && (
                                    <>
                                      <div>{consumer.address}</div>
                                      <div className="text-slate-500">
                                        {consumer.mobile}
                                      </div>
                                    </>
                                  )}
                                  <div className="mt-1 text-[11px] text-slate-500">
                                    Lat: {s.lat.toFixed(6)} <br />
                                    Lon: {s.lon.toFixed(6)}
                                  </div>
                                  <div className="text-[11px] text-slate-500">
                                    Demand: {s.demand}
                                  </div>
                                  <div className="mt-1 text-[11px] text-slate-400">
                                    {route.vehicle_id}
                                  </div>
                                </div>
                              </Popup>
                            </Marker>
                          );
                        })}
                      </React.Fragment>
                    );
                  })}
                </MapContainer>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Planning skeleton if button clicked but response not yet in (optional subtle hint) */}
      {isPlanning && !solverResponse && (
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <Loader2 className="h-3 w-3 animate-spin" />
          Planning routes…
        </div>
      )}
    </div>
  );
}