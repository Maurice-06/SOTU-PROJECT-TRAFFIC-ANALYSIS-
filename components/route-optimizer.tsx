"use client";

import { useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Route, MapPin, Clock, TrendingUp, Navigation } from "lucide-react";
import { VOIES_NAMES } from "@/lib/admin-voies-data";

interface RouteOption {
  id: string;
  name: string;
  distance: number; // km
  estimatedTime: number; // minutes
  ifMoyen: number;
  status: "fluide" | "dense" | "congestionne" | "bloque";
  steps: string[];
}

export function RouteOptimizer() {
  const [origin, setOrigin] = useState<string>("");
  const [destination, setDestination] = useState<string>("");
  const [routes, setRoutes] = useState<RouteOption[]>([]);
  const [selectedRoute, setSelectedRoute] = useState<string | null>(null);

  const calculateRoutes = () => {
    if (!origin || !destination) {
      alert("Veuillez sélectionner une origine et une destination");
      return;
    }
    if (origin === destination) {
      alert("L'origine et la destination doivent être différentes");
      return;
    }

    // Simuler le calcul d'itinéraires optimaux
    const mockRoutes: RouteOption[] = [
      {
        id: "1",
        name: "Route Rapide",
        distance: 12.5,
        estimatedTime: 18,
        ifMoyen: 0.72,
        status: "fluide",
        steps: [
          "Avenue Malick Sy (2.3 km)",
          "VDN 2 (5.1 km)",
          "Boulevard de l'Emergence (3.2 km)",
          "Route de Ngor (1.9 km)",
        ],
      },
      {
        id: "2",
        name: "Route Alternative",
        distance: 14.2,
        estimatedTime: 22,
        ifMoyen: 0.65,
        status: "dense",
        steps: [
          "Corniche des Almadies (3.5 km)",
          "Avenue de la Renaissance (4.2 km)",
          "Route de Fass Mbao (3.8 km)",
          "Rue de la SIPRES (2.7 km)",
        ],
      },
      {
        id: "3",
        name: "Route Évitant les Congestions",
        distance: 16.8,
        estimatedTime: 25,
        ifMoyen: 0.78,
        status: "fluide",
        steps: [
          "Route périphérique Nord (6.2 km)",
          "VDN 2 (4.5 km)",
          "Boulevard de l'Emergence (3.1 km)",
          "Route de Ngor (3.0 km)",
        ],
      },
    ];

    setRoutes(mockRoutes);
    setSelectedRoute(mockRoutes[0].id);
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "fluide":
        return "bg-emerald-500";
      case "dense":
        return "bg-amber-500";
      case "congestionne":
        return "bg-orange-500";
      case "bloque":
        return "bg-red-500";
      default:
        return "bg-gray-500";
    }
  };

  const getStatusLabel = (status: string) => {
    switch (status) {
      case "fluide":
        return "Fluide";
      case "dense":
        return "Dense";
      case "congestionne":
        return "Congestionné";
      case "bloque":
        return "Bloqué";
      default:
        return "Inconnu";
    }
  };

  return (
    <Card className="bg-[#1e293b] border-gray-700">
      <CardHeader>
        <CardTitle className="text-white flex items-center gap-2">
          <Navigation className="h-5 w-5 text-cyan-400" />
          Itinéraires Optimaux
        </CardTitle>
        <CardDescription className="text-gray-400">
          Trouvez le meilleur itinéraire en fonction du trafic en temps réel
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Saisie origine/destination par voie */}
        <div className="space-y-3">
          <div>
            <label className="text-sm text-gray-400 mb-2 flex items-center gap-1">
              <MapPin className="h-3 w-3 text-emerald-400" />
              Départ
            </label>
            <Select value={origin || undefined} onValueChange={setOrigin}>
              <SelectTrigger className="bg-[#0f172a] border-gray-700 text-white">
                <SelectValue placeholder="Choisir une voie de départ..." />
              </SelectTrigger>
              <SelectContent>
                {VOIES_NAMES.map((voie) => (
                  <SelectItem key={voie} value={voie} className="text-white">
                    {voie}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div>
            <label className="text-sm text-gray-400 mb-2 flex items-center gap-1">
              <MapPin className="h-3 w-3 text-red-400" />
              Arrivée
            </label>
            <Select value={destination || undefined} onValueChange={setDestination}>
              <SelectTrigger className="bg-[#0f172a] border-gray-700 text-white">
                <SelectValue placeholder="Choisir une voie d'arrivée..." />
              </SelectTrigger>
              <SelectContent>
                {VOIES_NAMES.map((voie) => (
                  <SelectItem key={voie} value={voie} className="text-white">
                    {voie}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <Button
            onClick={calculateRoutes}
            className="w-full bg-cyan-500 hover:bg-cyan-600 text-white"
          >
            <Route className="h-4 w-4 mr-2" />
            Calculer les itinéraires
          </Button>
        </div>

        {/* Résultats */}
        {routes.length > 0 && (
          <div className="space-y-3 pt-4 border-t border-gray-700">
            <h3 className="text-white font-semibold">Itinéraires suggérés:</h3>
            {routes.map((route) => (
              <div
                key={route.id}
                className={`p-4 rounded-lg border-2 cursor-pointer transition-all ${
                  selectedRoute === route.id
                    ? "border-cyan-500 bg-cyan-500/10"
                    : "border-gray-700 bg-[#0f172a] hover:border-gray-600"
                }`}
                onClick={() => setSelectedRoute(route.id)}
              >
                <div className="flex items-start justify-between mb-2">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-1">
                      <h4 className="text-white font-semibold">{route.name}</h4>
                      <Badge className={getStatusColor(route.status)}>
                        {getStatusLabel(route.status)}
                      </Badge>
                    </div>
                    <div className="flex items-center gap-4 text-sm text-gray-400 mt-2">
                      <div className="flex items-center gap-1">
                        <Route className="h-3 w-3" />
                        {route.distance} km
                      </div>
                      <div className="flex items-center gap-1">
                        <Clock className="h-3 w-3" />
                        {route.estimatedTime} min
                      </div>
                      <div className="flex items-center gap-1">
                        <TrendingUp className="h-3 w-3" />
                        IF: {route.ifMoyen.toFixed(2)}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Étapes de l'itinéraire */}
                <div className="mt-3 space-y-1">
                  {route.steps.map((step, index) => (
                    <div key={index} className="flex items-center gap-2 text-xs text-gray-400">
                      <div className="w-5 h-5 rounded-full bg-cyan-500/20 border border-cyan-500 flex items-center justify-center text-cyan-400 font-semibold">
                        {index + 1}
                      </div>
                      <span>{step}</span>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Info */}
        {routes.length === 0 && (
          <div className="bg-[#0f172a] p-4 rounded-lg border border-gray-700 text-center">
            <p className="text-gray-400 text-sm">
              Choisissez une voie de départ et une voie d&apos;arrivée pour calculer les itinéraires optimaux (fluide, alternatif, évitant les congestions).
            </p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
