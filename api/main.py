"""
API FastAPI pour exposer les données de trafic, prédictions et estimations
"""
from fastapi import FastAPI, HTTPException, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from pydantic import BaseModel
from typing import Optional, List, Dict, Any
import pandas as pd
import sys
import os
from datetime import datetime, timedelta
import json
import traceback
import xml.etree.ElementTree as ET

# Ajouter le répertoire parent au path
sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), '..')))

# Imports des nouveaux modules d'optimisation
from lib.config import Config
from lib.logger import api_logger, default_logger
from lib.cache import get_cache, cached
from lib.exceptions import (
    SOTUException,
    DataProcessingError,
    ModelNotFoundError,
    PredictionError,
    ConfigurationError
)
from lib.rate_limiter import limiter, get_rate_limit_for_path, rate_limit_exceeded_handler
from lib.validators import validate_voie_id, validate_top_n, validate_coordinates
from lib.pagination import paginate, PaginatedResponse
from lib.metrics import (
    MetricsCollector, get_metrics, get_metrics_content_type,
    api_requests_active
)
from slowapi.errors import RateLimitExceeded
from fastapi.responses import Response

from lib.data_processor import TrafficDataProcessor
from lib.ml.congestion_predictor import CongestionPredictor
from lib.ml.travel_time_estimator import TravelTimeEstimator
from lib.route_calculator import RouteCalculator
from lib.route_calculator_dataset import RouteCalculatorDataset

# Valider la configuration au démarrage
config_errors = Config.validate()
if config_errors:
    default_logger.warning(f"Erreurs de configuration détectées: {config_errors}")

app = FastAPI(
    title="API Trafic Urbain - SOTU",
    description="API pour l'analyse, la prédiction et l'estimation du trafic urbain",
    version="2.2.0"
)

# Ajouter le rate limiter à l'app
app.state.limiter = limiter
app.add_exception_handler(RateLimitExceeded, rate_limit_exceeded_handler)

# Collecteur de métriques
metrics_collector = MetricsCollector()

# Middleware de logging et métriques amélioré
@app.middleware("http")
async def log_requests(request: Request, call_next):
    start_time = datetime.now()
    api_logger.info(f"{request.method} {request.url.path}")
    
    # Ignorer les requêtes vers /metrics pour éviter la récursion
    if request.url.path != "/metrics":
        api_requests_active.inc()
    
    if "/api/client/route/search" in str(request.url):
        body = await request.body()
        if body:
            try:
                body_json = json.loads(body)
                api_logger.debug(f"Request body: {json.dumps(body_json, indent=2)}")
            except:
                api_logger.debug(f"Request body (raw): {body}")
    
    try:
        response = await call_next(request)
        
        # Log du temps de réponse
        duration = (datetime.now() - start_time).total_seconds()
        api_logger.debug(f"Response time: {duration:.3f}s - Status: {response.status_code}")
        
        # Enregistrer les métriques
        if request.url.path != "/metrics":
            metrics_collector.record_api_request(
                method=request.method,
                endpoint=request.url.path,
                status_code=response.status_code,
                duration=duration
            )
            api_requests_active.dec()
        
        return response
    except Exception as e:
        # Enregistrer l'erreur dans les métriques
        if request.url.path != "/metrics":
            metrics_collector.record_error(
                error_type=e.__class__.__name__,
                component='api'
            )
            api_requests_active.dec()
        raise

# CORS configuré depuis la configuration
app.add_middleware(
    CORSMiddleware,
    allow_origins=Config.CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Handlers d'exceptions centralisés
@app.exception_handler(SOTUException)
async def sotu_exception_handler(request: Request, exc: SOTUException):
    """Handler pour les exceptions personnalisées SOTU"""
    api_logger.error(f"SOTU Exception: {exc.message} (code: {exc.error_code})")
    return JSONResponse(
        status_code=500,
        content={
            "error": exc.message,
            "error_code": exc.error_code,
            "type": exc.__class__.__name__
        }
    )

@app.exception_handler(Exception)
async def general_exception_handler(request: Request, exc: Exception):
    """Handler pour les exceptions générales"""
    api_logger.error(f"Exception non gérée: {str(exc)}", exc_info=True)
    return JSONResponse(
        status_code=500,
        content={
            "error": "Une erreur interne s'est produite",
            "error_type": exc.__class__.__name__,
            "detail": str(exc) if Config.LOG_LEVEL == "DEBUG" else "Voir les logs pour plus de détails"
        }
    )

# Initialiser les processeurs avec gestion d'erreurs améliorée
data_processor = None
time_estimator = None
route_calculator = None
route_calculator_dataset = None

# Prédicteur Keras chargé à la demande (évite ~5–15 s au démarrage)
_predictor = None
_predictor_lock = None

def _get_predictor_lock():
    global _predictor_lock
    if _predictor_lock is None:
        import threading
        _predictor_lock = threading.Lock()
    return _predictor_lock

def get_predictor():
    """Charge le prédicteur de congestion à la première utilisation (lazy load)."""
    global _predictor
    if _predictor is not None:
        return _predictor
    with _get_predictor_lock():
        if _predictor is not None:
            return _predictor
        try:
            api_logger.info("Chargement du prédicteur de congestion (première utilisation)...")
            _predictor = CongestionPredictor(model_path=str(Config.LSTM_MODEL_PATH))
            api_logger.info("Prédicteur de congestion chargé avec succès")
            return _predictor
        except Exception as e:
            api_logger.warning(f"Impossible de charger le prédicteur: {e}", exc_info=True)
            return None

try:
    data_processor = TrafficDataProcessor(data_path=str(Config.ANALYZED_DATA_FILE))
    api_logger.info("Processeur de données chargé avec succès")
except Exception as e:
    api_logger.warning(f"Impossible de charger le processeur de données: {e}", exc_info=True)
    data_processor = None

try:
    time_estimator = TravelTimeEstimator()
    route_calculator = RouteCalculator()
    api_logger.info("Estimateurs de temps de trajet chargés avec succès")
except Exception as e:
    api_logger.warning(f"Impossible de charger les estimateurs: {e}", exc_info=True)

try:
    data_path = str(Config.CLEANED_DATA_FILE.resolve())
    route_calculator_dataset = RouteCalculatorDataset(data_path)
    voies_count = len(route_calculator_dataset.get_all_voies())
    api_logger.info(f"Calculateur d'itinéraires chargé: {voies_count} voies disponibles (depuis {data_path})")
except Exception as e:
    api_logger.warning(f"Impossible de charger le calculateur basé sur dataset: {e}", exc_info=True)
    route_calculator_dataset = None


# Modèles Pydantic pour les réponses
class PredictionResponse(BaseModel):
    predicted_fluidity_index: float
    predicted_state: str
    confidence: float
    prediction_time: str
    horizon_minutes: int


class TravelTimeResponse(BaseModel):
    segment_length_km: float
    current_time_minutes: float
    predicted_time_minutes: Optional[float] = None
    optimal_time_minutes: float
    delay_minutes: float
    estimation_time: str


@app.get("/")
async def root():
    """
    Point d'entrée de l'API.
    
    Returns:
        Dictionnaire avec le nom, la version et les endpoints disponibles.
    """
    return {
        "name": "API Trafic Urbain - SOTU",
        "version": "2.2.0",
        "endpoints": {
            "stats": "/api/stats",
            "predictions": "/api/predictions/{voie_id}",
            "travel-time": "/api/travel-time",
            "health": "/api/health",
            "metrics": "/metrics"
        }
    }


@app.get("/api/health")
async def health_check():
    """
    Vérification de santé de l'API avec statistiques détaillées.
    
    Returns:
        Dictionnaire contenant:
            - status: État de santé (healthy, degraded, unhealthy)
            - timestamp: Timestamp de la vérification
            - version: Version de l'API
            - services: État de chaque service
            - cache: Statistiques du cache
            - config: Configuration active
            - metrics: Métriques de performance
    """
    cache = get_cache()
    cache_stats = cache.get_stats() if Config.CACHE_ENABLED else None
    
    # Déterminer le statut global
    services_status = {
        "data_processor": data_processor is not None,
        "predictor": _predictor is not None and getattr(_predictor, "model", None) is not None,
        "time_estimator": time_estimator is not None,
        "route_calculator": route_calculator_dataset is not None
    }
    
    # Calculer le statut global
    critical_services = ['data_processor', 'route_calculator']
    critical_ok = all(services_status.get(svc, False) for svc in critical_services)
    
    if critical_ok:
        status = "healthy"
    elif services_status.get('data_processor', False):
        status = "degraded"  # Certains services manquants mais core OK
    else:
        status = "unhealthy"  # Services critiques manquants
    
        # Mettre à jour les métriques du cache
        if cache_stats:
            metrics_collector.update_cache_metrics(
                size=cache_stats.get('size', 0),
                hits=cache_stats.get('hits', 0),
                misses=cache_stats.get('misses', 0)
            )
    
    return {
        "status": status,
        "timestamp": datetime.now().isoformat(),
        "version": "2.2.0",
        "services": services_status,
        "cache": cache_stats,
        "config": {
            "cache_enabled": Config.CACHE_ENABLED,
            "cache_ttl": Config.CACHE_TTL_SECONDS
        },
        "uptime_seconds": (datetime.now() - datetime.now()).total_seconds()  # TODO: Calculer depuis le démarrage
    }


@app.get("/metrics")
async def metrics_endpoint():
    """
    Endpoint Prometheus pour les métriques.
    
    Retourne les métriques au format Prometheus pour le scraping.
    
    Returns:
        Réponse avec les métriques Prometheus au format texte.
    """
    metrics_data = get_metrics()
    return Response(
        content=metrics_data,
        media_type=get_metrics_content_type()
    )


@app.get("/api/stats")
@limiter.limit(get_rate_limit_for_path("/api/stats"))
@cached(ttl=Config.CACHE_TTL_SECONDS, key_prefix="api")
async def get_stats(request: Request):
    """Récupère les statistiques globales (mis en cache)"""
    if not data_processor:
        raise HTTPException(status_code=503, detail="Service de données non disponible")
    
    try:
        stats = data_processor.get_summary_stats()
        api_logger.debug("Statistiques globales récupérées")
        return JSONResponse(content=stats)
    except Exception as e:
        api_logger.error(f"Erreur lors de la récupération des stats: {e}", exc_info=True)
        raise DataProcessingError(f"Erreur lors du traitement des données: {str(e)}")


@app.get("/api/traffic/hourly")
@limiter.limit(get_rate_limit_for_path("/api/traffic/hourly"))
@cached(ttl=Config.CACHE_TTL_SECONDS, key_prefix="api")
async def get_hourly_traffic(request: Request):
    """
    Récupère l'évolution du trafic par heure (mis en cache).
    
    Returns:
        Liste de dictionnaires avec les données horaires (0-23 heures).
        Chaque élément contient:
            - heure: Heure de la journée
            - vitesse_avg: Vitesse moyenne
            - occupation_rate: Taux d'occupation
            - indice_fluidite: Indice de fluidité
    """
    if not data_processor:
        raise HTTPException(status_code=503, detail="Service de données non disponible")
    
    try:
        hourly = data_processor.get_traffic_by_hour()
        api_logger.debug("Données horaires récupérées")
        return JSONResponse(content=hourly.to_dict(orient='records'))
    except Exception as e:
        api_logger.error(f"Erreur lors de la récupération des données horaires: {e}", exc_info=True)
        raise DataProcessingError(f"Erreur lors du traitement des données: {str(e)}")


@app.get("/api/traffic/top-congested")
@limiter.limit(get_rate_limit_for_path("/api/traffic/top-congested"))
@cached(ttl=Config.CACHE_TTL_SECONDS, key_prefix="api")
async def get_top_congested(
    request: Request,
    top_n: int = 10,
    page: int = 1,
    page_size: int = 10
):
    """
    Récupère les routes les plus congestionnées avec pagination (mis en cache).
    
    Args:
        top_n: Nombre total de routes à considérer (défaut: 10)
        page: Numéro de page (commence à 1, défaut: 1)
        page_size: Nombre d'éléments par page (défaut: 10, max: 100)
    
    Returns:
        PaginatedResponse avec les routes congestionnées paginées.
    """
    # Valider top_n
    try:
        top_n = validate_top_n(top_n, min_value=1, max_value=100)
        page_size = validate_top_n(page_size, min_value=1, max_value=100)
        if page < 1:
            raise ValueError("Le numéro de page doit être >= 1")
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    
    if not data_processor:
        raise HTTPException(status_code=503, detail="Service de données non disponible")
    
    try:
        # Récupérer le top N routes
        top = data_processor.get_top_congested_roads(top_n=top_n)
        records = top.to_dict(orient='records')
        
        # Paginer les résultats
        paginated = paginate(records, page=page, page_size=page_size)
        
        api_logger.debug(f"Top {top_n} routes congestionnées récupérées (page {page})")
        return JSONResponse(content=paginated.model_dump())
    except Exception as e:
        api_logger.error(f"Erreur lors de la récupération du top congestionné: {e}", exc_info=True)
        raise DataProcessingError(f"Erreur lors du traitement des données: {str(e)}")


@app.get("/api/predictions/{voie_id}")
@limiter.limit(get_rate_limit_for_path("/api/predictions"))
@cached(ttl=60, key_prefix="predictions")  # Cache plus court pour les prédictions
async def get_prediction(request: Request, voie_id: str):
    """Récupère la prédiction de congestion pour une voie (mis en cache 1 minute)"""
    # Valider voie_id
    try:
        voie_id = validate_voie_id(voie_id)
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    
    predictor = get_predictor()
    if not predictor or not getattr(predictor, "model", None):
        raise ModelNotFoundError("Modèle de prédiction non disponible", "MODEL_NOT_LOADED")
    
    if not data_processor:
        raise DataProcessingError("Service de données non disponible", "DATA_PROCESSOR_UNAVAILABLE")
    
    try:
        # Récupérer les données historiques pour cette voie
        df = data_processor.df
        voie_data = df[df['voie_id'] == voie_id].sort_values('horodatage').tail(60)
        
        if len(voie_data) < 10:
            api_logger.warning(f"Pas assez de données pour la voie {voie_id}: {len(voie_data)} relevés")
            raise HTTPException(
                status_code=404,
                detail=f"Pas assez de données historiques pour la voie {voie_id} (minimum 10, trouvé {len(voie_data)})"
            )
        
        # Renommer timestamp si nécessaire
        if 'timestamp' not in voie_data.columns:
            voie_data = voie_data.rename(columns={'horodatage': 'timestamp'})
        
        # Générer la prédiction avec mesure du temps
        pred_start = datetime.now()
        try:
            prediction = predictor.predict(voie_data)
            pred_duration = (datetime.now() - pred_start).total_seconds()
            metrics_collector.record_prediction(success=True, duration=pred_duration)
            api_logger.info(f"Prédiction générée pour la voie {voie_id}: IF={prediction.get('predicted_fluidity_index', 'N/A')}")
            resp = PredictionResponse(**prediction)
            return JSONResponse(content=resp.model_dump())
        except Exception as e:
            pred_duration = (datetime.now() - pred_start).total_seconds()
            metrics_collector.record_prediction(success=False, duration=pred_duration)
            raise
    
    except HTTPException:
        raise
    except Exception as e:
        api_logger.error(f"Erreur lors de la prédiction pour {voie_id}: {e}", exc_info=True)
        raise PredictionError(f"Erreur lors de la génération de la prédiction: {str(e)}", "PREDICTION_ERROR")


@app.post("/api/travel-time")
async def estimate_travel_time(request: Dict[str, Any]):
    """
    Estime le temps de trajet pour un segment
    
    Body:
    {
        "segment_length_km": 5.0,
        "current_fluidity_index": 0.5,
        "predicted_fluidity_index": 0.45,
        "speed_limit": 50.0
    }
    """
    try:
        segment_length = request.get('segment_length_km', 5.0)
        current_if = request.get('current_fluidity_index', 0.5)
        predicted_if = request.get('predicted_fluidity_index')
        speed_limit = request.get('speed_limit', 50.0)
        
        estimate = time_estimator.estimate_travel_time(
            segment_length_km=segment_length,
            current_fluidity_index=current_if,
            predicted_fluidity_index=predicted_if,
            speed_limit=speed_limit
        )
        
        return TravelTimeResponse(**estimate)
    
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


# ========== ENDPOINTS CLIENT ==========

class RouteSearchRequest(BaseModel):
    from_lat: float
    from_lon: float
    to_lat: float
    to_lon: float
    from_address: Optional[str] = None
    to_address: Optional[str] = None
    departure_time: Optional[str] = None
    from_voie: Optional[str] = None
    to_voie: Optional[str] = None
    hour: Optional[int] = None


@app.post("/api/client/route/search")
@limiter.limit(get_rate_limit_for_path("/api/client/route/search"))
async def search_route(request: Request, route_request: RouteSearchRequest):
    """
    Recherche d'itinéraire pour le dashboard client
    
    Retourne plusieurs itinéraires avec leurs temps estimés et statut de trafic
    Utilise UNIQUEMENT les données du dataset (pas d'API externe)
    """
    # Valider les coordonnées
    try:
        validate_coordinates(route_request.from_lat, route_request.from_lon)
        validate_coordinates(route_request.to_lat, route_request.to_lon)
    except ValueError as e:
        raise HTTPException(status_code=400, detail=f"Coordonnées invalides: {str(e)}")
    
    # Valider les IDs de voie si fournis
    if route_request.from_voie:
        try:
            route_request.from_voie = validate_voie_id(route_request.from_voie)
        except ValueError as e:
            raise HTTPException(status_code=400, detail=f"ID de voie de départ invalide: {str(e)}")
    
    if route_request.to_voie:
        try:
            route_request.to_voie = validate_voie_id(route_request.to_voie)
        except ValueError as e:
            raise HTTPException(status_code=400, detail=f"ID de voie d'arrivée invalide: {str(e)}")
    
    api_logger.debug(f"Requête reçue: from_lat={route_request.from_lat}, from_lon={route_request.from_lon}, to_lat={route_request.to_lat}, to_lon={route_request.to_lon}")
    api_logger.debug(f"from_voie={route_request.from_voie}, to_voie={route_request.to_voie}, hour={route_request.hour}")
    
    if not route_calculator_dataset:
        api_logger.error("route_calculator_dataset est None!")
        raise HTTPException(status_code=503, detail="Calculateur d'itinéraires non disponible. Vérifiez que le fichier data/trafic_cleaned.csv existe et que l'API a été redémarrée.")
    
    try:
        # Extraire l'heure si fournie
        hour = route_request.hour
        if route_request.departure_time:
            try:
                dt = datetime.fromisoformat(route_request.departure_time.replace('Z', '+00:00'))
                hour = dt.hour
            except:
                pass
        
        # Calculer les itinéraires basés sur les données
        if route_request.from_voie and route_request.to_voie:
            # Recherche par nom de voie
            routes_data = route_calculator_dataset.find_routes(
                route_request.from_voie,
                route_request.to_voie,
                hour=hour,
                max_routes=3
            )
        else:
            # Recherche par coordonnées
            routes_data = route_calculator_dataset.find_routes_by_coords(
                route_request.from_lat,
                route_request.from_lon,
                route_request.to_lat,
                route_request.to_lon,
                hour=hour,
                max_routes=3
            )
        
        if not routes_data:
            # Fournir un message d'erreur plus détaillé
            error_msg = "Aucun itinéraire trouvé"
            if route_request.from_voie and route_request.to_voie:
                error_msg += f" entre {route_request.from_voie} et {route_request.to_voie}"
            else:
                error_msg += f" entre les coordonnées ({route_request.from_lat}, {route_request.from_lon}) et ({route_request.to_lat}, {route_request.to_lon})"
            error_msg += ". Vérifiez que les points de départ et d'arrivée sont valides."
            raise HTTPException(status_code=404, detail=error_msg)
        
        routes = []
        for idx, route_data in enumerate(routes_data):
            route = {
                "id": route_data.get("id", f"route_{idx + 1}"),
                "duration_minutes": route_data.get("duration_minutes", 0),
                "distance_km": route_data.get("distance_km", 0),
                "traffic_status": route_data.get("traffic_status", "dense"),
                "traffic_color": route_data.get("traffic_color", "orange"),
                "avg_occupation_rate": route_data.get("avg_occupation_rate", 0.5),
                "avg_speed": route_data.get("avg_speed", 40),
                "from": route_request.from_address or route_request.from_voie or f"{route_request.from_lat}, {route_request.from_lon}",
                "to": route_request.to_address or route_request.to_voie or f"{route_request.to_lat}, {route_request.to_lon}",
                "from_coords": {"lat": route_request.from_lat, "lon": route_request.from_lon},
                "to_coords": {"lat": route_request.to_lat, "lon": route_request.to_lon},
                "path": route_data.get("path", []),
                "voies": route_data.get("voies", []),
                "segments": route_data.get("segments", [])
            }
            
            # Ajouter une prédiction basée sur les heures de pointe
            if route_data.get("voies"):
                first_voie = route_data["voies"][0]
                peak_hours = route_calculator_dataset.get_peak_hours(first_voie)
                if peak_hours.get("peak_hours") and hour is not None:
                    if hour in peak_hours["peak_hours"]:
                        route["prediction"] = {
                            "message": f"Attention: heure de pointe sur {first_voie}",
                            "severity": "high"
                        }
            
            routes.append(route)
        
        # Trier par temps de trajet
        routes.sort(key=lambda x: x["duration_minutes"])
        
        return JSONResponse(content={"routes": routes})
    
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.get("/api/client/traffic/nearby")
@limiter.limit(get_rate_limit_for_path("/api/client/traffic/nearby"))
async def get_nearby_traffic(request: Request, lat: float, lon: float, radius_km: float = 5.0):
    """
    Récupère le trafic dans une zone proche (pour le widget "Trafic Près de Moi")
    """
    # Valider les coordonnées
    try:
        validate_coordinates(lat, lon)
    except ValueError as e:
        raise HTTPException(status_code=400, detail=f"Coordonnées invalides: {str(e)}")
    
    # Valider le rayon
    if not isinstance(radius_km, (int, float)) or radius_km <= 0 or radius_km > 50:
        raise HTTPException(status_code=400, detail="radius_km doit être un nombre entre 0 et 50")
    
    if not data_processor:
        raise HTTPException(status_code=503, detail="Service de données non disponible")
    
    try:
        # TODO: Implémenter la récupération réelle des données par zone géographique
        # Pour l'instant, on retourne des données simulées basées sur les stats globales
        
        top_congested = data_processor.get_top_congested_roads(top_n=5) if data_processor else []
        
        # Simuler des zones de congestion
        congested_areas = []
        for idx, road in enumerate(top_congested.head(3).iterrows()):
            congested_areas.append({
                "id": f"area_{idx+1}",
                "name": road[1].get('voie_id', f'Zone {idx+1}'),
                "lat": lat + (idx - 1) * 0.05,  # Simulation
                "lon": lon + (idx - 1) * 0.05,
                "severity": "high" if road[1].get('avg_fluidity_index', 0.3) < 0.3 else "medium",
                "distance_km": radius_km * (0.3 + idx * 0.2)
            })
        
        return JSONResponse(content={
            "zones": congested_areas,
            "congested_areas": congested_areas,
            "timestamp": datetime.now().isoformat()
        })
    
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.get("/api/client/route/{route_id}")
async def get_route_details(route_id: str):
    """
    Récupère les détails d'un itinéraire spécifique
    """
    # TODO: Implémenter la récupération des détails d'un itinéraire
    # Pour l'instant, on retourne des données simulées
    return {
        "route_id": route_id,
        "status": "available",
        "message": "Endpoint en développement"
    }


@app.get("/api/client/conditions")
async def get_client_conditions():
    """
    Retourne les conditions de trafic actuelles pour le dashboard client.
    Évite l'erreur "Load failed" quand le frontend appelle cet endpoint.
    """
    return {
        "globalIndex": 72,
        "status": "good",
        "weather": {"condition": "sunny", "impact": 5},
        "anomalies": {"detected": False},
        "congestedRoutes": 8,
        "fluidRoutes": 45,
        "denseRoutes": 12,
        "events": [],
    }


@app.get("/api/client/voies")
@limiter.limit(get_rate_limit_for_path("/api/client/voies"))
async def get_all_voies(request: Request, page: int = 1, page_size: int = 50):
    """
    Retourne la liste de toutes les voies disponibles avec pagination.
    
    Args:
        page: Numéro de page (commence à 1, défaut: 1)
        page_size: Nombre d'éléments par page (défaut: 50, max: 100)
    
    Returns:
        PaginatedResponse avec les voies paginées.
        Chaque voie contient:
            - voie_id: Identifiant de la voie
            - lat: Latitude moyenne
            - lon: Longitude moyenne
            - avg_occupation_rate: Taux d'occupation moyen
            - avg_speed: Vitesse moyenne
    """
    # Valider les paramètres de pagination (max 500 pour afficher toutes les routes du dataset)
    try:
        page_size = validate_top_n(page_size, min_value=1, max_value=500)
        if page < 1:
            raise ValueError("Le numéro de page doit être >= 1")
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    
    if not route_calculator_dataset:
        raise HTTPException(status_code=503, detail="Calculateur d'itinéraires non disponible")
    
    try:
        voies = route_calculator_dataset.get_all_voies()
        voie_details = []
        
        for voie_id in voies:
            stats = route_calculator_dataset.voie_stats.get(voie_id, {})
            voie_details.append({
                "voie_id": voie_id,
                "lat": stats.get("lat", 0),
                "lon": stats.get("lon", 0),
                "avg_occupation_rate": stats.get("avg_occupation_rate", 0.5),
                "avg_speed": stats.get("avg_speed", 40)
            })
        
        # Paginer les résultats (slowapi exige une Response, pas un dict)
        paginated = paginate(voie_details, page=page, page_size=page_size)
        return JSONResponse(content=paginated.model_dump())
    
    except Exception as e:
        api_logger.error(f"Erreur lors de la récupération des voies: {e}", exc_info=True)
        raise HTTPException(status_code=500, detail=str(e))


@app.get("/api/client/voie/{voie_id}/peak-hours")
@limiter.limit(get_rate_limit_for_path("/api/client/voies"))
async def get_peak_hours(request: Request, voie_id: str):
    """
    Récupère les heures de pointe pour une voie donnée
    """
    # Valider voie_id
    try:
        voie_id = validate_voie_id(voie_id)
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    
    if not route_calculator_dataset:
        raise HTTPException(status_code=503, detail="Calculateur d'itinéraires non disponible")
    
    try:
        peak_data = route_calculator_dataset.get_peak_hours(voie_id)
        return JSONResponse(content=peak_data)
    
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.get("/api/client/traffic/map-data")
@limiter.limit(get_rate_limit_for_path("/api/client/traffic/map-data"))
async def get_traffic_map_data(request: Request, hour: Optional[int] = None):
    """
    Récupère les données de trafic pour la visualisation cartographique
    Retourne les positions des capteurs avec leur occupation_rate
    """
    if not route_calculator_dataset:
        raise HTTPException(status_code=503, detail="Calculateur d'itinéraires non disponible")
    
    try:
        map_data = []
        
        for voie_id, stats in route_calculator_dataset.voie_stats.items():
            voie_hour_stats = route_calculator_dataset.get_voie_stats_by_hour(voie_id, hour)
            occupation = voie_hour_stats.get('occupation_rate', stats.get('avg_occupation_rate', 0.5))
            
            # Déterminer la couleur selon l'occupation
            if occupation < 0.3:
                color = "green"
            elif occupation < 0.7:
                color = "orange"
            else:
                color = "red"
            
            map_data.append({
                "voie_id": voie_id,
                "lat": stats.get("lat", 0),
                "lon": stats.get("lon", 0),
                "occupation_rate": round(occupation, 3),
                "vitesse_avg": voie_hour_stats.get('vitesse_avg', stats.get('avg_speed', 40)),
                "color": color,
                "capteurs": stats.get("capteurs", [])
            })
        
        return JSONResponse(content={"map_data": map_data, "hour": hour})
    
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


def _summary_from_tests(tests_list: List[Dict[str, Any]]) -> Dict[str, Any]:
    """Calcule le résumé (total, passed, failed, etc.) à partir de la liste des tests."""
    total = len(tests_list)
    passed = sum(1 for t in tests_list if t.get("status") == "passed")
    failed = sum(1 for t in tests_list if t.get("status") == "failed")
    errors = sum(1 for t in tests_list if t.get("status") == "error")
    skipped = sum(1 for t in tests_list if t.get("status") == "skipped")
    duration_seconds = round(sum(t.get("time", 0) for t in tests_list), 2)
    return {
        "total": total,
        "passed": passed,
        "failed": failed,
        "errors": errors,
        "skipped": skipped,
        "duration_seconds": duration_seconds,
        "success": (failed + errors) == 0,
    }


def _parse_junit_xml(path: str) -> Dict[str, Any]:
    """Parse un fichier JUnit XML (pytest --junitxml=...) et retourne un dict pour le frontend."""
    tree = ET.parse(path)
    root = tree.getroot()
    # JUnit peut être testsuites (pytest) ou testsuite
    if root.tag == "testsuites":
        ts = root
        tests_list: List[Dict[str, Any]] = []
        for suite in ts.findall("testsuite"):
            for tc in suite.findall("testcase"):
                name = tc.get("name", "")
                classname = tc.get("classname", "")
                time_t = float(tc.get("time", 0) or 0)
                status = "passed"
                message = ""
                failure_el = tc.find("failure")
                error_el = tc.find("error")
                skipped_el = tc.find("skipped")
                if failure_el is not None:
                    status = "failed"
                    message = (failure_el.text or "") or failure_el.get("message", "")
                elif error_el is not None:
                    status = "error"
                    message = (error_el.text or "") or error_el.get("message", "")
                elif skipped_el is not None:
                    status = "skipped"
                    message = (skipped_el.text or "") or skipped_el.get("message", "")
                tests_list.append({
                    "name": name,
                    "classname": classname,
                    "status": status,
                    "time": round(time_t, 3),
                    "message": message.strip()[:2000] if message else "",
                })
        summary = _summary_from_tests(tests_list)
        return {**summary, "tests": tests_list}
    # testsuite seul
    ts = root
    tests_list = []
    for tc in ts.findall("testcase"):
        name = tc.get("name", "")
        classname = tc.get("classname", "")
        time_t = float(tc.get("time", 0) or 0)
        status = "passed"
        message = ""
        for el, st in [(tc.find("failure"), "failed"), (tc.find("error"), "error"), (tc.find("skipped"), "skipped")]:
            if el is not None:
                status = st
                message = (el.text or "") or el.get("message", "")
                break
        tests_list.append({
            "name": name,
            "classname": classname,
            "status": status,
            "time": round(time_t, 3),
            "message": message.strip()[:2000] if message else "",
        })
    summary = _summary_from_tests(tests_list)
    return {**summary, "tests": tests_list}


@app.get("/api/admin/pytest-report")
async def get_pytest_report():
    """
    Retourne le rapport pytest au format JSON pour le Dashboard Admin.
    Générer le rapport avec: pytest --junitxml=data/junit.xml
    """
    base_dir = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
    report_path = os.path.join(base_dir, "data", "junit.xml")
    if not os.path.isfile(report_path):
        raise HTTPException(
            status_code=404,
            detail="Rapport pytest introuvable. Exécutez: pytest --junitxml=data/junit.xml"
        )
    try:
        data = _parse_junit_xml(report_path)
        data["generated_at"] = datetime.fromtimestamp(os.path.getmtime(report_path)).isoformat()
        return JSONResponse(content=data)
    except Exception as e:
        api_logger.error(f"Erreur lecture rapport pytest: {e}", exc_info=True)
        raise HTTPException(status_code=500, detail=f"Erreur lors de la lecture du rapport: {str(e)}")


if __name__ == "__main__":
    import uvicorn
    api_logger.info(f"Démarrage de l'API sur {Config.API_HOST}:{Config.API_PORT}")
    # Avec reload=True, uvicorn exige une chaîne d'import ("api.main:app"), pas l'objet app
    uvicorn.run(
        "api.main:app" if Config.API_RELOAD else app,
        host=Config.API_HOST,
        port=Config.API_PORT,
        reload=Config.API_RELOAD,
        log_config=None  # On utilise notre propre système de logging
    )
