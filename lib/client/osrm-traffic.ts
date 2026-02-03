/**
 * Applique les données de trafic SOTU sur un itinéraire OSRM (Par carte).
 * Pour chaque segment, trouve la voie la plus proche et colore selon l'occupation.
 */

import type { Voie } from "./types";
import type { VoieStatsByHourMap } from "./types";
import { getTrafficStatusFromOccupation } from "./types";

const R = 6371; // km
function haversineKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const dlat = (Math.PI / 180) * (lat2 - lat1);
  const dlon = (Math.PI / 180) * (lon2 - lon1);
  const a =
    Math.sin(dlat / 2) ** 2 +
    Math.cos((Math.PI / 180) * lat1) *
      Math.cos((Math.PI / 180) * lat2) *
      Math.sin(dlon / 2) ** 2;
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

const NEAREST_VOIE_RADIUS_KM = 0.8;
const COLOR_GRAY = "#64748b";
const colorMap: Record<string, string> = {
  green: "#22c55e",
  orange: "#f97316",
  red: "#ef4444",
};

export interface SegmentWithColor {
  positions: [number, number][];
  color: string;
  lengthKm?: number;
  occupation?: number;
}

export interface OsrmTrafficSummary {
  kmWithTraffic: number;
  kmOffNetwork: number;
  /** IF moyen (0–1) sur les tronçons avec données SOTU */
  avgOccupationWithTraffic: number | null;
}

/**
 * Pour un chemin OSRM (liste de [lat, lon]), retourne des segments colorés
 * selon la voie SOTU la plus proche de chaque tronçon (midpoint).
 * Si aucune voie dans le rayon, segment en gris.
 */
export function getOsrmPathSegmentsWithTraffic(
  path: [number, number][],
  voies: Voie[],
  statsByHour: VoieStatsByHourMap | null,
  hour: number | null
): SegmentWithColor[] {
  const segments: SegmentWithColor[] = [];
  for (let i = 0; i < path.length - 1; i++) {
    const a = path[i];
    const b = path[i + 1];
    const midLat = (a[0] + b[0]) / 2;
    const midLon = (a[1] + b[1]) / 2;

    let nearestVoie: Voie | null = null;
    let nearestDist = Infinity;
    for (const v of voies) {
      const d = haversineKm(midLat, midLon, v.lat, v.lon);
      if (d < NEAREST_VOIE_RADIUS_KM && d < nearestDist) {
        nearestDist = d;
        nearestVoie = v;
      }
    }

    let color = COLOR_GRAY;
    if (nearestVoie) {
      let occupation = nearestVoie.avg_occupation_rate;
      if (statsByHour?.[nearestVoie.voie_id] && hour !== null) {
        const h = statsByHour[nearestVoie.voie_id][String(hour)];
        if (h) occupation = h.occupation_rate;
      }
      const { traffic_color } = getTrafficStatusFromOccupation(occupation);
      color = colorMap[traffic_color] ?? COLOR_GRAY;
    }

    const segLen = haversineKm(a[0], a[1], b[0], b[1]);
    segments.push({
      positions: [a, b],
      color,
      lengthKm: segLen,
      occupation: nearestVoie
        ? (statsByHour?.[nearestVoie.voie_id] && hour !== null
            ? statsByHour[nearestVoie.voie_id][String(hour)]?.occupation_rate
            : undefined) ?? nearestVoie.avg_occupation_rate
        : undefined,
    });
  }
  return segments;
}

/**
 * Calcule un résumé trafic pour un itinéraire Par carte : km avec données SOTU, km hors réseau, IF moyen.
 */
export function getOsrmTrafficSummary(
  segments: Array<{ color: string; lengthKm?: number; occupation?: number }>
): OsrmTrafficSummary {
  let kmWithTraffic = 0;
  let kmOffNetwork = 0;
  let sumOccupation = 0;
  let countWithOccupation = 0;
  for (const s of segments) {
    const len = s.lengthKm ?? 0;
    if (s.color === COLOR_GRAY) {
      kmOffNetwork += len;
    } else {
      kmWithTraffic += len;
      if (s.occupation != null) {
        sumOccupation += s.occupation * len;
        countWithOccupation += len;
      }
    }
  }
  const avgOccupation =
    countWithOccupation > 0 ? sumOccupation / countWithOccupation : null;
  return {
    kmWithTraffic: Math.round(kmWithTraffic * 100) / 100,
    kmOffNetwork: Math.round(kmOffNetwork * 100) / 100,
    avgOccupationWithTraffic: avgOccupation != null ? Math.round(avgOccupation * 1000) / 1000 : null,
  };
}
