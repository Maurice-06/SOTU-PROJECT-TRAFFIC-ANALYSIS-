import { useState, useEffect, useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import localforage from "localforage";

interface AutocompleteSuggestion {
  id: string;
  label: string;
  type: "history" | "favorite" | "popular" | "address";
  address?: string;
  lat?: number;
  lon?: number;
  voie_id?: string;
}

const API_BASE = "http://localhost:8000";

// Cache pour les suggestions populaires
const popularPlacesCache = localforage.createInstance({
  name: "sotu-autocomplete",
  storeName: "popular",
});

export function useAutocomplete(query: string, enabled: boolean = true) {
  const [history, setHistory] = useState<AutocompleteSuggestion[]>([]);
  const [favorites, setFavorites] = useState<AutocompleteSuggestion[]>([]);

  // Charger l'historique et les favoris depuis localStorage
  useEffect(() => {
    const loadLocalData = async () => {
      try {
        // Historique
        const historyData = await localforage.getItem<AutocompleteSuggestion[]>("search-history");
        if (historyData) {
          setHistory(historyData.slice(0, 5)); // Limiter à 5
        }

        // Favoris
        const favoritesData = await localforage.getItem<AutocompleteSuggestion[]>("favorites");
        if (favoritesData) {
          setFavorites(favoritesData);
        }
      } catch (error) {
        console.error("Erreur lors du chargement des données locales:", error);
      }
    };

    loadLocalData();
  }, []);

  // Requête pour les lieux populaires (si API disponible)
  const { data: popularPlaces } = useQuery({
    queryKey: ["popular-places"],
    queryFn: async () => {
      try {
        // Vérifier le cache d'abord
        const cached = await popularPlacesCache.getItem<AutocompleteSuggestion[]>("list");
        if (cached) return cached;

        // Sinon, essayer l'API (si endpoint existe)
        // Pour l'instant, retourner des lieux par défaut
        const defaultPlaces: AutocompleteSuggestion[] = [
          { id: "plateau", label: "Plateau, Dakar", type: "popular", address: "Plateau, Dakar" },
          { id: "point-e", label: "Point E, Dakar", type: "popular", address: "Point E, Dakar" },
          { id: "airport", label: "Aéroport Blaise Diagne", type: "popular", address: "Aéroport Blaise Diagne" },
          { id: "almadies", label: "Almadies, Dakar", type: "popular", address: "Almadies, Dakar" },
          { id: "mermoz", label: "Mermoz, Dakar", type: "popular", address: "Mermoz, Dakar" },
        ];

        await popularPlacesCache.setItem("list", defaultPlaces);
        return defaultPlaces;
      } catch (error) {
        console.error("Erreur lors du chargement des lieux populaires:", error);
        return [];
      }
    },
    staleTime: 1000 * 60 * 60, // 1 heure
    enabled: enabled && query.length === 0, // Charger seulement si pas de requête
  });

  // Filtrer et combiner les suggestions
  const suggestions = useMemo(() => {
    if (!query.trim()) {
      // Si pas de requête, retourner historique + favoris + populaires
      return [
        ...favorites.slice(0, 3),
        ...history.slice(0, 3),
        ...(popularPlaces || []).slice(0, 4),
      ];
    }

    const queryLower = query.toLowerCase();
    const results: AutocompleteSuggestion[] = [];

    // Favoris correspondants
    favorites
      .filter((fav) => fav.label.toLowerCase().includes(queryLower))
      .forEach((fav) => results.push(fav));

    // Historique correspondant
    history
      .filter((hist) => hist.label.toLowerCase().includes(queryLower))
      .forEach((hist) => results.push(hist));

    // Lieux populaires correspondants
    (popularPlaces || [])
      .filter((pop) => pop.label.toLowerCase().includes(queryLower))
      .forEach((pop) => results.push(pop));

    // Éviter les doublons
    const unique = results.filter(
      (item, index, self) => index === self.findIndex((t) => t.id === item.id)
    );

    return unique.slice(0, 8); // Limiter à 8 suggestions
  }, [query, history, favorites, popularPlaces]);

  return {
    suggestions,
    isLoading: false,
  };
}
