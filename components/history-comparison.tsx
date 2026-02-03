"use client";

import { useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Calendar, TrendingUp, TrendingDown, Minus, BarChart3 } from "lucide-react";
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from "recharts";

interface ComparisonData {
  period: string;
  ifMoyen: number;
  vitesseMoyenne: number;
  tauxOccupation: number;
  nbCongestions: number;
}

export function HistoryComparison() {
  const [period, setPeriod] = useState("day");
  const [selectedMetric, setSelectedMetric] = useState("ifMoyen");

  // Données simulées pour différentes périodes
  const generateComparisonData = (periodType: string) => {
    const today: ComparisonData = {
      period: "Aujourd'hui",
      ifMoyen: 0.587,
      vitesseMoyenne: 48.3,
      tauxOccupation: 0.42,
      nbCongestions: 12,
    };

    let comparison: ComparisonData;
    if (periodType === "day") {
      comparison = {
        period: "Hier",
        ifMoyen: 0.612,
        vitesseMoyenne: 51.2,
        tauxOccupation: 0.38,
        nbCongestions: 8,
      };
    } else if (periodType === "week") {
      comparison = {
        period: "Semaine dernière",
        ifMoyen: 0.598,
        vitesseMoyenne: 49.8,
        tauxOccupation: 0.40,
        nbCongestions: 10,
      };
    } else {
      comparison = {
        period: "Mois dernier",
        ifMoyen: 0.605,
        vitesseMoyenne: 50.5,
        tauxOccupation: 0.39,
        nbCongestions: 9,
      };
    }

    return { today, comparison };
  };

  const { today, comparison } = generateComparisonData(period);

  const calculateChange = (todayVal: number, compVal: number) => {
    const change = ((todayVal - compVal) / compVal) * 100;
    return {
      value: Math.abs(change).toFixed(1),
      isPositive: change > 0,
      isNeutral: change === 0,
    };
  };

  // Données pour le graphique historique
  const historicalData = [
    { time: "00:00", today: 0.85, previous: 0.82 },
    { time: "04:00", today: 0.80, previous: 0.78 },
    { time: "08:00", today: 0.35, previous: 0.40 },
    { time: "12:00", today: 0.65, previous: 0.68 },
    { time: "16:00", today: 0.55, previous: 0.58 },
    { time: "20:00", today: 0.75, previous: 0.72 },
    { time: "24:00", today: 0.82, previous: 0.80 },
  ];

  const ifChange = calculateChange(today.ifMoyen, comparison.ifMoyen);
  const speedChange = calculateChange(today.vitesseMoyenne, comparison.vitesseMoyenne);
  const occupationChange = calculateChange(today.tauxOccupation, comparison.tauxOccupation);
  const congestionChange = calculateChange(today.nbCongestions, comparison.nbCongestions);

  const getChangeIcon = (change: { isPositive: boolean; isNeutral: boolean }) => {
    if (change.isNeutral) return <Minus className="h-4 w-4" />;
    return change.isPositive ? (
      <TrendingUp className="h-4 w-4 text-emerald-400" />
    ) : (
      <TrendingDown className="h-4 w-4 text-red-400" />
    );
  };

  const getChangeColor = (change: { isPositive: boolean; isNeutral: boolean }, metric: string) => {
    if (change.isNeutral) return "text-gray-400";
    // Pour IF et vitesse, positif = mieux, pour occupation et congestions, négatif = mieux
    if (metric === "ifMoyen" || metric === "vitesseMoyenne") {
      return change.isPositive ? "text-emerald-400" : "text-red-400";
    } else {
      return change.isPositive ? "text-red-400" : "text-emerald-400";
    }
  };

  return (
    <Card className="bg-[#1e293b] border-gray-700">
      <CardHeader>
        <CardTitle className="text-white flex items-center gap-2">
          <BarChart3 className="h-5 w-5 text-cyan-400" />
          Historique et Comparaisons
        </CardTitle>
        <CardDescription className="text-gray-400">
          Comparez les performances actuelles avec les périodes précédentes
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Sélecteur de période */}
        <div className="flex items-center gap-2">
          <Calendar className="h-4 w-4 text-gray-400" />
          <Select value={period} onValueChange={setPeriod}>
            <SelectTrigger className="w-[200px] bg-[#0f172a] border-gray-700 text-white">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="day">Comparer avec hier</SelectItem>
              <SelectItem value="week">Comparer avec semaine dernière</SelectItem>
              <SelectItem value="month">Comparer avec mois dernier</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {/* Métriques comparatives */}
        <div className="grid grid-cols-2 gap-4">
          {/* IF Moyen */}
          <div className="bg-[#0f172a] p-4 rounded-lg border border-gray-700">
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm text-gray-400">IF Moyen</span>
              {getChangeIcon(ifChange)}
            </div>
            <div className="flex items-baseline gap-2">
              <span className="text-2xl font-bold text-white">{today.ifMoyen.toFixed(3)}</span>
              <span className={`text-sm ${getChangeColor(ifChange, "ifMoyen")}`}>
                {ifChange.isPositive ? "+" : "-"}
                {ifChange.value}%
              </span>
            </div>
            <div className="text-xs text-gray-500 mt-1">
              {comparison.period}: {comparison.ifMoyen.toFixed(3)}
            </div>
          </div>

          {/* Vitesse Moyenne */}
          <div className="bg-[#0f172a] p-4 rounded-lg border border-gray-700">
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm text-gray-400">Vitesse Moyenne</span>
              {getChangeIcon(speedChange)}
            </div>
            <div className="flex items-baseline gap-2">
              <span className="text-2xl font-bold text-white">{today.vitesseMoyenne.toFixed(1)}</span>
              <span className="text-xs text-gray-400">km/h</span>
              <span className={`text-sm ${getChangeColor(speedChange, "vitesseMoyenne")}`}>
                {speedChange.isPositive ? "+" : "-"}
                {speedChange.value}%
              </span>
            </div>
            <div className="text-xs text-gray-500 mt-1">
              {comparison.period}: {comparison.vitesseMoyenne.toFixed(1)} km/h
            </div>
          </div>

          {/* Taux Occupation */}
          <div className="bg-[#0f172a] p-4 rounded-lg border border-gray-700">
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm text-gray-400">Taux Occupation</span>
              {getChangeIcon(occupationChange)}
            </div>
            <div className="flex items-baseline gap-2">
              <span className="text-2xl font-bold text-white">{(today.tauxOccupation * 100).toFixed(1)}</span>
              <span className="text-xs text-gray-400">%</span>
              <span className={`text-sm ${getChangeColor(occupationChange, "tauxOccupation")}`}>
                {occupationChange.isPositive ? "+" : "-"}
                {occupationChange.value}%
              </span>
            </div>
            <div className="text-xs text-gray-500 mt-1">
              {comparison.period}: {(comparison.tauxOccupation * 100).toFixed(1)}%
            </div>
          </div>

          {/* Nombre de Congestions */}
          <div className="bg-[#0f172a] p-4 rounded-lg border border-gray-700">
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm text-gray-400">Congestions</span>
              {getChangeIcon(congestionChange)}
            </div>
            <div className="flex items-baseline gap-2">
              <span className="text-2xl font-bold text-white">{today.nbCongestions}</span>
              <span className={`text-sm ${getChangeColor(congestionChange, "nbCongestions")}`}>
                {congestionChange.isPositive ? "+" : "-"}
                {congestionChange.value}%
              </span>
            </div>
            <div className="text-xs text-gray-500 mt-1">
              {comparison.period}: {comparison.nbCongestions}
            </div>
          </div>
        </div>

        {/* Graphique historique */}
        <div className="bg-[#0f172a] p-4 rounded-lg border border-gray-700">
          <h4 className="text-white font-semibold mb-4">Évolution sur 24h</h4>
          <ResponsiveContainer width="100%" height={200}>
            <LineChart data={historicalData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
              <XAxis dataKey="time" stroke="#9ca3af" />
              <YAxis stroke="#9ca3af" />
              <Tooltip
                contentStyle={{
                  backgroundColor: "#1e293b",
                  border: "1px solid #374151",
                  borderRadius: "8px",
                  color: "#fff",
                }}
              />
              <Legend />
              <Line
                type="monotone"
                dataKey="today"
                stroke="#06b6d4"
                strokeWidth={2}
                name="Aujourd'hui"
                dot={{ fill: "#06b6d4", r: 4 }}
              />
              <Line
                type="monotone"
                dataKey="previous"
                stroke="#6b7280"
                strokeWidth={2}
                strokeDasharray="5 5"
                name={comparison.period}
                dot={{ fill: "#6b7280", r: 4 }}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </CardContent>
    </Card>
  );
}
