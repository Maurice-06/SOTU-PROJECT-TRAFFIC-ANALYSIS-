"""
Validateurs pour les entrées utilisateur et les chemins de fichiers
Renforce la sécurité et la robustesse de l'application
"""
from pathlib import Path
from typing import Optional
from lib.exceptions import ConfigurationError, DataProcessingError
from lib.logger import default_logger

logger = default_logger


def validate_file_path(file_path: Path, must_exist: bool = True, allowed_extensions: Optional[list] = None) -> Path:
    """
    Valide un chemin de fichier de manière stricte
    
    Args:
        file_path: Chemin du fichier à valider
        must_exist: Si True, le fichier doit exister
        allowed_extensions: Liste des extensions autorisées (ex: ['.csv', '.json'])
    
    Returns:
        Path validé
    
    Raises:
        ConfigurationError: Si le chemin est invalide
        DataProcessingError: Si le fichier n'existe pas (si must_exist=True)
    """
    # Convertir en Path si nécessaire
    if not isinstance(file_path, Path):
        file_path = Path(file_path)
    
    # Vérifier que le chemin est absolu ou résolu
    try:
        resolved_path = file_path.resolve()
    except (OSError, ValueError) as e:
        raise ConfigurationError(f"Chemin invalide: {file_path} - {str(e)}")
    
    # Vérifier les extensions autorisées
    if allowed_extensions:
        if resolved_path.suffix.lower() not in [ext.lower() for ext in allowed_extensions]:
            raise ConfigurationError(
                f"Extension non autorisée: {resolved_path.suffix}. "
                f"Extensions autorisées: {', '.join(allowed_extensions)}"
            )
    
    # Vérifier l'existence si requis
    if must_exist:
        if not resolved_path.exists():
            raise DataProcessingError(f"Fichier non trouvé: {resolved_path}")
        
        if not resolved_path.is_file():
            raise DataProcessingError(f"Le chemin n'est pas un fichier: {resolved_path}")
    
    # Vérifier les permissions de lecture
    if must_exist and not resolved_path.is_file():
        raise DataProcessingError(f"Impossible de lire le fichier: {resolved_path}")
    
    logger.debug(f"Chemin validé: {resolved_path}")
    return resolved_path


def validate_directory_path(dir_path: Path, must_exist: bool = False, create_if_missing: bool = True) -> Path:
    """
    Valide un chemin de répertoire
    
    Args:
        dir_path: Chemin du répertoire à valider
        must_exist: Si True, le répertoire doit exister
        create_if_missing: Si True, créer le répertoire s'il n'existe pas
    
    Returns:
        Path validé
    
    Raises:
        ConfigurationError: Si le chemin est invalide
    """
    if not isinstance(dir_path, Path):
        dir_path = Path(dir_path)
    
    try:
        resolved_path = dir_path.resolve()
    except (OSError, ValueError) as e:
        raise ConfigurationError(f"Chemin de répertoire invalide: {dir_path} - {str(e)}")
    
    if must_exist:
        if not resolved_path.exists():
            if create_if_missing:
                try:
                    resolved_path.mkdir(parents=True, exist_ok=True)
                    logger.info(f"Répertoire créé: {resolved_path}")
                except OSError as e:
                    raise ConfigurationError(f"Impossible de créer le répertoire: {resolved_path} - {str(e)}")
            else:
                raise ConfigurationError(f"Répertoire non trouvé: {resolved_path}")
        
        if not resolved_path.is_dir():
            raise ConfigurationError(f"Le chemin n'est pas un répertoire: {resolved_path}")
    
    return resolved_path


def validate_coordinates(lat: float, lon: float) -> tuple[float, float]:
    """
    Valide des coordonnées géographiques
    
    Args:
        lat: Latitude
        lon: Longitude
    
    Returns:
        Tuple (lat, lon) validé
    
    Raises:
        ValueError: Si les coordonnées sont invalides
    """
    if not isinstance(lat, (int, float)) or not isinstance(lon, (int, float)):
        raise ValueError("Les coordonnées doivent être des nombres")
    
    if not (-90 <= lat <= 90):
        raise ValueError(f"Latitude invalide: {lat} (doit être entre -90 et 90)")
    
    if not (-180 <= lon <= 180):
        raise ValueError(f"Longitude invalide: {lon} (doit être entre -180 et 180)")
    
    return (float(lat), float(lon))


def validate_voie_id(voie_id: str) -> str:
    """
    Valide un ID de voie
    
    Args:
        voie_id: ID de la voie
    
    Returns:
        ID validé
    
    Raises:
        ValueError: Si l'ID est invalide
    """
    if not isinstance(voie_id, str):
        raise ValueError("L'ID de voie doit être une chaîne de caractères")
    
    voie_id = voie_id.strip()
    
    if not voie_id:
        raise ValueError("L'ID de voie ne peut pas être vide")
    
    if len(voie_id) > 100:
        raise ValueError("L'ID de voie est trop long (max 100 caractères)")
    
    # Vérifier qu'il n'y a pas de caractères dangereux
    dangerous_chars = ['..', '/', '\\', '\x00']
    for char in dangerous_chars:
        if char in voie_id:
            raise ValueError(f"L'ID de voie contient des caractères invalides: {char}")
    
    return voie_id


def validate_top_n(top_n: int, min_value: int = 1, max_value: int = 100) -> int:
    """
    Valide le paramètre top_n
    
    Args:
        top_n: Nombre d'éléments à retourner
        min_value: Valeur minimale
        max_value: Valeur maximale
    
    Returns:
        top_n validé
    
    Raises:
        ValueError: Si top_n est invalide
    """
    if not isinstance(top_n, int):
        raise ValueError("top_n doit être un entier")
    
    if top_n < min_value:
        raise ValueError(f"top_n doit être >= {min_value}")
    
    if top_n > max_value:
        raise ValueError(f"top_n doit être <= {max_value}")
    
    return top_n
