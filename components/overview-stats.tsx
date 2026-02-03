"use client"

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Activity, Car, MapPin, TrendingUp, TrendingDown, AlertCircle } from "lucide-react"

// Simulated data - in production, fetch from API/backend
const stats = {
  totalMesures: 9987,
  vitesseMoyenne: 45.23,
  occupationMoyenne: 27.5,
  ifMoyen: 0.567,
  nbCapteurs: 50,
  nbVoies: 44,
  routePlusChargee: "Autoroute A1 - PK 12.5",
  vitesseRoutePlusChargee: 18.5,
  tendance: "stable" as const,
}

// Circular Gauge Component for Network Health
function CircularGauge({ value, maxValue = 1 }: { value: number; maxValue?: number }) {
  const percentage = Math.min((value / maxValue) * 100, 100)
  const circumference = 2 * Math.PI * 40
  const strokeDashoffset = circumference - (percentage / 100) * circumference

  const getColor = () => {
    if (value >= 0.7) return "#10b981"
    if (value >= 0.4) return "#f59e0b"
    return "#ef4444"
  }

  return (
    <div className="relative w-20 h-20">
      <svg className="w-full h-full transform -rotate-90">
        <circle
          cx="40"
          cy="40"
          r="36"
          stroke="#334155"
          strokeWidth="8"
          fill="transparent"
        />
        <circle
          cx="40"
          cy="40"
          r="36"
          stroke={getColor()}
          strokeWidth="8"
          fill="transparent"
          strokeDasharray={circumference}
          strokeDashoffset={strokeDashoffset}
          className="transition-all duration-500"
          style={{ strokeLinecap: "round" }}
        />
      </svg>
      <div className="absolute inset-0 flex items-center justify-center">
        <span className="text-lg font-bold text-white">{value.toFixed(2)}</span>
      </div>
    </div>
  )
}

// Neon Badge Component
function NeonBadge({ children, color }: { children: React.ReactNode; color: "green" | "orange" | "red" | "cyan" | "purple" }) {
  const colorClasses = {
    green: "bg-emerald-500/20 text-emerald-400 border-emerald-500/50 shadow-[0_0_10px_rgba(16,185,129,0.3)]",
    orange: "bg-orange-500/20 text-orange-400 border-orange-500/50 shadow-[0_0_10px_rgba(249,115,22,0.3)]",
    red: "bg-red-500/20 text-red-400 border-red-500/50 shadow-[0_0_10px_rgba(239,68,68,0.3)]",
    cyan: "bg-cyan-500/20 text-cyan-400 border-cyan-500/50 shadow-[0_0_10px_rgba(6,182,212,0.3)]",
    purple: "bg-purple-500/20 text-purple-400 border-purple-500/50 shadow-[0_0_10px_rgba(168,85,247,0.3)]",
  }

  return (
    <span className={`px-2 py-0.5 text-xs font-medium border rounded-full ${colorClasses[color]}`}>
      {children}
    </span>
  )
}

// SOTU Logo Component
function SotuLogo({ size = 24 }: { size?: number }) {
  return (
    <div
      className="flex items-center justify-center bg-gradient-to-br from-cyan-500 to-purple-600 rounded-lg"
      style={{ width: size, height: size }}
    >
      <span
        className="font-bold text-white"
        style={{ fontSize: size * 0.45, lineHeight: 1 }}
      >
        SOTU
      </span>
    </div>
  )
}

export function OverviewStats() {
  const getNetworkStatus = () => {
    if (stats.ifMoyen >= 0.7) return { text: "Optimal", color: "green" as const }
    if (stats.ifMoyen >= 0.4) return { text: "Dégradé", color: "orange" as const }
    return { text: "Critique", color: "red" as const }
  }

  const getTendanceIcon = () => {
    if (stats.tendance === "stable") return <Activity className="h-4 w-4 text-gray-400" />
    if (stats.tendance === "up") return <TrendingUp className="h-4 w-4 text-emerald-400" />
    return <TrendingDown className="h-4 w-4 text-red-400" />
  }

  const status = getNetworkStatus()

  return (
    <div className="space-y-4">
      {/* Health Gauge Row */}
      <div className="grid gap-4 md:grid-cols-3">
        <Card className="bg-[#1e293b] border-gray-700">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-gray-300 flex items-center gap-2">
              <SotuLogo size={20} />
              Network Health
            </CardTitle>
          </CardHeader>
          <CardContent className="flex items-center justify-between">
            <CircularGauge value={stats.ifMoyen} />
            <div className="flex flex-col gap-1">
              <NeonBadge color={status.color}>{status.text}</NeonBadge>
              <span className="text-xs text-gray-400">Indice de Fluidité</span>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-[#1e293b] border-gray-700">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-gray-300 flex items-center gap-2">
              <AlertCircle className="h-4 w-4 text-red-400" />
              Point Noir Actif
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              <p className="text-sm font-bold text-red-400 truncate">{stats.routePlusChargee}</p>
              <div className="flex items-center gap-2">
                <NeonBadge color="orange">{stats.vitesseRoutePlusChargee} km/h</NeonBadge>
                <span className="text-xs text-gray-400">vitesse moyenne</span>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-[#1e293b] border-gray-700">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-gray-300 flex items-center gap-2">
              {getTendanceIcon()}
              Tendance Globale
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center justify-between">
              <div>
                <p className="text-2xl font-bold text-white capitalize">{stats.tendance}</p>
                <p className="text-xs text-gray-400">dernière heure</p>
              </div>
              <NeonBadge color={stats.tendance === "stable" ? "purple" : stats.tendance === "up" ? "green" : "orange"}>
                {stats.vitesseMoyenne} km/h
              </NeonBadge>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Stats Grid */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card className="bg-[#1e293b] border-gray-700">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-gray-300">Vitesse Moyenne</CardTitle>
            <Car className="h-4 w-4 text-cyan-400" />
          </CardHeader>
          <CardContent>
            <div className="flex items-center justify-between">
              <div>
                <div className="text-2xl font-bold text-white">{stats.vitesseMoyenne} km/h</div>
                <p className="text-xs text-gray-400">Sur {stats.nbVoies} axes</p>
              </div>
              <NeonBadge color="cyan">Actif</NeonBadge>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-[#1e293b] border-gray-700">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-gray-300">Taux d'Occupation</CardTitle>
            <Activity className="h-4 w-4 text-purple-400" />
          </CardHeader>
          <CardContent>
            <div className="flex items-center justify-between">
              <div>
                <div className="text-2xl font-bold text-white">{stats.occupationMoyenne}%</div>
                <p className="text-xs text-gray-400">Moyenne capteurs</p>
              </div>
              <NeonBadge color={stats.occupationMoyenne > 50 ? "orange" : "green"}>
                {stats.occupationMoyenne > 50 ? "Élevé" : "Normal"}
              </NeonBadge>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-[#1e293b] border-gray-700">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-gray-300">Capteurs Actifs</CardTitle>
            <MapPin className="h-4 w-4 text-emerald-400" />
          </CardHeader>
          <CardContent>
            <div className="flex items-center justify-between">
              <div>
                <div className="text-2xl font-bold text-white">{stats.nbCapteurs}</div>
                <p className="text-xs text-gray-400">{stats.totalMesures.toLocaleString()} mesures</p>
              </div>
              <NeonBadge color="green">En ligne</NeonBadge>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-[#1e293b] border-gray-700">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-gray-300">Indice de Fluidité</CardTitle>
            <SotuLogo size={20} />
          </CardHeader>
          <CardContent>
            <div className="flex items-center justify-between">
              <div>
                <div className="text-2xl font-bold text-white">{stats.ifMoyen.toFixed(3)}</div>
                <p className="text-xs text-gray-400">
                  {stats.ifMoyen >= 0.7 ? "Trafic fluide" : stats.ifMoyen >= 0.4 ? "Trafic dense" : "Congestion"}
                </p>
              </div>
              <NeonBadge color={status.color}>{status.text}</NeonBadge>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}

