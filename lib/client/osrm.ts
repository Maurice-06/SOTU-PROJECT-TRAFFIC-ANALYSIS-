/**
 * Client OSRM (Open Source Routing Machine) pour itinéraires hors dataset SOTU.
 * Utilise l'API publique https://router.project-osrm.org (Dakar / monde).
 */

const OSRM_BASE = "https://router.project-osrm.org";

export interface OsrmRouteResult {
  path: [number, number][];
  distance_km: number;
  duration_minutes: number;
  raw?: { distance: number; duration: number };
}

/**
 * Récupère un itinéraire automobile entre deux points (lon, lat) via OSRM.
 * Retourne la géométrie (path) et les métriques distance / durée.
 */
export async function fetchOsrmRoute(
  from: { lat: number; lon: number },
  to: { lat: number; lon: number }
): Promise<OsrmRouteResult | null> {
  const coords = `${from.lon},${from.lat};${to.lon},${to.lat}`;
  const url = `${OSRM_BASE}/route/v1/driving/${coords}?overview=full&geometries=geojson`;

  try {
    const res = await fetch(url);
    if (!res.ok) return null;
    const json = await res.json();
    if (json.code !== "Ok" || !json.routes?.length) return null;

    const route = json.routes[0];
    const coordsGeo = route.geometry?.coordinates as [number, number][] | undefined;
    if (!coordsGeo?.length) return null;

    // GeoJSON uses [lon, lat], we need [lat, lon] for Leaflet
    const path: [number, number][] = coordsGeo.map(([lon, lat]: [number, number]) => [lat, lon]);
    const distance_km = (route.distance ?? 0) / 1000;
    const duration_minutes = (route.duration ?? 0) / 60;

    return {
      path,
      distance_km: Math.round(distance_km * 100) / 100,
      duration_minutes: Math.round(duration_minutes * 10) / 10,
      raw: { distance: route.distance, duration: route.duration },
    };
  } catch {
    return null;
  }
}
