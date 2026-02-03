"""
Système de cache simple pour améliorer les performances de l'API
Utilise un cache en mémoire avec TTL (Time To Live)
"""
import time
from typing import Any, Optional, Callable
from functools import wraps
from lib.logger import default_logger

logger = default_logger


class SimpleCache:
    """Cache simple en mémoire avec TTL"""
    
    def __init__(self, default_ttl: int = 300):
        """
        Initialise le cache
        
        Args:
            default_ttl: TTL par défaut en secondes (5 minutes)
        """
        self.cache: dict[str, tuple[Any, float]] = {}
        self.default_ttl = default_ttl
        self.hits = 0
        self.misses = 0
    
    def get(self, key: str) -> Optional[Any]:
        """
        Récupère une valeur du cache
        
        Args:
            key: Clé de cache
        
        Returns:
            Valeur en cache ou None si expirée/inexistante
        """
        if key not in self.cache:
            self.misses += 1
            return None
        
        value, expiry = self.cache[key]
        
        if time.time() > expiry:
            # Cache expiré
            del self.cache[key]
            self.misses += 1
            logger.debug(f"Cache expiré pour la clé: {key}")
            return None
        
        self.hits += 1
        logger.debug(f"Cache hit pour la clé: {key}")
        return value
    
    def set(self, key: str, value: Any, ttl: Optional[int] = None):
        """
        Stocke une valeur dans le cache
        
        Args:
            key: Clé de cache
            value: Valeur à stocker
            ttl: TTL en secondes (utilise default_ttl si None)
        """
        ttl = ttl or self.default_ttl
        expiry = time.time() + ttl
        self.cache[key] = (value, expiry)
        logger.debug(f"Valeur mise en cache: {key} (TTL: {ttl}s)")
    
    def delete(self, key: str):
        """Supprime une clé du cache"""
        if key in self.cache:
            del self.cache[key]
            logger.debug(f"Clé supprimée du cache: {key}")
    
    def clear(self):
        """Vide tout le cache"""
        self.cache.clear()
        self.hits = 0
        self.misses = 0
        logger.info("Cache vidé")
    
    def get_stats(self) -> dict[str, Any]:
        """
        Retourne les statistiques du cache
        
        Returns:
            Dictionnaire avec hits, misses, hit_rate, size
        """
        total = self.hits + self.misses
        hit_rate = (self.hits / total * 100) if total > 0 else 0
        
        return {
            "hits": self.hits,
            "misses": self.misses,
            "hit_rate": round(hit_rate, 2),
            "size": len(self.cache),
            "total_requests": total
        }


# Instance globale du cache
_cache_instance: Optional[SimpleCache] = None


def get_cache() -> SimpleCache:
    """Retourne l'instance globale du cache"""
    global _cache_instance
    if _cache_instance is None:
        from lib.config import Config
        _cache_instance = SimpleCache(default_ttl=Config.CACHE_TTL_SECONDS)
    return _cache_instance


def cached(ttl: Optional[int] = None, key_prefix: str = ""):
    """
    Décorateur pour mettre en cache le résultat d'une fonction
    
    Args:
        ttl: TTL en secondes (utilise default_ttl si None)
        key_prefix: Préfixe pour la clé de cache
    
    Example:
        @cached(ttl=300, key_prefix="stats")
        def get_stats():
            return expensive_computation()
    """
    def decorator(func: Callable) -> Callable:
        @wraps(func)
        def wrapper(*args, **kwargs):
            # Générer la clé de cache
            cache_key = f"{key_prefix}:{func.__name__}:{str(args)}:{str(kwargs)}"
            
            # Vérifier le cache
            cache = get_cache()
            cached_value = cache.get(cache_key)
            
            if cached_value is not None:
                return cached_value
            
            # Exécuter la fonction et mettre en cache
            result = func(*args, **kwargs)
            cache.set(cache_key, result, ttl=ttl)
            
            return result
        
        return wrapper
    return decorator
