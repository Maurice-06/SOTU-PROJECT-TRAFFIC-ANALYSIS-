"""
Estimation du temps de trajet basée sur l'Indice de Fluidité actuel et prévu
"""
import pandas as pd
import numpy as np
from typing import Dict, Optional, Tuple
from datetime import datetime, timedelta


class TravelTimeEstimator:
    """Estimateur de temps de trajet basé sur l'IF"""
    
    def __init__(self):
        """Initialise l'estimateur de temps de trajet"""
        pass
    
    def estimate_travel_time(self,
                            segment_length_km: float,
                            current_fluidity_index: float,
                            predicted_fluidity_index: Optional[float] = None,
                            speed_limit: float = 50.0) -> Dict[str, float]:
        """
        Estime le temps de trajet pour un segment routier
        
        Args:
            segment_length_km: Longueur du segment en km
            current_fluidity_index: IF actuel
            predicted_fluidity_index: IF prévu (optionnel)
            speed_limit: Vitesse limite du segment (km/h)
            
        Returns:
            Dictionnaire avec les temps estimés et métadonnées
        """
        # Calculer la vitesse moyenne basée sur l'IF
        # IF = (V_avg / V_limit) * (1 - O_rate)
        # Approximation: V_avg ≈ IF * V_limit * 1.2 (facteur de correction)
        # Cette approximation est simplifiée et devrait être calibrée avec des données réelles
        
        # Vitesse actuelle estimée
        current_speed = self._if_to_speed(current_fluidity_index, speed_limit)
        current_time_minutes = (segment_length_km / current_speed) * 60
        
        # Temps prévu si prédiction disponible
        predicted_time_minutes = None
        if predicted_fluidity_index is not None:
            predicted_speed = self._if_to_speed(predicted_fluidity_index, speed_limit)
            predicted_time_minutes = (segment_length_km / predicted_speed) * 60
        
        # Temps optimal (IF = 1.0, trafic fluide)
        optimal_speed = speed_limit * 0.9  # 90% de la limite en conditions optimales
        optimal_time_minutes = (segment_length_km / optimal_speed) * 60
        
        # Délai estimé par rapport à l'optimal
        delay_minutes = current_time_minutes - optimal_time_minutes
        
        # Variation si prédiction disponible
        variation_minutes = None
        if predicted_time_minutes is not None:
            variation_minutes = predicted_time_minutes - current_time_minutes
        
        result = {
            'segment_length_km': segment_length_km,
            'current_fluidity_index': current_fluidity_index,
            'current_speed_kmh': current_speed,
            'current_time_minutes': round(current_time_minutes, 2),
            'optimal_time_minutes': round(optimal_time_minutes, 2),
            'delay_minutes': round(delay_minutes, 2),
            'estimation_time': datetime.now().isoformat()
        }
        
        if predicted_fluidity_index is not None:
            result.update({
                'predicted_fluidity_index': predicted_fluidity_index,
                'predicted_speed_kmh': predicted_speed,
                'predicted_time_minutes': round(predicted_time_minutes, 2),
                'variation_minutes': round(variation_minutes, 2) if variation_minutes else None
            })
        
        return result
    
    def _if_to_speed(self, fluidity_index: float, speed_limit: float) -> float:
        """
        Convertit un Indice de Fluidité en vitesse moyenne estimée
        
        Formule empirique: V_avg = V_limit * IF * factor
        Le facteur dépend de la relation IF-vitesse (à calibrer)
        """
        # Relation non-linéaire simplifiée
        # IF élevé → vitesse proche de la limite
        # IF faible → vitesse très réduite
        
        # Facteur de correction basé sur des observations empiriques
        # À ajuster avec des données réelles
        factor = 0.7 + (fluidity_index * 0.4)  # Entre 0.7 et 1.1
        
        estimated_speed = speed_limit * fluidity_index * factor
        
        # Limites réalistes (minimum 5 km/h, maximum 120% de la limite)
        estimated_speed = max(5.0, min(estimated_speed, speed_limit * 1.2))
        
        return estimated_speed
    
    def estimate_route_time(self,
                           route_segments: pd.DataFrame,
                           current_data: pd.DataFrame,
                           predictions: Optional[pd.DataFrame] = None) -> Dict:
        """
        Estime le temps de trajet pour une route complète composée de plusieurs segments
        
        Args:
            route_segments: DataFrame avec colonnes ['segment_id', 'voie_id', 'length_km', 'speed_limit']
            current_data: DataFrame avec les IF actuels par segment
            predictions: DataFrame avec les IF prévus par segment (optionnel)
            
        Returns:
            Dictionnaire avec le temps total estimé et les détails par segment
        """
        total_time_minutes = 0
        segment_details = []
        
        for _, segment in route_segments.iterrows():
            segment_id = segment['segment_id']
            length_km = segment['length_km']
            speed_limit = segment.get('speed_limit', 50.0)
            
            # Trouver l'IF actuel pour ce segment
            current_segment = current_data[
                current_data.get('segment_id', current_data.get('voie_id')) == segment_id
            ]
            
            if len(current_segment) > 0:
                current_if = current_segment['indice_fluidite'].iloc[0]
            else:
                current_if = 0.5  # Valeur par défaut
            
            # Trouver la prédiction si disponible
            predicted_if = None
            if predictions is not None:
                pred_segment = predictions[
                    predictions.get('segment_id', predictions.get('voie_id')) == segment_id
                ]
                if len(pred_segment) > 0:
                    predicted_if = pred_segment['predicted_fluidity_index'].iloc[0]
            
            # Estimer le temps pour ce segment
            segment_estimate = self.estimate_travel_time(
                length_km, current_if, predicted_if, speed_limit
            )
            
            total_time_minutes += segment_estimate['current_time_minutes']
            segment_details.append({
                'segment_id': segment_id,
                **segment_estimate
            })
        
        return {
            'total_time_minutes': round(total_time_minutes, 2),
            'total_time_formatted': self._format_time(total_time_minutes),
            'segments': segment_details,
            'estimation_time': datetime.now().isoformat()
        }
    
    def _format_time(self, minutes: float) -> str:
        """Formate le temps en heures et minutes"""
        hours = int(minutes // 60)
        mins = int(minutes % 60)
        if hours > 0:
            return f"{hours}h {mins}min"
        else:
            return f"{mins}min"
