"use client"

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { MapPin } from "lucide-react"

// Simulated heatmap data - sample of key locations
const heatmapData = [
  { voie: "Avenue Malick Sy", lat: 14.6838, lon: -17.4492, ifMoyen: 0.185, vitesseMoyenne: 24.5 },
  { voie: "Corniche des Almadies", lat: 14.7525, lon: -17.5157, ifMoyen: 0.542, vitesseMoyenne: 52.3 },
  { voie: "VDN 2", lat: 14.7656, lon: -17.4241, ifMoyen: 0.678, vitesseMoyenne: 58.2 },
  { voie: "Route de Ngor", lat: 14.7479, lon: -17.5046, ifMoyen: 0.456, vitesseMoyenne: 48.7 },
  { voie: "Boulevard de l'Emergence", lat: 14.7458, lon: -17.4201, ifMoyen: 0.623, vitesseMoyenne: 54.1 },
  { voie: "Rue de la SIPRES", lat: 14.7296, lon: -17.4593, ifMoyen: 0.201, vitesseMoyenne: 26.3 },
  { voie: "Route de Fass Mbao", lat: 14.758, lon: -17.3197, ifMoyen: 0.587, vitesseMoyenne: 61.2 },
  { voie: "Avenue de la Renaissance", lat: 14.7422, lon: -17.4748, ifMoyen: 0.389, vitesseMoyenne: 42.8 },
]

export function TrafficHeatmap() {
  const getColorFromIF = (ifValue: number) => {
    if (ifValue >= 0.7) return "bg-green-500"
    if (ifValue >= 0.4) return "bg-yellow-500"
    if (ifValue >= 0.2) return "bg-orange-500"
    return "bg-red-500"
  }

  const getStatusText = (ifValue: number) => {
    if (ifValue >= 0.7) return "Fluide"
    if (ifValue >= 0.4) return "Dense"
    if (ifValue >= 0.2) return "Congestionné"
    return "Bloqué"
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Carte Thermique du Trafic</CardTitle>
        <CardDescription>
          Visualisation géographique de l'indice de fluidité par zone - {heatmapData.length} points de mesure
        </CardDescription>
      </CardHeader>
      <CardContent>
        {/* Map visualization placeholder */}
        <div className="relative aspect-video rounded-lg border bg-muted/30 overflow-hidden">
          {/* Grid background for map effect */}
          <div className="absolute inset-0 bg-[linear-gradient(to_right,#80808012_1px,transparent_1px),linear-gradient(to_bottom,#80808012_1px,transparent_1px)] bg-[size:24px_24px]" />

          {/* Simulated map points */}
          <div className="relative h-full p-8">
            <div className="space-y-2 max-h-[400px] overflow-y-auto">
              {heatmapData.map((point, index) => (
                <div
                  key={index}
                  className="flex items-center gap-3 p-3 rounded-lg border bg-background/95 backdrop-blur-sm hover:shadow-md transition-all"
                >
                  <div className={`p-2 rounded-full ${getColorFromIF(point.ifMoyen)}`}>
                    <MapPin className="h-4 w-4 text-white" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-sm truncate">{point.voie}</p>
                    <p className="text-xs text-muted-foreground">
                      {point.lat.toFixed(4)}, {point.lon.toFixed(4)}
                    </p>
                  </div>
                  <div className="text-right space-y-1">
                    <Badge variant="outline" className="text-xs">
                      {getStatusText(point.ifMoyen)}
                    </Badge>
                    <p className="text-xs text-muted-foreground">IF: {point.ifMoyen.toFixed(3)}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Legend */}
        <div className="mt-4 flex items-center justify-center gap-6 text-sm">
          <div className="flex items-center gap-2">
            <div className="h-3 w-3 rounded-full bg-green-500" />
            <span className="text-muted-foreground">Fluide (≥0.7)</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="h-3 w-3 rounded-full bg-yellow-500" />
            <span className="text-muted-foreground">Dense (0.4-0.7)</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="h-3 w-3 rounded-full bg-orange-500" />
            <span className="text-muted-foreground">Congestionné (0.2-0.4)</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="h-3 w-3 rounded-full bg-red-500" />
            <span className="text-muted-foreground">Bloqué (&lt;0.2)</span>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}
