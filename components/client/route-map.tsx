"use client";

import { useEffect, useState } from "react";
import dynamic from "next/dynamic";
import { Card } from "@/components/ui/card";
import { MapPin, Navigation, Clock, AlertCircle } from "lucide-react";
import "leaflet/dist/leaflet.css";

// Import dynamique de react-leaflet pour éviter les problèmes SSR
const MapContainer = dynamic(
  () => import("react-leaflet").then((mod) => mod.MapContainer),
  { ssr: false }
);
const TileLayer = dynamic(
  () => import("react-leaflet").then((mod) => mod.TileLayer),
  { ssr: false }
);
const Marker = dynamic(
  () => import("react-leaflet").then((mod) => mod.Marker),
  { ssr: false }
);
const Popup = dynamic(
  () => import("react-leaflet").then((mod) => mod.Popup),
  { ssr: false }
);
const Polyline = dynamic(
  () => import("react-leaflet").then((mod) => mod.Polyline),
  { ssr: false }
);
// useMap est un hook, on l'importera conditionnellement dans le composant

// Fix pour les icônes Leaflet dans Next.js
let L: typeof import("leaflet") | null = null;
if (typeof window !== "undefined") {
  L = require("leaflet") as typeof import("leaflet");
  delete (L.Icon.Default.prototype as any)._getIconUrl;
  L.Icon.Default.mergeOptions({
    iconRetinaUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon-2x.png",
    iconUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon.png",
    shadowUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png",
  });
}

// Note: L'ajustement automatique de la vue sera géré par le centre et zoom du MapContainer

interface RouteMapProps {
  route: {
    id: string;
    from_coords: { lat: number; lon: number };
    to_coords: { lat: number; lon: number };
    from: string;
    to: string;
    duration_minutes: number;
    distance_km: number;
    traffic_status: string;
    traffic_color: string;
    path?: [number, number][]; // Chemin réel de l'itinéraire depuis OSRM
  };
}

export function RouteMap({ route }: RouteMapProps) {
  const [mounted, setMounted] = useState(false);
  const [routePath, setRoutePath] = useState<[number, number][]>([]);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    // Utiliser le chemin réel de l'itinéraire si disponible (depuis OSRM)
    if (route.path && Array.isArray(route.path) && route.path.length > 0) {
      // Le chemin vient déjà au format [lat, lon] depuis l'API
      setRoutePath(route.path as [number, number][]);
    } else {
      // Fallback: générer un chemin approximatif si pas de chemin fourni
      const from = [route.from_coords.lat, route.from_coords.lon];
      const to = [route.to_coords.lat, route.to_coords.lon];
      
      // Créer des points intermédiaires pour simuler un itinéraire
      const numPoints = 20;
      const path: [number, number][] = [];
      
      for (let i = 0; i <= numPoints; i++) {
        const t = i / numPoints;
        // Interpolation linéaire avec une légère courbe
        const lat = from[0] + (to[0] - from[0]) * t + Math.sin(t * Math.PI) * 0.01;
        const lon = from[1] + (to[1] - from[1]) * t + Math.sin(t * Math.PI) * 0.01;
        path.push([lat, lon]);
      }
      
      setRoutePath(path);
    }
  }, [route]);

  if (!mounted) {
    return (
      <div className="w-full h-full bg-gray-100 dark:bg-gray-800 rounded-lg flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600 dark:text-gray-400">Chargement de la carte...</p>
        </div>
      </div>
    );
  }

  // Calcul du centre pour la carte (déjà fait dans MapContainer)

  const getColorFromStatus = (status: string): string => {
    const colors: Record<string, string> = {
      fluide: "#10b981", // green
      dense: "#f59e0b", // yellow
      congested: "#f97316", // orange
      blocked: "#ef4444", // red
    };
    return colors[status] || "#6b7280";
  };

  const routeColor = getColorFromStatus(route.traffic_status);

  // Créer des icônes personnalisées
  const createIcon = (color: string, isDestination: boolean = false) => {
    if (!L) return undefined;
    return L.divIcon({
      className: "custom-route-marker",
      html: `
        <div style="
          width: ${isDestination ? "32px" : "28px"};
          height: ${isDestination ? "32px" : "28px"};
          background-color: ${color};
          border: 3px solid white;
          border-radius: 50%;
          box-shadow: 0 2px 8px rgba(0,0,0,0.3);
          display: flex;
          align-items: center;
          justify-content: center;
        ">
          ${isDestination ? "📍" : "📍"}
        </div>
      `,
      iconSize: [isDestination ? 32 : 28, isDestination ? 32 : 28],
      iconAnchor: [isDestination ? 16 : 14, isDestination ? 32 : 28],
    });
  };

  if (!mounted) {
    return (
      <div className="w-full h-full bg-gray-100 dark:bg-gray-800 rounded-lg flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600 dark:text-gray-400">Chargement de la carte...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full h-full rounded-lg overflow-hidden border border-gray-200 dark:border-gray-700">
      {mounted && (
        <MapContainer
          center={[
            (route.from_coords.lat + route.to_coords.lat) / 2,
            (route.from_coords.lon + route.to_coords.lon) / 2,
          ]}
          zoom={13}
          style={{ height: "100%", width: "100%", zIndex: 0 }}
          className="rounded-lg"
          scrollWheelZoom={true}
        >
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />
        
        {/* Tracer l'itinéraire */}
        {routePath.length > 0 && (
          <Polyline
            positions={routePath}
            pathOptions={{
              color: routeColor,
              weight: 6,
              opacity: 0.8,
            }}
          />
        )}
        
        {/* Marqueur de départ */}
        {createIcon("#3b82f6", false) && (
          <Marker
            position={[route.from_coords.lat, route.from_coords.lon]}
            icon={createIcon("#3b82f6", false)!}
          >
            <Popup>
              <div className="p-2">
                <div className="font-semibold text-sm text-gray-900">Départ</div>
                <div className="text-xs text-gray-600">{route.from}</div>
              </div>
            </Popup>
          </Marker>
        )}
        
        {/* Marqueur d'arrivée */}
        {createIcon("#ef4444", true) && (
          <Marker
            position={[route.to_coords.lat, route.to_coords.lon]}
            icon={createIcon("#ef4444", true)!}
          >
            <Popup>
              <div className="p-2">
                <div className="font-semibold text-sm text-gray-900">Arrivée</div>
                <div className="text-xs text-gray-600">{route.to}</div>
              </div>
            </Popup>
          </Marker>
        )}
        </MapContainer>
      )}
      
      <style jsx global>{`
        .leaflet-control-attribution {
          display: none !important;
        }
        .custom-route-marker {
          background: transparent !important;
          border: none !important;
        }
      `}</style>
    </div>
  );
}
