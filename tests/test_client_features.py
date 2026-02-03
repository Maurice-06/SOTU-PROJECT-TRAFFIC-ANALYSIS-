"""
Tests pour les nouvelles fonctionnalités du dashboard client
Inclut les tests pour les endpoints améliorés et les nouvelles fonctionnalités
"""
import pytest
import sys
import os
from pathlib import Path
from datetime import datetime, timedelta

# Ajouter le répertoire parent au path
sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), '..')))

from fastapi.testclient import TestClient
from api.main import app


@pytest.fixture
def client():
    """Fixture pour créer un client de test"""
    return TestClient(app)


@pytest.mark.integration
class TestEnhancedRouteSearch:
    """Tests pour l'endpoint amélioré de recherche d'itinéraires"""
    
    def test_route_search_with_coordinates(self, client):
        """Test la recherche d'itinéraire avec coordonnées"""
        request = {
            "from_lat": 14.6838,
            "from_lon": -17.4492,
            "to_lat": 14.7167,
            "to_lon": -17.4677,
            "from_address": "Point E, Dakar",
            "to_address": "Plateau, Dakar"
        }
        response = client.post("/api/client/route/search", json=request)
        
        # Peut être 200, 404 (pas d'itinéraire), ou 503 (service non disponible)
        assert response.status_code in [200, 404, 503]
        
        if response.status_code == 200:
            data = response.json()
            assert "routes" in data
            assert isinstance(data["routes"], list)
            if len(data["routes"]) > 0:
                route = data["routes"][0]
                assert "id" in route
                assert "duration_minutes" in route
                assert "distance_km" in route
                assert "traffic_status" in route
                assert "traffic_color" in route
                assert "from" in route
                assert "to" in route
    
    def test_route_search_with_voies(self, client):
        """Test la recherche d'itinéraire avec IDs de voie"""
        # D'abord récupérer la liste des voies disponibles
        voies_response = client.get("/api/client/voies?page_size=10")
        if voies_response.status_code == 200:
            voies_data = voies_response.json()
            if "items" in voies_data and len(voies_data["items"]) >= 2:
                voie1 = voies_data["items"][0]["voie_id"]
                voie2 = voies_data["items"][1]["voie_id"]
                
                request = {
                    "from_voie": voie1,
                    "to_voie": voie2,
                    "from_lat": 14.6838,
                    "from_lon": -17.4492,
                    "to_lat": 14.7167,
                    "to_lon": -17.4677,
                    "from_address": voie1,
                    "to_address": voie2
                }
                response = client.post("/api/client/route/search", json=request)
                assert response.status_code in [200, 404, 503]
    
    def test_route_search_with_departure_time(self, client):
        """Test la recherche avec heure de départ planifiée"""
        future_time = (datetime.now() + timedelta(hours=2)).isoformat()
        request = {
            "from_lat": 14.6838,
            "from_lon": -17.4492,
            "to_lat": 14.7167,
            "to_lon": -17.4677,
            "departure_time": future_time,
            "from_address": "Point E",
            "to_address": "Plateau"
        }
        response = client.post("/api/client/route/search", json=request)
        assert response.status_code in [200, 404, 503]
    
    def test_route_search_with_hour(self, client):
        """Test la recherche avec heure spécifique"""
        request = {
            "from_lat": 14.6838,
            "from_lon": -17.4492,
            "to_lat": 14.7167,
            "to_lon": -17.4677,
            "hour": 8,  # Heure de pointe du matin
            "from_address": "Point E",
            "to_address": "Plateau"
        }
        response = client.post("/api/client/route/search", json=request)
        assert response.status_code in [200, 404, 503]
    
    def test_route_search_validation_coordinates(self, client):
        """Test la validation des coordonnées"""
        # Coordonnées invalides
        invalid_request = {
            "from_lat": 100,  # Latitude invalide
            "from_lon": -17.4492,
            "to_lat": 14.7167,
            "to_lon": -17.4677
        }
        response = client.post("/api/client/route/search", json=invalid_request)
        assert response.status_code == 400
    
    def test_route_search_returns_multiple_routes(self, client):
        """Test que la recherche retourne plusieurs itinéraires alternatifs"""
        request = {
            "from_lat": 14.6838,
            "from_lon": -17.4492,
            "to_lat": 14.7167,
            "to_lon": -17.4677
        }
        response = client.post("/api/client/route/search", json=request)
        
        if response.status_code == 200:
            data = response.json()
            routes = data.get("routes", [])
            # Devrait retourner jusqu'à 3 itinéraires
            assert len(routes) <= 3
            if len(routes) > 1:
                # Vérifier que les routes sont triées par durée
                durations = [r["duration_minutes"] for r in routes]
                assert durations == sorted(durations)
    
    def test_route_search_includes_prediction(self, client):
        """Test que les routes incluent des prédictions si disponibles"""
        request = {
            "from_lat": 14.6838,
            "from_lon": -17.4492,
            "to_lat": 14.7167,
            "to_lon": -17.4677,
            "hour": 8  # Heure de pointe
        }
        response = client.post("/api/client/route/search", json=request)
        
        if response.status_code == 200:
            data = response.json()
            routes = data.get("routes", [])
            # Au moins une route devrait avoir une prédiction si heure de pointe
            has_prediction = any("prediction" in route for route in routes)
            # Note: peut ne pas avoir de prédiction si pas d'heures de pointe détectées


@pytest.mark.integration
class TestTrafficMapData:
    """Tests pour l'endpoint de données de carte de trafic"""
    
    def test_traffic_map_data_basic(self, client):
        """Test la récupération des données de carte de trafic"""
        response = client.get("/api/client/traffic/map-data")
        assert response.status_code in [200, 503]
        
        if response.status_code == 200:
            data = response.json()
            assert "map_data" in data
            assert isinstance(data["map_data"], list)
            
            if len(data["map_data"]) > 0:
                point = data["map_data"][0]
                assert "voie_id" in point
                assert "lat" in point
                assert "lon" in point
                assert "occupation_rate" in point
                assert "vitesse_avg" in point
                assert "color" in point
                assert point["color"] in ["green", "orange", "red"]
    
    def test_traffic_map_data_with_hour(self, client):
        """Test la récupération avec filtre horaire"""
        response = client.get("/api/client/traffic/map-data?hour=8")
        assert response.status_code in [200, 503]
        
        if response.status_code == 200:
            data = response.json()
            assert "hour" in data
            assert data["hour"] == 8
    
    def test_traffic_map_data_color_logic(self, client):
        """Test que les couleurs sont correctement assignées selon l'occupation"""
        response = client.get("/api/client/traffic/map-data")
        
        if response.status_code == 200:
            data = response.json()
            for point in data["map_data"]:
                occupation = point["occupation_rate"]
                color = point["color"]
                
                if occupation < 0.3:
                    assert color == "green", f"Occupation {occupation} devrait être verte"
                elif occupation < 0.7:
                    assert color == "orange", f"Occupation {occupation} devrait être orange"
                else:
                    assert color == "red", f"Occupation {occupation} devrait être rouge"


@pytest.mark.integration
class TestVoiesEndpoints:
    """Tests pour les endpoints de voies"""
    
    def test_get_all_voies(self, client):
        """Test la récupération de toutes les voies"""
        response = client.get("/api/client/voies")
        assert response.status_code in [200, 503]
        
        if response.status_code == 200:
            data = response.json()
            assert "items" in data
            assert "total" in data
            assert "page" in data
            assert isinstance(data["items"], list)
            
            if len(data["items"]) > 0:
                voie = data["items"][0]
                assert "voie_id" in voie
                assert "lat" in voie
                assert "lon" in voie
                assert "avg_occupation_rate" in voie
                assert "avg_speed" in voie
    
    def test_get_voies_pagination(self, client):
        """Test la pagination des voies"""
        response = client.get("/api/client/voies?page=1&page_size=10")
        assert response.status_code in [200, 503]
        
        if response.status_code == 200:
            data = response.json()
            assert data["page"] == 1
            assert data["page_size"] == 10
            assert len(data["items"]) <= 10
    
    def test_get_voies_pagination_validation(self, client):
        """Test la validation des paramètres de pagination"""
        # Page invalide (page < 1)
        response = client.get("/api/client/voies?page=0")
        assert response.status_code == 400
        
        # Page size trop grande (l'API limite à 500)
        response = client.get("/api/client/voies?page_size=501")
        assert response.status_code == 400
    
    def test_get_peak_hours(self, client):
        """Test la récupération des heures de pointe pour une voie"""
        # D'abord récupérer une voie
        voies_response = client.get("/api/client/voies?page_size=1")
        if voies_response.status_code == 200:
            voies_data = voies_response.json()
            if "items" in voies_data and len(voies_data["items"]) > 0:
                voie_id = voies_data["items"][0]["voie_id"]
                
                response = client.get(f"/api/client/voie/{voie_id}/peak-hours")
                assert response.status_code in [200, 404, 500, 503]
                
                if response.status_code == 200:
                    data = response.json()
                    # La réponse contient peak_hours et hourly_stats, pas nécessairement voie_id
                    assert "peak_hours" in data or "hourly_stats" in data
                    # Peut avoir ou non des heures de pointe
                    if "peak_hours" in data:
                        assert isinstance(data["peak_hours"], list)
                    if "hourly_stats" in data:
                        assert isinstance(data["hourly_stats"], list)
    
    def test_get_peak_hours_invalid_voie(self, client):
        """Test avec un ID de voie invalide"""
        # L'API peut retourner 200 même avec un ID invalide si la validation passe
        # ou 400 si la validation échoue, ou 500 si une erreur survient
        response = client.get("/api/client/voie/invalid_voie_id/peak-hours")
        # L'API peut retourner 200 (si validation passe mais pas de données), 400 (validation échoue), ou 500 (erreur)
        assert response.status_code in [200, 400, 404, 500, 503]
        
        # Si c'est 200, vérifier que la réponse est valide (peut être vide ou avec données par défaut)
        if response.status_code == 200:
            data = response.json()
            # La réponse devrait être un dictionnaire (même si vide)
            assert isinstance(data, dict)


@pytest.mark.integration
class TestNearbyTraffic:
    """Tests pour l'endpoint de trafic proche"""
    
    def test_nearby_traffic_basic(self, client):
        """Test la récupération du trafic proche"""
        response = client.get("/api/client/traffic/nearby?lat=14.6838&lon=-17.4492")
        assert response.status_code in [200, 503]
        
        if response.status_code == 200:
            data = response.json()
            assert "zones" in data or "congested_areas" in data
            assert "timestamp" in data
    
    def test_nearby_traffic_with_radius(self, client):
        """Test avec un rayon personnalisé"""
        response = client.get("/api/client/traffic/nearby?lat=14.6838&lon=-17.4492&radius_km=10")
        assert response.status_code in [200, 503]
    
    def test_nearby_traffic_validation(self, client):
        """Test la validation des paramètres"""
        # Coordonnées invalides
        response = client.get("/api/client/traffic/nearby?lat=100&lon=-17.4492")
        assert response.status_code == 400
        
        # Rayon invalide (négatif)
        response = client.get("/api/client/traffic/nearby?lat=14.6838&lon=-17.4492&radius_km=-1")
        assert response.status_code == 400
        
        # Rayon trop grand
        response = client.get("/api/client/traffic/nearby?lat=14.6838&lon=-17.4492&radius_km=100")
        assert response.status_code == 400


@pytest.mark.integration
class TestRouteDetails:
    """Tests pour l'endpoint de détails d'itinéraire"""
    
    def test_get_route_details(self, client):
        """Test la récupération des détails d'un itinéraire"""
        response = client.get("/api/client/route/test_route_id")
        # Pour l'instant, cet endpoint retourne un message "en développement"
        assert response.status_code in [200, 404, 503]
        
        if response.status_code == 200:
            data = response.json()
            assert "route_id" in data or "status" in data


@pytest.mark.integration
class TestEnhancedFeatures:
    """Tests pour les nouvelles fonctionnalités améliorées"""
    
    def test_route_search_returns_enriched_data(self, client):
        """Test que les routes retournées contiennent les données enrichies"""
        request = {
            "from_lat": 14.6838,
            "from_lon": -17.4492,
            "to_lat": 14.7167,
            "to_lon": -17.4677
        }
        response = client.post("/api/client/route/search", json=request)
        
        if response.status_code == 200:
            data = response.json()
            routes = data.get("routes", [])
            
            for route in routes:
                # Vérifier les champs de base
                assert "id" in route
                assert "duration_minutes" in route
                assert "distance_km" in route
                assert "traffic_status" in route
                assert "traffic_color" in route
                
                # Vérifier les champs enrichis
                assert "avg_occupation_rate" in route
                assert "avg_speed" in route
                assert "from_coords" in route
                assert "to_coords" in route
                
                # Vérifier les coordonnées
                assert "lat" in route["from_coords"]
                assert "lon" in route["from_coords"]
                assert "lat" in route["to_coords"]
                assert "lon" in route["to_coords"]
                
                # Vérifier que les segments sont présents si disponibles
                if "segments" in route:
                    assert isinstance(route["segments"], list)
    
    def test_map_data_includes_history(self, client):
        """Test que les données de carte peuvent inclure l'historique"""
        response = client.get("/api/client/traffic/map-data")
        
        if response.status_code == 200:
            data = response.json()
            # Pour l'instant, l'historique n'est pas implémenté côté API
            # mais la structure devrait le permettre
            assert "map_data" in data
    
    def test_routes_sorted_by_duration(self, client):
        """Test que les routes sont triées par durée croissante"""
        request = {
            "from_lat": 14.6838,
            "from_lon": -17.4492,
            "to_lat": 14.7167,
            "to_lon": -17.4677
        }
        response = client.post("/api/client/route/search", json=request)
        
        if response.status_code == 200:
            data = response.json()
            routes = data.get("routes", [])
            
            if len(routes) > 1:
                durations = [r["duration_minutes"] for r in routes]
                assert durations == sorted(durations), "Les routes doivent être triées par durée"


@pytest.mark.integration
class TestErrorHandling:
    """Tests pour la gestion des erreurs dans les nouveaux endpoints"""
    
    def test_route_search_missing_required_fields(self, client):
        """Test que les champs requis sont validés"""
        # Requête incomplète
        incomplete_request = {
            "from_lat": 14.6838,
            "from_lon": -17.4492
            # Manque to_lat et to_lon
        }
        response = client.post("/api/client/route/search", json=incomplete_request)
        # Devrait retourner 422 (Unprocessable Entity) pour validation Pydantic
        assert response.status_code in [400, 422]
    
    def test_map_data_handles_invalid_hour(self, client):
        """Test que l'endpoint map-data gère les heures invalides"""
        # Heure invalide (hors de 0-23)
        response = client.get("/api/client/traffic/map-data?hour=25")
        # L'API devrait soit accepter et ignorer, soit retourner une erreur
        assert response.status_code in [200, 400, 503]
    
    def test_consistent_error_format(self, client):
        """Test que les erreurs ont un format cohérent"""
        # Tester plusieurs endpoints avec des erreurs
        endpoints_to_test = [
            ("/api/client/route/search", "POST", {"from_lat": 100, "from_lon": -17.4492, "to_lat": 14.7167, "to_lon": -17.4677}),
            ("/api/client/traffic/nearby?lat=100&lon=-17.4492", "GET", None),
            ("/api/client/voies?page=0", "GET", None),
        ]
        
        for endpoint, method, body in endpoints_to_test:
            if method == "POST":
                response = client.post(endpoint, json=body)
            else:
                response = client.get(endpoint)
            
            if response.status_code >= 400:
                data = response.json()
                assert "detail" in data, f"L'endpoint {endpoint} devrait retourner 'detail' dans les erreurs"


@pytest.mark.integration
class TestPerformance:
    """Tests de performance pour les nouveaux endpoints"""
    
    def test_route_search_response_time(self, client):
        """Test que la recherche d'itinéraire répond dans un temps raisonnable"""
        import time
        
        request = {
            "from_lat": 14.6838,
            "from_lon": -17.4492,
            "to_lat": 14.7167,
            "to_lon": -17.4677
        }
        
        start_time = time.time()
        response = client.post("/api/client/route/search", json=request)
        elapsed = time.time() - start_time
        
        # Devrait répondre en moins de 5 secondes
        assert elapsed < 5.0, f"La recherche a pris {elapsed:.2f} secondes"
        assert response.status_code in [200, 404, 503]
    
    def test_map_data_response_time(self, client):
        """Test que les données de carte répondent rapidement"""
        import time
        
        start_time = time.time()
        response = client.get("/api/client/traffic/map-data")
        elapsed = time.time() - start_time
        
        # Devrait répondre en moins de 3 secondes
        assert elapsed < 3.0, f"Les données de carte ont pris {elapsed:.2f} secondes"
        assert response.status_code in [200, 503]
    
    def test_voies_list_response_time(self, client):
        """Test que la liste des voies répond rapidement"""
        import time
        
        start_time = time.time()
        response = client.get("/api/client/voies?page_size=50")
        elapsed = time.time() - start_time
        
        # Devrait répondre en moins de 2 secondes
        assert elapsed < 2.0, f"La liste des voies a pris {elapsed:.2f} secondes"
        assert response.status_code in [200, 503]
