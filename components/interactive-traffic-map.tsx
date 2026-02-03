"use client";

import { useEffect, useState, useMemo } from "react";
import { MapContainer, TileLayer, Marker, Popup, Circle } from "react-leaflet";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Slider } from "@/components/ui/slider";
import { Clock, AlertTriangle, Layers, Zap } from "lucide-react";
import "leaflet/dist/leaflet.css";

// Types for traffic data
interface TrafficDataPoint {
  voie: string;
  lat: number;
  lon: number;
  ifMoyen: number;
  vitesseMoyenne: number;
  vitesseLimit: number;
  tauxOccupation: number;
}

interface TimeSliceData {
  hour: number;
  points: TrafficDataPoint[];
}

// Generate realistic traffic data for different hours
const generateTimeSliceData = (): TimeSliceData[] => {
  const baseLocations = [
    { voie: "Avenue Malick Sy", lat: 14.6838, lon: -17.4492, vitesseLimit: 60 },
    { voie: "Corniche des Almadies", lat: 14.7525, lon: -17.5157, vitesseLimit: 80 },
    { voie: "VDN 2", lat: 14.7656, lon: -17.4241, vitesseLimit: 70 },
    { voie: "Route de Ngor", lat: 14.7479, lon: -17.5046, vitesseLimit: 50 },
    { voie: "Boulevard de l'Emergence", lat: 14.7458, lon: -17.4201, vitesseLimit: 60 },
    { voie: "Rue de la SIPRES", lat: 14.7296, lon: -17.4593, vitesseLimit: 40 },
    { voie: "Route de Fass Mbao", lat: 14.758, lon: -17.3197, vitesseLimit: 55 },
    { voie: "Avenue de la Renaissance", lat: 14.7422, lon: -17.4748, vitesseLimit: 65 },
  ];

  // Traffic patterns by hour (congestion peaks at 7-9h and 17-19h)
  const getCongestionFactor = (hour: number): number => {
    if (hour >= 7 && hour <= 9) return 0.3; // Morning peak
    if (hour >= 17 && hour <= 19) return 0.35; // Evening peak
    if (hour >= 10 && hour <= 16) return 0.6; // Mid-day
    if (hour >= 20 && hour <= 22) return 0.7; // Evening
    return 0.85; // Night
  };

  const hours: TimeSliceData[] = [];
  for (let h = 0; h < 24; h++) {
    const factor = getCongestionFactor(h);
    const points: TrafficDataPoint[] = baseLocations.map((loc) => {
      const baseSpeed = loc.vitesseLimit * factor;
      const speedVariation = Math.random() * 10 - 5;
      const vitesseMoyenne = Math.max(15, baseSpeed + speedVariation);
      const ifMoyen = Math.min(0.95, Math.max(0.1, vitesseMoyenne / loc.vitesseLimit));
      const tauxOccupation = Math.min(0.95, Math.max(0.1, 1 - ifMoyen * 0.8));

      return {
        ...loc,
        ifMoyen,
        vitesseMoyenne,
        vitesseLimit: loc.vitesseLimit,
        tauxOccupation,
      };
    });
    hours.push({ hour: h, points });
  }
  return hours;
};

const timeSlices = generateTimeSliceData();

// Color helpers for Night City theme
const getIFColor = (ifValue: number): string => {
  if (ifValue >= 0.7) return "#10b981"; // Émeraude - Fluide
  if (ifValue >= 0.4) return "#f59e0b"; // Ambre - Dense
  if (ifValue >= 0.2) return "#f97316"; // Orange - Congestionné
  return "#ef4444"; // Rouge - Bloqué
};

// Create custom marker icons (only call on client side)
const createCustomIcon = (color: string, isCritical: boolean = false): any => {
  if (typeof window === "undefined") {
    // This should never happen since we check mounted, but TypeScript needs this
    return undefined;
  }
  const L = require("leaflet") as typeof import("leaflet");
  return L.divIcon({
    className: "custom-marker",
    html: `
      <div style="
        width: ${isCritical ? "24px" : "20px"};
        height: ${isCritical ? "24px" : "20px"};
        background-color: ${color};
        border: 2px solid white;
        border-radius: 50%;
        box-shadow: 0 0 10px ${color}80, 0 0 20px ${color}40;
        ${isCritical ? "animation: pulse 1.5s infinite;" : ""}
      "></div>
    `,
    iconSize: [isCritical ? 24 : 20, isCritical ? 24 : 20],
    iconAnchor: [isCritical ? 12 : 10, isCritical ? 12 : 10],
  });
};

// Center of Dakar
const DAKAR_CENTER: [number, number] = [14.7167, -17.4677];

export function InteractiveTrafficMap() {
  const [selectedHour, setSelectedHour] = useState(8); // Start at morning peak
  const [mounted, setMounted] = useState(false);

  // Fix for Next.js SSR and Leaflet icon issue
  useEffect(() => {
    setMounted(true);
    // Fix for default marker icons in Next.js
    if (typeof window !== "undefined") {
      const L = require("leaflet");
      delete (L.Icon.Default.prototype as any)._getIconUrl;
      L.Icon.Default.mergeOptions({
        iconRetinaUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon-2x.png",
        iconUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon.png",
        shadowUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png",
      });
    }
  }, []);

  const currentData = useMemo(() => timeSlices[selectedHour], [selectedHour]);
  const criticalPoints = currentData.points.filter(
    (p) => p.vitesseMoyenne < p.vitesseLimit * 0.3
  );
  const fluidPoints = currentData.points.filter((p) => p.ifMoyen >= 0.7);
  const congestedPoints = currentData.points.filter((p) => p.ifMoyen < 0.4);

  // Calculate average IF for current time
  const avgIF =
    currentData.points.reduce((sum, p) => sum + p.ifMoyen, 0) / currentData.points.length;

  // Get worst road
  const worstRoad = [...currentData.points].sort((a, b) => a.ifMoyen - b.ifMoyen)[0];

  if (!mounted) {
    return (
      <Card className="bg-[#1e293b] border-gray-700">
        <CardContent className="p-6">
          <div className="aspect-video bg-[#0f172a] rounded-lg flex items-center justify-center">
            <p className="text-gray-400">Chargement de la carte...</p>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="bg-[#1e293b] border-gray-700">
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="text-white flex items-center gap-2">
              <Layers className="h-5 w-5 text-cyan-400" />
              Carte Interactive du Trafic - Dakar
            </CardTitle>
            <CardDescription className="text-gray-400">
              Visualisation géographique en temps réel avec marqueurs de trafic
            </CardDescription>
          </div>
          <Badge
            className={`${
              avgIF >= 0.7
                ? "bg-emerald-500"
                : avgIF >= 0.4
                  ? "bg-amber-500"
                  : "bg-red-500"
            } text-white`}
          >
            IF Moyen: {avgIF.toFixed(3)}
          </Badge>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Time Slider */}
        <div className="space-y-3 bg-[#0f172a] p-4 rounded-lg border border-gray-700">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Clock className="h-4 w-4 text-cyan-400" />
              <span className="text-sm font-medium text-white">Curseur Temporel</span>
            </div>
            <span className="text-2xl font-bold text-cyan-400">
              {selectedHour.toString().padStart(2, "0")}:00
            </span>
          </div>
          <Slider
            value={[selectedHour]}
            onValueChange={([value]) => setSelectedHour(value)}
            min={0}
            max={23}
            step={1}
            className="py-4"
          />
          <div className="flex justify-between text-xs text-gray-500">
            <span>00:00</span>
            <span className="text-cyan-400 font-medium">Heures de pointe</span>
            <span>12:00</span>
            <span className="text-amber-400 font-medium">Soirée</span>
            <span>23:00</span>
          </div>

          {/* Peak hours indicator */}
          {(selectedHour >= 7 && selectedHour <= 9) || (selectedHour >= 17 && selectedHour <= 19) ? (
            <div className="flex items-center gap-2 p-2 bg-red-500/20 border border-red-500/50 rounded text-red-400 text-sm animate-pulse">
              <AlertTriangle className="h-4 w-4" />
              <span className="font-medium">Heure de pointe - Congestion élevée attendue</span>
            </div>
          ) : (
            <div className="flex items-center gap-2 p-2 bg-emerald-500/20 border border-emerald-500/50 rounded text-emerald-400 text-sm">
              <Zap className="h-4 w-4" />
              <span className="font-medium">Trafic fluide - Conditions normales</span>
            </div>
          )}
        </div>

        {/* Stats Row */}
        <div className="grid grid-cols-3 gap-4">
          <div className="bg-[#0f172a] p-3 rounded-lg border border-gray-700 text-center">
            <p className="text-2xl font-bold text-emerald-400">{fluidPoints.length}</p>
            <p className="text-xs text-gray-400">Axes Fluides</p>
          </div>
          <div className="bg-[#0f172a] p-3 rounded-lg border border-gray-700 text-center">
            <p className="text-2xl font-bold text-orange-400">{congestedPoints.length}</p>
            <p className="text-xs text-gray-400">Axes Congestionnés</p>
          </div>
          <div className="bg-[#0f172a] p-3 rounded-lg border border-gray-700 text-center">
            <p className="text-2xl font-bold text-red-400">{criticalPoints.length}</p>
            <p className="text-xs text-gray-400">Alertes Critiques</p>
          </div>
        </div>

        {/* Interactive Map */}
        <div className="relative aspect-video rounded-lg border border-gray-700 overflow-hidden bg-[#0f172a]">
          <MapContainer
            center={DAKAR_CENTER}
            zoom={12}
            style={{ height: "100%", width: "100%", zIndex: 0 }}
            className="rounded-lg"
          >
            <TileLayer
              attribution=""
              url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            />
            {currentData.points.map((point, index) => {
              const color = getIFColor(point.ifMoyen);
              const isCritical = point.vitesseMoyenne < point.vitesseLimit * 0.3;
              const customIcon = createCustomIcon(color, isCritical);

              return (
                <div key={index}>
                  <Marker position={[point.lat, point.lon]} icon={customIcon}>
                    <Popup className="custom-popup">
                      <div className="p-2 space-y-2 min-w-[200px]">
                        <div className="flex items-center justify-between">
                          <h4 className="font-bold text-sm text-gray-900">{point.voie}</h4>
                          <Badge
                            className={
                              point.ifMoyen >= 0.7
                                ? "bg-emerald-500"
                                : point.ifMoyen >= 0.4
                                  ? "bg-amber-500"
                                  : point.ifMoyen >= 0.2
                                    ? "bg-orange-500"
                                    : "bg-red-500"
                            }
                          >
                            {point.ifMoyen >= 0.7
                              ? "Fluide"
                              : point.ifMoyen >= 0.4
                                ? "Dense"
                                : point.ifMoyen >= 0.2
                                  ? "Congestionné"
                                  : "Bloqué"}
                          </Badge>
                        </div>
                        <div className="grid grid-cols-2 gap-2 text-xs">
                          <div>
                            <p className="text-gray-500">IF Moyen</p>
                            <p className="font-semibold text-gray-900">{point.ifMoyen.toFixed(3)}</p>
                          </div>
                          <div>
                            <p className="text-gray-500">Vitesse Moy.</p>
                            <p className="font-semibold text-gray-900">
                              {point.vitesseMoyenne.toFixed(1)} km/h
                            </p>
                          </div>
                          <div>
                            <p className="text-gray-500">Vitesse Limite</p>
                            <p className="font-semibold text-gray-900">{point.vitesseLimit} km/h</p>
                          </div>
                          <div>
                            <p className="text-gray-500">Taux Occupation</p>
                            <p className="font-semibold text-gray-900">
                              {(point.tauxOccupation * 100).toFixed(0)}%
                            </p>
                          </div>
                        </div>
                        {isCritical && (
                          <div className="flex items-center gap-2 p-2 bg-red-100 rounded text-red-700 text-xs">
                            <AlertTriangle className="h-3 w-3" />
                            <span className="font-medium">Alerte Critique</span>
                          </div>
                        )}
                      </div>
                    </Popup>
                  </Marker>
                  {/* Add a circle to show traffic intensity */}
                  <Circle
                    center={[point.lat, point.lon]}
                    radius={200}
                    pathOptions={{
                      color: color,
                      fillColor: color,
                      fillOpacity: 0.1,
                      weight: 2,
                    }}
                  />
                </div>
              );
            })}
          </MapContainer>
        </div>

        {/* Legend */}
        <div className="flex items-center justify-center gap-6 text-sm bg-[#0f172a] p-3 rounded-lg border border-gray-700 flex-wrap">
          <div className="flex items-center gap-2">
            <div className="h-4 w-4 rounded-full bg-emerald-500 shadow-[0_0_10px_rgba(16,185,129,0.5)]" />
            <span className="text-gray-300">Fluide (≥0.7)</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="h-4 w-4 rounded-full bg-amber-500 shadow-[0_0_10px_rgba(245,158,11,0.5)]" />
            <span className="text-gray-300">Dense (0.4-0.7)</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="h-4 w-4 rounded-full bg-orange-500 shadow-[0_0_10px_rgba(249,115,22,0.5)]" />
            <span className="text-gray-300">Congestionné (0.2-0.4)</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="h-4 w-4 rounded-full bg-red-500 shadow-[0_0_10px_rgba(239,68,68,0.5)] animate-pulse" />
            <span className="text-gray-300">Bloqué ({'<'}0.2)</span>
          </div>
        </div>

        {/* Worst Road Alert */}
        {worstRoad && worstRoad.ifMoyen < 0.4 && (
          <div className="bg-red-500/20 border border-red-500/50 rounded-lg p-4 animate-pulse">
            <div className="flex items-center gap-2 text-red-400">
              <AlertTriangle className="h-5 w-5" />
              <span className="font-bold">Point Noir Identifié</span>
            </div>
            <div className="mt-2 flex items-center justify-between text-white">
              <span>{worstRoad.voie}</span>
              <span className="text-sm text-gray-300">
                Vitesse: {worstRoad.vitesseMoyenne.toFixed(1)} km/h (limite: {worstRoad.vitesseLimit})
              </span>
            </div>
          </div>
        )}
      </CardContent>

      <style jsx global>{`
        .custom-popup .leaflet-popup-content-wrapper {
          background: white;
          border-radius: 8px;
          box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1);
        }
        .custom-popup .leaflet-popup-tip {
          background: white;
        }
        /* Masquer tous les logos et attributions de la carte */
        .leaflet-control-attribution {
          display: none !important;
        }
        .leaflet-control-container .leaflet-control {
          display: none !important;
        }
        /* Réafficher uniquement les contrôles de zoom si nécessaire */
        .leaflet-control-zoom {
          display: block !important;
        }
        @keyframes pulse {
          0%, 100% {
            transform: scale(1);
            opacity: 1;
          }
          50% {
            transform: scale(1.2);
            opacity: 0.8;
          }
        }
      `}</style>
    </Card>
  );
}
