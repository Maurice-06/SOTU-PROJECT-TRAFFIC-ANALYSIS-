/**
 * Types pour le dashboard client itinéraire (données statiques, pas d'API).
 */

export interface Voie {
  voie_id: string;
  lat: number;
  lon: number;
  avg_occupation_rate: number;
  avg_speed: number;
  speed_limit: number;
  length_km: number;
  capteurs: string[];
}

/** Graphe: voie_id -> voisins -> { distance_km } */
export type Graph = Record<string, Record<string, { distance_km: number }>>;

export interface PeakHoursData {
  peak_hours: number[];
  hourly_stats: { heure: number; occupation_rate: number; vitesse_avg: number }[];
}

export type PeakHours = Record<string, PeakHoursData>;

export interface VoieStatsByHour {
  occupation_rate: number;
  vitesse_avg: number;
  vitesse_limit: number;
}

export type VoieStatsByHourMap = Record<string, Record<string, VoieStatsByHour>>;

export interface RouteSegment {
  voie_id: string;
  distance_km: number;
  occupation_rate: number;
  vitesse_avg: number;
  time_minutes: number;
  lat: number;
  lon: number;
  /** Indice de fluidité IF = (V_avg/V_limit) * (1 - O_rate) */
  fluidity_index?: number;
  traffic_status: "fluide" | "dense" | "congestionné";
  traffic_color: string;
}

export interface ComputedRoute {
  id: string;
  voies: string[];
  path: [number, number][];
  distance_km: number;
  duration_minutes: number;
  avg_occupation_rate: number;
  avg_speed: number;
  traffic_status: "fluide" | "dense" | "congestionné";
  traffic_color: string;
  segments: RouteSegment[];
}

export type OptimizeCriteria = "fastest" | "fluent" | "least_pollution" | "shortest";

export function getTrafficStatusFromOccupation(occupation: number): {
  traffic_status: "fluide" | "dense" | "congestionné";
  traffic_color: string;
} {
  if (occupation < 0.3) return { traffic_status: "fluide", traffic_color: "green" };
  if (occupation < 0.7) return { traffic_status: "dense", traffic_color: "orange" };
  return { traffic_status: "congestionné", traffic_color: "red" };
}

export function computeFluidityIndex(
  vitesse_avg: number,
  vitesse_limit: number,
  occupation_rate: number
): number {
  if (vitesse_limit <= 0) return 0;
  return (vitesse_avg / vitesse_limit) * (1 - occupation_rate);
}
