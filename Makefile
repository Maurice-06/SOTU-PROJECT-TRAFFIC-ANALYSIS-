# Makefile pour les tâches communes du projet SOTU

.PHONY: help install install-dev test test-cov lint format type-check clean setup pre-commit-install

# Variables
PYTHON := python3
PIP := pip3
VENV := .venv_sotu
PYTHON_VENV := $(VENV)/bin/python
PIP_VENV := $(VENV)/bin/pip

help: ## Affiche cette aide
	@echo "Commandes disponibles:"
	@grep -E '^[a-zA-Z_-]+:.*?## .*$$' $(MAKEFILE_LIST) | sort | awk 'BEGIN {FS = ":.*?## "}; {printf "\033[36m%-20s\033[0m %s\n", $$1, $$2}'

install: ## Installe les dépendances Python
	$(PIP) install -r requirements.txt

install-dev: install ## Installe les dépendances de développement
	$(PIP) install -r requirements.txt
	npm install

setup: ## Configuration initiale du projet
	@echo "Configuration initiale..."
	@if [ ! -f .env ]; then \
		cp .env.example .env; \
		echo "✓ Fichier .env créé depuis .env.example"; \
	fi
	@mkdir -p logs models data
	@echo "✓ Répertoires créés"
	@echo "Configuration terminée!"

pre-commit-install: ## Installe les pre-commit hooks
	$(PIP) install pre-commit
	pre-commit install
	@echo "✓ Pre-commit hooks installés"

test: ## Exécute tous les tests
	$(PYTHON) -m pytest tests/ -v

test-cov: ## Exécute les tests avec couverture
	$(PYTHON) -m pytest tests/ -v --cov=lib --cov=api --cov=scripts --cov-report=term-missing --cov-report=html
	@echo "Rapport HTML: htmlcov/index.html"

test-api: ## Exécute uniquement les tests d'intégration API
	$(PYTHON) -m pytest tests/test_api_integration.py -v

lint: ## Vérifie le code avec flake8 et ESLint
	@echo "Linting Python..."
	$(PYTHON) -m flake8 lib api scripts --max-line-length=100 --extend-ignore=E203,W503
	@echo "Linting TypeScript..."
	npm run lint:check

format: ## Formate le code avec Black et Prettier
	@echo "Formatage Python..."
	$(PYTHON) -m black lib api scripts --line-length=100
	$(PYTHON) -m isort lib api scripts --profile black --line-length=100
	@echo "Formatage TypeScript..."
	npm run format

format-check: ## Vérifie le formatage sans modifier
	@echo "Vérification formatage Python..."
	$(PYTHON) -m black --check lib api scripts --line-length=100
	$(PYTHON) -m isort --check lib api scripts --profile black --line-length=100
	@echo "Vérification formatage TypeScript..."
	npm run format:check

type-check: ## Vérifie les types avec mypy et TypeScript
	@echo "Vérification types Python..."
	$(PYTHON) -m mypy lib api --ignore-missing-imports --no-strict-optional
	@echo "Vérification types TypeScript..."
	npm run type-check

clean: ## Nettoie les fichiers générés
	rm -rf __pycache__ */__pycache__ */*/__pycache__
	rm -rf *.pyc */*.pyc */*/*.pyc
	rm -rf .pytest_cache .mypy_cache .coverage htmlcov coverage.xml
	rm -rf .next out node_modules/.cache
	find . -type d -name "*.egg-info" -exec rm -rf {} +
	@echo "✓ Fichiers générés supprimés"

clean-data: ## Nettoie les données générées (attention!)
	@read -p "Êtes-vous sûr de vouloir supprimer les données générées? [y/N] " -n 1 -r; \
	echo; \
	if [[ $$REPLY =~ ^[Yy]$$ ]]; then \
		rm -f data/trafic_cleaned.csv data/trafic_analyzed.csv data/points_noirs.csv; \
		echo "✓ Données générées supprimées"; \
	fi

clean-models: ## Nettoie les modèles ML (attention!)
	@read -p "Êtes-vous sûr de vouloir supprimer les modèles ML? [y/N] " -n 1 -r; \
	echo; \
	if [[ $$REPLY =~ ^[Yy]$$ ]]; then \
		rm -f models/*.h5 models/*.pkl; \
		echo "✓ Modèles ML supprimés"; \
	fi

# Python à utiliser : venv si présent, sinon python3
PYTHON_RUN := $(shell [ -f $(VENV)/bin/python ] && echo $(PYTHON_VENV) || echo $(PYTHON))

test-report: ## Génère data/junit.xml pour le rapport pytest du Dashboard Admin
	@echo "Génération du rapport pytest (data/junit.xml)..."
	$(PYTHON_RUN) -m pytest tests/ -v --junitxml=data/junit.xml --no-cov -q || true
	@if [ -f data/junit.xml ]; then echo "✓ Rapport généré: data/junit.xml"; else echo "⚠ Échec (vérifiez que pytest est installé: pip install pytest)"; fi

run-api: ## Lance l'API FastAPI (utilise le venv .venv_sotu si présent)
	$(PYTHON_RUN) api/main.py

run-dev: ## Lance le dashboard en mode développement
	npm run dev

run-all: ## Lance l'API et le dashboard (nécessite deux terminaux)
	@echo "Lancement de l'API et du dashboard..."
	@echo "API: http://localhost:8000"
	@echo "Dashboard: http://localhost:3000"
	@echo "Utilisez Ctrl+C pour arrêter"
	@trap 'kill 0' EXIT; \
	$(PYTHON_RUN) api/main.py & \
	npm run dev & \
	wait

data-clean: ## Exécute le script de nettoyage des données
	$(PYTHON) scripts/01_data_cleaning.py

data-analyze: ## Exécute le script d'analyse de congestion
	$(PYTHON) scripts/congestion_detection.py

train-model: ## Entraîne le modèle ML
	$(PYTHON) scripts/05_train_prediction_model.py

quality-report: ## Génère le rapport de qualité
	$(PYTHON) scripts/03_quality_metrics.py

all-tests: test-cov ## Exécute tous les tests avec couverture
	@echo "✓ Tous les tests terminés"

check-all: lint format-check type-check ## Vérifie tout (lint, format, types)
	@echo "✓ Toutes les vérifications terminées"

ci: install-dev lint format-check type-check test-cov ## Exécute toutes les vérifications CI
	@echo "✓ CI terminé avec succès"
