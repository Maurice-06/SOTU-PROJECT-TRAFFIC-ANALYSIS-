"use client";

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import {
  TrendingUp,
  TrendingDown,
  Clock,
  AlertTriangle,
  Activity,
} from "lucide-react";
import { useEffect, useState } from "react";

interface PredictionData {
  predicted_fluidity_index: number;
  predicted_state: string;
  confidence: number;
  prediction_time: string;
  horizon_minutes: number;
}

interface PredictionPanelProps {
  voieId?: string;
  currentFluidityIndex?: number;
}

export function PredictionPanel({
  voieId = "voie_001",
  currentFluidityIndex,
}: PredictionPanelProps) {
  const [prediction, setPrediction] = useState<PredictionData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchPrediction = async () => {
      try {
        setLoading(true);
        // TODO: Remplacer par l'appel API réel
        // const response = await fetch(`http://localhost:8000/api/predictions/${voieId}`)
        // const data = await response.json()

        // Simulation pour le moment
        const mockPrediction: PredictionData = {
          predicted_fluidity_index: 0.42,
          predicted_state: "Dense",
          confidence: 0.78,
          prediction_time: new Date().toISOString(),
          horizon_minutes: 30,
        };

        setPrediction(mockPrediction);
        setError(null);
      } catch (err) {
        setError("Impossible de charger la prédiction");
        console.error(err);
      } finally {
        setLoading(false);
      }
    };

    fetchPrediction();
    // Rafraîchir toutes les 5 minutes
    const interval = setInterval(fetchPrediction, 5 * 60 * 1000);
    return () => clearInterval(interval);
  }, [voieId]);

  if (loading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Prédiction de Congestion</CardTitle>
          <CardDescription>Chargement...</CardDescription>
        </CardHeader>
      </Card>
    );
  }

  if (error || !prediction) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Prédiction de Congestion</CardTitle>
          <CardDescription>Horizon: 30 minutes</CardDescription>
        </CardHeader>
        <CardContent>
          <Alert variant="destructive">
            <AlertTriangle className="h-4 w-4" />
            <AlertTitle>Erreur</AlertTitle>
            <AlertDescription>
              {error || "Données de prédiction non disponibles"}
            </AlertDescription>
          </Alert>
        </CardContent>
      </Card>
    );
  }

  const getStateColor = (state: string) => {
    switch (state.toLowerCase()) {
      case "fluide":
        return "bg-green-500";
      case "dense":
        return "bg-yellow-500";
      case "congestionné":
        return "bg-orange-500";
      case "bloqué":
        return "bg-red-500";
      default:
        return "bg-gray-500";
    }
  };

  const getTrendIcon = () => {
    if (currentFluidityIndex !== undefined) {
      if (prediction.predicted_fluidity_index > currentFluidityIndex) {
        return <TrendingUp className="h-4 w-4 text-green-500" />;
      } else if (prediction.predicted_fluidity_index < currentFluidityIndex) {
        return <TrendingDown className="h-4 w-4 text-red-500" />;
      }
    }
    return null;
  };

  const variation =
    currentFluidityIndex !== undefined
      ? prediction.predicted_fluidity_index - currentFluidityIndex
      : null;

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="flex items-center gap-2">
              <Activity className="h-5 w-5" />
              Prédiction de Congestion
            </CardTitle>
            <CardDescription>
              Horizon: {prediction.horizon_minutes} minutes
            </CardDescription>
          </div>
          {getTrendIcon()}
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Indice de Fluidité Prévu */}
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-sm text-muted-foreground">
              Indice de Fluidité prévu
            </span>
            <Badge className={getStateColor(prediction.predicted_state)}>
              {prediction.predicted_state}
            </Badge>
          </div>
          <div className="text-3xl font-bold">
            {prediction.predicted_fluidity_index.toFixed(3)}
          </div>

          {variation !== null && (
            <div className="flex items-center gap-2 text-sm">
              {variation > 0 ? (
                <TrendingUp className="h-4 w-4 text-green-500" />
              ) : variation < 0 ? (
                <TrendingDown className="h-4 w-4 text-red-500" />
              ) : null}
              <span
                className={
                  variation > 0
                    ? "text-green-500"
                    : variation < 0
                    ? "text-red-500"
                    : "text-muted-foreground"
                }
              >
                {variation > 0 ? "+" : ""}
                {variation.toFixed(3)} par rapport à l'actuel
              </span>
            </div>
          )}
        </div>

        {/* Barre de progression */}
        <div className="space-y-2">
          <div className="flex items-center justify-between text-sm">
            <span className="text-muted-foreground">Confiance</span>
            <span className="font-medium">
              {(prediction.confidence * 100).toFixed(0)}%
            </span>
          </div>
          <div className="w-full bg-secondary rounded-full h-2">
            <div
              className="bg-primary h-2 rounded-full transition-all"
              style={{ width: `${prediction.confidence * 100}%` }}
            />
          </div>
        </div>

        {/* Informations supplémentaires */}
        <div className="flex items-center gap-4 text-sm text-muted-foreground pt-2 border-t">
          <div className="flex items-center gap-2">
            <Clock className="h-4 w-4" />
            <span>
              {new Date(prediction.prediction_time).toLocaleTimeString(
                "fr-FR",
                {
                  hour: "2-digit",
                  minute: "2-digit",
                }
              )}
            </span>
          </div>
          <span>•</span>
          <span>Voie: {voieId}</span>
        </div>
      </CardContent>
    </Card>
  );
}
