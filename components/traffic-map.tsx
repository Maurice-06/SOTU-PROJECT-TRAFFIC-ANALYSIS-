"use client"

import { useEffect, useMemo, useRef, useState } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Slider } from "@/components/ui/slider"
import { Clock, MapPin, AlertTriangle, Layers, Zap } from "lucide-react"
import "leaflet/dist/leaflet.css"

// Types for traffic data
interface TrafficDataPoint {
  voie: string
  lat: number
  lon: number
  ifMoyen: number
  vitesseMoyenne: number
  vitesseLimit: number
  tauxOccupation: number
}

interface TimeSliceData {
  hour: number
  points: TrafficDataPoint[]
}

// Generate realistic traffic data for different hours
// Using a seeded random function for deterministic results
function seededRandom(seed: number): () => number {
  let value = seed
  return () => {
    value = (value * 9301 + 49297) % 233280
    return value / 233280
  }
}

const generateTimeSliceData = (seed: number = 12345): TimeSliceData[] => {
  const baseLocations = [
    { voie: "Avenue Malick Sy", lat: 14.6838, lon: -17.4492, vitesseLimit: 60 },
    { voie: "Corniche des Almadies", lat: 14.7525, lon: -17.5157, vitesseLimit: 80 },
    { voie: "VDN 2", lat: 14.7656, lon: -17.4241, vitesseLimit: 70 },
    { voie: "Route de Ngor", lat: 14.7479, lon: -17.5046, vitesseLimit: 50 },
    { voie: "Boulevard de l'Emergence", lat: 14.7458, lon: -17.4201, vitesseLimit: 60 },
    { voie: "Rue de la SIPRES", lat: 14.7296, lon: -17.4593, vitesseLimit: 40 },
    { voie: "Route de Fass Mbao", lat: 14.758, lon: -17.3197, vitesseLimit: 55 },
    { voie: "Avenue de la Renaissance", lat: 14.7422, lon: -17.4748, vitesseLimit: 65 },
  ]

  // Traffic patterns by hour (congestion peaks at 7-9h and 17-19h)
  const getCongestionFactor = (hour: number): number => {
    if (hour >= 7 && hour <= 9) return 0.3 // Morning peak
    if (hour >= 17 && hour <= 19) return 0.35 // Evening peak
    if (hour >= 10 && hour <= 16) return 0.6 // Mid-day
    if (hour >= 20 && hour <= 22) return 0.7 // Evening
    return 0.85 // Night
  }

  const random = seededRandom(seed)
  const hours: TimeSliceData[] = []
  for (let h = 0; h < 24; h++) {
    const factor = getCongestionFactor(h)
    const points: TrafficDataPoint[] = baseLocations.map((loc) => {
      const baseSpeed = loc.vitesseLimit * factor
      const speedVariation = random() * 10 - 5
      const vitesseMoyenne = Math.max(15, baseSpeed + speedVariation)
      const ifMoyen = Math.min(0.95, Math.max(0.1, vitesseMoyenne / loc.vitesseLimit))
      const tauxOccupation = Math.min(0.95, Math.max(0.1, 1 - ifMoyen * 0.8))

      return {
        ...loc,
        ifMoyen,
        vitesseMoyenne,
        vitesseLimit: loc.vitesseLimit,
        tauxOccupation,
      }
    })
    hours.push({ hour: h, points })
  }
  return hours
}

// Pre-generate static data to ensure consistency between SSR and client
const STATIC_TIME_SLICES = generateTimeSliceData(12345)

// Color helpers for Night City theme
const getIFColor = (ifValue: number): string => {
  if (ifValue >= 0.7) return "#10b981" // Émeraude - Fluide
  if (ifValue >= 0.4) return "#f59e0b" // Ambre - Dense
  if (ifValue >= 0.2) return "#f97316" // Orange - Congestionné
  return "#ef4444" // Rouge - Bloqué
}

const getMarkerSize = (ifValue: number): number => {
  return Math.max(12, (1 - ifValue) * 30 + 12)
}

interface TrafficMapProps {
  /** Si fourni, n'afficher que les voies dans cette liste (filtre dashboard) */
  voieFilter?: string[] | null
}

export function TrafficMap({ voieFilter = null }: TrafficMapProps) {
  const [selectedHour, setSelectedHour] = useState(8) // Start at morning peak
  const [hoveredPoint, setHoveredPoint] = useState<TrafficDataPoint | null>(null)
  const mapRef = useRef<HTMLDivElement>(null)

  // Use pre-generated static data to ensure consistency between SSR and client
  const currentData = STATIC_TIME_SLICES[selectedHour]

  // Appliquer le filtre de voies si actif
  const points = useMemo(() => {
    const pts = currentData.points
    if (voieFilter && voieFilter.length > 0) {
      return pts.filter((p) => voieFilter.includes(p.voie))
    }
    return pts
  }, [currentData.points, voieFilter])

  const criticalPoints = useMemo(
    () => points.filter((p) => p.vitesseMoyenne < p.vitesseLimit * 0.3),
    [points]
  )
  const fluidPoints = useMemo(
    () => points.filter((p) => p.ifMoyen >= 0.7),
    [points]
  )
  const congestedPoints = useMemo(
    () => points.filter((p) => p.ifMoyen < 0.4),
    [points]
  )

  const avgIF = useMemo(() => {
    if (points.length === 0) return 0
    const sum = points.reduce((acc, p) => acc + p.ifMoyen, 0)
    return sum / points.length
  }, [points])

  const worstRoad = useMemo(
    () => (points.length > 0 ? [...points].sort((a, b) => a.ifMoyen - b.ifMoyen)[0] : null),
    [points]
  )

  return (
    <Card className="bg-[#1e293b] border-gray-700">
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="text-white flex items-center gap-2">
              <Layers className="h-5 w-5 text-cyan-400" />
              Heatmap "Intelligente" du Trafic
            </CardTitle>
            <CardDescription className="text-gray-400">
              Visualisation géographique avec curseur temporel - Dakar
            </CardDescription>
          </div>
          <Badge
            suppressHydrationWarning
            className={`${avgIF >= 0.7
              ? "bg-emerald-500"
              : avgIF >= 0.4
                ? "bg-amber-500"
                : "bg-red-500"
              } text-white`}
          >
            IF Moyen: <span suppressHydrationWarning>{avgIF.toFixed(3)}</span>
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

        {/* Map Visualization */}
        <div
          ref={mapRef}
          className="relative aspect-video rounded-lg border bg-[#0f172a] overflow-hidden"
          style={{
            backgroundImage: `
              radial-gradient(circle at 20% 30%, rgba(59, 130, 246, 0.1) 0%, transparent 40%),
              radial-gradient(circle at 80% 70%, rgba(239, 68, 68, 0.1) 0%, transparent 40%),
              linear-gradient(to right, rgba(100, 116, 139, 0.1) 1px, transparent 1px),
              linear-gradient(to bottom, rgba(100, 116, 139, 0.1) 1px, transparent 1px)
            `,
            backgroundSize: "100% 100%, 100% 100%, 40px 40px, 40px 40px",
          }}
        >
          {/* Simulated map points */}
          <div className="absolute inset-0 p-6 overflow-auto">
            <div className="grid gap-3 grid-cols-2 md:grid-cols-4 h-full content-start">
              {points.length === 0 ? (
                <div className="col-span-full text-center py-8 text-gray-400 text-sm">
                  Aucune voie ne correspond au filtre actif. Réinitialisez le filtre dans l&apos;onglet Filtres.
                </div>
              ) : (
              points.map((point, index) => (
                <div
                  key={index}
                  className={`
                    relative p-3 rounded-lg border transition-all cursor-pointer hover:scale-105
                    ${hoveredPoint?.voie === point.voie
                      ? "bg-[#334155] border-cyan-400"
                      : "bg-[#1e293b] border-gray-700"
                    }
                  `}
                  onMouseEnter={() => setHoveredPoint(point)}
                  onMouseLeave={() => setHoveredPoint(null)}
                  style={{
                    borderLeftWidth: "4px",
                    borderLeftColor: getIFColor(point.ifMoyen),
                    animation:
                      point.vitesseMoyenne < point.vitesseLimit * 0.3
                        ? "pulse-border 1.5s infinite"
                        : "none",
                  }}
                >
                  <div className="flex items-start gap-2">
                    <div
                      className="w-3 h-3 rounded-full mt-1"
                      style={{ backgroundColor: getIFColor(point.ifMoyen) }}
                    />
                    <div className="flex-1 min-w-0">
                      <p className="font-medium text-sm text-white truncate">{point.voie}</p>
                      <p className="text-xs text-gray-400">
                        {point.lat.toFixed(4)}, {point.lon.toFixed(4)}
                      </p>
                    </div>
                  </div>
                  <div className="mt-2 flex items-center justify-between">
                    <Badge
                      variant="outline"
                      className={`text-xs ${point.ifMoyen >= 0.7
                        ? "border-emerald-500 text-emerald-400"
                        : point.ifMoyen >= 0.4
                          ? "border-amber-500 text-amber-400"
                          : point.ifMoyen >= 0.2
                            ? "border-orange-500 text-orange-400"
                            : "border-red-500 text-red-400"
                        }`}
                    >
                      IF: {point.ifMoyen.toFixed(2)}
                    </Badge>
                    <span className="text-xs text-gray-400">
                      {point.vitesseMoyenne.toFixed(0)} km/h
                    </span>
                  </div>

                  {/* Critical warning indicator */}
                  {point.vitesseMoyenne < point.vitesseLimit * 0.3 && (
                    <div className="absolute -top-1 -right-1 w-4 h-4 bg-red-500 rounded-full flex items-center justify-center animate-pulse">
                      <AlertTriangle className="h-3 w-3 text-white" />
                    </div>
                  )}
                </div>
              ))
              )}
            </div>
          </div>
        </div>

        {/* Legend */}
        <div className="flex items-center justify-center gap-6 text-sm bg-[#0f172a] p-3 rounded-lg border border-gray-700">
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
        {worstRoad && points.length > 0 && worstRoad.ifMoyen < 0.4 && (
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

        {/* Hover Details */}
        {hoveredPoint && (
          <div className="bg-[#0f172a] border border-cyan-500/50 rounded-lg p-4">
            <div className="flex items-center justify-between mb-2">
              <h4 className="font-bold text-white">{hoveredPoint.voie}</h4>
              <Badge className={getIFColor(hoveredPoint.ifMoyen) === "#ef4444" ? "bg-red-500" : getIFColor(hoveredPoint.ifMoyen) === "#f59e0b" ? "bg-amber-500" : getIFColor(hoveredPoint.ifMoyen) === "#f97316" ? "bg-orange-500" : "bg-emerald-500"}>
                {hoveredPoint.ifMoyen >= 0.7 ? "Fluide" : hoveredPoint.ifMoyen >= 0.4 ? "Dense" : hoveredPoint.ifMoyen >= 0.2 ? "Congestionné" : "Bloqué"}
              </Badge>
            </div>
            <div className="grid grid-cols-4 gap-4 text-sm">
              <div>
                <p className="text-gray-400">IF Moyen</p>
                <p className="font-semibold text-white">{hoveredPoint.ifMoyen.toFixed(3)}</p>
              </div>
              <div>
                <p className="text-gray-400">Vitesse Moy.</p>
                <p className="font-semibold text-white">{hoveredPoint.vitesseMoyenne.toFixed(1)} km/h</p>
              </div>
              <div>
                <p className="text-gray-400">Vitesse Limite</p>
                <p className="font-semibold text-white">{hoveredPoint.vitesseLimit} km/h</p>
              </div>
              <div>
                <p className="text-gray-400">Taux Occupation</p>
                <p className="font-semibold text-white">{(hoveredPoint.tauxOccupation * 100).toFixed(0)}%</p>
              </div>
            </div>
          </div>
        )}
      </CardContent>

      <style jsx global>{`
        @keyframes pulse-border {
          0%, 100% {
            box-shadow: 0 0 0 0 rgba(239, 68, 68, 0.4);
          }
          50% {
            box-shadow: 0 0 0 4px rgba(239, 68, 68, 0);
          }
        }
      `}</style>
    </Card>
  )
}

