import { useState, useEffect, useCallback } from "react";
import localforage from "localforage";

export interface Favorite {
  id: string;
  name: string;
  from: string;
  to: string;
  from_lat: number;
  from_lon: number;
  to_lat: number;
  to_lon: number;
  category?: string;
  tags?: string[];
  createdAt: string;
  stats?: {
    avgDuration?: number;
    avgVariability?: number;
    bestHours?: number[];
    totalTrips?: number;
  };
}

const favoritesStore = localforage.createInstance({
  name: "sotu-favorites",
  storeName: "favorites",
});

export function useFavorites() {
  const [favorites, setFavorites] = useState<Favorite[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // Charger les favoris au démarrage
  useEffect(() => {
    const loadFavorites = async () => {
      try {
        const data = await favoritesStore.getItem<Favorite[]>("list");
        setFavorites(data || []);
      } catch (error) {
        console.error("Erreur lors du chargement des favoris:", error);
      } finally {
        setIsLoading(false);
      }
    };

    loadFavorites();
  }, []);

  const addFavorite = useCallback(async (favorite: Omit<Favorite, "id" | "createdAt">) => {
    const newFavorite: Favorite = {
      ...favorite,
      id: `fav-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      createdAt: new Date().toISOString(),
    };

    const updated = [...favorites, newFavorite];
    setFavorites(updated);
    
    try {
      await favoritesStore.setItem("list", updated);
    } catch (error) {
      console.error("Erreur lors de la sauvegarde du favori:", error);
      // Rollback
      setFavorites(favorites);
      throw error;
    }

    return newFavorite;
  }, [favorites]);

  const removeFavorite = useCallback(async (id: string) => {
    const updated = favorites.filter((f) => f.id !== id);
    setFavorites(updated);
    
    try {
      await favoritesStore.setItem("list", updated);
    } catch (error) {
      console.error("Erreur lors de la suppression du favori:", error);
      setFavorites(favorites);
      throw error;
    }
  }, [favorites]);

  const updateFavorite = useCallback(async (id: string, updates: Partial<Favorite>) => {
    const updated = favorites.map((f) => 
      f.id === id ? { ...f, ...updates } : f
    );
    setFavorites(updated);
    
    try {
      await favoritesStore.setItem("list", updated);
    } catch (error) {
      console.error("Erreur lors de la mise à jour du favori:", error);
      setFavorites(favorites);
      throw error;
    }
  }, [favorites]);

  const updateFavoriteStats = useCallback(async (id: string, tripDuration: number) => {
    const favorite = favorites.find((f) => f.id === id);
    if (!favorite) return;

    const stats = favorite.stats || {};
    const totalTrips = (stats.totalTrips || 0) + 1;
    const avgDuration = stats.avgDuration
      ? (stats.avgDuration * (totalTrips - 1) + tripDuration) / totalTrips
      : tripDuration;

    await updateFavorite(id, {
      stats: {
        ...stats,
        totalTrips,
        avgDuration,
      },
    });
  }, [favorites, updateFavorite]);

  return {
    favorites,
    isLoading,
    addFavorite,
    removeFavorite,
    updateFavorite,
    updateFavoriteStats,
  };
}
