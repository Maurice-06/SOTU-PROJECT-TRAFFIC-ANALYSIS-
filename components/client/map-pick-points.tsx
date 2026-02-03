"use client";

import { useState, useEffect } from "react";
import dynamic from "next/dynamic";
import { useMapEvents } from "react-leaflet";
import "leaflet/dist/leaflet.css";
import { Button } from "@/components/ui/button";
import { MapPin, RotateCcw } from "lucide-react";

const MapContainer = dynamic(
  () => import("react-leaflet").then((m) => m.MapContainer),
  { ssr: false }
);
const TileLayer = dynamic(
  () => import("react-leaflet").then((m) => m.TileLayer),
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
  delete (L!.Icon.Default.prototype as unknown as { _getIconUrl?: string })._getIconUrl;
  L!.Icon.Default.mergeOptions({
    iconRetinaUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon-2x.png",
    iconUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon.png",
    shadowUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png",
  });
}

const DAKAR_CENTER: [number, number] = [14.7167, -17.4677];

/** Doit être rendu à l'intérieur de MapContainer pour utiliser useMapEvents. */
function MapClickCapture({
  point1,
  point2,
  onPoint1,
  onPoint2,
}: {
  point1: [number, number] | null;
  point2: [number, number] | null;
  onPoint1: (lat: number, lon: number) => void;
  onPoint2: (lat: number, lon: number) => void;
}) {
  useMapEvents({
    click(e: { latlng: { lat: number; lng: number } }) {
      const { lat, lng } = e.latlng;
      if (!point1) onPoint1(lat, lng);
      else if (!point2) onPoint2(lat, lng);
    },
  });
  return null;
}

export interface MapPickPointsProps {
  onPointsSelected: (from: { lat: number; lon: number }, to: { lat: number; lon: number }) => void;
  className?: string;
}

export function MapPickPoints({ onPointsSelected, className }: MapPickPointsProps) {
  const [mounted, setMounted] = useState(false);
  const [point1, setPoint1] = useState<[number, number] | null>(null);
  const [point2, setPoint2] = useState<[number, number] | null>(null);

  useEffect(() => setMounted(true), []);

  const reset = () => {
    setPoint1(null);
    setPoint2(null);
  };

  const handleConfirm = () => {
    if (point1 && point2) {
      onPointsSelected(
        { lat: point1[0], lon: point1[1] },
        { lat: point2[0], lon: point2[1] }
      );
    }
  };

  if (!mounted) {
    return (
      <div className={`flex items-center justify-center rounded-lg border bg-muted/30 ${className ?? ""}`} style={{ minHeight: 320 }}>
        <span className="text-muted-foreground text-sm">Chargement de la carte...</span>
      </div>
    );
  }

  const CreateIcon = (color: string) => {
    if (!L) return undefined;
    return L.divIcon({
      className: "custom-marker",
      html: `<div style="width:28px;height:28px;background:${color};border:3px solid #fff;border-radius:50%;box-shadow:0 2px 8px rgba(0,0,0,0.3)"></div>`,
      iconSize: [28, 28],
      iconAnchor: [14, 14],
    });
  };

  return (
    <div className={className}>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2 rounded-lg border bg-muted/30 p-3">
        <p className="text-sm text-muted-foreground">
          {!point1 && "Cliquez sur la carte pour définir le point de départ."}
          {point1 && !point2 && "Cliquez pour définir le point d'arrivée."}
          {point1 && point2 && "Départ et arrivée définis. Cliquez « Calculer » pour l'itinéraire (hors réseau SOTU)."}
        </p>
        <div className="flex gap-2">
          {(point1 || point2) && (
            <Button type="button" variant="outline" size="sm" onClick={reset}>
              <RotateCcw className="mr-1 h-3 w-3" />
              Recommencer
            </Button>
          )}
          {point1 && point2 && (
            <Button type="button" size="sm" onClick={handleConfirm}>
              <MapPin className="mr-1 h-3 w-3" />
              Calculer l&apos;itinéraire (carte)
            </Button>
          )}
        </div>
      </div>
      <div className="overflow-hidden rounded-lg border" style={{ minHeight: 320 }}>
        <MapContainer
          center={DAKAR_CENTER}
          zoom={12}
          style={{ height: "100%", minHeight: 320 }}
          scrollWheelZoom
        >
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />
          <MapClickCapture
            point1={point1}
            point2={point2}
            onPoint1={(lat, lon) => setPoint1([lat, lon])}
            onPoint2={(lat, lon) => setPoint2([lat, lon])}
          />
          {point1 && CreateIcon("#3b82f6") && (
            <Marker position={point1} icon={CreateIcon("#3b82f6")!}>
              <Popup>Départ</Popup>
            </Marker>
          )}
          {point2 && CreateIcon("#ef4444") && (
            <Marker position={point2} icon={CreateIcon("#ef4444")!}>
              <Popup>Arrivée</Popup>
            </Marker>
          )}
        </MapContainer>
      </div>
      <style jsx global>{`
        .custom-marker { background: transparent !important; border: none !important; }
      `}</style>
    </div>
  );
}
