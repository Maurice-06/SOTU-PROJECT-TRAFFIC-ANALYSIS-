"use client"

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { AlertTriangle } from "lucide-react"

// Simulated data - Top 10 most congested roads
const topCongestedRoads = [
  { voie: "Avenue Malick Sy", ifMoyen: 0.185, vitesseMoyenne: 24.5, occupationMoyenne: 0.58 },
  { voie: "Rue de la SIPRES", ifMoyen: 0.201, vitesseMoyenne: 26.3, occupationMoyenne: 0.55 },
  { voie: "Route de la Pyrotechnie", ifMoyen: 0.235, vitesseMoyenne: 28.8, occupationMoyenne: 0.52 },
  { voie: "Avenue Birago Diop", ifMoyen: 0.248, vitesseMoyenne: 30.2, occupationMoyenne: 0.49 },
  { voie: "Rue KA-01 (Mermoz)", ifMoyen: 0.267, vitesseMoyenne: 32.1, occupationMoyenne: 0.47 },
  { voie: "Avenue Cheikh Ahmed Tidiane Sy", ifMoyen: 0.289, vitesseMoyenne: 34.5, occupationMoyenne: 0.44 },
  { voie: "Boulevard de la Libération", ifMoyen: 0.312, vitesseMoyenne: 36.8, occupationMoyenne: 0.41 },
  { voie: "Rue Fann Hock", ifMoyen: 0.328, vitesseMoyenne: 38.2, occupationMoyenne: 0.39 },
  { voie: "Avenue du Port", ifMoyen: 0.345, vitesseMoyenne: 39.7, occupationMoyenne: 0.37 },
  { voie: "Rue de Médine", ifMoyen: 0.362, vitesseMoyenne: 41.1, occupationMoyenne: 0.35 },
]

interface TopCongestedRoadsProps {
  compact?: boolean
  /** Si fourni, n'afficher que les voies dans cette liste (filtre dashboard) */
  voieFilter?: string[] | null
}

export function TopCongestedRoads({ compact = false, voieFilter = null }: TopCongestedRoadsProps) {
  const baseData = compact ? topCongestedRoads.slice(0, 5) : topCongestedRoads
  const displayData =
    voieFilter && voieFilter.length > 0
      ? baseData.filter((road) => voieFilter.includes(road.voie))
      : baseData

  const getStatusBadge = (ifMoyen: number) => {
    if (ifMoyen < 0.2) return <Badge variant="destructive">Bloqué</Badge>
    if (ifMoyen < 0.4)
      return (
        <Badge variant="default" className="bg-orange-500">
          Congestionné
        </Badge>
      )
    return <Badge variant="secondary">Dense</Badge>
  }

  const content = (
    <div className="space-y-3">
      {displayData.length === 0 ? (
        <p className="text-sm text-muted-foreground py-4 text-center">
          Aucune voie ne correspond au filtre actif. Réinitialisez le filtre dans l&apos;onglet Filtres.
        </p>
      ) : (
      displayData.map((road, index) => (
        <div
          key={road.voie}
          className="flex items-start gap-3 p-3 rounded-lg border bg-card hover:bg-accent/50 transition-colors"
        >
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-muted">
            <span className="text-sm font-semibold">{index + 1}</span>
          </div>
          <div className="flex-1 space-y-1">
            <div className="flex items-start justify-between gap-2">
              <p className="font-medium leading-tight text-sm">{road.voie}</p>
              {getStatusBadge(road.ifMoyen)}
            </div>
            <div className="flex items-center gap-4 text-xs text-muted-foreground">
              <span>IF: {road.ifMoyen.toFixed(3)}</span>
              <span>Vitesse: {road.vitesseMoyenne.toFixed(1)} km/h</span>
              <span>Occupation: {(road.occupationMoyenne * 100).toFixed(0)}%</span>
            </div>
          </div>
          {index < 3 && <AlertTriangle className="h-4 w-4 text-destructive shrink-0" />}
        </div>
      ))
      )}
    </div>
  )

  if (compact) {
    return content
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Routes les Plus Congestionnées</CardTitle>
        <CardDescription>Top 10 des axes nécessitant une intervention prioritaire</CardDescription>
      </CardHeader>
      <CardContent>{content}</CardContent>
    </Card>
  )
}
