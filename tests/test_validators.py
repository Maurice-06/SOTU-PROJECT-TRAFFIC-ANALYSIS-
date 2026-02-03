"""
Tests unitaires pour les validateurs
"""
import pytest
import sys
import os
from pathlib import Path

sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), '..')))

from lib.validators import (
    validate_file_path,
    validate_directory_path,
    validate_coordinates,
    validate_voie_id,
    validate_top_n
)
from lib.exceptions import ConfigurationError, DataProcessingError


@pytest.mark.unit
class TestFilePathValidator:
    """Tests pour validate_file_path"""
    
    def test_valid_file_path(self):
        """Test avec un chemin de fichier valide"""
        # Créer un fichier temporaire pour le test
        test_file = Path(__file__)  # Ce fichier existe
        result = validate_file_path(test_file, must_exist=True)
        assert result == test_file.resolve()
    
    def test_invalid_extension(self):
        """Test avec une extension non autorisée"""
        test_file = Path(__file__)
        with pytest.raises(ConfigurationError):
            validate_file_path(test_file, must_exist=True, allowed_extensions=['.csv'])
    
    def test_nonexistent_file(self):
        """Test avec un fichier inexistant"""
        nonexistent = Path("/nonexistent/file.csv")
        with pytest.raises(DataProcessingError):
            validate_file_path(nonexistent, must_exist=True)
    
    def test_nonexistent_file_not_required(self):
        """Test avec un fichier inexistant mais must_exist=False"""
        nonexistent = Path("/nonexistent/file.csv")
        result = validate_file_path(nonexistent, must_exist=False, allowed_extensions=['.csv'])
        assert isinstance(result, Path)


@pytest.mark.unit
class TestCoordinatesValidator:
    """Tests pour validate_coordinates"""
    
    def test_valid_coordinates(self):
        """Test avec des coordonnées valides"""
        lat, lon = validate_coordinates(14.6838, -17.4492)
        assert lat == 14.6838
        assert lon == -17.4492
    
    def test_invalid_latitude_too_high(self):
        """Test avec une latitude trop élevée"""
        with pytest.raises(ValueError):
            validate_coordinates(100, -17.4492)
    
    def test_invalid_latitude_too_low(self):
        """Test avec une latitude trop basse"""
        with pytest.raises(ValueError):
            validate_coordinates(-100, -17.4492)
    
    def test_invalid_longitude_too_high(self):
        """Test avec une longitude trop élevée"""
        with pytest.raises(ValueError):
            validate_coordinates(14.6838, 200)
    
    def test_invalid_longitude_too_low(self):
        """Test avec une longitude trop basse"""
        with pytest.raises(ValueError):
            validate_coordinates(14.6838, -200)
    
    def test_non_numeric_coordinates(self):
        """Test avec des coordonnées non numériques"""
        with pytest.raises(ValueError):
            validate_coordinates("14.6838", -17.4492)
        
        with pytest.raises(ValueError):
            validate_coordinates(14.6838, "-17.4492")


@pytest.mark.unit
class TestVoieIdValidator:
    """Tests pour validate_voie_id"""
    
    def test_valid_voie_id(self):
        """Test avec un ID de voie valide"""
        result = validate_voie_id("voie_001")
        assert result == "voie_001"
    
    def test_empty_voie_id(self):
        """Test avec un ID vide"""
        with pytest.raises(ValueError):
            validate_voie_id("")
        
        with pytest.raises(ValueError):
            validate_voie_id("   ")
    
    def test_voie_id_with_dangerous_chars(self):
        """Test avec des caractères dangereux"""
        with pytest.raises(ValueError):
            validate_voie_id("../etc/passwd")
        
        with pytest.raises(ValueError):
            validate_voie_id("voie/001")
    
    def test_voie_id_too_long(self):
        """Test avec un ID trop long"""
        long_id = "a" * 101
        with pytest.raises(ValueError):
            validate_voie_id(long_id)
    
    def test_voie_id_stripped(self):
        """Test que les espaces sont supprimés"""
        result = validate_voie_id("  voie_001  ")
        assert result == "voie_001"


@pytest.mark.unit
class TestTopNValidator:
    """Tests pour validate_top_n"""
    
    def test_valid_top_n(self):
        """Test avec une valeur valide"""
        result = validate_top_n(10)
        assert result == 10
    
    def test_top_n_too_small(self):
        """Test avec une valeur trop petite"""
        with pytest.raises(ValueError):
            validate_top_n(0)
        
        with pytest.raises(ValueError):
            validate_top_n(-1)
    
    def test_top_n_too_large(self):
        """Test avec une valeur trop grande"""
        with pytest.raises(ValueError):
            validate_top_n(200, max_value=100)
    
    def test_top_n_custom_limits(self):
        """Test avec des limites personnalisées"""
        result = validate_top_n(5, min_value=1, max_value=10)
        assert result == 5
        
        with pytest.raises(ValueError):
            validate_top_n(15, min_value=1, max_value=10)
    
    def test_top_n_non_integer(self):
        """Test avec une valeur non entière"""
        with pytest.raises(ValueError):
            validate_top_n(10.5)
