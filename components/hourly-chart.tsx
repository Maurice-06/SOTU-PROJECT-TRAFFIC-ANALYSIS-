"use client"

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import {
  Area,
  AreaChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  XAxis,
  YAxis,
  Brush,
} from "recharts"
import { ChartContainer, ChartTooltip, ChartTooltipContent } from "@/components/ui/chart"

// Enhanced hourly data with pollution metrics
const hourlyData = [
  { heure: "0h", vitesse: 52.3, occupation: 15, if: 0.72, debit: 450, pollution: 25 },
  { heure: "1h", vitesse: 55.1, occupation: 12, if: 0.78, debit: 380, pollution: 20 },
  { heure: "2h", vitesse: 57.2, occupation: 10, if: 0.82, debit: 320, pollution: 18 },
  { heure: "3h", vitesse: 58.5, occupation: 8, if: 0.85, debit: 280, pollution: 15 },
  { heure: "4h", vitesse: 56.8, occupation: 11, if: 0.8, debit: 350, pollution: 22 },
  { heure: "5h", vitesse: 48.2, occupation: 22, if: 0.62, debit: 680, pollution: 35 },
  { heure: "6h", vitesse: 38.5, occupation: 38, if: 0.43, debit: 1200, pollution: 58 },
  { heure: "7h", vitesse: 28.3, occupation: 52, if: 0.28, debit: 1850, pollution: 85 },
  { heure: "8h", vitesse: 25.1, occupation: 61, if: 0.22, debit: 2100, pollution: 95 },
  { heure: "9h", vitesse: 32.5, occupation: 45, if: 0.38, debit: 1580, pollution: 68 },
  { heure: "10h", vitesse: 42.8, occupation: 32, if: 0.55, debit: 980, pollution: 45 },
  { heure: "11h", vitesse: 45.2, occupation: 28, if: 0.61, debit: 850, pollution: 38 },
  { heure: "12h", vitesse: 41.5, occupation: 35, if: 0.52, debit: 1100, pollution: 52 },
  { heure: "13h", vitesse: 43.8, occupation: 31, if: 0.57, debit: 920, pollution: 42 },
  { heure: "14h", vitesse: 46.2, occupation: 27, if: 0.63, debit: 780, pollution: 35 },
  { heure: "15h", vitesse: 44.5, occupation: 30, if: 0.59, debit: 880, pollution: 40 },
  { heure: "16h", vitesse: 38.2, occupation: 42, if: 0.45, debit: 1350, pollution: 62 },
  { heure: "17h", vitesse: 27.5, occupation: 58, if: 0.25, debit: 1950, pollution: 88 },
  { heure: "18h", vitesse: 24.8, occupation: 63, if: 0.21, debit: 2200, pollution: 98 },
  { heure: "19h", vitesse: 31.2, occupation: 48, if: 0.35, debit: 1550, pollution: 65 },
  { heure: "20h", vitesse: 42.5, occupation: 28, if: 0.58, debit: 820, pollution: 38 },
  { heure: "21h", vitesse: 48.3, occupation: 22, if: 0.67, debit: 650, pollution: 30 },
  { heure: "22h", vitesse: 51.2, occupation: 18, if: 0.73, debit: 520, pollution: 26 },
  { heure: "23h", vitesse: 53.5, occupation: 14, if: 0.77, debit: 460, pollution: 23 },
]

// Peak hours for shading
const peakHours = [7, 8, 17, 18, 19]

// Pollution threshold
const POLLUTION_THRESHOLD = 70

interface HourlyChartProps {
  compact?: boolean
}

export function HourlyChart({ compact = false }: HourlyChartProps) {
  // Check for pollution alerts
  const highPollutionHours = hourlyData.filter((h) => h.pollution > POLLUTION_THRESHOLD)
  const hasPollutionAlert = highPollutionHours.length > 0

  // Custom tooltip for dual axis
  const CustomTooltip = ({ active, payload, label }: any) => {
    if (active && payload && payload.length) {
      const data = payload[0].payload
      const isPeakHour = peakHours.includes(parseInt(label.replace("h", "")))

      return (
        <div className="bg-[#1e293b] border border-gray-600 p-4 rounded-lg shadow-xl">
          <p className="font-bold text-white mb-2">{label}</p>
          <div className="space-y-1 text-sm">
            <p className="text-cyan-400">
              <span className="font-medium">Débit:</span> {data.debit} véh/h
            </p>
            <p className="text-purple-400">
              <span className="font-medium">Pollution:</span> {data.pollution}%
            </p>
            <p className="text-emerald-400">
              <span className="font-medium">Vitesse:</span> {data.vitesse} km/h
            </p>
            <p className="text-amber-400">
              <span className="font-medium">Occupation:</span> {data.occupation}%
            </p>
            <p className="text-gray-400">
              <span className="font-medium">IF:</span> {data.if.toFixed(3)}
            </p>
          </div>
          {isPeakHour && (
            <div className="mt-2 p-1 bg-red-500/20 rounded text-xs text-red-400 text-center font-medium">
              ⏰ Heure de pointe
            </div>
          )}
          {data.pollution > POLLUTION_THRESHOLD && (
            <div className="mt-2 p-1 bg-red-500/20 rounded text-xs text-red-400 text-center font-medium animate-pulse">
              ⚠️ Pollution critique !
            </div>
          )}
        </div>
      )
    }
    return null
  }

  // Custom Dot for highlighting peak hours
  const CustomDot = (props: any) => {
    const { cx, cy, payload } = props
    const isPeakHour = peakHours.includes(parseInt(payload.heure.replace("h", "")))
    const isHighPollution = payload.pollution > POLLUTION_THRESHOLD

    if (isHighPollution) {
      return (
        <circle
          cx={cx}
          cy={cy}
          r={8}
          fill="#ef4444"
          stroke="#fff"
          strokeWidth={2}
          className="animate-pulse"
        />
      )
    }
    if (isPeakHour) {
      return <circle cx={cx} cy={cy} r={5} fill="#f59e0b" />
    }
    return null
  }

  if (compact) {
    return (
      <ChartContainer
        config={{
          debit: {
            label: "Débit (véh/h)",
            color: "hsl(187, 100%, 42%)",
          },
          pollution: {
            label: "Pollution (%)",
            color: "hsl(280, 100%, 60%)",
          },
        }}
        className="h-[250px]"
      >
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={hourlyData} margin={{ top: 5, right: 30, left: 20, bottom: 5 }}>
            <CartesianGrid strokeDasharray="3 3" className="stroke-gray-700" />
            <XAxis dataKey="heure" className="text-xs fill-gray-400" interval={2} />
            <YAxis yAxisId="left" className="text-xs fill-gray-400" />
            <YAxis yAxisId="right" orientation="right" className="text-xs fill-gray-400" />
            <ChartTooltip content={<CustomTooltip />} />
            <Legend />
            <Line
              yAxisId="left"
              type="monotone"
              dataKey="debit"
              stroke="var(--color-debit)"
              strokeWidth={2}
              dot={<CustomDot />}
              activeDot={{ r: 8 }}
            />
            <Line
              yAxisId="right"
              type="monotone"
              dataKey="pollution"
              stroke="var(--color-pollution)"
              strokeWidth={2}
              strokeDasharray="5 5"
            />
          </LineChart>
        </ResponsiveContainer>
      </ChartContainer>
    )
  }

  return (
    <Card className="bg-[#1e293b] border-gray-700">
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="text-white flex items-center gap-2">
              <svg className="h-5 w-5 text-cyan-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M3 3v18h18" />
                <path d="M7 16l4-4 4 4 5-6" />
              </svg>
              Analyse Temporelle et Corrélations
            </CardTitle>
            <CardDescription className="text-gray-400">
              Débit véhicules vs Taux d'occupation (proxy pollution) - Double axe Y
            </CardDescription>
          </div>
          {hasPollutionAlert && (
            <div className="bg-red-500/20 border border-red-500/50 px-3 py-1 rounded-full animate-pulse">
              <span className="text-red-400 text-sm font-medium">⚠️ Alerte Pollution</span>
            </div>
          )}
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Pollution Alert Banner */}
        {hasPollutionAlert && (
          <div className="bg-gradient-to-r from-red-500/20 via-orange-500/20 to-red-500/20 border border-red-500/30 rounded-lg p-4">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-red-500/20 rounded-lg">
                <svg className="h-5 w-5 text-red-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                </svg>
              </div>
              <div>
                <p className="text-white font-medium">Recommandation de Réduction de Vitesse</p>
                <p className="text-sm text-gray-400">
                  Pollution critique détectée à {highPollutionHours.map((h) => h.heure).join(", ")}
                  {' - '}Envisager une réduction de la vitesse limite sur les axes concernés
                </p>
              </div>
            </div>
          </div>
        )}

        <ChartContainer
          config={{
            debit: {
              label: "Débit (véh/h)",
              color: "hsl(187, 100%, 42%)",
            },
            pollution: {
              label: "Pollution (%)",
              color: "hsl(280, 100%, 60%)",
            },
            if: {
              label: "Indice de Fluidité",
              color: "hsl(142, 71%, 45%)",
            },
          }}
          className="h-[400px]"
        >
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={hourlyData} margin={{ top: 5, right: 30, left: 20, bottom: 5 }}>
              <defs>
                {/* Gradient for pollution area */}
                <linearGradient id="pollutionGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="rgba(139, 92, 246, 0.5)" />
                  <stop offset="95%" stopColor="rgba(139, 92, 246, 0)" />
                </linearGradient>
                {/* Gradient for debit area */}
                <linearGradient id="debitGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="rgba(6, 182, 212, 0.5)" />
                  <stop offset="95%" stopColor="rgba(6, 182, 212, 0)" />
                </linearGradient>
              </defs>

              {/* Peak hours shading - background rectangles */}
              <rect
                x={hourlyData.findIndex((d) => d.heure === "7h") * (100 / 24) + "%"}
                y="0"
                width={(3 * 100) / 24 + "%"}
                height="100%"
                fill="rgba(239, 68, 68, 0.1)"
              />
              <rect
                x={hourlyData.findIndex((d) => d.heure === "17h") * (100 / 24) + "%"}
                y="0"
                width={(3 * 100) / 24 + "%"}
                height="100%"
                fill="rgba(239, 68, 68, 0.1)"
              />

              <CartesianGrid strokeDasharray="3 3" className="stroke-gray-700" />
              <XAxis dataKey="heure" className="text-xs fill-gray-400" interval={1} />
              <YAxis yAxisId="left" className="text-xs fill-gray-400" />
              <YAxis yAxisId="right" orientation="right" className="text-xs fill-gray-400" />

              <ChartTooltip content={<CustomTooltip />} />
              <Legend />

              {/* Peak hours labels */}
              <text x="8%" y="15%" className="text-xs fill-red-400 font-medium">7h-9h</text>
              <text x="72%" y="15%" className="text-xs fill-red-400 font-medium">17h-19h</text>

              <Area
                yAxisId="left"
                type="monotone"
                dataKey="debit"
                stroke="var(--color-debit)"
                fill="url(#debitGradient)"
                strokeWidth={2}
                name="Débit (véh/h)"
                dot={<CustomDot />}
              />
              <Area
                yAxisId="right"
                type="monotone"
                dataKey="pollution"
                stroke="var(--color-pollution)"
                fill="url(#pollutionGradient)"
                strokeWidth={2}
                strokeDasharray="5 5"
                name="Pollution (%)"
              />

              {/* Pollution threshold line */}
              <ReferenceLine
                yAxisId="right"
                y={POLLUTION_THRESHOLD}
                stroke="#ef4444"
                strokeDasharray="3 3"
                label={{
                  value: "Seuil Critique",
                  position: "right",
                  fill: "#ef4444",
                  fontSize: 12,
                }}
              />

              {/* IF reference line */}
              <ReferenceLine
                yAxisId="right"
                y={40}
                stroke="#f59e0b"
                strokeDasharray="3 3"
                label={{
                  value: "IF=0.4",
                  position: "insideTopRight",
                  fill: "#f59e0b",
                  fontSize: 10,
                }}
              />

              <Brush dataKey="heure" height={30} stroke="#6366f1" />
            </AreaChart>
          </ResponsiveContainer>
        </ChartContainer>

        {/* Legend with additional info */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 bg-[#0f172a] p-4 rounded-lg border border-gray-700">
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 rounded-full bg-cyan-400" />
            <div>
              <p className="text-xs text-gray-400">Débit Max</p>
              <p className="text-sm font-semibold text-white">2,200 véh/h</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 rounded-full bg-purple-400" />
            <div>
              <p className="text-xs text-gray-400">Pollution Max</p>
              <p className="text-sm font-semibold text-white">98%</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 rounded-full bg-red-400" />
            <div>
              <p className="text-xs text-gray-400">Heures Critiques</p>
              <p className="text-sm font-semibold text-white">5 périodes</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 rounded-full bg-emerald-400" />
            <div>
              <p className="text-xs text-gray-400">Heure la Plus Fluide</p>
              <p className="text-sm font-semibold text-white">3h - IF 0.85</p>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}

