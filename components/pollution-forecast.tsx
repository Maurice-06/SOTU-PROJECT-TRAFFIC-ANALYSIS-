"use client"

import { useState } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
  ReferenceLine,
  ComposedChart,
} from "recharts"
import { Sparkles, TrendingUp, AlertTriangle, Clock, Car, Factory } from "lucide-react"

// Forecast data for next 24 hours
const forecastData = [
  { hour: "00", pollution: 25, traffic: 450, if: 0.72, risk: "low" },
  { hour: "01", pollution: 20, traffic: 380, if: 0.78, risk: "low" },
  { hour: "02", pollution: 18, traffic: 320, if: 0.82, risk: "low" },
  { hour: "03", pollution: 15, traffic: 280, if: 0.85, risk: "low" },
  { hour: "04", pollution: 22, traffic: 350, if: 0.80, risk: "low" },
  { hour: "05", pollution: 35, traffic: 680, if: 0.62, risk: "medium" },
  { hour: "06", pollution: 58, traffic: 1200, if: 0.43, risk: "high" },
  { hour: "07", pollution: 85, traffic: 1850, if: 0.28, risk: "critical" },
  { hour: "08", pollution: 95, traffic: 2100, if: 0.22, risk: "critical" },
  { hour: "09", pollution: 68, traffic: 1580, if: 0.38, risk: "high" },
  { hour: "10", pollution: 45, traffic: 980, if: 0.55, risk: "medium" },
  { hour: "11", pollution: 38, traffic: 850, if: 0.61, risk: "medium" },
  { hour: "12", pollution: 52, traffic: 1100, if: 0.52, risk: "medium" },
  { hour: "13", pollution: 42, traffic: 920, if: 0.57, risk: "medium" },
  { hour: "14", pollution: 35, traffic: 780, if: 0.63, risk: "low" },
  { hour: "15", pollution: 40, traffic: 880, if: 0.59, risk: "medium" },
  { hour: "16", pollution: 62, traffic: 1350, if: 0.45, risk: "high" },
  { hour: "17", pollution: 88, traffic: 1950, if: 0.25, risk: "critical" },
  { hour: "18", pollution: 98, traffic: 2200, if: 0.21, risk: "critical" },
  { hour: "19", pollution: 65, traffic: 1550, if: 0.35, risk: "high" },
  { hour: "20", pollution: 38, traffic: 820, if: 0.58, risk: "medium" },
  { hour: "21", pollution: 30, traffic: 650, if: 0.67, risk: "low" },
  { hour: "22", pollution: 26, traffic: 520, if: 0.73, risk: "low" },
  { hour: "23", pollution: 23, traffic: 460, if: 0.77, risk: "low" },
]

// Historical correlation data
const correlationData = [
  { occupation: 10, pollution: 8, traffic: 200 },
  { occupation: 20, pollution: 18, traffic: 450 },
  { occupation: 30, pollution: 32, traffic: 750 },
  { occupation: 40, pollution: 48, traffic: 1100 },
  { occupation: 50, pollution: 62, traffic: 1500 },
  { occupation: 60, pollution: 75, traffic: 1850 },
  { occupation: 70, pollution: 85, traffic: 2100 },
  { occupation: 80, pollution: 92, traffic: 2300 },
  { occupation: 90, pollution: 97, traffic: 2450 },
]

const POLLUTION_THRESHOLD = 70
const PEAK_MORNING = [7, 8, 9]
const PEAK_EVENING = [17, 18, 19]

export function PollutionForecast() {
  const [selectedTab, setSelectedTab] = useState("forecast")

  // Calculate metrics
  const criticalHours = forecastData.filter((h) => h.risk === "critical").length
  const highRiskHours = forecastData.filter((h) => h.risk === "high" || h.risk === "critical").length
  const maxPollution = Math.max(...forecastData.map((h) => h.pollution))
  const avgPollution = forecastData.reduce((sum, h) => sum + h.pollution, 0) / forecastData.length

  // Get peak hours
  const morningPeak = forecastData.filter((h) => PEAK_MORNING.includes(parseInt(h.hour)))
  const eveningPeak = forecastData.filter((h) => PEAK_EVENING.includes(parseInt(h.hour)))

  const CustomTooltip = ({ active, payload, label }: any) => {
    if (active && payload && payload.length) {
      const data = payload[0].payload
      return (
        <div className="bg-[#1e293b] border border-gray-600 p-4 rounded-lg shadow-xl">
          <p className="font-bold text-white mb-2">{label}:00</p>
          <div className="space-y-1 text-sm">
            {data.traffic !== undefined && (
              <p className="text-cyan-400">
                <span className="font-medium">Trafic:</span> {data.traffic} véh/h
              </p>
            )}
            {data.pollution !== undefined && (
              <p className="text-purple-400">
                <span className="font-medium">Pollution:</span> {data.pollution}%
              </p>
            )}
            {data.if !== undefined && (
              <p className="text-emerald-400">
                <span className="font-medium">IF:</span> {data.if.toFixed(2)}
              </p>
            )}
            {data.occupation !== undefined && (
              <p className="text-blue-400">
                <span className="font-medium">Occupation:</span> {data.occupation}%
              </p>
            )}
          </div>
          {data.risk && (
            <div className="mt-2">
              <Badge
                className={
                  data.risk === "critical"
                    ? "bg-red-500"
                    : data.risk === "high"
                      ? "bg-orange-500"
                      : data.risk === "medium"
                        ? "bg-yellow-500"
                        : "bg-green-500"
                }
              >
                Risque: {data.risk.toUpperCase()}
              </Badge>
            </div>
          )}
        </div>
      )
    }
    return null
  }

  return (
    <Card className="bg-[#1e293b] border-gray-700">
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="text-white flex items-center gap-2">
              <Sparkles className="h-5 w-5 text-purple-400" />
              Prédiction de Pollution
            </CardTitle>
            <CardDescription className="text-gray-400">
              Anticipation des pics de pollution basés sur les données historiques
            </CardDescription>
          </div>
          {criticalHours > 0 && (
            <div className="bg-red-500/20 border border-red-500/50 px-3 py-1 rounded-full animate-pulse">
              <span className="text-red-400 text-sm font-medium">
                ⚠️ {criticalHours}h critiques prédits
              </span>
            </div>
          )}
        </div>
      </CardHeader>
      <CardContent>
        <Tabs value={selectedTab} onValueChange={setSelectedTab} className="space-y-4">
          <TabsList className="bg-[#0f172a] border-gray-700">
            <TabsTrigger value="forecast" className="data-[state=active]:bg-purple-500/20">
              Prévision 24h
            </TabsTrigger>
            <TabsTrigger value="correlation" className="data-[state=active]:bg-purple-500/20">
              Corrélation
            </TabsTrigger>
            <TabsTrigger value="recommendations" className="data-[state=active]:bg-purple-500/20">
              Recommandations
            </TabsTrigger>
          </TabsList>

          <TabsContent value="forecast" className="space-y-4">
            {/* Stats Row */}
            <div className="grid grid-cols-4 gap-4">
              <div className="bg-[#0f172a] p-3 rounded-lg border border-gray-700 text-center">
                <p className="text-2xl font-bold text-red-400">{criticalHours}</p>
                <p className="text-xs text-gray-400">Heures Critiques</p>
              </div>
              <div className="bg-[#0f172a] p-3 rounded-lg border border-gray-700 text-center">
                <p className="text-2xl font-bold text-orange-400">{highRiskHours}</p>
                <p className="text-xs text-gray-400">Heures à Risque</p>
              </div>
              <div className="bg-[#0f172a] p-3 rounded-lg border border-gray-700 text-center">
                <p className="text-2xl font-bold text-purple-400">{maxPollution}%</p>
                <p className="text-xs text-gray-400">Pollution Max</p>
              </div>
              <div className="bg-[#0f172a] p-3 rounded-lg border border-gray-700 text-center">
                <p className="text-2xl font-bold text-cyan-400">{avgPollution.toFixed(0)}%</p>
                <p className="text-xs text-gray-400">Moyenne</p>
              </div>
            </div>

            {/* Main Forecast Chart */}
            <div className="h-[350px]">
              <ResponsiveContainer width="100%" height="100%">
                <ComposedChart data={forecastData} margin={{ top: 20, right: 30, left: 20, bottom: 5 }}>
                  <defs>
                    <linearGradient id="pollutionGradient" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="rgba(168, 85, 247, 0.5)" />
                      <stop offset="95%" stopColor="rgba(168, 85, 247, 0)" />
                    </linearGradient>
                    <linearGradient id="trafficGradient" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="rgba(6, 182, 212, 0.5)" />
                      <stop offset="95%" stopColor="rgba(6, 182, 212, 0)" />
                    </linearGradient>
                  </defs>

                  {/* Peak hours background */}
                  <rect
                    x={forecastData.findIndex((d) => d.hour === "7") * (100 / 24) + "%"}
                    y="0"
                    width={(3 * 100) / 24 + "%"}
                    height="100%"
                    fill="rgba(239, 68, 68, 0.1)"
                  />
                  <rect
                    x={forecastData.findIndex((d) => d.hour === "17") * (100 / 24) + "%"}
                    y="0"
                    width={(3 * 100) / 24 + "%"}
                    height="100%"
                    fill="rgba(239, 68, 68, 0.1)"
                  />

                  <CartesianGrid strokeDasharray="3 3" className="stroke-gray-700" />
                  <XAxis dataKey="hour" className="text-xs fill-gray-400" tickFormatter={(v) => `${v}h`} />
                  <YAxis yAxisId="left" className="text-xs fill-gray-400" />
                  <YAxis yAxisId="right" orientation="right" className="text-xs fill-gray-400" />
                  <Tooltip content={<CustomTooltip />} />

                  {/* Peak hours labels */}
                  <text x="35%" y="10%" className="text-xs fill-red-400 font-medium">Matin (7h-9h)</text>
                  <text x="72%" y="10%" className="text-xs fill-red-400 font-medium">Soir (17h-19h)</text>

                  <Area
                    yAxisId="left"
                    type="monotone"
                    dataKey="pollution"
                    stroke="rgba(168, 85, 247, 1)"
                    fill="url(#pollutionGradient)"
                    strokeWidth={2}
                    name="Pollution (%)"
                  />
                  <Line
                    yAxisId="right"
                    type="monotone"
                    dataKey="traffic"
                    stroke="rgba(6, 182, 212, 1)"
                    strokeWidth={2}
                    dot={{ fill: "rgba(6, 182, 212, 1)", r: 3 }}
                    name="Trafic (véh/h)"
                  />

                  {/* Pollution threshold */}
                  <ReferenceLine
                    yAxisId="left"
                    y={POLLUTION_THRESHOLD}
                    stroke="#ef4444"
                    strokeDasharray="5 5"
                    label={{
                      value: "Seuil Critique",
                      position: "insideTopRight",
                      fill: "#ef4444",
                      fontSize: 11,
                    }}
                  />
                </ComposedChart>
              </ResponsiveContainer>
            </div>

            {/* Risk indicator */}
            <div className="flex items-center justify-center gap-4 text-sm bg-[#0f172a] p-3 rounded-lg border border-gray-700">
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 rounded-full bg-red-500 animate-pulse" />
                <span className="text-gray-300">Critique ({'>'}80%)</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 rounded-full bg-orange-500" />
                <span className="text-gray-300">Haut (60-80%)</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 rounded-full bg-yellow-500" />
                <span className="text-gray-300">Moyen (40-60%)</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 rounded-full bg-green-500" />
                <span className="text-gray-300">Bas ({'<'}40%)</span>
              </div>
            </div>
          </TabsContent>

          <TabsContent value="correlation" className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              {/* Correlation Chart */}
              <div className="h-[300px]">
                <ResponsiveContainer width="100%" height="100%">
                  <ComposedChart data={correlationData} margin={{ top: 20, right: 30, left: 20, bottom: 5 }}>
                    <CartesianGrid strokeDasharray="3 3" className="stroke-gray-700" />
                    <XAxis dataKey="occupation" className="text-xs fill-gray-400" label={{ value: "Taux Occupation (%)", position: "insideBottom", offset: -5, fill: "#9ca3af" }} />
                    <YAxis yAxisId="left" className="text-xs fill-gray-400" label={{ value: "Pollution (%)", angle: -90, position: "insideLeft", fill: "#9ca3af" }} />
                    <YAxis yAxisId="right" orientation="right" className="text-xs fill-gray-400" label={{ value: "Trafic (véh/h)", angle: 90, position: "insideRight", fill: "#9ca3af" }} />
                    <Tooltip content={<CustomTooltip />} />
                    <Bar yAxisId="left" dataKey="pollution" fill="rgba(168, 85, 247, 0.7)" name="Pollution" radius={[4, 4, 0, 0]} />
                    <Line yAxisId="right" type="monotone" dataKey="traffic" stroke="rgba(6, 182, 212, 1)" strokeWidth={2} name="Trafic" />
                  </ComposedChart>
                </ResponsiveContainer>
              </div>

              {/* Correlation Info */}
              <div className="space-y-4">
                <div className="bg-[#0f172a] p-4 rounded-lg border border-gray-700">
                  <h4 className="font-semibold text-white mb-3 flex items-center gap-2">
                    <TrendingUp className="h-4 w-4 text-purple-400" />
                    Corrélation Occupation-Pollution
                  </h4>
                  <p className="text-sm text-gray-300 mb-3">
                    Les véhicules à l'arrêt (taux d'occupation élevé) polluent significativement plus.
                    Une augmentation de 10% du taux d'occupation entraîne une augmentation moyenne de
                    <span className="text-purple-400 font-bold"> 12% de la pollution</span>.
                  </p>
                  <div className="space-y-2">
                    <div className="flex justify-between text-sm">
                      <span className="text-gray-400">Coefficient de corrélation</span>
                      <span className="text-white font-medium">0.94</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-gray-400">R² (ajusté)</span>
                      <span className="text-white font-medium">0.88</span>
                    </div>
                  </div>
                </div>

                <div className="bg-[#0f172a] p-4 rounded-lg border border-gray-700">
                  <h4 className="font-semibold text-white mb-3 flex items-center gap-2">
                    <Car className="h-4 w-4 text-cyan-400" />
                    Impact du Trafic
                  </h4>
                  <p className="text-sm text-gray-300">
                    À partir de <span className="text-cyan-400 font-bold">1,500 véh/h</span>, le risque
                    de congestion augmente exponentiellement, avec un impact direct sur la qualité de l'air.
                  </p>
                </div>
              </div>
            </div>
          </TabsContent>

          <TabsContent value="recommendations" className="space-y-4">
            {/* Peak Morning Alert */}
            <div className="bg-gradient-to-r from-orange-500/20 via-red-500/20 to-orange-500/20 border border-orange-500/30 rounded-lg p-4">
              <div className="flex items-start gap-3">
                <div className="p-2 bg-orange-500/20 rounded-lg">
                  <Clock className="h-5 w-5 text-orange-400" />
                </div>
                <div className="flex-1">
                  <h4 className="font-bold text-white">Heures de Pointe du Matin (7h-9h)</h4>
                  <p className="text-sm text-gray-300 mt-1">
                    Pollution prévue: <span className="text-red-400 font-bold">85-95%</span>
                  </p>
                  <div className="mt-3 space-y-2">
                    <div className="flex items-center gap-2 text-sm">
                      <Badge className="bg-red-500">Recommandation 1</Badge>
                      <span className="text-gray-300">Réduction de la vitesse limite à 50 km/h sur les axes principaux</span>
                    </div>
                    <div className="flex items-center gap-2 text-sm">
                      <Badge className="bg-red-500">Recommandation 2</Badge>
                      <span className="text-gray-300">Activation des voies de bus temporaires</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Peak Evening Alert */}
            <div className="bg-gradient-to-r from-orange-500/20 via-red-500/20 to-orange-500/20 border border-orange-500/30 rounded-lg p-4">
              <div className="flex items-start gap-3">
                <div className="p-2 bg-red-500/20 rounded-lg">
                  <AlertTriangle className="h-5 w-5 text-red-400" />
                </div>
                <div className="flex-1">
                  <h4 className="font-bold text-white">Heures de Pointe du Soir (17h-19h)</h4>
                  <p className="text-sm text-gray-300 mt-1">
                    Pollution prévue: <span className="text-red-400 font-bold">65-98%</span> - PIC MAXIMAL
                  </p>
                  <div className="mt-3 space-y-2">
                    <div className="flex items-center gap-2 text-sm">
                      <Badge className="bg-red-500">Urgente</Badge>
                      <span className="text-gray-300">Fermeture temporaire aux véhicules lourds ({'>'}3.5t)</span>
                    </div>
                    <div className="flex items-center gap-2 text-sm">
                      <Badge className="bg-orange-500">Conseillée</Badge>
                      <span className="text-gray-300">Télé travail encouragé pour les entreprises du centre-ville</span>
                    </div>
                    <div className="flex items-center gap-2 text-sm">
                      <Badge className="bg-yellow-500 text-black">Info</Badge>
                      <span className="text-gray-300">Alerte pollution sur panneaux d'affichage dynamiques</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Summary Recommendation */}
            <div className="bg-[#0f172a] p-4 rounded-lg border border-gray-700">
              <h4 className="font-semibold text-white mb-2 flex items-center gap-2">
                <Factory className="h-4 w-4 text-emerald-400" />
                Résumé des Actions Recommandées
              </h4>
              <div className="grid grid-cols-2 gap-4 mt-3">
                <div className="p-3 bg-emerald-500/10 border border-emerald-500/30 rounded-lg">
                  <p className="text-emerald-400 font-medium text-sm">Réduction Vitesse</p>
                  <p className="text-xs text-gray-400 mt-1">50 km/h sur axes principaux pendant les pics</p>
                </div>
                <div className="p-3 bg-cyan-500/10 border border-cyan-500/30 rounded-lg">
                  <p className="text-cyan-400 font-medium text-sm">Voies Bus Temporaires</p>
                  <p className="text-xs text-gray-400 mt-1">Activation 7h-9h et 17h-19h</p>
                </div>
                <div className="p-3 bg-purple-500/10 border border-purple-500/30 rounded-lg">
                  <p className="text-purple-400 font-medium text-sm">Interdiction Poids Lourds</p>
                  <p className="text-xs text-gray-400 mt-1">17h-20h sur rocade et axes majeurs</p>
                </div>
                <div className="p-3 bg-amber-500/10 border border-amber-500/30 rounded-lg">
                  <p className="text-amber-400 font-medium text-sm">Info Temps Réel</p>
                  <p className="text-xs text-gray-400 mt-1">Panneaux dynamiques et notifications</p>
                </div>
              </div>
            </div>
          </TabsContent>
        </Tabs>
      </CardContent>
    </Card>
  )
}

