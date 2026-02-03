"use client";

import { useState, useEffect, useCallback } from "react";
import type { Voie, Graph, PeakHours, VoieStatsByHourMap } from "@/lib/client/types";

const DATA_BASE = "/data";

export interface ClientData {
  voies: Voie[];
  graph: Graph;
  peakHours: PeakHours;
  statsByHour: VoieStatsByHourMap | null;
}

let cached: ClientData | null = null;

export function useClientData(): {
  data: ClientData | null;
  loading: boolean;
  error: string | null;
} {
  const [data, setData] = useState<ClientData | null>(cached);
  const [loading, setLoading] = useState(!cached);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (cached) {
      setData(cached);
      setLoading(false);
      return;
    }
    let cancelled = false;
    setLoading(true);
    setError(null);

    Promise.all([
      fetch(`${DATA_BASE}/voies.json`).then((r) => r.json()),
      fetch(`${DATA_BASE}/graph.json`).then((r) => r.json()),
      fetch(`${DATA_BASE}/peak_hours.json`).then((r) => r.json()),
      fetch(`${DATA_BASE}/voie_stats_by_hour.json`).then((r) => r.json()).catch(() => null),
    ])
      .then(([voies, graph, peakHours, statsByHour]) => {
        if (cancelled) return;
        const payload: ClientData = { voies, graph, peakHours, statsByHour };
        cached = payload;
        setData(payload);
      })
      .catch((e) => {
        if (!cancelled) setError(e?.message ?? "Erreur chargement données");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  return { data, loading, error };
}

export function useVoiesSearch(voies: Voie[] | null) {
  const [query, setQuery] = useState("");
  const filtered = useCallback(() => {
    if (!voies) return [];
    const q = query.trim().toLowerCase();
    if (!q) return voies.slice(0, 20);
    return voies.filter((v) => v.voie_id.toLowerCase().includes(q)).slice(0, 15);
  }, [voies, query]);
  return { query, setQuery, suggestions: filtered() };
}
