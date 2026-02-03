import { useState, useEffect, useCallback, useMemo } from "react";
import localforage from "localforage";
import { format, startOfDay, isSameDay, parseISO } from "date-fns";

export interface TripHistory {
  id: string;
  from: string;
  to: string;
  from_lat: number;
  from_lon: number;
  to_lat: number;
  to_lon: number;
  duration_minutes: number;
  distance_km: number;
  timestamp: string;
  route_id?: string;
  traffic_status?: string;
}

const historyStore = localforage.createInstance({
  name: "sotu-history",
  storeName: "trips",
});

export function useHistory() {
  const [history, setHistory] = useState<TripHistory[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const loadHistory = async () => {
      try {
        const data = await historyStore.getItem<TripHistory[]>("list");
        setHistory(data || []);
      } catch (error) {
        console.error("Erreur lors du chargement de l'historique:", error);
      } finally {
        setIsLoading(false);
      }
    };

    loadHistory();
  }, []);

  const addTrip = useCallback(async (trip: Omit<TripHistory, "id" | "timestamp">) => {
    const newTrip: TripHistory = {
      ...trip,
      id: `trip-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      timestamp: new Date().toISOString(),
    };

    const updated = [newTrip, ...history].slice(0, 100); // Limiter à 100 trajets
    setHistory(updated);
    
    try {
      await historyStore.setItem("list", updated);
    } catch (error) {
      console.error("Erreur lors de la sauvegarde du trajet:", error);
      setHistory(history);
      throw error;
    }

    return newTrip;
  }, [history]);

  const clearHistory = useCallback(async () => {
    setHistory([]);
    try {
      await historyStore.setItem("list", []);
    } catch (error) {
      console.error("Erreur lors de la suppression de l'historique:", error);
    }
  }, []);

  // Statistiques
  const stats = useMemo(() => {
    if (history.length === 0) {
      return {
        totalTrips: 0,
        totalTimeMinutes: 0,
        totalDistanceKm: 0,
        avgDuration: 0,
        avgDistance: 0,
        mostFrequentRoute: null as { from: string; to: string; count: number } | null,
        peakDays: [] as string[],
        peakHours: [] as number[],
      };
    }

    const totalTimeMinutes = history.reduce((sum, trip) => sum + trip.duration_minutes, 0);
    const totalDistanceKm = history.reduce((sum, trip) => sum + trip.distance_km, 0);
    const avgDuration = totalTimeMinutes / history.length;
    const avgDistance = totalDistanceKm / history.length;

    // Route la plus fréquente
    const routeCounts = new Map<string, number>();
    history.forEach((trip) => {
      const key = `${trip.from}→${trip.to}`;
      routeCounts.set(key, (routeCounts.get(key) || 0) + 1);
    });
    const mostFrequent = Array.from(routeCounts.entries())
      .sort((a, b) => b[1] - a[1])[0];

    // Jours de pointe (jours de la semaine)
    const dayCounts = new Map<number, number>();
    history.forEach((trip) => {
      const day = new Date(trip.timestamp).getDay();
      dayCounts.set(day, (dayCounts.get(day) || 0) + 1);
    });
    const peakDays = Array.from(dayCounts.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 3)
      .map(([day]) => day);

    // Heures de pointe
    const hourCounts = new Map<number, number>();
    history.forEach((trip) => {
      const hour = new Date(trip.timestamp).getHours();
      hourCounts.set(hour, (hourCounts.get(hour) || 0) + 1);
    });
    const peakHours = Array.from(hourCounts.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 3)
      .map(([hour]) => hour);

    return {
      totalTrips: history.length,
      totalTimeMinutes,
      totalDistanceKm,
      avgDuration,
      avgDistance,
      mostFrequentRoute: mostFrequent
        ? {
            from: mostFrequent[0].split("→")[0],
            to: mostFrequent[0].split("→")[1],
            count: mostFrequent[1],
          }
        : null,
      peakDays,
      peakHours,
    };
  }, [history]);

  // Grouper par jour pour la timeline
  const historyByDay = useMemo(() => {
    const grouped = new Map<string, TripHistory[]>();
    
    history.forEach((trip) => {
      const dayKey = format(parseISO(trip.timestamp), "yyyy-MM-dd");
      if (!grouped.has(dayKey)) {
        grouped.set(dayKey, []);
      }
      grouped.get(dayKey)!.push(trip);
    });

    return Array.from(grouped.entries())
      .map(([date, trips]) => ({
        date,
        trips,
        avgDuration: trips.reduce((sum, t) => sum + t.duration_minutes, 0) / trips.length,
      }))
      .sort((a, b) => b.date.localeCompare(a.date));
  }, [history]);

  return {
    history,
    isLoading,
    addTrip,
    clearHistory,
    stats,
    historyByDay,
  };
}
