"""
Phase 2: Algorithmique - Détection des zones de congestion (Points Noirs)
Calcule l'Indice de Fluidité et identifie les points noirs

Ce module implémente:
- Calcul de l'Indice de Fluidité (IF)
- Classification de l'état du trafic
- Détection des points noirs (zones de congestion critique)
- Clustering spatial des points noirs
- Analyse par axe routier
- Génération d'alertes
"""
import pandas as pd
import numpy as np
from collections import defaultdict
from typing import Optional, Tuple
from pathlib import Path
import sys
import os

# Ajouter le répertoire parent au path
sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), '..')))

from lib.config import Config
from lib.logger import default_logger
from lib.constants import (
    IF_FLUIDE, IF_DENSE, IF_CONGESTIONNE,
    ETAT_FLUIDE, ETAT_DENSE, ETAT_CONGESTIONNE, ETAT_BLOQUE, ETAT_INCONNU,
    PCT_LIMITE_VITESSE_ALERTE, VITESSE_LIMITE_GRANDE_AVENUE,
    DISTANCE_SEUIL_CLUSTER_KM
)

logger = default_logger


def calculate_fluidity_index(row: pd.Series) -> float:
    """
    Calcule l'Indice de Fluidité (IF) pour un segment routier.
    
    Formule: IF = (V_avg / V_limit) × (1 - O_rate)
    
    Où:
    - V_avg: Vitesse moyenne mesurée (km/h)
    - V_limit: Vitesse limite autorisée (km/h)
    - O_rate: Taux d'occupation de la voie (0-1)
    
    Args:
        row: Série pandas contenant 'vitesse_avg', 'vitesse_limit', 'occupation_rate'.
    
    Returns:
        Indice de fluidité (0-1) ou NaN si les données sont invalides.
    
    Note:
        - IF proche de 1 = fluidité optimale
        - IF proche de 0 = congestion importante
    """
    if pd.isna(row['vitesse_avg']) or pd.isna(row['vitesse_limit']) or row['vitesse_limit'] == 0:
        return np.nan
    
    ratio_vitesse = row['vitesse_avg'] / row['vitesse_limit']
    facteur_occupation = 1 - row['occupation_rate']
    
    if_score = ratio_vitesse * facteur_occupation
    
    return round(if_score, 3)

def classify_traffic_state(if_score: float) -> str:
    """
    Classifie l'état du trafic selon l'Indice de Fluidité.
    
    Classification:
    - IF >= 0.7 : Fluide
    - 0.4 <= IF < 0.7 : Dense
    - 0.2 <= IF < 0.4 : Congestionné
    - IF < 0.2 : Bloqué
    - NaN : Inconnu
    
    Args:
        if_score: Indice de fluidité (peut être NaN).
    
    Returns:
        État du trafic (Fluide, Dense, Congestionné, Bloqué, Inconnu).
    """
    if pd.isna(if_score):
        return ETAT_INCONNU
    elif if_score >= IF_FLUIDE:
        return ETAT_FLUIDE
    elif if_score >= IF_DENSE:
        return ETAT_DENSE
    elif if_score >= IF_CONGESTIONNE:
        return ETAT_CONGESTIONNE
    else:
        return ETAT_BLOQUE

def detect_blackspots(
    df: pd.DataFrame,
    vitesse_seuil: Optional[float] = None,
    occupation_seuil: Optional[float] = None
) -> pd.DataFrame:
    """
    Détecte les "Points Noirs" - zones de congestion critique.
    
    Un point noir est détecté si TOUS les critères suivants sont remplis:
    - Vitesse moyenne < seuil (défaut: 10 km/h)
    - Taux d'occupation > seuil (défaut: 60%)
    - Indice de Fluidité < seuil (défaut: 0.2)
    
    Args:
        df: DataFrame contenant les données de trafic.
        vitesse_seuil: Seuil de vitesse en km/h. Si None, utilise Config.
        occupation_seuil: Seuil d'occupation (0-1). Si None, utilise Config.
    
    Returns:
        DataFrame contenant uniquement les points noirs détectés.
    
    Note:
        Le DataFrame doit contenir les colonnes: 'vitesse_avg', 'occupation_rate',
        'indice_fluidite'.
    """
    if vitesse_seuil is None:
        vitesse_seuil = Config.VITESSE_SEUIL_BLACKSPOT
    if occupation_seuil is None:
        occupation_seuil = Config.OCCUPATION_SEUIL_BLACKSPOT
    
    logger.info(f"Détection des Points Noirs...")
    logger.info(f"Critères: vitesse < {vitesse_seuil} km/h, occupation > {occupation_seuil}")
    
    blackspots = df[
        (df['vitesse_avg'] < vitesse_seuil) &
        (df['occupation_rate'] > occupation_seuil) &
        (df['indice_fluidite'] < Config.IF_SEUIL_BLACKSPOT)
    ].copy()
    
    logger.info(f"Points Noirs détectés: {len(blackspots)} relevés")
    
    return blackspots

def spatial_clustering(df, blackspots, distance_seuil_km=None):
    if distance_seuil_km is None:
        distance_seuil_km = DISTANCE_SEUIL_CLUSTER_KM
    """
    Regroupe les points noirs par proximité spatiale (clustering)
    Distance seuil: ~50 mètres
    """
    logger.info(f"Clustering spatial des Points Noirs...")
    
    if len(blackspots) == 0:
        logger.info("Aucun point noir à regrouper")
        return pd.DataFrame()
    
    # Calculer les distances entre points (approximation simple)
    # Pour une version production, utiliser geopy ou sklearn
    clusters = []
    cluster_id = 0
    assigned = set()
    
    for idx, point in blackspots.iterrows():
        if idx in assigned:
            continue
        
        # Nouveau cluster
        cluster_points = [idx]
        assigned.add(idx)
        
        # Trouver les points proches
        for idx2, point2 in blackspots.iterrows():
            if idx2 in assigned:
                continue
            
            # Distance euclidienne approximative (en degrés)
            dist = np.sqrt(
                (point['lat'] - point2['lat'])**2 + 
                (point['lon'] - point2['lon'])**2
            )
            
            # Conversion approximative: 1 degré ≈ 111 km
            dist_km = dist * 111
            
            if dist_km < distance_seuil_km:
                cluster_points.append(idx2)
                assigned.add(idx2)
        
        clusters.append({
            'cluster_id': cluster_id,
            'points': cluster_points,
            'count': len(cluster_points),
            'lat_center': blackspots.loc[cluster_points, 'lat'].mean(),
            'lon_center': blackspots.loc[cluster_points, 'lon'].mean(),
            'voie_principale': blackspots.loc[cluster_points, 'voie_id'].mode().iloc[0] if not blackspots.loc[cluster_points, 'voie_id'].isna().all() else 'Inconnue'
        })
        
        cluster_id += 1
    
    clusters_df = pd.DataFrame(clusters)
    logger.info(f"Nombre de clusters identifiés: {len(clusters_df)}")
    
    return clusters_df

def analyze_congestion_by_road(df):
    """Analyse la congestion par axe routier"""
    logger.info("Analyse par axe routier...")
    
    road_stats = df.groupby('voie_id').agg({
        'indice_fluidite': 'mean',
        'vitesse_avg': 'mean',
        'occupation_rate': 'mean',
        'capteur_id': 'count'
    }).round(3)
    
    road_stats.columns = ['IF_moyen', 'vitesse_moyenne', 'occupation_moyenne', 'nb_mesures']
    road_stats = road_stats.sort_values('IF_moyen')
    
    logger.info(f"Axes routiers analysés: {len(road_stats)}")
    
    return road_stats

def generate_alerts(df, road_stats):
    """Génère des alertes pour les axes critiques"""
    logger.info("Génération des alertes...")
    
    # Alerte si vitesse moyenne < seuil% de la limite sur grandes avenues
    grandes_avenues = df[df['vitesse_limit'] >= VITESSE_LIMITE_GRANDE_AVENUE].copy()
    
    if len(grandes_avenues) > 0:
        grandes_avenues['pct_limite'] = (grandes_avenues['vitesse_avg'] / grandes_avenues['vitesse_limit'] * 100)
        
        alerts = grandes_avenues[grandes_avenues['pct_limite'] < PCT_LIMITE_VITESSE_ALERTE].groupby('voie_id').agg({
            'vitesse_avg': 'mean',
            'vitesse_limit': 'first',
            'pct_limite': 'mean',
            'occupation_rate': 'mean'
        }).round(2)
        
        logger.info(f"Alertes générées: {len(alerts)} axes routiers")
        
        return alerts
    
    return pd.DataFrame()

def main():
    """Fonction principale d'analyse de congestion"""
    logger.info("=== Démarrage de l'analyse de congestion ===")
    
    # Charger les données nettoyées
    logger.info("Chargement des données nettoyées...")
    df = pd.read_csv(Config.CLEANED_DATA_FILE)
    
    # Calculer l'Indice de Fluidité
    logger.info("Calcul de l'Indice de Fluidité...")
    df['indice_fluidite'] = df.apply(calculate_fluidity_index, axis=1)
    df['etat_trafic'] = df['indice_fluidite'].apply(classify_traffic_state)
    
    if_mean = df['indice_fluidite'].mean()
    logger.info(f"IF moyen: {if_mean:.3f}")
    logger.info("Répartition des états:")
    for etat, count in df['etat_trafic'].value_counts().items():
        logger.info(f"  - {etat}: {count}")
    
    # Détecter les Points Noirs
    blackspots = detect_blackspots(df)
    
    # Clustering spatial
    clusters = spatial_clustering(df, blackspots)
    
    # Analyse par axe routier
    road_stats = analyze_congestion_by_road(df[df['voie_id'].notna()])
    
    # Top 3 axes nécessitant une intervention
    logger.info("Top 3 axes nécessitant une intervention:")
    for idx, row in road_stats.head(3).iterrows():
        logger.info(f"  - {idx}: IF={row['IF_moyen']:.3f}")
    
    # Génération d'alertes
    alerts = generate_alerts(df, road_stats)
    
    # Sauvegarder les résultats
    df.to_csv(Config.ANALYZED_DATA_FILE, index=False)
    blackspots.to_csv(Config.BLACKSPOTS_FILE, index=False)
    if len(clusters) > 0:
        clusters.to_csv(Config.DATA_DIR / 'clusters_congestion.csv', index=False)
    road_stats.to_csv(Config.DATA_DIR / 'stats_routes.csv')
    
    logger.info("Résultats sauvegardés dans data/")
    logger.info("=== Analyse de congestion terminée ===")
    
    return df, blackspots, clusters, road_stats

if __name__ == '__main__':
    df_analyzed, blackspots, clusters, road_stats = main()
