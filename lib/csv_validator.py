"""
Validateur de schéma pour les fichiers CSV
Vérifie que les CSV respectent le schéma attendu
"""
import pandas as pd
from pathlib import Path
from typing import Dict, List, Optional, Any
from pydantic import BaseModel, Field, field_validator
from lib.exceptions import DataProcessingError
from lib.logger import default_logger

logger = default_logger


class TrafficDataSchema(BaseModel):
    """
    Schéma de validation pour les données de trafic.
    
    Définit la structure attendue des données CSV avec validation des types
    et des plages de valeurs.
    """
    capteur_id: str = Field(..., description="Identifiant unique du capteur")
    lat: float = Field(..., ge=-90, le=90, description="Latitude (-90 à 90)")
    lon: float = Field(..., ge=-180, le=180, description="Longitude (-180 à 180)")
    voie_id: Optional[str] = Field(None, description="Identifiant de la voie")
    vitesse_avg: float = Field(..., ge=0, le=200, description="Vitesse moyenne (0-200 km/h)")
    vitesse_limit: float = Field(..., gt=0, le=200, description="Limite de vitesse (0-200 km/h)")
    occupation_rate: float = Field(..., ge=0, le=1, description="Taux d'occupation (0-1)")
    horodatage: str = Field(..., description="Horodatage au format ISO")
    
    @field_validator('horodatage')
    @classmethod
    def validate_horodatage(cls, v: str) -> str:
        """Valide que l'horodatage peut être parsé en datetime"""
        try:
            pd.to_datetime(v)
            return v
        except Exception:
            raise ValueError(f"Horodatage invalide: {v}")


class CSVValidator:
    """
    Validateur de fichiers CSV pour les données de trafic.
    
    Vérifie que les fichiers CSV respectent le schéma attendu et contiennent
    les colonnes nécessaires avec les types corrects.
    
    Example:
        >>> validator = CSVValidator()
        >>> errors = validator.validate_file('data/trafic_cleaned.csv')
        >>> if errors:
        ...     print(f"Erreurs trouvées: {errors}")
    """
    
    REQUIRED_COLUMNS = {
        'capteur_id': str,
        'lat': float,
        'lon': float,
        'vitesse_avg': float,
        'vitesse_limit': float,
        'occupation_rate': float,
        'horodatage': str
    }
    
    OPTIONAL_COLUMNS = {
        'voie_id': str,
        'heure': int,
        'jour_semaine': int,
        'indice_fluidite': float,
        'etat_trafic': str
    }
    
    def __init__(self, schema_class: type[BaseModel] = TrafficDataSchema):
        """
        Initialise le validateur.
        
        Args:
            schema_class: Classe Pydantic pour valider les lignes
        """
        self.schema_class = schema_class
    
    def validate_file(
        self,
        file_path: Path,
        sample_size: Optional[int] = None,
        strict: bool = True
    ) -> List[Dict[str, Any]]:
        """
        Valide un fichier CSV contre le schéma attendu.
        
        Args:
            file_path: Chemin vers le fichier CSV
            sample_size: Nombre de lignes à valider (None = toutes)
            strict: Si True, arrête à la première erreur
        
        Returns:
            Liste des erreurs trouvées (vide si aucune erreur)
        
        Raises:
            DataProcessingError: Si le fichier ne peut pas être lu
        """
        errors = []
        
        try:
            df = pd.read_csv(file_path, nrows=sample_size)
        except Exception as e:
            raise DataProcessingError(f"Impossible de lire le fichier CSV: {e}")
        
        # Vérifier les colonnes requises
        missing_columns = set(self.REQUIRED_COLUMNS.keys()) - set(df.columns)
        if missing_columns:
            errors.append({
                'type': 'missing_columns',
                'message': f"Colonnes manquantes: {', '.join(missing_columns)}",
                'columns': list(missing_columns)
            })
            if strict:
                return errors
        
        # Vérifier les types de colonnes
        type_errors = []
        for col, expected_type in self.REQUIRED_COLUMNS.items():
            if col in df.columns:
                if expected_type == float:
                    if not pd.api.types.is_numeric_dtype(df[col]):
                        type_errors.append(f"{col} devrait être numérique")
                elif expected_type == str:
                    if not pd.api.types.is_string_dtype(df[col]):
                        type_errors.append(f"{col} devrait être une chaîne")
        
        if type_errors:
            errors.append({
                'type': 'type_mismatch',
                'message': "Erreurs de type: " + ", ".join(type_errors),
                'errors': type_errors
            })
            if strict:
                return errors
        
        # Valider un échantillon de lignes
        sample_df = df.head(min(100, len(df))) if sample_size is None else df
        
        validation_errors = []
        for idx, row in sample_df.iterrows():
            try:
                # Convertir en dict et valider avec Pydantic
                row_dict = row.to_dict()
                self.schema_class(**row_dict)
            except Exception as e:
                validation_errors.append({
                    'row': int(idx),
                    'error': str(e),
                    'data': row_dict
                })
                if strict:
                    break
        
        if validation_errors:
            errors.append({
                'type': 'validation_errors',
                'message': f"{len(validation_errors)} erreur(s) de validation trouvée(s)",
                'errors': validation_errors[:10]  # Limiter à 10 pour éviter des réponses trop longues
            })
        
        if errors:
            logger.warning(f"Erreurs de validation trouvées dans {file_path}: {len(errors)} type(s) d'erreur")
        else:
            logger.info(f"Fichier CSV validé avec succès: {file_path}")
        
        return errors
    
    def validate_dataframe(self, df: pd.DataFrame) -> List[Dict[str, Any]]:
        """
        Valide un DataFrame directement.
        
        Args:
            df: DataFrame à valider
        
        Returns:
            Liste des erreurs trouvées
        """
        errors = []
        
        # Vérifier les colonnes requises
        missing_columns = set(self.REQUIRED_COLUMNS.keys()) - set(df.columns)
        if missing_columns:
            errors.append({
                'type': 'missing_columns',
                'message': f"Colonnes manquantes: {', '.join(missing_columns)}",
                'columns': list(missing_columns)
            })
        
        return errors
