"""
Système de versioning pour les modèles ML
Permet de gérer plusieurs versions de modèles et de les charger facilement
"""
import json
import pickle
from pathlib import Path
from datetime import datetime
from typing import Optional, Dict, Any, List
from lib.config import Config
from lib.logger import ml_logger
from lib.exceptions import ModelNotFoundError, ConfigurationError


class ModelVersion:
    """
    Représente une version d'un modèle ML.
    
    Attributes:
        version: Numéro de version (ex: "1.0.0")
        model_path: Chemin vers le fichier du modèle
        created_at: Date de création
        metrics: Métriques d'entraînement (MAE, accuracy, etc.)
        features: Liste des features utilisées
        description: Description de la version
    """
    
    def __init__(
        self,
        version: str,
        model_path: Path,
        created_at: Optional[datetime] = None,
        metrics: Optional[Dict[str, float]] = None,
        features: Optional[List[str]] = None,
        description: Optional[str] = None
    ):
        self.version = version
        self.model_path = Path(model_path)
        self.created_at = created_at or datetime.now()
        self.metrics = metrics or {}
        self.features = features or []
        self.description = description or ""
    
    def to_dict(self) -> Dict[str, Any]:
        """Convertit la version en dictionnaire"""
        return {
            'version': self.version,
            'model_path': str(self.model_path),
            'created_at': self.created_at.isoformat(),
            'metrics': self.metrics,
            'features': self.features,
            'description': self.description
        }
    
    @classmethod
    def from_dict(cls, data: Dict[str, Any]) -> 'ModelVersion':
        """Crée une version depuis un dictionnaire"""
        return cls(
            version=data['version'],
            model_path=Path(data['model_path']),
            created_at=datetime.fromisoformat(data['created_at']),
            metrics=data.get('metrics', {}),
            features=data.get('features', []),
            description=data.get('description', '')
        )


class ModelVersionManager:
    """
    Gestionnaire de versions de modèles ML.
    
    Permet de sauvegarder, charger et gérer plusieurs versions de modèles.
    
    Example:
        >>> manager = ModelVersionManager()
        >>> version = ModelVersion(
        ...     version="1.0.0",
        ...     model_path=Path("models/congestion_lstm.h5"),
        ...     metrics={"mae": 0.05, "accuracy": 0.92}
        ... )
        >>> manager.save_version("congestion_lstm", version)
        >>> latest = manager.get_latest_version("congestion_lstm")
    """
    
    def __init__(self, versions_dir: Optional[Path] = None):
        """
        Initialise le gestionnaire de versions.
        
        Args:
            versions_dir: Répertoire pour stocker les métadonnées de versions.
                         Si None, utilise Config.MODELS_DIR / "versions"
        """
        if versions_dir is None:
            versions_dir = Config.MODELS_DIR / "versions"
        
        self.versions_dir = Path(versions_dir)
        self.versions_dir.mkdir(parents=True, exist_ok=True)
        ml_logger.info(f"Gestionnaire de versions initialisé: {self.versions_dir}")
    
    def _get_versions_file(self, model_name: str) -> Path:
        """Retourne le chemin du fichier de versions pour un modèle"""
        return self.versions_dir / f"{model_name}_versions.json"
    
    def save_version(self, model_name: str, version: ModelVersion) -> None:
        """
        Sauvegarde une version de modèle.
        
        Args:
            model_name: Nom du modèle (ex: "congestion_lstm")
            version: Version à sauvegarder
        
        Raises:
            ConfigurationError: Si le fichier du modèle n'existe pas
        """
        if not version.model_path.exists():
            raise ConfigurationError(f"Le fichier du modèle n'existe pas: {version.model_path}")
        
        # Charger les versions existantes
        versions = self.get_all_versions(model_name)
        
        # Ajouter la nouvelle version
        versions.append(version)
        
        # Sauvegarder
        versions_file = self._get_versions_file(model_name)
        with open(versions_file, 'w') as f:
            json.dump([v.to_dict() for v in versions], f, indent=2)
        
        ml_logger.info(f"Version {version.version} sauvegardée pour {model_name}")
    
    def get_all_versions(self, model_name: str) -> List[ModelVersion]:
        """
        Récupère toutes les versions d'un modèle.
        
        Args:
            model_name: Nom du modèle
        
        Returns:
            Liste des versions, triées par date de création (plus récentes en premier)
        """
        versions_file = self._get_versions_file(model_name)
        
        if not versions_file.exists():
            return []
        
        try:
            with open(versions_file, 'r') as f:
                data = json.load(f)
            
            versions = [ModelVersion.from_dict(v) for v in data]
            # Trier par date de création (plus récentes en premier)
            versions.sort(key=lambda v: v.created_at, reverse=True)
            
            return versions
        except Exception as e:
            ml_logger.error(f"Erreur lors du chargement des versions: {e}", exc_info=True)
            return []
    
    def get_latest_version(self, model_name: str) -> Optional[ModelVersion]:
        """
        Récupère la version la plus récente d'un modèle.
        
        Args:
            model_name: Nom du modèle
        
        Returns:
            Version la plus récente ou None si aucune version n'existe
        """
        versions = self.get_all_versions(model_name)
        return versions[0] if versions else None
    
    def get_version(self, model_name: str, version: str) -> Optional[ModelVersion]:
        """
        Récupère une version spécifique d'un modèle.
        
        Args:
            model_name: Nom du modèle
            version: Numéro de version
        
        Returns:
            Version demandée ou None si elle n'existe pas
        """
        versions = self.get_all_versions(model_name)
        for v in versions:
            if v.version == version:
                return v
        return None
    
    def list_models(self) -> List[str]:
        """
        Liste tous les modèles qui ont des versions enregistrées.
        
        Returns:
            Liste des noms de modèles
        """
        models = []
        for file in self.versions_dir.glob("*_versions.json"):
            model_name = file.stem.replace("_versions", "")
            models.append(model_name)
        return models
