"""
Configuration partagée pour tous les tests pytest
"""
import os
# Définir la variable d'environnement AVANT tout autre import
# Cela permet de désactiver le rate limiting avant l'initialisation de l'API
os.environ["TESTING"] = "1"

import pytest
import sys

# Ajouter le répertoire parent au path pour tous les tests
sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), '..')))


@pytest.fixture(scope="session")
def test_data_dir():
    """Retourne le chemin du répertoire de données de test"""
    return os.path.join(os.path.dirname(__file__), '..', 'data')




def pytest_configure(config):
    """Configuration pytest - enregistre les marqueurs personnalisés"""
    config.addinivalue_line(
        "markers", "unit: marque les tests unitaires"
    )
    config.addinivalue_line(
        "markers", "integration: marque les tests d'intégration"
    )
    config.addinivalue_line(
        "markers", "slow: marque les tests lents"
    )
