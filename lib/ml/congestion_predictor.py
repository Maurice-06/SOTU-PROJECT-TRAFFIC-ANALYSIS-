"""
Modèle de Machine Learning pour prédire la congestion 30 minutes à l'avance
Utilise LSTM (Long Short-Term Memory) pour les séries temporelles
"""
import numpy as np
import pandas as pd
from datetime import datetime, timedelta
from typing import Dict, List, Tuple, Optional, Any
import pickle
import os

import sys
import os
sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), '../..')))

from lib.logger import ml_logger
from lib.config import Config
from lib.constants import (
    IF_FLUIDE, IF_DENSE, IF_CONGESTIONNE,
    ETAT_FLUIDE, ETAT_DENSE, ETAT_CONGESTIONNE, ETAT_BLOQUE
)

try:
    from tensorflow import keras
    from tensorflow.keras.models import Sequential, load_model
    from tensorflow.keras.layers import LSTM, Dense, Dropout
    from tensorflow.keras.callbacks import EarlyStopping
    from sklearn.preprocessing import MinMaxScaler
    from sklearn.model_selection import train_test_split
    TENSORFLOW_AVAILABLE = True
except ImportError:
    TENSORFLOW_AVAILABLE = False
    ml_logger.warning("TensorFlow non installé. Mode simulation activé.")


class CongestionPredictor:
    """
    Modèle de prédiction de congestion basé sur LSTM (Long Short-Term Memory).
    
    Ce modèle prédit l'Indice de Fluidité 30 minutes à l'avance en utilisant
    60 minutes d'historique. Il utilise un réseau de neurones LSTM pour capturer
    les patterns temporels dans les données de trafic.
    
    Attributes:
        model: Modèle Keras LSTM (None si non chargé)
        scaler: Scaler MinMaxScaler pour normaliser les valeurs cibles
        feature_scaler: Scaler MinMaxScaler pour normaliser les features
        prediction_horizon_minutes: Horizon de prédiction (défaut: 30 minutes)
        sequence_length: Longueur des séquences d'entrée (défaut: 60 minutes)
        features: Liste des features utilisées pour la prédiction
    
    Example:
        >>> predictor = CongestionPredictor()
        >>> prediction = predictor.predict(historical_data)
        >>> print(f"IF prévu: {prediction['predicted_fluidity_index']}")
    """
    
    def __init__(
        self,
        model_path: Optional[str] = None,
        prediction_horizon_minutes: Optional[int] = None
    ) -> None:
        """
        Initialise le prédicteur de congestion.
        
        Args:
            model_path: Chemin vers un modèle pré-entraîné (.h5).
                       Si None, utilise Config.LSTM_MODEL_PATH.
                       Si le modèle existe, il sera chargé automatiquement.
            prediction_horizon_minutes: Horizon de prédiction en minutes.
                                      Si None, utilise Config.PREDICTION_HORIZON_MINUTES.
        
        Note:
            Si TensorFlow n'est pas disponible, le prédicteur fonctionne en mode
            simulation et retourne des valeurs par défaut.
        """
        self.prediction_horizon_minutes = prediction_horizon_minutes or Config.PREDICTION_HORIZON_MINUTES
        self.model = None
        self.scaler = MinMaxScaler()
        self.feature_scaler = MinMaxScaler()
        self.model_path = model_path or str(Config.LSTM_MODEL_PATH)
        self.scaler_path = str(Config.SCALER_PATH)
        self.feature_scaler_path = str(Config.FEATURE_SCALER_PATH)
        self.sequence_length = Config.SEQUENCE_LENGTH
        self.features = ['vitesse_avg', 'occupation_rate', 'indice_fluidite']
        
        # Créer le dossier models si nécessaire
        Config.MODELS_DIR.mkdir(parents=True, exist_ok=True)
        
        if model_path and os.path.exists(model_path):
            self.load_model(model_path)
        elif os.path.exists(self.model_path):
            self.load_model(self.model_path)
    
    def prepare_sequences(
        self,
        df: pd.DataFrame,
        target_col: str = 'indice_fluidite'
    ) -> Tuple[np.ndarray, np.ndarray]:
        """
        Prépare les séquences pour l'entraînement LSTM.
        
        Crée des séquences de longueur `sequence_length` (60 minutes) avec les features
        normalisées, et les valeurs cibles correspondant à l'horizon de prédiction.
        
        Args:
            df: DataFrame avec les données historiques. Doit contenir les colonnes:
                - 'timestamp' ou 'horodatage': Timestamp des mesures
                - Les features: 'vitesse_avg', 'occupation_rate', 'indice_fluidite'
            target_col: Colonne cible pour la prédiction (défaut: 'indice_fluidite').
            
        Returns:
            Tuple (X, y) où:
                - X: Array numpy de shape (n_samples, sequence_length, n_features)
                - y: Array numpy de shape (n_samples,) avec les valeurs cibles
        
        Note:
            Les valeurs manquantes sont remplacées par forward-fill puis backward-fill,
            puis par 0 si nécessaire.
        """
        # Trier par timestamp
        df = df.sort_values('timestamp').copy()
        df = df.reset_index(drop=True)
        
        # Sélectionner les features
        feature_df = df[self.features].copy()
        feature_df = feature_df.ffill().bfill().fillna(0)
        
        # Normaliser les features
        scaled_features = self.feature_scaler.fit_transform(feature_df.values)
        
        # Créer les séquences
        X, y = [], []
        target_values = df[target_col].ffill().bfill().fillna(0.5).values
        
        for i in range(self.sequence_length, len(scaled_features)):
            # Séquence d'entrée : self.sequence_length points
            X.append(scaled_features[i-self.sequence_length:i])
            # Valeur cible : valeur future à self.prediction_horizon_minutes
            future_idx = min(i + self.prediction_horizon_minutes // 5, len(target_values) - 1)
            y.append(target_values[future_idx])
        
        return np.array(X), np.array(y)
    
    def build_model(self, input_shape: Tuple[int, int]) -> Sequential:
        """
        Construit le modèle LSTM avec l'architecture optimisée.
        
        Architecture:
        - 3 couches LSTM empilées (50 unités chacune)
        - Dropout (0.2) après chaque couche LSTM pour éviter le surapprentissage
        - Couche Dense finale pour la régression
        
        Args:
            input_shape: Forme des données d'entrée (timesteps, n_features).
                       Exemple: (60, 3) pour 60 timesteps et 3 features.
            
        Returns:
            Modèle Keras Sequential compilé avec optimizer='adam' et loss='mse'.
        
        Raises:
            ImportError: Si TensorFlow n'est pas disponible.
        """
        if not TENSORFLOW_AVAILABLE:
            raise ImportError("TensorFlow requis pour construire le modèle")
        
        model = Sequential([
            LSTM(50, return_sequences=True, input_shape=input_shape),
            Dropout(0.2),
            LSTM(50, return_sequences=True),
            Dropout(0.2),
            LSTM(50),
            Dropout(0.2),
            Dense(1)
        ])
        
        model.compile(optimizer='adam', loss='mse', metrics=['mae'])
        return model
    
    def train(
        self,
        df: pd.DataFrame,
        epochs: int = 50,
        batch_size: int = 32,
        validation_split: float = 0.2
    ) -> Optional[Any]:
        """
        Entraîne le modèle LSTM sur les données historiques.
        
        Le modèle est entraîné avec:
        - Early stopping pour éviter le surapprentissage
        - Validation split pour évaluer les performances
        - Normalisation des features et des valeurs cibles
        
        Args:
            df: DataFrame avec les données historiques. Doit contenir 'timestamp'
                et les features nécessaires.
            epochs: Nombre maximum d'époques d'entraînement (défaut: 50).
            batch_size: Taille du batch pour l'entraînement (défaut: 32).
            validation_split: Proportion de données pour la validation (défaut: 0.2 = 20%).
        
        Returns:
            Objet History de Keras avec l'historique d'entraînement, ou None si
            TensorFlow n'est pas disponible.
        
        Note:
            Le modèle entraîné est automatiquement sauvegardé dans `model_path`,
            ainsi que les scalers dans leurs fichiers respectifs.
        """
        if not TENSORFLOW_AVAILABLE:
            ml_logger.warning("TensorFlow non disponible. Mode simulation activé.")
            return
        
        ml_logger.info("Préparation des séquences...")
        X, y = self.prepare_sequences(df)
        
        if len(X) == 0:
            ml_logger.error("Pas assez de données pour créer des séquences")
            return
        
        ml_logger.info(f"Forme des données: X={X.shape}, y={y.shape}")
        
        # Normaliser les valeurs cibles
        y_scaled = self.scaler.fit_transform(y.reshape(-1, 1)).flatten()
        
        # Diviser train/test
        X_train, X_test, y_train, y_test = train_test_split(
            X, y_scaled, test_size=validation_split, shuffle=False
        )
        
        # Construire le modèle
        ml_logger.info("Construction du modèle LSTM...")
        self.model = self.build_model((X.shape[1], X.shape[2]))
        
        # Callbacks
        early_stopping = EarlyStopping(
            monitor='val_loss',
            patience=10,
            restore_best_weights=True
        )
        
        # Entraîner
        ml_logger.info("Entraînement du modèle...")
        history = self.model.fit(
            X_train, y_train,
            epochs=epochs,
            batch_size=batch_size,
            validation_data=(X_test, y_test),
            callbacks=[early_stopping],
            verbose=1
        )
        
        # Sauvegarder
        self.model.save(self.model_path)
        with open(self.scaler_path, 'wb') as f:
            pickle.dump(self.scaler, f)
        with open(self.feature_scaler_path, 'wb') as f:
            pickle.dump(self.feature_scaler, f)
        
        ml_logger.info(f"Modèle sauvegardé: {self.model_path}")
        return history
    
    def predict(self, historical_data: pd.DataFrame) -> Dict[str, Any]:
        """
        Prédit l'indice de fluidité à l'horizon de prédiction.
        
        Utilise les 60 dernières minutes de données historiques pour générer
        une prédiction de l'IF futur, puis classifie l'état du trafic prévu.
        
        Args:
            historical_data: DataFrame avec les données historiques. Doit contenir:
                - 'timestamp' ou 'horodatage': Timestamps des mesures
                - Les features: 'vitesse_avg', 'occupation_rate', 'indice_fluidite'
                - Au moins 10 mesures (idéalement 60)
            
        Returns:
            Dictionnaire contenant:
                - predicted_fluidity_index: IF prévu (float)
                - predicted_state: État prévu (Fluide, Dense, Congestionné, Bloqué)
                - confidence: Score de confiance (0-1)
                - prediction_time: Timestamp de la prédiction (ISO format)
                - horizon_minutes: Horizon de prédiction en minutes
        
        Note:
            Si le modèle n'est pas disponible, retourne des valeurs par défaut
            (mode simulation).
        """
        if not self.model:
            # Mode simulation
            return {
                'predicted_fluidity_index': 0.5,
                'confidence': 0.5,
                'prediction_time': datetime.now().isoformat(),
                'horizon_minutes': self.prediction_horizon_minutes
            }
        
        # Préparer les données
        df = historical_data.sort_values('timestamp').tail(self.sequence_length).copy()
        if len(df) < self.sequence_length:
            # Compléter avec les dernières valeurs
            last_row = df.iloc[-1:].copy()
            for _ in range(self.sequence_length - len(df)):
                df = pd.concat([last_row, df])
        
        # Extraire les features
        feature_df = df[self.features].ffill().bfill().fillna(0)
        scaled_features = self.feature_scaler.transform(feature_df.values)
        
        # Préparer pour le modèle (ajouter dimension batch)
        X = np.array([scaled_features])
        
        # Prédire
        y_pred_scaled = self.model.predict(X, verbose=0)
        y_pred = self.scaler.inverse_transform(y_pred_scaled.reshape(-1, 1))[0][0]
        
        # Classifier l'état prévu
        if y_pred >= IF_FLUIDE:
            predicted_state = ETAT_FLUIDE
        elif y_pred >= IF_DENSE:
            predicted_state = ETAT_DENSE
        elif y_pred >= IF_CONGESTIONNE:
            predicted_state = ETAT_CONGESTIONNE
        else:
            predicted_state = ETAT_BLOQUE
        
        return {
            'predicted_fluidity_index': float(y_pred),
            'predicted_state': predicted_state,
            'confidence': 0.8,  # Pourrait être calculé à partir de la variance
            'prediction_time': datetime.now().isoformat(),
            'horizon_minutes': self.prediction_horizon_minutes
        }
    
    def load_model(self, model_path: str):
        """Charge un modèle pré-entraîné"""
        if not TENSORFLOW_AVAILABLE:
            ml_logger.warning("TensorFlow non disponible")
            return
        
        try:
            # Essayer de charger avec compilation normale
            try:
                self.model = load_model(model_path, compile=True)
            except (ValueError, TypeError) as e:
                # Si erreur de désérialisation (compatibilité Keras), charger sans compilation
                ml_logger.warning(f"Erreur de compatibilité lors du chargement: {e}")
                ml_logger.info("Tentative de chargement sans compilation...")
                # Charger sans compilation pour éviter les problèmes de désérialisation
                self.model = load_model(model_path, compile=False)
                # Recompiler avec les mêmes paramètres que lors de l'entraînement
                self.model.compile(optimizer='adam', loss='mse', metrics=['mae'])
                ml_logger.info("Modèle recompilé avec succès")
            
            # Charger les scalers
            if os.path.exists(self.scaler_path):
                with open(self.scaler_path, 'rb') as f:
                    self.scaler = pickle.load(f)
            if os.path.exists(self.feature_scaler_path):
                with open(self.feature_scaler_path, 'rb') as f:
                    self.feature_scaler = pickle.load(f)
            ml_logger.info(f"Modèle chargé: {model_path}")
        except Exception as e:
            ml_logger.error(f"Erreur lors du chargement du modèle: {e}", exc_info=True)
            self.model = None
