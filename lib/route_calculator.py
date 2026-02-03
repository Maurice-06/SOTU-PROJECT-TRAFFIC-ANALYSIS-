"""
Module pour calculer les itinéraires réels en utilisant OSRM
"""
import requests
from typing import List, Dict, Tuple, Optional
import math


class RouteCalculator:
    """Calcule les itinéraires en utilisant le service OSRM public"""
    
    # Service OSRM public (peut être remplacé par un serveur local)
    OSRM_BASE_URL = "http://router.project-osrm.org/route/v1"
    
    def __init__(self, base_url: Optional[str] = None):
        """
        Initialise le calculateur d'itinéraires
        
        Args:
            base_url: URL du serveur OSRM (optionnel, utilise le service public par défaut)
        """
        self.base_url = base_url or self.OSRM_BASE_URL
    
    def calculate_route(
        self,
        from_lat: float,
        from_lon: float,
        to_lat: float,
        to_lon: float,
        profile: str = "driving"
    ) -> Optional[Dict]:
        """
        Calcule un itinéraire entre deux points
        
        Args:
            from_lat: Latitude du point de départ
            from_lon: Longitude du point de départ
            to_lat: Latitude du point d'arrivée
            to_lon: Longitude du point d'arrivée
            profile: Type de route (driving, walking, cycling)
            
        Returns:
            Dictionnaire avec les détails de l'itinéraire ou None en cas d'erreur
        """
        try:
            # Format: /route/v1/{profile}/{coordinates}?options={options}
            coordinates = f"{from_lon},{from_lat};{to_lon},{to_lat}"
            url = f"{self.base_url}/{profile}/{coordinates}"
            
            params = {
                "overview": "full",  # Retourne la géométrie complète
                "geometries": "geojson",  # Format GeoJSON pour les coordonnées
                "steps": "true",  # Inclure les étapes
                "alternatives": "true",  # Retourner des alternatives
            }
            
            response = requests.get(url, params=params, timeout=10)
            
            if response.status_code == 200:
                data = response.json()
                
                if data.get("code") == "Ok" and data.get("routes"):
                    routes = []
                    for idx, route in enumerate(data["routes"]):
                        # Extraire les coordonnées de la géométrie
                        geometry = route.get("geometry", {})
                        coordinates = geometry.get("coordinates", [])
                        
                        # Convertir de [lon, lat] à [lat, lon] pour Leaflet
                        path = [[coord[1], coord[0]] for coord in coordinates]
                        
                        # Calculer la distance et la durée
                        distance_m = route.get("distance", 0)  # en mètres
                        duration_s = route.get("duration", 0)  # en secondes
                        
                        routes.append({
                            "id": f"route_{idx + 1}",
                            "path": path,  # Liste de [lat, lon]
                            "distance_km": round(distance_m / 1000, 2),
                            "duration_minutes": round(duration_s / 60, 1),
                            "distance_m": distance_m,
                            "duration_s": duration_s,
                            "geometry": geometry,
                            "legs": route.get("legs", []),
                        })
                    
                    return {
                        "routes": routes,
                        "waypoints": data.get("waypoints", []),
                    }
                else:
                    print(f"OSRM Error: {data.get('code', 'Unknown')}")
                    return None
            else:
                print(f"OSRM HTTP Error: {response.status_code}")
                return None
                
        except requests.exceptions.RequestException as e:
            print(f"Erreur lors du calcul de l'itinéraire: {e}")
            return None
        except Exception as e:
            print(f"Erreur inattendue: {e}")
            return None
    
    def calculate_multiple_routes(
        self,
        from_lat: float,
        from_lon: float,
        to_lat: float,
        to_lon: float,
        max_routes: int = 3
    ) -> List[Dict]:
        """
        Calcule plusieurs itinéraires alternatifs
        
        Args:
            from_lat: Latitude du point de départ
            from_lon: Longitude du point de départ
            to_lat: Latitude du point d'arrivée
            to_lon: Longitude du point d'arrivée
            max_routes: Nombre maximum d'itinéraires à retourner
            
        Returns:
            Liste d'itinéraires avec leurs chemins
        """
        result = self.calculate_route(from_lat, from_lon, to_lat, to_lon)
        
        if result and result.get("routes"):
            routes = result["routes"][:max_routes]
            return routes
        
        # Fallback: créer un itinéraire simple si OSRM échoue
        return [self._create_fallback_route(from_lat, from_lon, to_lat, to_lon)]
    
    def _create_fallback_route(
        self,
        from_lat: float,
        from_lon: float,
        to_lat: float,
        to_lon: float
    ) -> Dict:
        """
        Crée un itinéraire de secours (ligne droite) si OSRM n'est pas disponible
        
        Args:
            from_lat: Latitude du point de départ
            from_lon: Longitude du point de départ
            to_lat: Latitude du point d'arrivée
            to_lon: Longitude du point d'arrivée
            
        Returns:
            Dictionnaire avec un itinéraire simple
        """
        # Distance de Haversine
        distance_km = self._haversine_distance(from_lat, from_lon, to_lat, to_lon)
        
        # Créer des points intermédiaires pour une courbe plus réaliste
        num_points = 20
        path = []
        for i in range(num_points + 1):
            t = i / num_points
            # Interpolation avec une légère courbe
            lat = from_lat + (to_lat - from_lat) * t
            lon = from_lon + (to_lon - from_lon) * t
            # Ajouter une légère déviation pour simuler une route
            if 0 < t < 1:
                deviation = 0.005 * math.sin(t * math.pi)
                lat += deviation
            path.append([lat, lon])
        
        # Estimation du temps (vitesse moyenne de 40 km/h en ville)
        duration_minutes = (distance_km / 40) * 60
        
        return {
            "id": "route_1",
            "path": path,
            "distance_km": round(distance_km, 2),
            "duration_minutes": round(duration_minutes, 1),
            "distance_m": distance_km * 1000,
            "duration_s": duration_minutes * 60,
        }
    
    @staticmethod
    def _haversine_distance(lat1: float, lon1: float, lat2: float, lon2: float) -> float:
        """
        Calcule la distance entre deux points en utilisant la formule de Haversine
        
        Args:
            lat1: Latitude du premier point
            lon1: Longitude du premier point
            lat2: Latitude du deuxième point
            lon2: Longitude du deuxième point
            
        Returns:
            Distance en kilomètres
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
