"""
Module pour calculer les itinéraires en utilisant UNIQUEMENT les données du dataset
Construit un graphe de routes à partir des capteurs et calcule les meilleurs itinéraires
"""
import pandas as pd
import numpy as np
from typing import List, Dict, Tuple, Optional, Set
import math
from collections import defaultdict
import heapq


class RouteCalculatorDataset:
    """Calcule les itinéraires basés uniquement sur les données du dataset"""
    
    def __init__(self, data_path: str = 'data/trafic_cleaned.csv'):
        """
        Initialise le calculateur avec les données (optimisé avec groupby pandas).
        
        Args:
            data_path: Chemin vers le fichier CSV
        """
        self.df = pd.read_csv(data_path)
        self.df = self.df.assign(horodatage=pd.to_datetime(self.df['horodatage']))
        
        # Une seule passe groupby pour stats et positions (plus rapide au démarrage)
        grp = self.df.groupby('voie_id', sort=False)
        agg = grp.agg({
            'lat': ['mean', 'min', 'max'],
            'lon': ['mean', 'min', 'max'],
            'occupation_rate': 'mean',
            'vitesse_avg': 'mean',
            'vitesse_limit': 'first',
        })
        capteurs = grp['capteur_id'].apply(lambda s: list(s.unique())).to_dict()
        sizes = grp.size()
        
        self.voie_stats = {}
        voie_positions = {}
        for voie_id in agg.index:
            r = agg.loc[voie_id]
            lat_mean = r[('lat', 'mean')]
            lon_mean = r[('lon', 'mean')]
            lat_min, lat_max = r[('lat', 'min')], r[('lat', 'max')]
            lon_min, lon_max = r[('lon', 'min')], r[('lon', 'max')]
            n = int(sizes[voie_id])
            if n > 1:
                length_km = max(0.5, self._haversine_distance(lat_min, lon_min, lat_max, lon_max) * 1.5)
            else:
                length_km = 1.0
            self.voie_stats[voie_id] = {
                'lat': float(lat_mean),
                'lon': float(lon_mean),
                'avg_occupation_rate': float(r[('occupation_rate', 'mean')]),
                'avg_speed': float(r[('vitesse_avg', 'mean')]),
                'speed_limit': float(r[('vitesse_limit', 'first')]),
                'length_km': length_km,
                'capteurs': capteurs.get(voie_id, []),
            }
            voie_positions[voie_id] = {'lat': float(lat_mean), 'lon': float(lon_mean), 'capteurs': self.voie_stats[voie_id]['capteurs']}
        
        self.graph = self._build_graph_from_positions(voie_positions)
        
    def _build_graph_from_positions(self, voie_positions: Dict) -> Dict[str, Dict]:
        """Construit le graphe à partir des positions déjà agrégées.
        Seuil à 3.5 km pour inclure plus de connexions ; les voies isolées
        sont reliées à leur plus proche voisine pour que toutes les routes soient joignables.
        """
        graph = defaultdict(dict)
        seuil_distance_km = 3.5
        voie_list = list(voie_positions.keys())
        for i, voie1 in enumerate(voie_list):
            pos1 = voie_positions[voie1]
            for voie2 in voie_list[i + 1 :]:
                pos2 = voie_positions[voie2]
                distance = self._haversine_distance(pos1['lat'], pos1['lon'], pos2['lat'], pos2['lon'])
                if distance < seuil_distance_km:
                    graph[voie1][voie2] = {'distance_km': distance, 'type': 'connection'}
                    graph[voie2][voie1] = {'distance_km': distance, 'type': 'connection'}
        # Connexion des voies isolées : relier chaque voie sans voisin à la plus proche
        for voie_id in voie_list:
            if voie_id in graph and len(graph[voie_id]) > 0:
                continue
            pos = voie_positions[voie_id]
            best_dist = float('inf')
            best_voie = None
            for other in voie_list:
                if other == voie_id:
                    continue
                d = self._haversine_distance(
                    pos['lat'], pos['lon'],
                    voie_positions[other]['lat'], voie_positions[other]['lon']
                )
                if d < best_dist:
                    best_dist = d
                    best_voie = other
            if best_voie is not None:
                graph[voie_id][best_voie] = {'distance_km': best_dist, 'type': 'connection'}
                graph[best_voie][voie_id] = {'distance_km': best_dist, 'type': 'connection'}
        return dict(graph)
    
    def get_voie_by_position(self, lat: float, lon: float, radius_km: float = 1.0) -> Optional[str]:
        """
        Trouve la voie la plus proche d'une position donnée
        
        Args:
            lat: Latitude
            lon: Longitude
            radius_km: Rayon de recherche en km
            
        Returns:
            Nom de la voie ou None
        """
        min_distance = float('inf')
        closest_voie = None
        
        for voie_id, stats in self.voie_stats.items():
            distance = self._haversine_distance(lat, lon, stats['lat'], stats['lon'])
            
            if distance < radius_km and distance < min_distance:
                min_distance = distance
                closest_voie = voie_id
        
        return closest_voie
    
    def get_voie_stats_by_hour(self, voie_id: str, hour: Optional[int] = None) -> Dict:
        """
        Récupère les statistiques d'une voie pour une heure spécifique
        
        Args:
            voie_id: Nom de la voie
            hour: Heure (0-23) ou None pour la moyenne globale
            
        Returns:
            Dictionnaire avec les stats
        """
        voie_data = self.df[self.df['voie_id'] == voie_id]
        
        if len(voie_data) == 0:
            return {}
        
        if hour is not None:
            voie_data = voie_data[voie_data['heure'] == hour]
        
        if len(voie_data) == 0:
            # Fallback sur les stats globales
            voie_data = self.df[self.df['voie_id'] == voie_id]
        
        return {
            'occupation_rate': voie_data['occupation_rate'].mean(),
            'vitesse_avg': voie_data['vitesse_avg'].mean(),
            'vitesse_limit': voie_data['vitesse_limit'].iloc[0],
            'count': len(voie_data)
        }
    
    def find_routes(
        self,
        from_voie: str,
        to_voie: str,
        hour: Optional[int] = None,
        max_routes: int = 3
    ) -> List[Dict]:
        """
        Trouve les meilleurs itinéraires entre deux voies
        
        Args:
            from_voie: Voie de départ
            to_voie: Voie d'arrivée
            hour: Heure pour le calcul (optionnel)
            max_routes: Nombre maximum d'itinéraires à retourner
            
        Returns:
            Liste d'itinéraires avec leurs métriques
        """
        if from_voie not in self.voie_stats or to_voie not in self.voie_stats:
            return []
        
        # Utiliser Dijkstra pour trouver les meilleurs chemins
        routes = self._dijkstra_multiple_paths(from_voie, to_voie, hour, max_routes)
        
        return routes
    
    def find_routes_by_coords(
        self,
        from_lat: float,
        from_lon: float,
        to_lat: float,
        to_lon: float,
        hour: Optional[int] = None,
        max_routes: int = 3
    ) -> List[Dict]:
        """
        Trouve les itinéraires entre deux coordonnées géographiques
        
        Args:
            from_lat, from_lon: Coordonnées de départ
            to_lat, to_lon: Coordonnées d'arrivée
            hour: Heure pour le calcul (optionnel)
            max_routes: Nombre maximum d'itinéraires
            
        Returns:
            Liste d'itinéraires
        """
        # Trouver les voies les plus proches avec un rayon plus large
        # Essayer d'abord avec 5km, puis 10km si rien n'est trouvé
        from_voie = None
        to_voie = None
        
        for radius in [5.0, 10.0, 20.0]:
            if not from_voie:
                from_voie = self.get_voie_by_position(from_lat, from_lon, radius_km=radius)
            if not to_voie:
                to_voie = self.get_voie_by_position(to_lat, to_lon, radius_km=radius)
            if from_voie and to_voie:
                break
        
        if not from_voie:
            # Si aucune voie trouvée, utiliser la voie la plus proche disponible
            min_dist = float('inf')
            for voie_id, stats in self.voie_stats.items():
                dist = self._haversine_distance(from_lat, from_lon, stats['lat'], stats['lon'])
                if dist < min_dist:
                    min_dist = dist
                    from_voie = voie_id
        
        if not to_voie:
            # Si aucune voie trouvée, utiliser la voie la plus proche disponible
            min_dist = float('inf')
            for voie_id, stats in self.voie_stats.items():
                dist = self._haversine_distance(to_lat, to_lon, stats['lat'], stats['lon'])
                if dist < min_dist:
                    min_dist = dist
                    to_voie = voie_id
        
        if not from_voie or not to_voie:
            return []
        
        if from_voie == to_voie:
            # Même voie, créer un itinéraire direct
            return [self._create_direct_route(from_lat, from_lon, to_lat, to_lon, from_voie, hour)]
        
        # Trouver les routes
        routes = self.find_routes(from_voie, to_voie, hour, max_routes)
        
        # Si aucun itinéraire trouvé mais qu'on a des voies, créer un itinéraire direct
        if not routes:
            # Créer un itinéraire simple qui connecte les deux voies
            from_stats = self.voie_stats.get(from_voie, {})
            to_stats = self.voie_stats.get(to_voie, {})
            
            # Calculer la distance directe
            direct_distance = self._haversine_distance(
                from_stats.get('lat', from_lat), from_stats.get('lon', from_lon),
                to_stats.get('lat', to_lat), to_stats.get('lon', to_lon)
            )
            
            # Utiliser les stats moyennes
            from_occupation = from_stats.get('avg_occupation_rate', 0.5)
            to_occupation = to_stats.get('avg_occupation_rate', 0.5)
            avg_occupation = (from_occupation + to_occupation) / 2
            
            from_speed = from_stats.get('avg_speed', 40)
            to_speed = to_stats.get('avg_speed', 40)
            avg_speed = (from_speed + to_speed) / 2
            
            effective_speed = max(5, avg_speed * (1 - avg_occupation * 0.5))
            duration = (direct_distance / effective_speed) * 60
            
            if avg_occupation < 0.3:
                traffic_status = "fluide"
                traffic_color = "green"
            elif avg_occupation < 0.7:
                traffic_status = "dense"
                traffic_color = "orange"
            else:
                traffic_status = "congestionné"
                traffic_color = "red"
            
            routes = [{
                'id': f"route_direct_{hash((from_voie, to_voie)) % 10000}",
                'voies': [from_voie, to_voie],
                'path': [
                    [from_lat, from_lon],
                    [from_stats.get('lat', from_lat), from_stats.get('lon', from_lon)],
                    [to_stats.get('lat', to_lat), to_stats.get('lon', to_lon)],
                    [to_lat, to_lon]
                ],
                'distance_km': round(direct_distance, 2),
                'duration_minutes': round(duration, 1),
                'avg_occupation_rate': round(avg_occupation, 3),
                'avg_speed': round(avg_speed, 1),
                'traffic_status': traffic_status,
                'traffic_color': traffic_color,
                'segments': [
                    {
                        'voie_id': from_voie,
                        'distance_km': direct_distance / 2,
                        'occupation_rate': from_occupation,
                        'vitesse_avg': from_speed,
                        'time_minutes': duration / 2,
                        'lat': from_stats.get('lat', from_lat),
                        'lon': from_stats.get('lon', from_lon)
                    },
                    {
                        'voie_id': to_voie,
                        'distance_km': direct_distance / 2,
                        'occupation_rate': to_occupation,
                        'vitesse_avg': to_speed,
                        'time_minutes': duration / 2,
                        'lat': to_stats.get('lat', to_lat),
                        'lon': to_stats.get('lon', to_lon)
                    }
                ]
            }]
        
        # Ajouter les points de départ et d'arrivée exacts
        for route in routes:
            if route.get('path'):
                # Ajouter le point de départ au début s'il n'est pas déjà là
                if route['path'][0] != [from_lat, from_lon]:
                    route['path'].insert(0, [from_lat, from_lon])
                # Ajouter le point d'arrivée à la fin s'il n'est pas déjà là
                if route['path'][-1] != [to_lat, to_lon]:
                    route['path'].append([to_lat, to_lon])
        
        return routes
    
    def _dijkstra_multiple_paths(
        self,
        start: str,
        end: str,
        hour: Optional[int],
        max_routes: int = 3
    ) -> List[Dict]:
        """
        Trouve plusieurs chemins optimaux entre deux voies en utilisant Dijkstra modifié
        
        Le poids d'une arête est basé sur l'occupation_rate (plus c'est congestionné, plus c'est lourd)
        """
        # Fonction de coût basée sur l'occupation
        def get_edge_cost(voie1: str, voie2: str) -> float:
            # Coût de traverser voie1
            stats1 = self.get_voie_stats_by_hour(voie1, hour)
            occupation1 = stats1.get('occupation_rate', 0.5)
            
            # Coût de la connexion
            connection = self.graph.get(voie1, {}).get(voie2, {})
            distance = connection.get('distance_km', 1.0)
            
            # Coût = distance * (1 + occupation_rate)
            # Plus l'occupation est élevée, plus le coût est élevé
            cost = distance * (1.0 + occupation1 * 2.0)
            
            return cost
        
        # Algorithme de recherche de chemins multiples
        # On utilise une variante de Yen's algorithm (k-shortest paths)
        
        # 1. Trouver le chemin le plus court
        shortest_path = self._dijkstra_single_path(start, end, hour)
        
        if not shortest_path:
            return []
        
        routes = [shortest_path]
        
        # 2. Trouver des chemins alternatifs
        for k in range(1, max_routes):
            alternative = self._find_alternative_path(start, end, routes, hour)
            if alternative:
                routes.append(alternative)
            else:
                break
        
        return routes
    
    def _dijkstra_single_path(
        self,
        start: str,
        end: str,
        hour: Optional[int]
    ) -> Optional[Dict]:
        """
        Trouve le chemin le plus court avec Dijkstra classique
        """
        # Initialisation
        distances = {start: 0}
        previous = {}
        visited = set()
        pq = [(0, start)]
        
        while pq:
            current_dist, current = heapq.heappop(pq)
            
            if current in visited:
                continue
            
            visited.add(current)
            
            if current == end:
                # Reconstruire le chemin
                path = []
                node = end
                while node:
                    path.append(node)
                    node = previous.get(node)
                path.reverse()
                
                # Calculer les métriques
                return self._build_route_metrics(path, hour)
            
            # Explorer les voisins
            neighbors = self.graph.get(current, {})
            for neighbor, connection in neighbors.items():
                if neighbor in visited:
                    continue
                
                edge_cost = self._get_route_cost(current, neighbor, hour)
                new_dist = current_dist + edge_cost
                
                if neighbor not in distances or new_dist < distances[neighbor]:
                    distances[neighbor] = new_dist
                    previous[neighbor] = current
                    heapq.heappush(pq, (new_dist, neighbor))
        
        return None
    
    def _find_alternative_path(
        self,
        start: str,
        end: str,
        existing_routes: List[Dict],
        hour: Optional[int]
    ) -> Optional[Dict]:
        """
        Trouve un chemin alternatif qui évite les segments des routes existantes
        """
        # Marquer les segments déjà utilisés
        used_segments = set()
        for route in existing_routes:
            path = route.get('voies', [])
            for i in range(len(path) - 1):
                used_segments.add((path[i], path[i+1]))
        
        # Dijkstra avec pénalité pour les segments utilisés
        distances = {start: 0}
        previous = {}
        visited = set()
        pq = [(0, start)]
        
        while pq:
            current_dist, current = heapq.heappop(pq)
            
            if current in visited:
                continue
            
            visited.add(current)
            
            if current == end:
                path = []
                node = end
                while node:
                    path.append(node)
                    node = previous.get(node)
                path.reverse()
                
                return self._build_route_metrics(path, hour)
            
            neighbors = self.graph.get(current, {})
            for neighbor, connection in neighbors.items():
                if neighbor in visited:
                    continue
                
                # Pénalité si le segment est déjà utilisé
                penalty = 10.0 if (current, neighbor) in used_segments else 0.0
                edge_cost = self._get_route_cost(current, neighbor, hour) + penalty
                new_dist = current_dist + edge_cost
                
                if neighbor not in distances or new_dist < distances[neighbor]:
                    distances[neighbor] = new_dist
                    previous[neighbor] = current
                    heapq.heappush(pq, (new_dist, neighbor))
        
        return None
    
    def _get_route_cost(self, voie1: str, voie2: str, hour: Optional[int]) -> float:
        """
        Calcule le coût de traverser d'une voie à une autre
        """
        stats1 = self.get_voie_stats_by_hour(voie1, hour)
        occupation1 = stats1.get('occupation_rate', 0.5)
        
        connection = self.graph.get(voie1, {}).get(voie2, {})
        distance = connection.get('distance_km', 1.0)
        
        # Coût = distance * (1 + occupation * 2)
        cost = distance * (1.0 + occupation1 * 2.0)
        
        return cost
    
    def _build_route_metrics(self, path: List[str], hour: Optional[int]) -> Dict:
        """
        Construit les métriques complètes d'un itinéraire
        """
        if not path:
            return {}
        
        total_distance = 0.0
        total_occupation = 0.0
        total_speed = 0.0
        total_time_minutes = 0.0
        segments = []
        
        # Construire le chemin géographique
        route_path = []
        
        for i, voie_id in enumerate(path):
            stats = self.voie_stats.get(voie_id, {})
            voie_lat = stats.get('lat', 0)
            voie_lon = stats.get('lon', 0)
            route_path.append([voie_lat, voie_lon])
            
            # Stats de la voie à l'heure donnée
            voie_hour_stats = self.get_voie_stats_by_hour(voie_id, hour)
            occupation = voie_hour_stats.get('occupation_rate', stats.get('avg_occupation_rate', 0.5))
            speed = voie_hour_stats.get('vitesse_avg', stats.get('avg_speed', 40))
            speed_limit = voie_hour_stats.get('vitesse_limit', stats.get('speed_limit', 50))
            length = stats.get('length_km', 1.0)
            
            # Calculer la distance entre cette voie et la suivante
            if i < len(path) - 1:
                next_voie = path[i + 1]
                next_stats = self.voie_stats.get(next_voie, {})
                connection = self.graph.get(voie_id, {}).get(next_voie, {})
                segment_distance = connection.get('distance_km', 
                    self._haversine_distance(voie_lat, voie_lon, 
                                            next_stats.get('lat', voie_lat),
                                            next_stats.get('lon', voie_lon)))
            else:
                segment_distance = length
            
            total_distance += segment_distance
            total_occupation += occupation
            total_speed += speed
            
            # Temps estimé pour ce segment
            # Vitesse effective = vitesse * (1 - occupation)
            effective_speed = max(5, speed * (1 - occupation * 0.5))
            segment_time = (segment_distance / effective_speed) * 60
            total_time_minutes += segment_time
            
            segments.append({
                'voie_id': voie_id,
                'distance_km': segment_distance,
                'occupation_rate': occupation,
                'vitesse_avg': speed,
                'time_minutes': segment_time,
                'lat': voie_lat,
                'lon': voie_lon
            })
        
        avg_occupation = total_occupation / len(path) if path else 0
        avg_speed = total_speed / len(path) if path else 0
        
        # Déterminer le statut du trafic
        if avg_occupation < 0.3:
            traffic_status = "fluide"
            traffic_color = "green"
        elif avg_occupation < 0.7:
            traffic_status = "dense"
            traffic_color = "orange"
        else:
            traffic_status = "congestionné"
            traffic_color = "red"
        
        return {
            'id': f"route_{hash(tuple(path)) % 10000}",
            'voies': path,
            'path': route_path,
            'distance_km': round(total_distance, 2),
            'duration_minutes': round(total_time_minutes, 1),
            'avg_occupation_rate': round(avg_occupation, 3),
            'avg_speed': round(avg_speed, 1),
            'traffic_status': traffic_status,
            'traffic_color': traffic_color,
            'segments': segments
        }
    
    def _create_direct_route(
        self,
        from_lat: float,
        from_lon: float,
        to_lat: float,
        to_lon: float,
        voie_id: str,
        hour: Optional[int]
    ) -> Dict:
        """
        Crée un itinéraire direct sur la même voie
        """
        distance = self._haversine_distance(from_lat, from_lon, to_lat, to_lon)
        stats = self.get_voie_stats_by_hour(voie_id, hour)
        
        speed = stats.get('vitesse_avg', 40)
        occupation = stats.get('occupation_rate', 0.5)
        effective_speed = max(5, speed * (1 - occupation * 0.5))
        duration = (distance / effective_speed) * 60
        
        if occupation < 0.3:
            traffic_status = "fluide"
            traffic_color = "green"
        elif occupation < 0.7:
            traffic_status = "dense"
            traffic_color = "orange"
        else:
            traffic_status = "congestionné"
            traffic_color = "red"
        
        return {
            'id': f"route_direct_{hash(voie_id) % 10000}",
            'voies': [voie_id],
            'path': [[from_lat, from_lon], [to_lat, to_lon]],
            'distance_km': round(distance, 2),
            'duration_minutes': round(duration, 1),
            'avg_occupation_rate': round(occupation, 3),
            'avg_speed': round(speed, 1),
            'traffic_status': traffic_status,
            'traffic_color': traffic_color,
            'segments': [{
                'voie_id': voie_id,
                'distance_km': distance,
                'occupation_rate': occupation,
                'vitesse_avg': speed,
                'time_minutes': duration,
                'lat': (from_lat + to_lat) / 2,
                'lon': (from_lon + to_lon) / 2
            }]
        }
    
    def get_all_voies(self) -> List[str]:
        """
        Retourne la liste de toutes les voies disponibles
        """
        return sorted(list(self.voie_stats.keys()))
    
    def get_peak_hours(self, voie_id: str) -> Dict:
        """
        Identifie les heures de pointe pour une voie donnée
        """
        voie_data = self.df[self.df['voie_id'] == voie_id]
        
        if len(voie_data) == 0:
            return {}
        
        # Grouper par heure et calculer l'occupation moyenne
        hourly_stats = voie_data.groupby('heure').agg({
            'occupation_rate': 'mean',
            'vitesse_avg': 'mean'
        }).reset_index()
        
        # Identifier les heures de pointe (occupation > 0.7)
        peak_hours = hourly_stats[hourly_stats['occupation_rate'] > 0.7].sort_values('occupation_rate', ascending=False)
        
        return {
            'peak_hours': peak_hours['heure'].tolist()[:3],  # Top 3
            'hourly_stats': hourly_stats.to_dict('records')
        }
    
    @staticmethod
    def _haversine_distance(lat1: float, lon1: float, lat2: float, lon2: float) -> float:
        """
        Calcule la distance entre deux points en utilisant la formule de Haversine
        """
        R = 6371  # Rayon de la Terre en km
        
        dlat = math.radians(lat2 - lat1)
        dlon = math.radians(lon2 - lon1)
        
        a = (
            math.sin(dlat / 2) ** 2 +
            math.cos(math.radians(lat1)) *
            math.cos(math.radians(lat2)) *
            math.sin(dlon / 2) ** 2
        )
        
        c = 2 * math.asin(math.sqrt(a))
        distance = R * c
        
        return distance
