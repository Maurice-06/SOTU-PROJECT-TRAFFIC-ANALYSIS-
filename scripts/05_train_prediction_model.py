"""
Script d'entraînement du modèle de prédiction de congestion.

Utilise les données historiques pour entraîner un modèle LSTM qui prédit
l'Indice de Fluidité 30 minutes à l'avance. Le modèle entraîné est sauvegardé
avec versioning automatique.
"""
import sys
import os
from pathlib import Path
from typing import Optional
from datetime import datetime

# Ajouter le répertoire parent au path
sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), '..')))

import pandas as pd
import importlib
from lib.ml.congestion_predictor import CongestionPredictor
from lib.ml.model_versioning import ModelVersionManager, ModelVersion
from lib.config import Config
from lib.logger import default_logger

# Import the congestion detection module using importlib (to avoid numeric prefix issues)
congestion_module = importlib.import_module('scripts.congestion_detection')
calculate_fluidity_index = congestion_module.calculate_fluidity_index

logger = default_logger


def prepare_training_data(csv_path: Optional[Path] = None) -> pd.DataFrame:
    """
    Prépare les données d'entraînement depuis le CSV analysé.
    
    Effectue:
    - Chargement du CSV
    - Conversion des timestamps
    - Calcul de l'IF si manquant
    - Tri par timestamp
    - Suppression des valeurs manquantes
    
    Args:
        csv_path: Chemin vers le fichier CSV analysé.
                 Si None, utilise Config.ANALYZED_DATA_FILE.
        
    Returns:
        DataFrame préparé pour l'entraînement avec les colonnes:
        - timestamp: Timestamp des mesures
        - vitesse_avg: Vitesse moyenne
        - occupation_rate: Taux d'occupation
        - indice_fluidite: Indice de fluidité
    
    Raises:
        FileNotFoundError: Si le fichier CSV n'existe pas.
        ValueError: Si les données sont insuffisantes.
    """
    if csv_path is None:
        csv_path = Config.ANALYZED_DATA_FILE
    
    csv_path = Path(csv_path)
    if not csv_path.exists():
        raise FileNotFoundError(f"Fichier CSV non trouvé: {csv_path}")
    
    logger.info(f"Chargement des données depuis {csv_path}...")
    df = pd.read_csv(csv_path)
    
    # Convertir horodatage en datetime
    if 'horodatage' in df.columns:
        df['timestamp'] = pd.to_datetime(df['horodatage'])
    elif 'timestamp' not in df.columns:
        raise ValueError("Colonne 'horodatage' ou 'timestamp' manquante dans le CSV")
    
    # Vérifier que les colonnes nécessaires existent
    required_cols = ['vitesse_avg', 'occupation_rate', 'indice_fluidite', 'timestamp']
    missing_cols = [col for col in required_cols if col not in df.columns]
    
    if missing_cols:
        logger.warning(f"Colonnes manquantes: {missing_cols}")
        # Calculer l'IF si manquant
        if 'indice_fluidite' in missing_cols:
            logger.info("Calcul de l'Indice de Fluidité...")
            df['indice_fluidite'] = df.apply(calculate_fluidity_index, axis=1)
    
    # Trier par timestamp
    df = df.sort_values('timestamp').reset_index(drop=True)
    
    # Filtrer les valeurs manquantes importantes
    initial_count = len(df)
    df = df.dropna(subset=['vitesse_avg', 'occupation_rate', 'indice_fluidite'])
    removed = initial_count - len(df)
    if removed > 0:
        logger.warning(f"{removed} lignes supprimées à cause de valeurs manquantes")
    
    logger.info(f"Données préparées: {len(df)} lignes")
    logger.info(f"Période: {df['timestamp'].min()} à {df['timestamp'].max()}")
    
    return df


def main() -> None:
    """
    Fonction principale d'entraînement du modèle de prédiction.
    
    Workflow:
    1. Prépare les données d'entraînement
    2. Initialise le prédicteur
    3. Entraîne le modèle LSTM
    4. Sauvegarde le modèle avec versioning
    
    Raises:
        ValueError: Si les données sont insuffisantes.
        Exception: Si l'entraînement échoue.
    """
    logger.info("=" * 60)
    logger.info("ENTRAÎNEMENT DU MODÈLE DE PRÉDICTION DE CONGESTION")
    logger.info("=" * 60)
    
    # Préparer les données
    df = prepare_training_data()
    
    if len(df) < 100:
        raise ValueError("Pas assez de données pour entraîner le modèle (minimum 100 lignes)")
    
    # Initialiser le prédicteur
    logger.info("Initialisation du prédicteur...")
    predictor = CongestionPredictor(prediction_horizon_minutes=30)
    
    # Entraîner le modèle
    logger.info("Démarrage de l'entraînement...")
    try:
        history = predictor.train(
            df,
            epochs=50,
            batch_size=32,
            validation_split=0.2
        )
        
        # Récupérer les métriques d'entraînement
        metrics = {}
        if history and hasattr(history, 'history'):
            final_loss = history.history.get('loss', [])[-1] if history.history.get('loss') else None
            final_val_loss = history.history.get('val_loss', [])[-1] if history.history.get('val_loss') else None
            if final_loss:
                metrics['loss'] = float(final_loss)
            if final_val_loss:
                metrics['val_loss'] = float(final_val_loss)
        
        # Sauvegarder la version du modèle
        version_manager = ModelVersionManager()
        
        # Déterminer le numéro de version
        latest_version = version_manager.get_latest_version("congestion_lstm")
        if latest_version:
            # Incrémenter la version mineure
            version_parts = latest_version.version.split('.')
            if len(version_parts) == 3:
                major, minor, patch = map(int, version_parts)
                new_version = f"{major}.{minor + 1}.0"
            else:
                new_version = "1.0.0"
        else:
            new_version = "1.0.0"
        
        model_version = ModelVersion(
            version=new_version,
            model_path=Path(predictor.model_path),
            metrics=metrics,
            features=predictor.features,
            description=f"Modèle entraîné le {datetime.now().strftime('%Y-%m-%d %H:%M:%S')}"
        )
        
        version_manager.save_version("congestion_lstm", model_version)
        
        logger.info("Entraînement terminé avec succès!")
        logger.info(f"Modèle sauvegardé: {predictor.model_path}")
        logger.info(f"Version enregistrée: {new_version}")
        
    except Exception as e:
        logger.error(f"Erreur lors de l'entraînement: {e}", exc_info=True)
        raise


if __name__ == '__main__':
    main()
