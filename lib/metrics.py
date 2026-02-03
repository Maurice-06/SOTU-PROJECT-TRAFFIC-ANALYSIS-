"""
Système de métriques Prometheus pour le monitoring
Expose des métriques pour le monitoring et l'observabilité
"""
from prometheus_client import Counter, Histogram, Gauge, generate_latest, CONTENT_TYPE_LATEST
from typing import Optional
from lib.logger import default_logger

logger = default_logger

# Compteurs pour les requêtes API
api_requests_total = Counter(
    'sotu_api_requests_total',
    'Nombre total de requêtes API',
    ['method', 'endpoint', 'status']
)

# Histogramme pour les temps de réponse
api_request_duration_seconds = Histogram(
    'sotu_api_request_duration_seconds',
    'Durée des requêtes API en secondes',
    ['method', 'endpoint'],
    buckets=(0.01, 0.05, 0.1, 0.5, 1.0, 2.0, 5.0, 10.0)
)

# Gauge pour le nombre de requêtes actives
api_requests_active = Gauge(
    'sotu_api_requests_active',
    'Nombre de requêtes API actives'
)

# Compteur pour les prédictions ML
ml_predictions_total = Counter(
    'sotu_ml_predictions_total',
    'Nombre total de prédictions ML générées',
    ['status']  # success, error
)

# Histogramme pour le temps de prédiction
ml_prediction_duration_seconds = Histogram(
    'sotu_ml_prediction_duration_seconds',
    'Durée des prédictions ML en secondes',
    buckets=(0.01, 0.05, 0.1, 0.5, 1.0, 2.0)
)

# Gauge pour la taille du cache
cache_size = Gauge(
    'sotu_cache_size',
    'Nombre d\'éléments dans le cache'
)

# Compteur pour les hits/misses du cache
cache_operations_total = Counter(
    'sotu_cache_operations_total',
    'Opérations sur le cache',
    ['operation']  # hit, miss, set, delete
)

# Gauge pour le nombre de points noirs détectés
blackspots_count = Gauge(
    'sotu_blackspots_count',
    'Nombre de points noirs détectés'
)

# Gauge pour l'IF moyen
fluidity_index_avg = Gauge(
    'sotu_fluidity_index_avg',
    'Indice de fluidité moyen'
)

# Compteur pour les erreurs
errors_total = Counter(
    'sotu_errors_total',
    'Nombre total d\'erreurs',
    ['error_type', 'component']
)


class MetricsCollector:
    """
    Collecteur de métriques pour l'application SOTU.
    
    Facilite l'enregistrement des métriques avec des méthodes helper.
    
    Example:
        >>> collector = MetricsCollector()
        >>> collector.record_api_request('GET', '/api/stats', 200, 0.05)
        >>> collector.record_prediction(success=True, duration=0.1)
    """
    
    @staticmethod
    def record_api_request(method: str, endpoint: str, status_code: int, duration: float) -> None:
        """
        Enregistre une requête API.
        
        Args:
            method: Méthode HTTP (GET, POST, etc.)
            endpoint: Chemin de l'endpoint
            status_code: Code de statut HTTP
            duration: Durée de la requête en secondes
        """
        # Normaliser l'endpoint (enlever les paramètres pour éviter la cardinalité)
        normalized_endpoint = endpoint.split('?')[0]
        
        api_requests_total.labels(
            method=method,
            endpoint=normalized_endpoint,
            status=str(status_code)
        ).inc()
        
        api_request_duration_seconds.labels(
            method=method,
            endpoint=normalized_endpoint
        ).observe(duration)
    
    @staticmethod
    def record_prediction(success: bool, duration: float) -> None:
        """
        Enregistre une prédiction ML.
        
        Args:
            success: Si la prédiction a réussi
            duration: Durée de la prédiction en secondes
        """
        status = 'success' if success else 'error'
        ml_predictions_total.labels(status=status).inc()
        
        if success:
            ml_prediction_duration_seconds.observe(duration)
    
    @staticmethod
    def record_error(error_type: str, component: str) -> None:
        """
        Enregistre une erreur.
        
        Args:
            error_type: Type d'erreur (ex: 'DataProcessingError', 'HTTPException')
            component: Composant où l'erreur s'est produite (ex: 'api', 'ml', 'data')
        """
        errors_total.labels(error_type=error_type, component=component).inc()
    
    @staticmethod
    def update_cache_metrics(size: int, hits: int, misses: int) -> None:
        """
        Met à jour les métriques du cache.
        
        Args:
            size: Taille actuelle du cache
            hits: Nombre de hits
            misses: Nombre de misses
        """
        cache_size.set(size)
        cache_operations_total.labels(operation='hit')._value._value = hits
        cache_operations_total.labels(operation='miss')._value._value = misses
    
    @staticmethod
    def update_traffic_metrics(blackspots_count_value: int, if_avg: float) -> None:
        """
        Met à jour les métriques de trafic.
        
        Args:
            blackspots_count_value: Nombre de points noirs
            if_avg: Indice de fluidité moyen
        """
        blackspots_count.set(blackspots_count_value)
        fluidity_index_avg.set(if_avg)


def get_metrics() -> bytes:
    """
    Génère les métriques Prometheus au format texte.
    
    Returns:
        Métriques au format Prometheus (bytes)
    """
    return generate_latest()


def get_metrics_content_type() -> str:
    """
    Retourne le Content-Type pour les métriques Prometheus.
    
    Returns:
        Content-Type string
    """
    return CONTENT_TYPE_LATEST
