"""
Tests unitaires pour le module de détection de congestion
"""
import pytest
import pandas as pd
import numpy as np
import sys
import os

sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), '..')))

from scripts.congestion_detection import (
    calculate_fluidity_index,
    classify_traffic_state,
    detect_blackspots,
    spatial_clustering
)


@pytest.fixture
def test_data():
    """Fixture pour créer des données de test"""
    data = pd.DataFrame({
        'capteur_id': ['CAP_001'] * 10,
        'lat': [14.7 + i*0.001 for i in range(10)],
        'lon': [-17.4 - i*0.001 for i in range(10)],
        'voie_id': ['Route A'] * 10,
        'vitesse_avg': [5, 8, 45, 50, 6, 55, 60, 7, 40, 9],
        'vitesse_limit': [50] * 10,
        'occupation_rate': [0.8, 0.7, 0.3, 0.2, 0.75, 0.15, 0.1, 0.65, 0.25, 0.7],
    })
    
    # Calculer l'indice de fluidité
    data['indice_fluidite'] = data.apply(calculate_fluidity_index, axis=1)
    
    return data


@pytest.mark.unit
class TestCongestionDetection:
    """Tests pour la détection de congestion"""
    
    def test_classify_traffic_state(self):
        """Test de la classification de l'état du trafic"""
        assert classify_traffic_state(0.8) == 'Fluide'
        assert classify_traffic_state(0.5) == 'Dense'
        assert classify_traffic_state(0.3) == 'Congestionné'
        assert classify_traffic_state(0.1) == 'Bloqué'
        assert classify_traffic_state(np.nan) == 'Inconnu'
    
    def test_detect_blackspots(self, test_data):
        """Test de la détection des points noirs"""
        blackspots = detect_blackspots(test_data, vitesse_seuil=10, occupation_seuil=0.6)
        
        # Vérifier que les points noirs sont bien détectés
        assert len(blackspots) > 0
        
        # Vérifier que tous les points noirs respectent les critères
        assert (blackspots['vitesse_avg'] < 10).all()
        assert (blackspots['occupation_rate'] > 0.6).all()
        assert (blackspots['indice_fluidite'] < 0.2).all()
    
    def test_spatial_clustering_empty(self, test_data):
        """Test du clustering avec aucun point noir"""
        empty_df = pd.DataFrame()
        clusters = spatial_clustering(test_data, empty_df)
        
        assert len(clusters) == 0
    
    def test_spatial_clustering_creates_clusters(self, test_data):
        """Test que le clustering crée des groupes"""
        blackspots = detect_blackspots(test_data, vitesse_seuil=10, occupation_seuil=0.6)
        
        if len(blackspots) > 0:
            clusters = spatial_clustering(test_data, blackspots, distance_seuil_km=0.5)
            
            # Vérifier que des clusters sont créés
            assert len(clusters) > 0
            
            # Vérifier que chaque cluster a les bonnes colonnes
            assert 'cluster_id' in clusters.columns
            assert 'count' in clusters.columns
            assert 'lat_center' in clusters.columns
            assert 'lon_center' in clusters.columns


@pytest.mark.unit
class TestFluidityIndexCalculation:
    """Tests approfondis du calcul de l'IF"""
    
    def test_if_range(self):
        """Test que l'IF reste dans les bornes valides"""
        test_cases = [
            (50, 50, 0.0),   # Optimal
            (0, 50, 1.0),    # Arrêt complet
            (25, 50, 0.5),   # Moyen
            (50, 50, 0.5),   # Bonne vitesse, occupation moyenne
        ]
        
        for vitesse, limite, occupation in test_cases:
            row = pd.Series({
                'vitesse_avg': vitesse,
                'vitesse_limit': limite,
                'occupation_rate': occupation
            })
            
            if_score = calculate_fluidity_index(row)
            
            # L'IF doit être entre 0 et 1
            if not pd.isna(if_score):
                assert if_score >= 0.0
                assert if_score <= 1.0
