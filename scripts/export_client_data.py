"""
Exporte les données du dataset vers des JSON statiques pour le dashboard client.
Inclut toutes les voies de trafic_cleaned.csv et complète avec stats_routes.csv si des voies
du dataset y figurent sans être dans trafic_cleaned (toutes les routes du dataset disponibles).
Usage: python scripts/export_client_data.py (depuis la racine du projet)
Génère: public/data/voies.json, public/data/graph.json, public/data/peak_hours.json
"""
import json
import math
import os
import sys

sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))

from lib.route_calculator_dataset import RouteCalculatorDataset


def haversine_km(lat1: float, lon1: float, lat2: float, lon2: float) -> float:
    R = 6371
    dlat = math.radians(lat2 - lat1)
    dlon = math.radians(lon2 - lon1)
    a = (
        math.sin(dlat / 2) ** 2
        + math.cos(math.radians(lat1)) * math.cos(math.radians(lat2)) * math.sin(dlon / 2) ** 2
    )
    c = 2 * math.asin(math.sqrt(a))
    return R * c


def main():
    data_path = os.path.join(os.path.dirname(__file__), "..", "data", "trafic_cleaned.csv")
    stats_routes_path = os.path.join(os.path.dirname(__file__), "..", "data", "stats_routes.csv")
    out_dir = os.path.join(os.path.dirname(__file__), "..", "public", "data")
    os.makedirs(out_dir, exist_ok=True)

    print("Chargement du dataset...")
    calc = RouteCalculatorDataset(data_path)
    voies_from_calc = set(calc.get_all_voies())

    # Compléter avec les voies présentes dans stats_routes (dataset complet) mais pas dans trafic_cleaned
    extra_voies = []
    extra_voie_stats = {}
    if os.path.isfile(stats_routes_path):
        import pandas as pd
        sr = pd.read_csv(stats_routes_path)
        voie_ids_sr = set(sr["voie_id"].astype(str))
        missing = voie_ids_sr - voies_from_calc
        if missing:
            # Centroid des voies existantes pour placer les voies sans coordonnées
            lats = [calc.voie_stats[v]["lat"] for v in voies_from_calc]
            lons = [calc.voie_stats[v]["lon"] for v in voies_from_calc]
            centroid_lat = sum(lats) / len(lats)
            centroid_lon = sum(lons) / len(lons)
            for voie_id in sorted(missing):
                row = sr[sr["voie_id"].astype(str) == voie_id].iloc[0]
                occ = float(row.get("occupation_moyenne", 0.5))
                speed = float(row.get("vitesse_moyenne", 40))
                extra_voies.append(voie_id)
                extra_voie_stats[voie_id] = {
                    "lat": centroid_lat,
                    "lon": centroid_lon,
                    "avg_occupation_rate": round(occ, 4),
                    "avg_speed": round(speed, 2),
                    "speed_limit": 50,
                    "length_km": 1.0,
                    "capteurs": [],
                }
            print(f"  Complément stats_routes: {len(extra_voies)} voie(s) ajoutée(s) pour couvrir tout le dataset.")

    # 1. voies.json: liste des voies avec stats (toutes celles du dataset)
    voies = []
    for voie_id in calc.get_all_voies():
        stats = calc.voie_stats.get(voie_id, {})
        voies.append({
            "voie_id": voie_id,
            "lat": stats.get("lat", 0),
            "lon": stats.get("lon", 0),
            "avg_occupation_rate": round(stats.get("avg_occupation_rate", 0.5), 4),
            "avg_speed": round(stats.get("avg_speed", 40), 2),
            "speed_limit": stats.get("speed_limit", 50),
            "length_km": round(stats.get("length_km", 1.0), 2),
            "capteurs": stats.get("capteurs", []),
        })
    for voie_id in extra_voies:
        s = extra_voie_stats[voie_id]
        voies.append({
            "voie_id": voie_id,
            "lat": s["lat"],
            "lon": s["lon"],
            "avg_occupation_rate": s["avg_occupation_rate"],
            "avg_speed": s["avg_speed"],
            "speed_limit": s["speed_limit"],
            "length_km": s["length_km"],
            "capteurs": s["capteurs"],
        })
    voies_path = os.path.join(out_dir, "voies.json")
    with open(voies_path, "w", encoding="utf-8") as f:
        json.dump(voies, f, ensure_ascii=False, indent=2)
    print(f"  -> {voies_path} ({len(voies)} voies)")

    # 2. graph.json: graphe des connexions (voie -> voisins -> distance_km)
    graph = {}
    for voie_id, neighbors in calc.graph.items():
        graph[voie_id] = {
            n: {"distance_km": round(c.get("distance_km", 1.0), 4)}
            for n, c in neighbors.items()
        }
    # Connecter les voies ajoutées depuis stats_routes au reste du graphe (plus proche voie existante)
    if extra_voies:
        all_existing = list(calc.get_all_voies())
        for voie_id in extra_voies:
            pos = extra_voie_stats[voie_id]
            best_dist = float("inf")
            best_voie = None
            for other in all_existing:
                opos = calc.voie_stats.get(other, {})
                d = haversine_km(pos["lat"], pos["lon"], opos.get("lat", 0), opos.get("lon", 0))
                if d < best_dist:
                    best_dist = d
                    best_voie = other
            if best_voie is not None:
                dist_km = round(best_dist, 4)
                graph[voie_id] = {best_voie: {"distance_km": dist_km}}
                graph.setdefault(best_voie, {})[voie_id] = {"distance_km": dist_km}
    graph_path = os.path.join(out_dir, "graph.json")
    with open(graph_path, "w", encoding="utf-8") as f:
        json.dump(graph, f, ensure_ascii=False)
    print(f"  -> {graph_path}")

    # 3. peak_hours.json: heures de pointe par voie
    peak_hours = {}
    for voie_id in calc.get_all_voies():
        ph = calc.get_peak_hours(voie_id)
        peak_hours[voie_id] = {
            "peak_hours": [int(h) for h in ph.get("peak_hours", [])],
            "hourly_stats": [
                {"heure": int(r["heure"]), "occupation_rate": round(float(r["occupation_rate"]), 4), "vitesse_avg": round(float(r["vitesse_avg"]), 2)}
                for r in (ph.get("hourly_stats") or [])
            ],
        }
    for voie_id in extra_voies:
        s = extra_voie_stats[voie_id]
        peak_hours[voie_id] = {
            "peak_hours": [],
            "hourly_stats": [
                {"heure": h, "occupation_rate": s["avg_occupation_rate"], "vitesse_avg": s["avg_speed"]}
                for h in range(24)
            ],
        }
    peak_path = os.path.join(out_dir, "peak_hours.json")
    with open(peak_path, "w", encoding="utf-8") as f:
        json.dump(peak_hours, f, ensure_ascii=False)
    print(f"  -> {peak_path}")

    # 4. voie_stats_by_hour.json: stats par voie et par heure (pour graphique variation)
    # Format: { voie_id: { "0": { occupation_rate, vitesse_avg }, "1": {...}, ... } }
    voie_stats_by_hour = {}
    for voie_id in calc.get_all_voies():
        voie_stats_by_hour[voie_id] = {}
        for h in range(24):
            s = calc.get_voie_stats_by_hour(voie_id, h)
            if s:
                voie_stats_by_hour[voie_id][str(h)] = {
                    "occupation_rate": round(float(s.get("occupation_rate", 0.5)), 4),
                    "vitesse_avg": round(float(s.get("vitesse_avg", 40)), 2),
                    "vitesse_limit": int(s.get("vitesse_limit", 50)),
                }
    for voie_id in extra_voies:
        s = extra_voie_stats[voie_id]
        voie_stats_by_hour[voie_id] = {
            str(h): {
                "occupation_rate": s["avg_occupation_rate"],
                "vitesse_avg": s["avg_speed"],
                "vitesse_limit": s["speed_limit"],
            }
            for h in range(24)
        }
    stats_hour_path = os.path.join(out_dir, "voie_stats_by_hour.json")
    with open(stats_hour_path, "w", encoding="utf-8") as f:
        json.dump(voie_stats_by_hour, f, ensure_ascii=False)
    print(f"  -> {stats_hour_path}")

    print("Export terminé.")


if __name__ == "__main__":
    main()
