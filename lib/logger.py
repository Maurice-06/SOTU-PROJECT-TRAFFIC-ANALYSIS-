"""
Système de logging structuré pour le projet SOTU
Remplace les print() par un système de logging professionnel
"""
import logging
import sys
from pathlib import Path
from typing import Optional
from datetime import datetime

# Créer le dossier logs s'il n'existe pas
LOG_DIR = Path("logs")
LOG_DIR.mkdir(exist_ok=True)


def setup_logger(
    name: str = "sotu",
    level: int = logging.INFO,
    log_file: Optional[str] = None,
    format_string: Optional[str] = None
) -> logging.Logger:
    """
    Configure et retourne un logger structuré
    
    Args:
        name: Nom du logger
        level: Niveau de logging (DEBUG, INFO, WARNING, ERROR, CRITICAL)
        log_file: Chemin vers le fichier de log (optionnel)
        format_string: Format personnalisé (optionnel)
    
    Returns:
        Logger configuré
    """
    logger = logging.getLogger(name)
    
    # Éviter la duplication des handlers
    if logger.handlers:
        return logger
    
    logger.setLevel(level)
    
    # Format par défaut avec timestamp, niveau, nom du module et message
    if format_string is None:
        format_string = (
            "%(asctime)s | %(levelname)-8s | %(name)s | %(funcName)s:%(lineno)d | %(message)s"
        )
    
    formatter = logging.Formatter(format_string, datefmt="%Y-%m-%d %H:%M:%S")
    
    # Handler pour la console (stdout)
    console_handler = logging.StreamHandler(sys.stdout)
    console_handler.setLevel(level)
    console_handler.setFormatter(formatter)
    logger.addHandler(console_handler)
    
    # Handler pour le fichier si spécifié
    if log_file:
        file_path = LOG_DIR / log_file
        file_handler = logging.FileHandler(file_path, encoding='utf-8')
        file_handler.setLevel(level)
        file_handler.setFormatter(formatter)
        logger.addHandler(file_handler)
    
    return logger


# Logger par défaut pour le projet
default_logger = setup_logger(
    name="sotu",
    level=logging.INFO,
    log_file=f"sotu_{datetime.now().strftime('%Y%m%d')}.log"
)

# Logger pour l'API
api_logger = setup_logger(
    name="sotu.api",
    level=logging.INFO,
    log_file=f"api_{datetime.now().strftime('%Y%m%d')}.log"
)

# Logger pour le ML
ml_logger = setup_logger(
    name="sotu.ml",
    level=logging.INFO,
    log_file=f"ml_{datetime.now().strftime('%Y%m%d')}.log"
)

# Logger pour les scripts de traitement
processing_logger = setup_logger(
    name="sotu.processing",
    level=logging.INFO,
    log_file=f"processing_{datetime.now().strftime('%Y%m%d')}.log"
)
