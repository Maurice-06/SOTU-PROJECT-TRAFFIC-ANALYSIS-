import { useState, useCallback } from "react";
import { useMutation } from "@tanstack/react-query";

export interface RouteSearchParams {
  from_lat: number;
  from_lon: number;
  to_lat: number;
  to_lon: number;
  from_address?: string;
  to_address?: string;
  from_voie?: string;
  to_voie?: string;
  hour?: number;
  departure_time?: string; // ISO string for planned departure
}

export interface RouteSegment {
  voie_id: string;
  distance_km: number;
  duration_minutes: number;
  avg_speed: number;
  avg_occupation_rate: number;
  traffic_status: "fluide" | "dense" | "congested" | "blocked";
  traffic_color: string;
}

export interface Route {
  id: string;
  from: string;
  to: string;
  duration_minutes: number;
  distance_km: number;
  avg_speed?: number;
  avg_occupation_rate?: number;
  traffic_status: "fluide" | "dense" | "congested" | "blocked";
  traffic_color: string;
  voies?: string[];
  segments?: RouteSegment[];
  prediction?: {
    message: string;
    confidence?: number;
    future_traffic?: number;
  };
  time_saved_minutes?: number; // Compared to worst route
  badges?: string[]; // ["fastest", "shortest", "least-traffic"]
}

export interface RouteSearchResponse {
  routes: Route[];
  from: string;
  to: string;
  search_time: string;
}

const API_BASE = "http://localhost:8000";

export function useRouteSearch() {
  const [searchHistory, setSearchHistory] = useState<RouteSearchParams[]>([]);

  const searchMutation = useMutation({
    mutationFn: async (params: RouteSearchParams) => {
      const response = await fetch(`${API_BASE}/api/client/route/search`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(params),
      });

      if (!response.ok) {
        const error = await response.json().catch(() => ({ detail: response.statusText }));
        throw new Error(error.detail || `Erreur ${response.status}`);
      }

      const data: RouteSearchResponse = await response.json();
      
      // Enrichir les routes avec des badges et comparaisons
      const enrichedRoutes = enrichRoutes(data.routes);
      
      return { ...data, routes: enrichedRoutes };
    },
    onSuccess: (data, variables) => {
      // Ajouter à l'historique (limité à 5)
      setSearchHistory((prev) => [variables, ...prev.slice(0, 4)]);
    },
  });

  const search = useCallback(
    (params: RouteSearchParams, options?: { onSuccess?: (data: any) => void; onError?: (error: Error) => void }) => {
      searchMutation.mutate(params, {
        onSuccess: (data) => {
          options?.onSuccess?.(data);
        },
        onError: (error) => {
          options?.onError?.(error as Error);
        },
      });
    },
    [searchMutation]
  );

  return {
    search,
    searchAsync: searchMutation.mutateAsync,
    isLoading: searchMutation.isPending,
    error: searchMutation.error,
    data: searchMutation.data,
    searchHistory,
  };
}

// Fonction pour enrichir les routes avec badges et comparaisons
function enrichRoutes(routes: Route[]): Route[] {
  if (routes.length === 0) return routes;

  // Trouver les valeurs min/max pour comparaisons
  const durations = routes.map((r) => r.duration_minutes);
  const distances = routes.map((r) => r.distance_km);
  const minDuration = Math.min(...durations);
  const maxDuration = Math.max(...durations);
  const minDistance = Math.min(...distances);
  const maxDistance = Math.max(...distances);

  // Calculer les taux d'occupation moyens pour déterminer le moins de trafic
  const avgOccupations = routes.map((r) => r.avg_occupation_rate || 0);
  const minOccupation = Math.min(...avgOccupations);

  return routes.map((route, index) => {
    const badges: string[] = [];
    
    // Badge "Le plus rapide"
    if (route.duration_minutes === minDuration) {
      badges.push("fastest");
    }
    
    // Badge "Le plus court"
    if (route.distance_km === minDistance) {
      badges.push("shortest");
    }
    
    // Badge "Moins de trafic"
    if (route.avg_occupation_rate === minOccupation) {
      badges.push("least-traffic");
    }

    // Calculer le temps économisé par rapport au pire itinéraire
    const timeSaved = maxDuration - route.duration_minutes;

    return {
      ...route,
      badges,
      time_saved_minutes: timeSaved > 0 ? timeSaved : 0,
    };
  });
}
