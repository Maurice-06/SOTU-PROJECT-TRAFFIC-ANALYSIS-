"""
Script pour exécuter tous les tests avec couverture de code
"""
import sys
import os
import subprocess

# Ajouter le répertoire parent au path
sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), '..')))

from lib.logger import default_logger

logger = default_logger

def run_tests():
    """Exécute tous les tests avec pytest"""
    logger.info("=== Exécution des tests ===")
    
    # Commande pytest avec couverture
    cmd = [
        sys.executable, "-m", "pytest",
        "tests/",
        "-v",
        "--cov=lib",
        "--cov=api",
        "--cov=scripts",
        "--cov-report=term-missing",
        "--cov-report=html:htmlcov",
        "--cov-report=xml:coverage.xml"
    ]
    
    try:
        result = subprocess.run(cmd, check=False, capture_output=True, text=True)
        
        # Afficher la sortie
        if result.stdout:
            print(result.stdout)
        if result.stderr:
            print(result.stderr, file=sys.stderr)
        
        if result.returncode == 0:
            logger.info("✓ Tous les tests ont réussi")
        else:
            logger.warning(f"⚠ Certains tests ont échoué (code: {result.returncode})")
        
        logger.info("Rapport de couverture HTML généré dans htmlcov/index.html")
        return result.returncode == 0
    
    except Exception as e:
        logger.error(f"Erreur lors de l'exécution des tests: {e}", exc_info=True)
        return False


if __name__ == '__main__':
    success = run_tests()
    sys.exit(0 if success else 1)
