"use client"

import { useState, useMemo } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { AlertTriangle, Info, TrendingDown, Zap, Clock, AlertOctagon } from "lucide-react"

// Enhanced alerts data with additional metrics
const alertsData = [
  {
    id: 1,
    type: "critical",
    voie: "Avenue Malick Sy",
    vitesseMoyenne: 24.5,
    vitesseLimit: 60,
    pctLimite: 40.8,
    occupationRate: 0.58,
    ifMoyen: 0.185,
    latitude: 14.6838,
    longitude: -17.4492,
    description: "Vitesse moyenne très inférieure à la limite autorisée",
    trend: "stable",
  },
  {
    id: 2,
    type: "critical",
    voie: "Rue de la SIPRES",
    vitesseMoyenne: 26.3,
    vitesseLimit: 40,
    pctLimite: 65.8,
    occupationRate: 0.55,
    ifMoyen: 0.201,
    latitude: 14.7296,
    longitude: -17.4593,
    description: "Taux d'occupation élevé avec ralentissement significatif",
    trend: "increasing",
  },
  {
    id: 3,
    type: "warning",
    voie: "Avenue Cheikh Ahmed Tidiane Sy",
    vitesseMoyenne: 34.5,
    vitesseLimit: 60,
    pctLimite: 57.5,
    occupationRate: 0.44,
    ifMoyen: 0.289,
    latitude: 14.6921,
    longitude: -17.4398,
    description: "Congestion modérée nécessitant une surveillance",
    trend: "stable",
  },
  {
    id: 4,
    type: "info",
    voie: "Corniche des Almadies",
    vitesseMoyenne: 52.3,
    vitesseLimit: 80,
    pctLimite: 65.4,
    occupationRate: 0.25,
    ifMoyen: 0.542,
    latitude: 14.7525,
    longitude: -17.5157,
    description: "Trafic normal avec fluidité acceptable",
    trend: "decreasing",
  },
  {
    id: 5,
    type: "warning",
    voie: "Route de la Pyrotechnie",
    vitesseMoyenne: 28.8,
    vitesseLimit: 50,
    pctLimite: 57.6,
    occupationRate: 0.52,
    ifMoyen: 0.235,
    latitude: 14.7156,
    longitude: -17.4752,
    description: "Zone de travaux aggravant la congestion",
    trend: "increasing",
  },
]

const recommendations = [
  {
    title: "Optimiser les feux de signalisation",
    description:
      "Ajuster les cycles sur Avenue Malick Sy et Rue de la SIPRES aux heures de pointe (7h-9h, 17h-19h)",
    priority: "high",
    impact: "high",
  },
  {
    title: "Augmenter la fréquence des transports en commun",
    description: "Ajouter des bus supplémentaires sur les axes à forte congestion entre 7h et 9h",
    priority: "high",
    impact: "medium",
  },
  {
    title: "Contrôle du stationnement",
    description: "Renforcer le contrôle du stationnement sauvage qui réduit les voies de circulation",
    priority: "medium",
    impact: "medium",
  },
  {
    title: "Information en temps réel",
    description: "Déployer des panneaux d'information dynamiques pour orienter le trafic vers des routes alternatives",
    priority: "medium",
    impact: "low",
  },
]

export function AlertsPanel() {
  const [selectedAlert, setSelectedAlert] = useState<number | null>(null)

  // Logique "Top Occupation" - Top 3 axes with highest occupation rate
  const topOccupancyAxes = useMemo(() => {
    return [...alertsData]
      .sort((a, b) => b.occupationRate - a.occupationRate)
      .slice(0, 3)
  }, [])

  // Logique "Vitesse < 30%" - Axes where speed is less than 30% of limit
  const criticalSpeedAxes = useMemo(() => {
    return alertsData.filter((d) => d.vitesseMoyenne < d.vitesseLimit * 0.3)
  }, [])

  // Calculate metrics
  const criticalCount = alertsData.filter((a) => a.type === "critical").length
  const warningCount = alertsData.filter((a) => a.type === "warning").length
  const avgIF = alertsData.reduce((sum, a) => sum + a.ifMoyen, 0) / alertsData.length

  const getAlertIcon = (type: string) => {
    if (type === "critical") return <AlertTriangle className="h-5 w-5" />
    if (type === "warning") return <AlertOctagon className="h-5 w-5" />
    return <Info className="h-5 w-5" />
  }

  const getAlertVariant = (type: string): "default" | "destructive" => {
    if (type === "critical") return "destructive"
    return "default"
  }

  const getStatusBadge = (pct: number) => {
    if (pct < 30)
      return (
        <Badge variant="destructive" className="animate-pulse">
          CRITIQUE
        </Badge>
      )
    if (pct < 50) return <Badge className="bg-orange-500">Danger</Badge>
    return <Badge variant="secondary">Normal</Badge>
  }

  const getTrendIcon = (trend: string) => {
    if (trend === "increasing")
      return (
        <span className="text-red-400">
          <TrendingDown className="h-4 w-4 inline" />
        </span>
      )
    if (trend === "decreasing")
      return (
        <span className="text-green-400">
          <TrendingDown className="h-4 w-4 inline rotate-180" />
        </span>
      )
    return <span className="text-gray-400">—</span>
  }

  return (
    <div className="grid gap-4 md:grid-cols-2">
      {/* Left Column: Alerts & Critical Focus */}
      <div className="space-y-4">
        {/* Critical Speed Alert Banner */}
        {criticalSpeedAxes.length > 0 && (
          <div className="bg-red-500/20 border-2 border-red-500 rounded-xl p-4 animate-pulse">
            <div className="flex items-center gap-2 mb-2">
              <Zap className="h-5 w-5 text-red-500" />
              <h3 className="text-red-500 font-bold">VITESSE CRITIQUE DÉTECTÉE ({'<'} 30% LIMITE)</h3>
            </div>
            <div className="space-y-2">
              {criticalSpeedAxes.map((axis) => (
                <div
                  key={axis.id}
                  className="bg-red-500/10 border border-red-500/30 rounded-lg p-2 flex items-center justify-between"
                >
                  <span className="text-white font-medium">{axis.voie}</span>
                  <Badge variant="destructive">
                    {axis.vitesseMoyenne} km/h / {axis.vitesseLimit} km/h
                  </Badge>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Top 3 Priority Axes Panel */}
        <Card className="bg-[#1e293b] border-red-500/50">
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle className="text-white flex items-center gap-2">
                <Zap className="h-5 w-5 text-yellow-400" />
                Axes Prioritaires - Top Occupation
              </CardTitle>
              <Badge className="bg-red-500">{topOccupancyAxes.length} critiques</Badge>
            </div>
            <CardDescription className="text-gray-400">
              Les 3 axes avec le taux d'occupation le plus élevé
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {topOccupancyAxes.map((axis, index) => (
              <div
                key={axis.id}
                className={`
                  relative p-4 rounded-lg border transition-all cursor-pointer hover:scale-[1.02]
                  ${selectedAlert === axis.id
                    ? "bg-red-500/20 border-red-400"
                    : "bg-[#0f172a] border-gray-700"
                  }
                `}
                onClick={() => setSelectedAlert(selectedAlert === axis.id ? null : axis.id)}
                style={{
                  borderLeftWidth: "4px",
                  borderLeftColor: index === 0 ? "#ef4444" : index === 1 ? "#f97316" : "#f59e0b",
                }}
              >
                {/* Rank badge */}
                <div
                  className={`
                    absolute -top-2 -left-2 w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold
                    ${index === 0 ? "bg-red-500" : index === 1 ? "bg-orange-500" : "bg-amber-500"}
                  `}
                >
                  {index + 1}
                </div>

                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h4 className="font-semibold text-white">{axis.voie}</h4>
                    <p className="text-xs text-gray-400">
                      {axis.latitude.toFixed(4)}, {axis.longitude.toFixed(4)}
                    </p>
                  </div>
                  {getStatusBadge(axis.pctLimite)}
                </div>

                <div className="mt-3 grid grid-cols-3 gap-2 text-sm">
                  <div>
                    <p className="text-gray-400 text-xs">Taux Occ.</p>
                    <p className="font-bold text-white">{(axis.occupationRate * 100).toFixed(0)}%</p>
                  </div>
                  <div>
                    <p className="text-gray-400 text-xs">Vitesse</p>
                    <p className="font-bold text-white">{axis.vitesseMoyenne.toFixed(1)} km/h</p>
                  </div>
                  <div>
                    <p className="text-gray-400 text-xs">IF Moyen</p>
                    <p className="font-bold text-red-400">{axis.ifMoyen.toFixed(3)}</p>
                  </div>
                </div>

                {/* Progress bar for occupation */}
                <div className="mt-3">
                  <div className="flex justify-between text-xs text-gray-400 mb-1">
                    <span>Taux d'occupation</span>
                    <span>{(axis.occupationRate * 100).toFixed(0)}%</span>
                  </div>
                  <div className="w-full bg-gray-700 rounded-full h-2">
                    <div
                      className={`h-2 rounded-full transition-all ${axis.occupationRate >= 0.5
                        ? "bg-red-500"
                        : axis.occupationRate >= 0.4
                          ? "bg-orange-500"
                          : "bg-yellow-500"
                        }`}
                      style={{ width: `${axis.occupationRate * 100}%` }}
                    />
                  </div>
                </div>

                {/* Expanded details */}
                {selectedAlert === axis.id && (
                  <div className="mt-3 pt-3 border-t border-gray-600">
                    <div className="flex items-center gap-2 text-sm">
                      <Clock className="h-4 w-4 text-gray-400" />
                      <span className="text-gray-300">
                        Détection: <span className="font-medium text-white">Aujourd'hui 08:45</span>
                      </span>
                    </div>
                    <div className="flex items-center gap-2 text-sm mt-1">
                      {getTrendIcon(axis.trend)}
                      <span className="text-gray-300">
                        Tendance:{" "}
                        <span
                          className={
                            axis.trend === "increasing"
                              ? "text-red-400"
                              : axis.trend === "decreasing"
                                ? "text-green-400"
                                : "text-gray-400"
                          }
                        >
                          {axis.trend === "increasing"
                            ? "En augmentation"
                            : axis.trend === "decreasing"
                              ? "En diminution"
                              : "Stable"}
                        </span>
                      </span>
                    </div>
                  </div>
                )}
              </div>
            ))}
          </CardContent>
        </Card>

        {/* All Alerts List */}
        <Card className="bg-[#1e293b] border-gray-700">
          <CardHeader>
            <CardTitle className="text-white">Alertes Actives</CardTitle>
            <CardDescription className="text-gray-400">
              {criticalCount} alertes critiques, {warningCount} alertes warning
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3 max-h-[400px] overflow-y-auto">
            {alertsData.map((alert) => (
              <Alert key={alert.id} variant={getAlertVariant(alert.type)} className="bg-[#0f172a]">
                {getAlertIcon(alert.type)}
                <AlertTitle className="flex items-center justify-between text-white">
                  <span>{alert.voie}</span>
                  <Badge
                    variant={alert.type === "critical" ? "destructive" : "secondary"}
                    className="ml-2"
                  >
                    IF: {alert.ifMoyen.toFixed(3)}
                  </Badge>
                </AlertTitle>
                <AlertDescription>
                  <p className="text-sm mb-2 text-gray-300">{alert.description}</p>
                  <div className="grid grid-cols-2 gap-2 text-xs">
                    <div>
                      <span className="font-medium text-gray-400">Vitesse:</span>{" "}
                      <span
                        className={
                          alert.vitesseMoyenne < alert.vitesseLimit * 0.3
                            ? "text-red-400 font-bold"
                            : "text-white"
                        }
                      >
                        {alert.vitesseMoyenne.toFixed(1)} km/h ({alert.pctLimite.toFixed(0)}% limite)
                      </span>
                    </div>
                    <div>
                      <span className="font-medium text-gray-400">Occupation:</span>{" "}
                      <span className="text-white">
                        {(alert.occupationRate * 100).toFixed(0)}%
                      </span>
                    </div>
                  </div>
                </AlertDescription>
              </Alert>
            ))}
          </CardContent>
        </Card>
      </div>

      {/* Right Column: Recommendations */}
      <div className="space-y-4">
        {/* Network Health KPI */}
        <Card className="bg-gradient-to-br from-[#1e293b] to-[#0f172a] border-gray-700">
          <CardHeader>
            <CardTitle className="text-white flex items-center gap-2">
              <div className="h-8 w-8 rounded-full bg-emerald-500/20 flex items-center justify-center">
                <Zap className="h-5 w-5 text-emerald-400" />
              </div>
              Santé du Réseau
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center justify-center mb-4">
              <div className="relative w-32 h-32">
                <svg className="w-full h-full transform -rotate-90">
                  <circle
                    cx="64"
                    cy="64"
                    r="56"
                    stroke="#334155"
                    strokeWidth="12"
                    fill="none"
                  />
                  <circle
                    cx="64"
                    cy="64"
                    r="56"
                    stroke={
                      avgIF >= 0.7
                        ? "#10b981"
                        : avgIF >= 0.4
                          ? "#f59e0b"
                          : "#ef4444"
                    }
                    strokeWidth="12"
                    fill="none"
                    strokeLinecap="round"
                    strokeDasharray={`${avgIF * 352} 352`}
                    className="transition-all duration-1000"
                  />
                </svg>
                <div className="absolute inset-0 flex items-center justify-center">
                  <div className="text-center">
                    <div className="text-3xl font-bold text-white">{avgIF.toFixed(2)}</div>
                    <div className="text-xs text-gray-400">IF Global</div>
                  </div>
                </div>
              </div>
            </div>
            <div className="grid grid-cols-3 gap-2 text-center">
              <div className="bg-[#0f172a] rounded-lg p-2">
                <p className="text-lg font-bold text-emerald-400">{criticalCount}</p>
                <p className="text-xs text-gray-400">Fluide</p>
              </div>
              <div className="bg-[#0f172a] rounded-lg p-2">
                <p className="text-lg font-bold text-amber-400">{warningCount}</p>
                <p className="text-xs text-gray-400">Dense</p>
              </div>
              <div className="bg-[#0f172a] rounded-lg p-2">
                <p className="text-lg font-bold text-red-400">{alertsData.length - criticalCount - warningCount}</p>
                <p className="text-xs text-gray-400">Critique</p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Recommendations */}
        <Card className="bg-[#1e293b] border-gray-700">
          <CardHeader>
            <CardTitle className="text-white flex items-center gap-2">
              <div className="h-8 w-8 rounded-full bg-cyan-500/20 flex items-center justify-center">
                <svg className="h-5 w-5 text-cyan-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" />
                </svg>
              </div>
              Recommandations
            </CardTitle>
            <CardDescription className="text-gray-400">
              Actions suggérées pour améliorer la fluidité du trafic
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {recommendations.map((rec, index) => (
              <div
                key={index}
                className={`
                  p-4 rounded-lg border transition-all
                  ${rec.priority === "high"
                    ? "bg-red-500/10 border-red-500/30 hover:border-red-500/50"
                    : "bg-[#0f172a] border-gray-700 hover:border-gray-600"
                  }
                `}
              >
                <div className="flex items-start justify-between gap-2">
                  <h4 className="font-medium text-white text-sm">{rec.title}</h4>
                  <Badge
                    variant={rec.priority === "high" ? "destructive" : "outline"}
                    className="shrink-0"
                  >
                    {rec.priority === "high" ? "Prioritaire" : "Moyen"}
                  </Badge>
                </div>
                <p className="text-sm text-gray-400 mt-1">{rec.description}</p>
                {rec.priority === "high" && (
                  <div className="mt-2 flex items-center gap-1 text-xs text-red-400">
                    <Zap className="h-3 w-3" />
                    <span>Impact élevé attendu</span>
                  </div>
                )}
              </div>
            ))}
          </CardContent>
        </Card>

        {/* Quick Stats */}
        <Card className="bg-[#0f172a] border-gray-700">
          <CardContent className="pt-6">
            <div className="grid grid-cols-2 gap-4">
              <div className="text-center">
                <p className="text-3xl font-bold text-white">{avgIF.toFixed(3)}</p>
                <p className="text-xs text-gray-400">Indice de Fluidité Global</p>
              </div>
              <div className="text-center">
                <p className="text-3xl font-bold text-white">{(alertsData.reduce((sum, a) => sum + a.occupationRate, 0) / alertsData.length * 100).toFixed(0)}%</p>
                <p className="text-xs text-gray-400">Taux d'Occupation Moyen</p>
              </div>
              <div className="text-center">
                <p className="text-3xl font-bold text-red-400">{criticalCount}</p>
                <p className="text-xs text-gray-400">Alertes Critiques</p>
              </div>
              <div className="text-center">
                <p className="text-3xl font-bold text-amber-400">{warningCount}</p>
                <p className="text-xs text-gray-400">Alertes Warning</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}

