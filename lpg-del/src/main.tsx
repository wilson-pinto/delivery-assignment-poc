// src/main.tsx
import React from "react";
import { createRoot } from "react-dom/client";
import App from "./App";
import "./index.css"; // your tailwind css
import "leaflet/dist/leaflet.css"; // MUST import once globally

// Fix default marker icon paths for Vite
import L from "leaflet";
import markerIconUrl from "leaflet/dist/images/marker-icon.png";
import markerIcon2xUrl from "leaflet/dist/images/marker-icon-2x.png";
import markerShadowUrl from "leaflet/dist/images/marker-shadow.png";

L.Icon.Default.mergeOptions({
  iconUrl: markerIconUrl as string,
  iconRetinaUrl: markerIcon2xUrl as string,
  shadowUrl: markerShadowUrl as string,
});

createRoot(document.getElementById("root")!).render(<App />);
