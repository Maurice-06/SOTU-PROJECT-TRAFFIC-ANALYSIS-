"use client";

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Clock, Route, TrendingUp, TrendingDown } from "lucide-react";
import { useState, useEffect } from "react";

interface TravelTimeData {
  segment_length_km: number;
  current_time_minutes: number;
  predicted_time_minutes?: number;
  optimal_time_minutes: number;
  delay_minutes: number;
  variation_minutes?: number;
  estimation_time: string;
}

export function TravelTimeEstimator() {
  const [segmentLength, setSegmentLength] = useState(5.0);
  const [currentIF, setCurrentIF] = useState(0.5);
  const [predictedIF, setPredictedIF] = useState<number | undefined>(undefined);
  const [speedLimit, setSpeedLimit] = useState(50.0);
  const [estimate, setEstimate] = useState<TravelTimeData | null>(null);
  const [loading, setLoading] = useState(false);

  const calculateEstimate = async () => {
    setLoading(true);
    try {
      // TODO: Remplacer par l'appel API réel
      // const response = await fetch("http://localhost:8000/api/travel-time", {
      //   method: "POST",
      //   headers: { "Content-Type": "application/json" },
      //   body: JSON.stringify({
      //     segment_length_km: segmentLength,
      //     current_fluidity_index: currentIF,
      //     predicted_fluidity_index: predictedIF,
      //     speed_limit: speedLimit
      //   })
      // })
      // const data = await response.json()

      // Simulation pour le moment
      const currentSpeed = speedLimit * currentIF * (0.7 + currentIF * 0.4);
      const currentTime =
        (segmentLength /
          Math.max(5, Math.min(currentSpeed, speedLimit * 1.2))) *
        60;
      const optimalTime = (segmentLength / (speedLimit * 0.9)) * 60;

      let predictedTime: number | undefined;
      if (predictedIF !== undefined) {
        const predSpeed = speedLimit * predictedIF * (0.7 + predictedIF * 0.4);
        predictedTime =
          (segmentLength / Math.max(5, Math.min(predSpeed, speedLimit * 1.2))) *
          60;
      }

      const mockEstimate: TravelTimeData = {
        segment_length_km: segmentLength,
        current_time_minutes: currentTime,
        predicted_time_minutes: predictedTime,
        optimal_time_minutes: optimalTime,
        delay_minutes: currentTime - optimalTime,
        variation_minutes:
          predictedTime !== undefined ? predictedTime - currentTime : undefined,
        estimation_time: new Date().toISOString(),
      };

      setEstimate(mockEstimate);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    calculateEstimate();
  }, []);

  const formatTime = (minutes: number) => {
    const hours = Math.floor(minutes / 60);
    const mins = Math.floor(minutes % 60);
    if (hours > 0) {
      return `${hours}h ${mins}min`;
    }
    return `${mins}min`;
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Route className="h-5 w-5" />
          Estimation du Temps de Trajet
        </CardTitle>
        <CardDescription>
          Calculez le temps de trajet basé sur l'IF actuel et prévu
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Formulaire */}
        <div className="grid gap-4 md:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="length">Longueur du segment (km)</Label>
            <Input
              id="length"
              type="number"
              step="0.1"
              min="0.1"
              value={segmentLength}
              onChange={(e) =>
                setSegmentLength(parseFloat(e.target.value) || 0)
              }
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="speed-limit">Vitesse limite (km/h)</Label>
            <Input
              id="speed-limit"
              type="number"
              step="5"
              min="20"
              max="120"
              value={speedLimit}
              onChange={(e) => setSpeedLimit(parseFloat(e.target.value) || 50)}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="current-if">IF Actuel</Label>
            <Input
              id="current-if"
              type="number"
              step="0.01"
              min="0"
              max="1"
              value={currentIF}
              onChange={(e) => setCurrentIF(parseFloat(e.target.value) || 0)}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="predicted-if">IF Prévu (optionnel)</Label>
            <Input
              id="predicted-if"
              type="number"
              step="0.01"
              min="0"
              max="1"
              value={predictedIF ?? ""}
              onChange={(e) =>
                setPredictedIF(
                  e.target.value ? parseFloat(e.target.value) : undefined
                )
              }
              placeholder="Laissez vide si non disponible"
            />
          </div>
        </div>

        <Button
          onClick={calculateEstimate}
          disabled={loading}
          className="w-full"
        >
          {loading ? "Calcul en cours..." : "Calculer"}
        </Button>

        {/* Résultats */}
        {estimate && (
          <div className="space-y-4 pt-4 border-t">
            <div className="grid gap-4 md:grid-cols-2">
              {/* Temps actuel */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-sm text-muted-foreground">
                    Temps actuel
                  </span>
                  <Badge variant="default">
                    {formatTime(estimate.current_time_minutes)}
                  </Badge>
                </div>
                <div className="text-2xl font-bold">
                  {formatTime(estimate.current_time_minutes)}
                </div>
              </div>

              {/* Temps optimal */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-sm text-muted-foreground">
                    Temps optimal
                  </span>
                  <Badge variant="secondary">
                    {formatTime(estimate.optimal_time_minutes)}
                  </Badge>
                </div>
                <div className="text-2xl font-bold text-muted-foreground">
                  {formatTime(estimate.optimal_time_minutes)}
                </div>
              </div>
            </div>

            {/* Délai */}
            <div className="p-4 rounded-lg bg-muted">
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium">Délai estimé</span>
                <div className="flex items-center gap-2">
                  {estimate.delay_minutes > 0 ? (
                    <TrendingUp className="h-4 w-4 text-orange-500" />
                  ) : null}
                  <span
                    className={
                      estimate.delay_minutes > 0
                        ? "text-orange-500 font-bold"
                        : "text-green-500 font-bold"
                    }
                  >
                    {estimate.delay_minutes > 0 ? "+" : ""}
                    {formatTime(estimate.delay_minutes)}
                  </span>
                </div>
              </div>
            </div>

            {/* Prédiction si disponible */}
            {estimate.predicted_time_minutes !== undefined && (
              <div className="p-4 rounded-lg border">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm font-medium">
                    Temps prévu (dans 30min)
                  </span>
                  <Badge>{formatTime(estimate.predicted_time_minutes)}</Badge>
                </div>
                {estimate.variation_minutes !== undefined && (
                  <div className="flex items-center gap-2 text-sm">
                    {estimate.variation_minutes > 0 ? (
                      <TrendingDown className="h-4 w-4 text-red-500" />
                    ) : estimate.variation_minutes < 0 ? (
                      <TrendingUp className="h-4 w-4 text-green-500" />
                    ) : null}
                    <span
                      className={
                        estimate.variation_minutes > 0
                          ? "text-red-500"
                          : estimate.variation_minutes < 0
                          ? "text-green-500"
                          : ""
                      }
                    >
                      {estimate.variation_minutes > 0 ? "+" : ""}
                      {formatTime(estimate.variation_minutes)} par rapport à
                      maintenant
                    </span>
                  </div>
                )}
              </div>
            )}

            {/* Informations */}
            <div className="flex items-center gap-2 text-xs text-muted-foreground pt-2 border-t">
              <Clock className="h-3 w-3" />
              <span>
                Estimé le{" "}
                {new Date(estimate.estimation_time).toLocaleString("fr-FR")}
              </span>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
