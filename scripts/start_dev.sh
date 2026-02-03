#!/usr/bin/env bash
# Démarrage de l'API et génération du rapport pytest pour le Dashboard Admin.
# Usage: ./scripts/start_dev.sh   (depuis la racine du projet)

set -e
cd "$(dirname "$0")/.."

echo "=== SOTU - Démarrage API et rapport pytest ==="
echo ""

# Fichier .env
if [ ! -f .env ]; then
  echo "Création de .env depuis .env.example..."
  cp .env.example .env
  echo "✓ .env créé"
fi

# Venv optionnel (pour avoir pytest et les deps)
VENV=".venv_sotu"
if [ -d "$VENV" ]; then
  echo "Activation du venv: $VENV"
  # shellcheck source=/dev/null
  source "$VENV/bin/activate"
  PYTHON_CMD="python"
else
  echo "Pas de venv trouvé. Utilisation de: $(which python3 2>/dev/null || echo 'python3')"
  PYTHON_CMD="python3"
fi

# Générer le rapport pytest pour l'onglet Tests du dashboard
echo ""
echo "Génération du rapport pytest (data/junit.xml)..."
if $PYTHON_CMD -m pytest tests/ -v --junitxml=data/junit.xml --no-cov -q 2>/dev/null; then
  echo "✓ Rapport pytest généré: data/junit.xml"
else
  echo "⚠ Rapport pytest non généré (installez pytest: pip install pytest)"
  echo "  L'onglet Tests du dashboard affichera un message d'erreur tant que data/junit.xml n'existe pas."
fi

echo ""
echo "Démarrage de l'API sur http://localhost:8000"
echo "Documentation API: http://localhost:8000/docs"
echo ""
echo "Dans un autre terminal, lancez le dashboard: npm run dev  (http://localhost:3000)"
echo "Puis ouvrez l'onglet 'Tests' du Dashboard Admin pour voir le rapport pytest."
echo ""
exec $PYTHON_CMD api/main.py
