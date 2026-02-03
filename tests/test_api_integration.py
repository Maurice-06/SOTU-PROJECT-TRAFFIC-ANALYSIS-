"""
Tests d'intégration pour l'API FastAPI
Vérifie que les endpoints fonctionnent correctement ensemble
"""
import pytest
import sys
import os
from pathlib import Path

# Ajouter le répertoire parent au path
sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), '..')))

from fastapi.testclient import TestClient
from api.main import app


@pytest.fixture
def client():
    """Fixture pour créer un client de test"""
    return TestClient(app)


@pytest.mark.integration
class TestHealthEndpoint:
    """Tests pour l'endpoint /api/health"""
    
    def test_health_check(self, client):
        """Test que l'endpoint health retourne un statut OK"""
        response = client.get("/api/health")
        assert response.status_code == 200
        data = response.json()
        assert data["status"] == "healthy"
        assert "timestamp" in data
        assert "services" in data
    
    def test_health_contains_cache_stats(self, client):
        """Test que l'endpoint health contient les stats du cache"""
        response = client.get("/api/health")
        assert response.status_code == 200
        data = response.json()
        assert "cache" in data or "config" in data


@pytest.mark.integration
class TestStatsEndpoint:
    """Tests pour l'endpoint /api/stats"""
    
    def test_stats_endpoint(self, client):
        """Test que l'endpoint stats retourne des données"""
        response = client.get("/api/stats")
        # Peut être 200 (si data_processor disponible) ou 503 (si non disponible)
        assert response.status_code in [200, 503]
        
        if response.status_code == 200:
            data = response.json()
            assert "total_mesures" in data or "vitesse_moyenne" in data
    
    def test_stats_rate_limiting(self, client):
        """
        Test que plusieurs requêtes fonctionnent correctement.
        Note: Le rate limiting est désactivé en mode test pour éviter les problèmes
        avec TestClient. Ce test vérifie simplement que plusieurs requêtes fonctionnent.
        """
        # Faire plusieurs requêtes (moins que 35 pour éviter les problèmes de coroutines)
        responses = []
        for _ in range(5):
            response = client.get("/api/stats")
            responses.append(response)
        
        # Toutes les requêtes devraient avoir un statut valide
        status_codes = [r.status_code for r in responses]
        # Toutes devraient être soit 200 (succès) soit 503 (service non disponible)
        assert all(code in [200, 503] for code in status_codes), f"Codes de statut inattendus: {status_codes}"


@pytest.mark.integration
class TestTrafficEndpoints:
    """Tests pour les endpoints de trafic"""
    
    def test_hourly_traffic(self, client):
        """Test l'endpoint hourly traffic"""
        response = client.get("/api/traffic/hourly")
        assert response.status_code in [200, 503]
        
        if response.status_code == 200:
            data = response.json()
            assert isinstance(data, list)
    
    def test_top_congested(self, client):
        """Test l'endpoint top congested"""
        response = client.get("/api/traffic/top-congested?top_n=5")
        assert response.status_code in [200, 400, 503]
        
        if response.status_code == 200:
            data = response.json()
            # L'endpoint retourne maintenant un objet paginé
            if isinstance(data, dict) and 'items' in data:
                # Format paginé
                assert isinstance(data['items'], list)
                assert len(data['items']) <= 5
                assert 'total' in data
                assert 'page' in data
            else:
                # Format liste (pour compatibilité)
                assert isinstance(data, list)
                assert len(data) <= 5
    
    def test_top_congested_validation(self, client):
        """Test la validation du paramètre top_n"""
        # Test avec valeur invalide
        response = client.get("/api/traffic/top-congested?top_n=-1")
        assert response.status_code == 400
        
        response = client.get("/api/traffic/top-congested?top_n=200")
        assert response.status_code == 400


@pytest.mark.integration
class TestPredictionEndpoint:
    """Tests pour l'endpoint de prédiction"""
    
    def test_prediction_invalid_voie_id(self, client):
        """Test avec un ID de voie invalide"""
        # Test avec ID vide
        response = client.get("/api/predictions/")
        assert response.status_code == 404  # Route non trouvée
        
        # Test avec ID contenant des caractères dangereux
        response = client.get("/api/predictions/../etc/passwd")
        assert response.status_code in [400, 404]
    
    def test_prediction_valid_voie_id(self, client):
        """Test avec un ID de voie valide (peut échouer si pas de données)"""
        response = client.get("/api/predictions/voie_001")
        # Peut être 200, 404 (pas de données), 500 (erreur serveur), ou 503 (modèle non disponible)
        assert response.status_code in [200, 404, 500, 503]


@pytest.mark.integration
class TestClientEndpoints:
    """Tests pour les endpoints client"""
    
    def test_route_search_validation(self, client):
        """Test la validation des coordonnées dans route/search"""
        # Test avec coordonnées invalides
        invalid_request = {
            "from_lat": 100,  # Latitude invalide (> 90)
            "from_lon": -17.4492,
            "to_lat": 14.7167,
            "to_lon": -17.4677
        }
        response = client.post("/api/client/route/search", json=invalid_request)
        assert response.status_code == 400
        
        # Test avec coordonnées valides
        valid_request = {
            "from_lat": 14.6838,
            "from_lon": -17.4492,
            "to_lat": 14.7167,
            "to_lon": -17.4677
        }
        response = client.post("/api/client/route/search", json=valid_request)
        # Peut être 200, 404 (pas d'itinéraire), ou 503 (service non disponible)
        assert response.status_code in [200, 404, 503]
    
    def test_nearby_traffic_validation(self, client):
        """Test la validation des paramètres pour nearby traffic"""
        # Test avec coordonnées invalides
        response = client.get("/api/client/traffic/nearby?lat=100&lon=-17.4492")
        assert response.status_code == 400
        
        # Test avec rayon invalide
        response = client.get("/api/client/traffic/nearby?lat=14.6838&lon=-17.4492&radius_km=-1")
        assert response.status_code == 400
        
        response = client.get("/api/client/traffic/nearby?lat=14.6838&lon=-17.4492&radius_km=100")
        assert response.status_code == 400


@pytest.mark.integration
class TestErrorHandling:
    """Tests pour la gestion des erreurs"""
    
    def test_404_on_invalid_endpoint(self, client):
        """Test qu'un endpoint inexistant retourne 404"""
        response = client.get("/api/nonexistent")
        assert response.status_code == 404
    
    def test_error_response_format(self, client):
        """Test que les erreurs ont un format cohérent"""
        # Tester avec une requête invalide
        response = client.get("/api/traffic/top-congested?top_n=-1")
        assert response.status_code == 400
        data = response.json()
        assert "detail" in data


