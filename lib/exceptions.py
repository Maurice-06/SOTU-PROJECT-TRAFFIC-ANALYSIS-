"""
Exceptions personnalisées pour le projet SOTU
"""
from typing import Optional


class SOTUException(Exception):
    """Exception de base pour le projet SOTU"""
    
    def __init__(self, message: str, error_code: Optional[str] = None):
        self.message = message
        self.error_code = error_code
        super().__init__(self.message)


class DataProcessingError(SOTUException):
    """Erreur lors du traitement des données"""
    pass


class ModelNotFoundError(SOTUException):
    """Modèle ML non trouvé"""
    pass


class PredictionError(SOTUException):
    """Erreur lors d'une prédiction"""
    pass


class ConfigurationError(SOTUException):
    """Erreur de configuration"""
    pass


class CacheError(SOTUException):
    """Erreur liée au cache"""
    pass
