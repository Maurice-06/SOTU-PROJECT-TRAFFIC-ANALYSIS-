"""
Rate limiting pour l'API FastAPI
Protège l'API contre les abus et les attaques DDoS
"""
from slowapi import Limiter, _rate_limit_exceeded_handler
from slowapi.util import get_remote_address
from slowapi.errors import RateLimitExceeded
from fastapi import Request
from fastapi.responses import JSONResponse
from lib.config import Config
from lib.logger import api_logger
import os
from functools import wraps

# Détecter si on est en mode test
_is_testing = os.getenv("PYTEST_CURRENT_TEST") is not None or os.getenv("TESTING") == "1"

# Créer le rate limiter
if _is_testing:
    # En mode test, créer un limiter avec des limites vides et désactiver les headers
    limiter = Limiter(
        key_func=get_remote_address,
        default_limits=[],  # Pas de limite en test
        storage_uri="memory://",
        headers_enabled=False
    )
    # Remplacer la méthode limit par un no-op
    original_limit = limiter.limit
    def noop_limit(*args, **kwargs):
        """Décorateur no-op pour les tests"""
        def decorator(func):
            return func
        return decorator
    limiter.limit = noop_limit
else:
    limiter = Limiter(
        key_func=get_remote_address,
        default_limits=["100/minute"],  # Limite par défaut : 100 requêtes par minute
        storage_uri="memory://",  # Stockage en mémoire (pour production, utiliser Redis)
        headers_enabled=True
    )

# Limites spécifiques par endpoint
RATE_LIMITS = {
    "/api/stats": "30/minute",  # Statistiques : 30/min
    "/api/traffic/hourly": "30/minute",
    "/api/traffic/top-congested": "30/minute",
    "/api/predictions": "20/minute",  # Prédictions : 20/min (plus coûteux)
    "/api/travel-time": "30/minute",
    "/api/client/route/search": "10/minute",  # Recherche d'itinéraires : 10/min
    "/api/client/traffic/nearby": "30/minute",
    "/api/client/voies": "60/minute",  # Liste des voies : 60/min
    "/api/client/traffic/map-data": "30/minute",
}

def get_rate_limit_for_path(path: str) -> str:
    """
    Retourne la limite de rate pour un chemin donné
    
    Args:
        path: Chemin de l'endpoint
    
    Returns:
        Limite de rate (ex: "30/minute")
    """
    # Chercher une correspondance exacte
    if path in RATE_LIMITS:
        return RATE_LIMITS[path]
    
    # Chercher une correspondance partielle (pour les endpoints avec paramètres)
    for endpoint, limit in RATE_LIMITS.items():
        if path.startswith(endpoint):
            return limit
    
    # Limite par défaut
    return "100/minute"

def rate_limit_exceeded_handler(request: Request, exc: RateLimitExceeded):
    """Handler personnalisé pour les erreurs de rate limit"""
    api_logger.warning(f"Rate limit dépassé pour {get_remote_address(request)} sur {request.url.path}")
    return JSONResponse(
        status_code=429,
        content={
            "error": "Trop de requêtes",
            "message": f"Limite de {exc.detail} dépassée. Veuillez réessayer plus tard.",
            "retry_after": exc.retry_after
        },
        headers={"Retry-After": str(exc.retry_after)}
    )


