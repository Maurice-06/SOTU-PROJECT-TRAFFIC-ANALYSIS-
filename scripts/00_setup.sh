#!/bin/bash
# Script de configuration et démarrage du système SOTU
# Système d'Optimisation du Trafic Urbain

echo "=================================="
echo "SOTU - Configuration et Démarrage"
echo "=================================="
echo ""

# Vérifier Python
if ! command -v python3 &> /dev/null; then
    echo "❌ Python 3 n'est pas installé"
    exit 1
fi

echo "✓ Python 3 installé"

# Vérifier Node.js
if ! command -v node &> /dev/null; then
    echo "❌ Node.js n'est pas installé"
    exit 1
fi

echo "✓ Node.js installé"

# Créer les dossiers nécessaires
echo ""
echo "📁 Création des dossiers..."
mkdir -p models
mkdir -p data
echo "✓ Dossiers créés"

# Installer les dépendances Python
echo ""
echo "📦 Installation des dépendances Python..."
if command -v pip3 &> /dev/null; then
    pip3 install -r requirements.txt
elif command -v pip &> /dev/null; then
    pip install -r requirements.txt
else
    echo "❌ pip n'est pas installé"
    exit 1
fi

echo "✓ Dépendances Python installées"

# Installer les dépendances Node.js
echo ""
echo "📦 Installation des dépendances Node.js..."
npm install

echo "✓ Dépendances Node.js installées"

echo ""
echo "=================================="
echo "✅ Configuration terminée!"
echo "=================================="
echo ""
echo "Prochaines étapes:"
echo ""
echo "1. Traiter les données historiques:"
echo "   python scripts/01_data_cleaning.py"
echo "   python scripts/02_congestion_detection.py"
echo ""
echo "2. Entraîner le modèle ML (optionnel):"
echo "   python scripts/05_train_prediction_model.py"
echo ""
echo "3. Lancer l'API backend:"
echo "   python api/main.py"
echo ""
echo "4. Lancer le dashboard (dans un autre terminal):"
echo "   npm run dev"
echo ""
echo "5. Traitement en streaming (optionnel, nécessite Kafka):"
echo "   python scripts/06_streaming_processor.py"
echo ""
