"use client";

import { useEffect, useState } from "react";
import dynamic from "next/dynamic";
import "leaflet/dist/leaflet.css";
import type { ComputedRoute } from "@/lib/client/types";

const MapContainer = dynamic(
  () => import("react-leaflet").then((m) => m.MapContainer),
  { ssr: false }
);
const TileLayer = dynamic(
  () => import("react-leaflet").then((m) => m.TileLayer),
  { ssr: false }
);
const Polyline = dynamic(
  () => import("react-leaflet").then((m) => m.Polyline),
  { ssr: false }
);
const Marker = dynamic(
  () => import("react-leaflet").then((m) => m.Marker),
  { ssr: false }
);
const Popup = dynamic(
  () => import("react-leaflet").then((m) => m.Popup),
  { ssr: false }
);

let L: typeof import("leaflet") | null = null;
if (typeof window !== "undefined") {
  L = require("leaflet") as typeof import("leaflet");
  delete (L.Icon.Default.prototype as unknown as { _getIconUrl?: string })._getIconUrl;
  L.Icon.Default.mergeOptions({
    iconRetinaUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon-2x.png",
    iconUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon.png",
    shadowUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png",
  });
}

const DAKAR_CENTER: [number, number] = [14.7167, -17.4677];

const colorMap: Record<string, string> = {
  green: "#22c55e",
  orange: "#f97316",
  red: "#ef4444",
};

/** Segment de route avec couleur (trafic ou gris). */
export interface ExternalRouteSegment {
  positions: [number, number][];
  color: string;
}

/** Route externe (ex. OSRM). Optionnellement segments colorés selon trafic SOTU. */
export interface ExternalRouteInfo {
  path: [number, number][];
  distance_km?: number;
  duration_minutes?: number;
  label: string;
  /** Si fourni, chaque segment est dessiné avec sa couleur (trafic ou gris). */
  segments?: ExternalRouteSegment[] | null;
}

interface ItineraryMapProps {
  routes: ComputedRoute[];
  selectedRouteIndex: number;
  /** Optionnel : itinéraire hors réseau SOTU (carte) à afficher en gris */
  externalRoute?: ExternalRouteInfo | null;
  className?: string;
}

export function ItineraryMap({
  routes,
  selectedRouteIndex,
  externalRoute = null,
  className,
}: ItineraryMapProps) {
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  if (!mounted) {
    return (
      <div className={`flex items-center justify-center rounded-lg border bg-muted/30 ${className ?? ""}`}>
        <div className="text-muted-foreground text-sm">Chargement de la carte...</div>
      </div>
    );
  }

  const route = routes[selectedRouteIndex];
  const pathToShow = externalRoute?.path ?? route?.path;
  if (!pathToShow?.length) {
    return (
      <div className={`flex items-center justify-center rounded-lg border bg-muted/30 ${className ?? ""}`}>
        <div className="text-muted-foreground text-sm">
          {externalRoute ? "Itinéraire chargé" : "Sélectionnez un itinéraire"}
        </div>
      </div>
    );
  }

  const bounds: [number, number][] = pathToShow.length
    ? pathToShow
    : [[DAKAR_CENTER[0], DAKAR_CENTER[1]]];
  const center: [number, number] =
    bounds.length >= 2
      ? [
          (bounds[0][0] + bounds[bounds.length - 1][0]) / 2,
          (bounds[0][1] + bounds[bounds.length - 1][1]) / 2,
        ]
      : DAKAR_CENTER;

  const segmentPolylines: { positions: [number, number][]; color: string }[] = [];
  if (externalRoute) {
    if (externalRoute.segments && externalRoute.segments.length > 0) {
      segmentPolylines.push(...externalRoute.segments);
    } else {
      for (let i = 0; i < externalRoute.path.length - 1; i++) {
        segmentPolylines.push({
          positions: [externalRoute.path[i], externalRoute.path[i + 1]],
          color: "#64748b",
        });
      }
    }
  } else if (route) {
    for (let i = 0; i < route.path.length - 1; i++) {
      const a = route.path[i];
      const b = route.path[i + 1];
      const seg = route.segments[i];
      const color = seg ? (colorMap[seg.traffic_color] ?? seg.traffic_color) : "#6b7280";
      segmentPolylines.push({ positions: [a, b], color });
    }
  }

  const startPoint = pathToShow[0];
  const endPoint = pathToShow[pathToShow.length - 1];

  const createIcon = (color: string) => {
    if (!L) return undefined;
    return L.divIcon({
      className: "custom-marker",
      html: `<div style="width:24px;height:24px;background:${color};border:2px solid #fff;border-radius:50%;box-shadow:0 2px 6px rgba(0,0,0,0.3)"></div>`,
      iconSize: [24, 24],
      iconAnchor: [12, 12],
    });
  };

  return (
    <div className={`overflow-hidden rounded-lg border ${className ?? ""}`}>
      <MapContainer
        center={center}
        zoom={13}
        style={{ height: "100%", minHeight: 320 }}
        className="rounded-lg"
        scrollWheelZoom
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        {segmentPolylines.map((sp, i) => (
          <Polyline
            key={i}
            positions={sp.positions}
            pathOptions={{ color: sp.color, weight: 6, opacity: 0.85 }}
          />
        ))}
        {startPoint && createIcon("#3b82f6") && (
          <Marker position={startPoint} icon={createIcon("#3b82f6")!}>
            <Popup>Départ</Popup>
          </Marker>
        )}
        {endPoint && createIcon("#ef4444") && (
          <Marker position={endPoint} icon={createIcon("#ef4444")!}>
            <Popup>Arrivée</Popup>
          </Marker>
        )}
      </MapContainer>
      {externalRoute && (
        <div className="mt-2 flex flex-wrap items-center justify-center gap-3 rounded border bg-muted/40 px-3 py-2 text-sm text-muted-foreground">
          <span className="font-medium">{externalRoute.label}</span>
          {externalRoute.distance_km != null && (
            <span>{externalRoute.distance_km} km</span>
          )}
          {externalRoute.duration_minutes != null && (
            <span>~{externalRoute.duration_minutes} min</span>
          )}
          {externalRoute.segments && externalRoute.segments.length > 0 ? (
            <>
              <span className="rounded bg-emerald-500/20 px-2 py-0.5 text-xs text-emerald-700 dark:text-emerald-400">Vert = fluide (SOTU)</span>
              <span className="rounded bg-orange-500/20 px-2 py-0.5 text-xs text-orange-700 dark:text-orange-400">Orange = dense</span>
              <span className="rounded bg-red-500/20 px-2 py-0.5 text-xs text-red-700 dark:text-red-400">Rouge = congestionné</span>
              <span className="rounded bg-muted px-2 py-0.5 text-xs">Gris = hors réseau</span>
            </>
          ) : (
            <span className="rounded bg-muted px-2 py-0.5 text-xs">Pas de données trafic</span>
          )}
        </div>
      )}
      <style jsx global>{`
        .custom-marker { background: transparent !important; border: none !important; }
      `}</style>
    </div>
  );
}
