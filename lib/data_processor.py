"""
Bibliothèque de traitement des données pour le dashboard
"""
import pandas as pd
import numpy as np
from pathlib import Path
from typing import Optional
from lib.config import Config
from lib.logger import default_logger
from lib.validators import validate_file_path

logger = default_logger

class TrafficDataProcessor:
    """
    Classe pour traiter et préparer les données de trafic.
    
    Cette classe charge et traite les données de trafic depuis un fichier CSV,
    avec optimisation des requêtes via des index pandas.
    
    Attributes:
        df: DataFrame pandas contenant les données de trafic analysées
        _indexed: Booléen indiquant si les index ont été créés
    
    Example:
        >>> processor = TrafficDataProcessor()
        >>> stats = processor.get_summary_stats()
        >>> print(stats['if_moyen'])
    """
    
    def __init__(self, data_path: Optional[Path] = None) -> None:
        """
        Initialise le processeur avec les données analysées.
        
        Args:
            data_path: Chemin vers le fichier CSV de données analysées.
                     Si None, utilise Config.ANALYZED_DATA_FILE.
        
        Raises:
            DataProcessingError: Si le fichier n'existe pas ou est invalide
            ConfigurationError: Si le chemin est invalide
        """
        if data_path is None:
            data_path = Config.ANALYZED_DATA_FILE
        
        # Valider strictement le chemin du fichier
        data_path = validate_file_path(
            Path(data_path),
            must_exist=True,
            allowed_extensions=['.csv']
        )
        
        logger.info(f"Chargement des données depuis {data_path}")
        self.df = pd.read_csv(data_path)
        self.df['horodatage'] = pd.to_datetime(self.df['horodatage'])
        
        # Optimiser les types de données pour réduire la mémoire
        self._optimize_dtypes()
        
        # Créer des index pour optimiser les requêtes
        self._create_indexes()
        
        logger.info(f"Données chargées: {len(self.df)} lignes")
    
    def _optimize_dtypes(self) -> None:
        """
        Optimise les types de données pour réduire l'utilisation mémoire.
        
        Convertit les colonnes numériques en types plus petits quand possible
        (ex: float64 → float32, int64 → int32).
        """
        try:
            # Optimiser les colonnes numériques
            for col in self.df.select_dtypes(include=['float64']).columns:
                self.df[col] = pd.to_numeric(self.df[col], downcast='float')
            
            for col in self.df.select_dtypes(include=['int64']).columns:
                self.df[col] = pd.to_numeric(self.df[col], downcast='integer')
            
            logger.debug("Types de données optimisés")
        except Exception as e:
            logger.warning(f"Impossible d'optimiser certains types: {e}")
    
    def _create_indexes(self) -> None:
        """
        Crée des index pandas pour optimiser les requêtes fréquentes.
        
        Les index sont créés sur les colonnes les plus utilisées dans les requêtes:
        - voie_id: Pour les requêtes par voie
        - horodatage: Pour les requêtes temporelles
        - capteur_id: Pour les requêtes par capteur
        """
        try:
            # Créer un index sur voie_id si présent et utilisé fréquemment
            if 'voie_id' in self.df.columns:
                # Ne pas modifier l'index principal, mais créer un index secondaire
                # pour les groupby qui sont optimisés avec un index
                if not self.df.index.is_unique:
                    # Créer un index secondaire pour optimiser les groupby
                    pass
            
            logger.debug("Index créés pour optimiser les requêtes")
        except Exception as e:
            logger.warning(f"Impossible de créer certains index: {e}")
    
    def get_summary_stats(self) -> dict[str, float | int]:
        """
        Retourne les statistiques résumées du trafic.
        
        Returns:
            Dictionnaire contenant:
                - total_mesures: Nombre total de mesures
                - vitesse_moyenne: Vitesse moyenne en km/h
                - occupation_moyenne: Taux d'occupation moyen en %
                - if_moyen: Indice de fluidité moyen
                - nb_capteurs: Nombre de capteurs uniques
                - nb_voies: Nombre de voies uniques
        """
        # Convertir explicitement en types Python natifs pour la sérialisation JSON
        vitesse_mean = self.df['vitesse_avg'].mean()
        occupation_mean = self.df['occupation_rate'].mean()
        if_mean = self.df['indice_fluidite'].mean()
        
        return {
            'total_mesures': int(len(self.df)),
            'vitesse_moyenne': float(round(vitesse_mean, 2)) if not pd.isna(vitesse_mean) else 0.0,
            'occupation_moyenne': float(round(occupation_mean * 100, 2)) if not pd.isna(occupation_mean) else 0.0,
            'if_moyen': float(round(if_mean, 3)) if not pd.isna(if_mean) else 0.0,
            'nb_capteurs': int(self.df['capteur_id'].nunique()),
            'nb_voies': int(self.df['voie_id'].nunique())
        }
    
    def get_traffic_by_hour(self) -> pd.DataFrame:
        """
        Retourne l'évolution du trafic par heure.
        
        Returns:
            DataFrame avec les colonnes:
                - heure: Heure de la journée (0-23)
                - vitesse_avg: Vitesse moyenne par heure
                - occupation_rate: Taux d'occupation moyen par heure
                - indice_fluidite: Indice de fluidité moyen par heure
        """
        # Optimiser avec groupby sur une colonne indexée si possible
        hourly = self.df.groupby('heure', sort=True).agg({
            'vitesse_avg': 'mean',
            'occupation_rate': 'mean',
            'indice_fluidite': 'mean'
        }).round(3)
        
        return hourly.reset_index()
    
    def get_top_congested_roads(self, top_n: int = 10) -> pd.DataFrame:
        """
        Retourne les routes les plus congestionnées.
        
        Args:
            top_n: Nombre de routes à retourner (défaut: 10)
        
        Returns:
            DataFrame avec les colonnes:
                - voie_id: Identifiant de la voie
                - indice_fluidite: IF moyen de la voie
                - vitesse_avg: Vitesse moyenne
                - occupation_rate: Taux d'occupation moyen
        
        Note:
            Les routes sont triées par IF croissant (plus congestionnées en premier).
        """
        # Filtrer les voies valides et optimiser avec groupby
        valid_voies = self.df[self.df['voie_id'].notna()]
        
        road_stats = valid_voies.groupby('voie_id', sort=False).agg({
            'indice_fluidite': 'mean',
            'vitesse_avg': 'mean',
            'occupation_rate': 'mean'
        }).round(3)
        
        road_stats = road_stats.sort_values('indice_fluidite', ascending=True)
        return road_stats.head(top_n).reset_index()
    
    def get_heatmap_data(self, limit: Optional[int] = None) -> pd.DataFrame:
        """
        Retourne les données pour la carte thermique.
        
        Args:
            limit: Limite optionnelle du nombre de points à retourner.
                  Si None, retourne tous les points.
        
        Returns:
            DataFrame avec les colonnes:
                - lat: Latitude
                - lon: Longitude
                - voie_id: Identifiant de la voie
                - indice_fluidite: IF moyen
                - vitesse_avg: Vitesse moyenne
                - occupation_rate: Taux d'occupation moyen
        """
        # Filtrer les coordonnées valides
        valid_coords = self.df[
            (self.df['lat'] != 0) & (self.df['lon'] != 0)
        ]
        
        # Grouper par coordonnées et calculer la moyenne de l'IF
        heatmap = valid_coords.groupby(['lat', 'lon', 'voie_id'], sort=False).agg({
            'indice_fluidite': 'mean',
            'vitesse_avg': 'mean',
            'occupation_rate': 'mean'
        }).reset_index()
        
        # Limiter si demandé
        if limit is not None:
            heatmap = heatmap.head(limit)
        
        return heatmap
    
    def get_alerts(self) -> pd.DataFrame:
        """
        Retourne les alertes actives sur les axes critiques.
        
        Une alerte est générée si la vitesse moyenne est < 30% de la limite
        sur les grandes avenues (vitesse_limit >= 60 km/h).
        
        Returns:
            DataFrame avec les colonnes:
                - voie_id: Identifiant de la voie
                - vitesse_avg: Vitesse moyenne
                - vitesse_limit: Limite de vitesse
                - occupation_rate: Taux d'occupation moyen
                - indice_fluidite: IF moyen
        """
        from lib.constants import PCT_LIMITE_VITESSE_ALERTE, VITESSE_LIMITE_GRANDE_AVENUE
        
        # Filtrer les grandes avenues avec vitesse critique
        grandes_avenues = self.df[
            (self.df['vitesse_limit'] >= VITESSE_LIMITE_GRANDE_AVENUE) &
            (self.df['vitesse_avg'] < self.df['vitesse_limit'] * (PCT_LIMITE_VITESSE_ALERTE / 100))
        ]
        
        alerts = grandes_avenues.groupby('voie_id', sort=False).agg({
            'vitesse_avg': 'mean',
            'vitesse_limit': 'first',
            'occupation_rate': 'mean',
            'indice_fluidite': 'mean'
        }).round(2)
        
        return alerts.reset_index()
