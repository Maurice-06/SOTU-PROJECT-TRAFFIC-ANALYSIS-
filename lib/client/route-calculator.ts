/**
 * Calculateur d'itinéraires côté client (Dijkstra sur le graphe statique).
 * Pas d'API : utilise voies.json, graph.json, voie_stats_by_hour.json.
 */

import type { Voie, Graph, VoieStatsByHourMap, ComputedRoute, RouteSegment } from "./types";
import {
  getTrafficStatusFromOccupation,
  computeFluidityIndex,
} from "./types";

const HAVERSINE_R = 6371;

function haversineDistance(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
  const dlat = (Math.PI / 180) * (lat2 - lat1);
  const dlon = (Math.PI / 180) * (lon2 - lon1);
  const a =
    Math.sin(dlat / 2) ** 2 +
    Math.cos((Math.PI / 180) * lat1) *
      Math.cos((Math.PI / 180) * lat2) *
      Math.sin(dlon / 2) ** 2;
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return HAVERSINE_R * c;
}

function getOccupationForVoie(
  voieId: string,
  hour: number | null,
  voies: Voie[],
  statsByHour: VoieStatsByHourMap | null
): number {
  if (statsByHour?.[voieId]?.[String(hour ?? "")]) {
    return statsByHour[voieId][String(hour!)].occupation_rate;
  }
  const v = voies.find((x) => x.voie_id === voieId);
  return v?.avg_occupation_rate ?? 0.5;
}

function getEdgeCost(
  voie1: string,
  voie2: string,
  hour: number | null,
  voies: Voie[],
  graph: Graph,
  statsByHour: VoieStatsByHourMap | null
): number {
  const occupation = getOccupationForVoie(voie1, hour, voies, statsByHour);
  const conn = graph[voie1]?.[voie2];
  const distance = conn?.distance_km ?? 1;
  return distance * (1 + occupation * 2);
}

function dijkstraSinglePath(
  start: string,
  end: string,
  voies: Voie[],
  graph: Graph,
  hour: number | null,
  statsByHour: VoieStatsByHourMap | null
): string[] | null {
  const dist: Record<string, number> = { [start]: 0 };
  const prev: Record<string, string> = {};
  const visited = new Set<string>();
  const pq: { d: number; node: string }[] = [{ d: 0, node: start }];

  while (pq.length > 0) {
    pq.sort((a, b) => a.d - b.d);
    const { d: currentDist, node: current } = pq.shift()!;
    if (visited.has(current)) continue;
    visited.add(current);
    if (current === end) {
      const path: string[] = [];
      let n: string | undefined = end;
      while (n) {
        path.unshift(n);
        n = prev[n];
      }
      return path;
    }
    const neighbors = graph[current];
    if (!neighbors) continue;
    for (const [neighbor] of Object.entries(neighbors)) {
      if (visited.has(neighbor)) continue;
      const edgeCost = getEdgeCost(current, neighbor, hour, voies, graph, statsByHour);
      const newDist = currentDist + edgeCost;
      if (dist[neighbor] == null || newDist < dist[neighbor]) {
        dist[neighbor] = newDist;
        prev[neighbor] = current;
        pq.push({ d: newDist, node: neighbor });
      }
    }
  }
  return null;
}

function findAlternativePath(
  start: string,
  end: string,
  usedSegments: Set<string>,
  voies: Voie[],
  graph: Graph,
  hour: number | null,
  statsByHour: VoieStatsByHourMap | null
): string[] | null {
  const dist: Record<string, number> = { [start]: 0 };
  const prev: Record<string, string> = {};
  const visited = new Set<string>();
  const pq: { d: number; node: string }[] = [{ d: 0, node: start }];
  const segmentKey = (a: string, b: string) => `${a}\t${b}`;
  const penalty = 10;

  while (pq.length > 0) {
    pq.sort((a, b) => a.d - b.d);
    const { d: currentDist, node: current } = pq.shift()!;
    if (visited.has(current)) continue;
    visited.add(current);
    if (current === end) {
      const path: string[] = [];
      let n: string | undefined = end;
      while (n) {
        path.unshift(n);
        n = prev[n];
      }
      return path;
    }
    const neighbors = graph[current];
    if (!neighbors) continue;
    for (const [neighbor] of Object.entries(neighbors)) {
      if (visited.has(neighbor)) continue;
      let edgeCost = getEdgeCost(current, neighbor, hour, voies, graph, statsByHour);
      if (usedSegments.has(segmentKey(current, neighbor))) edgeCost += penalty;
      const newDist = currentDist + edgeCost;
      if (dist[neighbor] == null || newDist < dist[neighbor]) {
        dist[neighbor] = newDist;
        prev[neighbor] = current;
        pq.push({ d: newDist, node: neighbor });
      }
    }
  }
  return null;
}

function buildRouteMetrics(
  path: string[],
  voies: Voie[],
  graph: Graph,
  hour: number | null,
  statsByHour: VoieStatsByHourMap | null
): ComputedRoute | null {
  if (path.length === 0) return null;
  const voieMap = new Map(voies.map((v) => [v.voie_id, v]));
  const routePath: [number, number][] = [];
  const segments: RouteSegment[] = [];
  let totalDistance = 0;
  let totalOccupation = 0;
  let totalTime = 0;

  for (let i = 0; i < path.length; i++) {
    const voieId = path[i];
    const v = voieMap.get(voieId);
    const lat = v?.lat ?? 0;
    const lon = v?.lon ?? 0;
    routePath.push([lat, lon]);

    const occupation = getOccupationForVoie(voieId, hour, voies, statsByHour);
    const speed = statsByHour?.[voieId]?.[String(hour ?? "")]?.vitesse_avg ?? v?.avg_speed ?? 40;
    const speedLimit = v?.speed_limit ?? 50;
    let segmentDistance: number;
    if (i < path.length - 1) {
      const conn = graph[voieId]?.[path[i + 1]];
      const nextV = voieMap.get(path[i + 1]);
      segmentDistance =
        conn?.distance_km ??
        haversineDistance(lat, lon, nextV?.lat ?? lat, nextV?.lon ?? lon);
    } else {
      segmentDistance = v?.length_km ?? 1;
    }
    totalDistance += segmentDistance;
    totalOccupation += occupation;
    const effectiveSpeed = Math.max(5, speed * (1 - occupation * 0.5));
    const segmentTime = (segmentDistance / effectiveSpeed) * 60;
    totalTime += segmentTime;

    const if_val = computeFluidityIndex(speed, speedLimit, occupation);
    const { traffic_status, traffic_color } = getTrafficStatusFromOccupation(occupation);

    segments.push({
      voie_id: voieId,
      distance_km: segmentDistance,
      occupation_rate: occupation,
      vitesse_avg: speed,
      time_minutes: segmentTime,
      lat,
      lon,
      fluidity_index: if_val,
      traffic_status,
      traffic_color,
    });
  }

  const avgOccupation = totalOccupation / path.length;
  const { traffic_status, traffic_color } = getTrafficStatusFromOccupation(avgOccupation);

  const pathKey = path.join("_").slice(0, 40);
  const hash = Math.abs(
    path.join("").split("").reduce((acc, c) => acc + c.charCodeAt(0), 0) % 10000
  );
  const routeId = `route_${pathKey}_${hash}`;

  return {
    id: routeId,
    voies: path,
    path: routePath,
    distance_km: Math.round(totalDistance * 100) / 100,
    duration_minutes: Math.round(totalTime * 10) / 10,
    avg_occupation_rate: Math.round(avgOccupation * 1000) / 1000,
    avg_speed: Math.round((segments.reduce((s, x) => s + x.vitesse_avg, 0) / segments.length) * 10) / 10,
    traffic_status,
    traffic_color,
    segments,
  };
}

export function findRoutes(
  fromVoie: string,
  toVoie: string,
  options: {
    voies: Voie[];
    graph: Graph;
    statsByHour?: VoieStatsByHourMap | null;
    hour?: number | null;
    maxRoutes?: number;
  }
): ComputedRoute[] {
  const { voies, graph, statsByHour = null, hour = null, maxRoutes = 3 } = options;
  if (!voies.find((v) => v.voie_id === fromVoie) || !voies.find((v) => v.voie_id === toVoie))
    return [];
  if (fromVoie === toVoie) {
    const single = buildRouteMetrics([fromVoie], voies, graph, hour, statsByHour);
    return single ? [single] : [];
  }

  const first = dijkstraSinglePath(fromVoie, toVoie, voies, graph, hour, statsByHour);
  if (!first) return [];

  const routes: ComputedRoute[] = [];
  const r0 = buildRouteMetrics(first, voies, graph, hour, statsByHour);
  if (r0) routes.push(r0);

  const usedSegments = new Set<string>();
  for (let i = 0; i < first.length - 1; i++) {
    usedSegments.add(`${first[i]}\t${first[i + 1]}`);
  }

  for (let k = 1; k < maxRoutes; k++) {
    const alt = findAlternativePath(
      fromVoie,
      toVoie,
      usedSegments,
      voies,
      graph,
      hour,
      statsByHour
    );
    if (!alt) break;
    const altRoute = buildRouteMetrics(alt, voies, graph, hour, statsByHour);
    if (altRoute) routes.push(altRoute);
    for (let i = 0; i < alt.length - 1; i++) {
      usedSegments.add(`${alt[i]}\t${alt[i + 1]}`);
    }
  }

  return routes;
}

export function getVoieByPosition(
  lat: number,
  lon: number,
  voies: Voie[],
  radiusKm: number = 2
): Voie | null {
  let minDist = Infinity;
  let closest: Voie | null = null;
  for (const v of voies) {
    const d = haversineDistance(lat, lon, v.lat, v.lon);
    if (d <= radiusKm && d < minDist) {
      minDist = d;
      closest = v;
    }
  }
  return closest;
}
