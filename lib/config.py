"""
Configuration centralisée pour le projet SOTU
Utilise python-dotenv pour charger les variables d'environnement
"""
import os
from pathlib import Path
from typing import Optional
from dotenv import load_dotenv

# Charger les variables d'environnement depuis .env
load_dotenv()

# Chemin racine du projet
PROJECT_ROOT = Path(__file__).parent.parent


class Config:
    """Configuration centralisée pour l'application"""
    
    # Chemins de données
    DATA_DIR = Path(os.getenv("DATA_DIR", PROJECT_ROOT / "data"))
    MODELS_DIR = Path(os.getenv("MODELS_DIR", PROJECT_ROOT / "models"))
    LOGS_DIR = Path(os.getenv("LOGS_DIR", PROJECT_ROOT / "logs"))
    
    # Fichiers de données
    RAW_DATA_FILE = DATA_DIR / os.getenv("RAW_DATA_FILE", "trafic_dakar_10000.csv")
    CLEANED_DATA_FILE = DATA_DIR / os.getenv("CLEANED_DATA_FILE", "trafic_cleaned.csv")
    ANALYZED_DATA_FILE = DATA_DIR / os.getenv("ANALYZED_DATA_FILE", "trafic_analyzed.csv")
    BLACKSPOTS_FILE = DATA_DIR / os.getenv("BLACKSPOTS_FILE", "points_noirs.csv")
    
    # Modèles ML
    LSTM_MODEL_PATH = MODELS_DIR / os.getenv("LSTM_MODEL_PATH", "congestion_lstm.h5")
    SCALER_PATH = MODELS_DIR / os.getenv("SCALER_PATH", "scaler.pkl")
    FEATURE_SCALER_PATH = MODELS_DIR / os.getenv("FEATURE_SCALER_PATH", "feature_scaler.pkl")
    
    # API Configuration
    API_HOST = os.getenv("API_HOST", "0.0.0.0")
    API_PORT = int(os.getenv("API_PORT", "8000"))
    API_RELOAD = os.getenv("API_RELOAD", "false").lower() == "true"
    
    # CORS Configuration
    CORS_ORIGINS = os.getenv(
        "CORS_ORIGINS",
        "http://localhost:3000,http://127.0.0.1:3000"
    ).split(",")
    
    # ML Configuration
    PREDICTION_HORIZON_MINUTES = int(os.getenv("PREDICTION_HORIZON_MINUTES", "30"))
    SEQUENCE_LENGTH = int(os.getenv("SEQUENCE_LENGTH", "60"))
    
    # Cache Configuration
    CACHE_ENABLED = os.getenv("CACHE_ENABLED", "true").lower() == "true"
    CACHE_TTL_SECONDS = int(os.getenv("CACHE_TTL_SECONDS", "300"))  # 5 minutes par défaut
    
    # Seuils de détection
    VITESSE_SEUIL_BLACKSPOT = float(os.getenv("VITESSE_SEUIL_BLACKSPOT", "10.0"))
    OCCUPATION_SEUIL_BLACKSPOT = float(os.getenv("OCCUPATION_SEUIL_BLACKSPOT", "0.6"))
    IF_SEUIL_BLACKSPOT = float(os.getenv("IF_SEUIL_BLACKSPOT", "0.2"))
    
    # Logging Configuration
    LOG_LEVEL = os.getenv("LOG_LEVEL", "INFO").upper()
    LOG_TO_FILE = os.getenv("LOG_TO_FILE", "true").lower() == "true"
    
    @classmethod
    def ensure_directories(cls):
        """Crée les répertoires nécessaires s'ils n'existent pas"""
        cls.DATA_DIR.mkdir(parents=True, exist_ok=True)
        cls.MODELS_DIR.mkdir(parents=True, exist_ok=True)
        cls.LOGS_DIR.mkdir(parents=True, exist_ok=True)
    
    @classmethod
    def validate(cls) -> list[str]:
        """
        Valide la configuration et retourne une liste d'erreurs
        
        Returns:
            Liste des erreurs de configuration (vide si tout est OK)
        """
        errors = []
        
        # Vérifier que les répertoires peuvent être créés
        try:
            cls.ensure_directories()
        except Exception as e:
            errors.append(f"Impossible de créer les répertoires: {e}")
        
        # Vérifier les valeurs numériques
        if cls.API_PORT < 1 or cls.API_PORT > 65535:
            errors.append(f"Port API invalide: {cls.API_PORT}")
        
        if cls.PREDICTION_HORIZON_MINUTES < 1:
            errors.append(f"Horizon de prédiction invalide: {cls.PREDICTION_HORIZON_MINUTES}")
        
        if cls.CACHE_TTL_SECONDS < 0:
            errors.append(f"TTL du cache invalide: {cls.CACHE_TTL_SECONDS}")
        
        return errors


# Initialiser les répertoires au chargement du module
Config.ensure_directories()
