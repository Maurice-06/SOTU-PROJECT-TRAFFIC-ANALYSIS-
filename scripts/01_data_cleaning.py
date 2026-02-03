"""
Phase 1: Data Engineering - Nettoyage et enrichissement des données
Traite le fichier CSV de données de trafic routier

Ce module effectue:
- Chargement et validation des données brutes
- Détection et traitement des anomalies
- Nettoyage des valeurs aberrantes
- Enrichissement avec des variables contextuelles (heure, jour, etc.)
"""
import pandas as pd
import numpy as np
from datetime import datetime
from pathlib import Path
from typing import Optional, Dict
import sys
import os

# Ajouter le répertoire parent au path
sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), '..')))

from lib.config import Config
from lib.logger import default_logger
from lib.csv_validator import CSVValidator
from lib.validators import validate_file_path

logger = default_logger


def load_data(file_path: Optional[Path] = None) -> pd.DataFrame:
    """
    Charge les données de trafic depuis le fichier CSV.
    
    Args:
        file_path: Chemin vers le fichier CSV. Si None, utilise Config.RAW_DATA_FILE.
    
    Returns:
        DataFrame pandas avec les données brutes.
    
    Raises:
        DataProcessingError: Si le fichier ne peut pas être lu ou est invalide.
    """
    if file_path is None:
        file_path = Config.RAW_DATA_FILE
    
    # Valider le chemin
    file_path = validate_file_path(Path(file_path), must_exist=True, allowed_extensions=['.csv'])
    
    logger.info(f"Chargement des données depuis {file_path}")
    
    # Valider le schéma du CSV (échantillon de 100 lignes)
    validator = CSVValidator()
    errors = validator.validate_file(file_path, sample_size=100, strict=False)
    
    if errors:
        logger.warning(f"Erreurs de validation détectées: {len(errors)} type(s) d'erreur")
        for error in errors:
            logger.warning(f"  - {error.get('message', 'Erreur inconnue')}")
    
    df = pd.read_csv(file_path)
    logger.info(f"Nombre de lignes chargées: {len(df)}")
    return df


def detect_anomalies(df: pd.DataFrame) -> Dict[str, int]:
    """
    Détecte et compte les valeurs aberrantes dans les données.
    
    Args:
        df: DataFrame à analyser.
    
    Returns:
        Dictionnaire avec le nombre d'anomalies par type:
            - vitesse_negative: Vitesses négatives
            - vitesse_excessive: Vitesses > 200 km/h
            - occupation_invalide: Taux d'occupation hors [0, 1]
            - coordonnees_nulles: Coordonnées (0, 0)
            - voie_manquante: voie_id manquant
    """
    logger.info("Détection des anomalies...")
    
    anomalies = {
        'vitesse_negative': (df['vitesse_avg'] < 0).sum(),
        'vitesse_excessive': (df['vitesse_avg'] > 200).sum(),
        'occupation_invalide': ((df['occupation_rate'] < 0) | (df['occupation_rate'] > 1)).sum(),
        'coordonnees_nulles': ((df['lat'] == 0) & (df['lon'] == 0)).sum(),
        'voie_manquante': df['voie_id'].isna().sum()
    }
    
    for anomalie, count in anomalies.items():
        if count > 0:
            logger.warning(f"  - {anomalie}: {count} lignes")
        else:
            logger.debug(f"  - {anomalie}: {count} lignes")
    
    return anomalies

def clean_data(df: pd.DataFrame) -> pd.DataFrame:
    """
    Nettoie les données aberrantes en les remplaçant ou les supprimant.
    
    Traitements effectués:
    - Vitesses négatives → NaN
    - Vitesses > 200 km/h → NaN
    - Occupation < 0 → 0
    - Occupation > 1 → 1
    - Coordonnées nulles ET voie_id manquant → Suppression
    
    Args:
        df: DataFrame à nettoyer.
    
    Returns:
        DataFrame nettoyé.
    """
    logger.info("Nettoyage des données...")
    
    initial_count = len(df)
    df_clean = df.copy()
    
    # Remplacer les vitesses négatives par NaN
    df_clean.loc[df_clean['vitesse_avg'] < 0, 'vitesse_avg'] = np.nan
    
    # Remplacer les vitesses excessives (>200 km/h en milieu urbain)
    df_clean.loc[df_clean['vitesse_avg'] > 200, 'vitesse_avg'] = np.nan
    
    # Corriger les taux d'occupation invalides
    df_clean.loc[df_clean['occupation_rate'] < 0, 'occupation_rate'] = 0
    df_clean.loc[df_clean['occupation_rate'] > 1, 'occupation_rate'] = 1
    
    # Supprimer les lignes avec coordonnées nulles ET voie_id manquante
    df_clean = df_clean[~((df_clean['lat'] == 0) & (df_clean['lon'] == 0) & df_clean['voie_id'].isna())]
    
    removed = initial_count - len(df_clean)
    logger.info(f"Lignes après nettoyage: {len(df_clean)} (supprimées: {removed})")
    
    return df_clean

def enrich_data(df: pd.DataFrame) -> pd.DataFrame:
    """
    Enrichit les données avec des variables contextuelles temporelles.
    
    Variables ajoutées:
    - heure: Heure de la journée (0-23)
    - jour_semaine: Jour de la semaine (0=lundi, 6=dimanche)
    - jour_nom: Nom du jour (lundi, mardi, etc.)
    - heure_pointe: Classification (Matin, Soir, Normal)
    - jour_ouvre: Classification (Ouvré, Week-end)
    - pct_limite_vitesse: Pourcentage de la limite de vitesse
    
    Args:
        df: DataFrame à enrichir (doit contenir 'horodatage').
    
    Returns:
        DataFrame enrichi avec les nouvelles colonnes.
    """
    logger.info("Enrichissement des données...")
    
    df_enriched = df.copy()
    
    # Convertir horodatage en datetime
    df_enriched['horodatage'] = pd.to_datetime(df_enriched['horodatage'])
    
    # Extraire les composantes temporelles
    df_enriched['heure'] = df_enriched['horodatage'].dt.hour
    df_enriched['jour_semaine'] = df_enriched['horodatage'].dt.dayofweek
    df_enriched['jour_nom'] = df_enriched['horodatage'].dt.day_name()
    
    # Identifier les heures de pointe (7h-9h et 17h-19h)
    df_enriched['heure_pointe'] = df_enriched['heure'].apply(
        lambda h: 'Matin' if 7 <= h < 9 else ('Soir' if 17 <= h < 19 else 'Normal')
    )
    
    # Identifier jour ouvré/week-end (lundi=0, dimanche=6)
    df_enriched['jour_ouvre'] = df_enriched['jour_semaine'].apply(
        lambda d: 'Ouvré' if d < 5 else 'Week-end'
    )
    
    # Calculer le pourcentage de la limite de vitesse
    df_enriched['pct_limite_vitesse'] = (
        df_enriched['vitesse_avg'] / df_enriched['vitesse_limit'] * 100
    ).round(2)
    
    logger.info("Variables ajoutées: heure, jour_semaine, heure_pointe, jour_ouvre, pct_limite_vitesse")
    
    return df_enriched

def save_cleaned_data(df: pd.DataFrame, output_path: Optional[Path] = None) -> None:
    """
    Sauvegarde les données nettoyées dans un fichier CSV.
    
    Args:
        df: DataFrame à sauvegarder.
        output_path: Chemin de sortie. Si None, utilise Config.CLEANED_DATA_FILE.
    
    Raises:
        DataProcessingError: Si la sauvegarde échoue.
    """
    if output_path is None:
        output_path = Config.CLEANED_DATA_FILE
    
    try:
        df.to_csv(output_path, index=False)
        logger.info(f"Données nettoyées sauvegardées: {output_path}")
    except Exception as e:
        from lib.exceptions import DataProcessingError
        raise DataProcessingError(f"Erreur lors de la sauvegarde: {e}")


def main() -> pd.DataFrame:
    """
    Fonction principale de nettoyage et enrichissement des données.
    
    Workflow:
    1. Charge les données brutes
    2. Détecte les anomalies
    3. Nettoie les données aberrantes
    4. Enrichit avec des variables contextuelles
    5. Sauvegarde les données nettoyées
    
    Returns:
        DataFrame enrichi et nettoyé.
    
    Raises:
        DataProcessingError: Si une erreur survient lors du traitement.
    """
    logger.info("=== Démarrage du nettoyage des données ===")
    
    # Charger les données
    df = load_data()
    
    # Afficher les informations initiales
    logger.info(f"Colonnes: {list(df.columns)}")
    logger.info(f"Période: {df['horodatage'].min()} à {df['horodatage'].max()}")
    
    # Détecter les anomalies
    anomalies = detect_anomalies(df)
    
    # Nettoyer les données
    df_clean = clean_data(df)
    
    # Enrichir les données
    df_enriched = enrich_data(df_clean)
    
    # Statistiques descriptives
    logger.info("Statistiques après traitement:")
    logger.info(f"  - Vitesse moyenne: {df_enriched['vitesse_avg'].mean():.2f} km/h")
    logger.info(f"  - Occupation moyenne: {df_enriched['occupation_rate'].mean():.2%}")
    logger.info(f"  - Nombre de voies uniques: {df_enriched['voie_id'].nunique()}")
    logger.info(f"  - Nombre de capteurs: {df_enriched['capteur_id'].nunique()}")
    
    # Sauvegarder
    save_cleaned_data(df_enriched)
    
    logger.info("=== Nettoyage terminé avec succès ===")
    return df_enriched

if __name__ == '__main__':
    df_result = main()
