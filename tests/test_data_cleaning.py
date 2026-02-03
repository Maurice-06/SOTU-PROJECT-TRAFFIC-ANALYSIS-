"""
Tests unitaires pour le module de nettoyage des données
"""
import pytest
import pandas as pd
import numpy as np
import sys
import os

# Add parent directory to path
sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), '..')))

# Import du module avec un nom qui commence par un chiffre
import importlib.util
spec = importlib.util.spec_from_file_location(
    "data_cleaning", 
    os.path.join(os.path.dirname(__file__), '..', 'scripts', '01_data_cleaning.py')
)
data_cleaning = importlib.util.module_from_spec(spec)
spec.loader.exec_module(data_cleaning)

# Alias pour faciliter l'utilisation
detect_anomalies = data_cleaning.detect_anomalies
clean_data = data_cleaning.clean_data
enrich_data = data_cleaning.enrich_data

from scripts.congestion_detection import calculate_fluidity_index
from scripts.congestion_detection import calculate_fluidity_index


@pytest.fixture
def test_data():
    """Fixture pour créer des données de test"""
    return pd.DataFrame({
        'capteur_id': ['CAP_001', 'CAP_002', 'CAP_003', 'CAP_004', 'CAP_005'],
        'horodatage': ['2026-01-12 06:00:00'] * 5,
        'lat': [14.7, 14.8, 0.0, 14.6, 14.9],
        'lon': [-17.4, -17.5, 0.0, -17.3, -17.6],
        'voie_id': ['Route A', 'Route B', np.nan, 'Route C', 'Route D'],
        'vitesse_avg': [45.0, -10.0, 250.0, 30.0, 55.0],
        'vitesse_limit': [50, 50, 60, 40, 60],
        'occupation_rate': [0.3, 1.5, -0.1, 0.5, 0.4]
    })


@pytest.mark.unit
class TestDataCleaning:
    """Tests pour les fonctions de nettoyage de données"""
    
    def test_detect_anomalies(self, test_data):
        """Test de la détection des anomalies"""
        anomalies = detect_anomalies(test_data)
        
        # Vérifier que les anomalies sont détectées
        assert anomalies['vitesse_negative'] == 1
        assert anomalies['vitesse_excessive'] == 1
        assert anomalies['occupation_invalide'] >= 2
    
    def test_clean_data_removes_invalid_speeds(self, test_data):
        """Test que les vitesses invalides sont nettoyées"""
        cleaned = clean_data(test_data)
        
        # Vérifier qu'il n'y a plus de vitesses négatives
        assert not (cleaned['vitesse_avg'] < 0).any()
        
        # Vérifier qu'il n'y a plus de vitesses excessives
        assert not (cleaned['vitesse_avg'] > 200).any()
    
    def test_clean_data_fixes_occupation(self, test_data):
        """Test que les taux d'occupation sont corrigés"""
        cleaned = clean_data(test_data)
        
        # Vérifier que tous les taux sont entre 0 et 1
        assert (cleaned['occupation_rate'] >= 0).all()
        assert (cleaned['occupation_rate'] <= 1).all()
    
    def test_enrich_data_adds_temporal_features(self, test_data):
        """Test que l'enrichissement ajoute les bonnes colonnes"""
        enriched = enrich_data(test_data.copy())
        
        # Vérifier que les nouvelles colonnes existent
        assert 'heure' in enriched.columns
        assert 'jour_semaine' in enriched.columns
        assert 'heure_pointe' in enriched.columns
        assert 'jour_ouvre' in enriched.columns
        assert 'pct_limite_vitesse' in enriched.columns
    
    def test_enrich_data_peak_hour_classification(self):
        """Test de la classification des heures de pointe"""
        test_df = pd.DataFrame({
            'horodatage': [
                '2026-01-12 07:30:00',  # Matin
                '2026-01-12 12:00:00',  # Normal
                '2026-01-12 18:00:00',  # Soir
            ],
            'vitesse_avg': [40, 50, 35],
            'vitesse_limit': [50, 50, 50],
            'occupation_rate': [0.4, 0.3, 0.5]
        })
        
        enriched = enrich_data(test_df)
        
        assert enriched.iloc[0]['heure_pointe'] == 'Matin'
        assert enriched.iloc[1]['heure_pointe'] == 'Normal'
        assert enriched.iloc[2]['heure_pointe'] == 'Soir'


@pytest.mark.unit
class TestFluidityCalculation:
    """Tests pour le calcul de l'indice de fluidité"""
    
    def test_fluidity_index_optimal(self):
        """Test IF optimal (vitesse = limite, occupation faible)"""
        row = pd.Series({
            'vitesse_avg': 50.0,
            'vitesse_limit': 50.0,
            'occupation_rate': 0.0
        })
        
        if_score = calculate_fluidity_index(row)
        assert abs(if_score - 1.0) < 0.02
    
    def test_fluidity_index_congested(self):
        """Test IF congestionné (vitesse faible, occupation élevée)"""
        row = pd.Series({
            'vitesse_avg': 10.0,
            'vitesse_limit': 50.0,
            'occupation_rate': 0.8
        })
        
        if_score = calculate_fluidity_index(row)
        assert if_score < 0.1
    
    def test_fluidity_index_handles_nan(self):
        """Test que IF gère les valeurs manquantes"""
        row = pd.Series({
            'vitesse_avg': np.nan,
            'vitesse_limit': 50.0,
            'occupation_rate': 0.5
        })
        
        if_score = calculate_fluidity_index(row)
        assert pd.isna(if_score)
