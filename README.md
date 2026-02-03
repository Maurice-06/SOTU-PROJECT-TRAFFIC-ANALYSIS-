# SOTU - Système d'Optimisation du Trafic Urbain

Analyse du trafic routier à Dakar : détection des zones de congestion, prédiction (LSTM), estimation du temps de trajet et dashboards interactifs.

## 📑 Table des matières

- [Vue d'ensemble](#-vue-densemble)
- [Démarrage rapide](#-démarrage-rapide)
- [Structure du projet](#-structure-du-projet)
- [Fonctionnalités](#-fonctionnalités)
- [Technologies](#-technologies)
- [Tests](#-tests)
- [Configuration](#-configuration)
- [Dépannage](#-dépannage)
- [Licence](#-licence)

---

## 📋 Vue d'ensemble

- **Data** : Nettoyage et enrichissement des données GPS
- **Algo** : Indice de Fluidité (IF), détection des points noirs
- **ML** : Prédiction de congestion 30 min à l'avance (LSTM)
- **API** : REST FastAPI (stats, prédictions, itinéraires, voies)
- **Frontend** : Dashboard Admin (analyse, cartes, prédictions), Dashboard Client (recherche d'itinéraires type Waze), rapport pytest dans l'onglet Tests

---

## 🚀 Démarrage rapide

### Prérequis

- **Python 3.8+** : `pip install -r requirements.txt`
- **Node.js** : `npm install` (ou `pnpm install`)

### Configuration

```bash
cp .env.example .env
# Modifier si besoin : DATA_DIR, API_PORT, CORS_ORIGINS, etc.
```

### Données et modèle (première fois)

```bash
python scripts/01_data_cleaning.py
python scripts/congestion_detection.py
python scripts/05_train_prediction_model.py
python scripts/export_client_data.py
```

### Lancer l'application

**Terminal 1 – API (port 8000)**  
```bash
python api/main.py
# ou : make run-api
```

**Terminal 2 – Dashboard (port 3000)**  
```bash
npm run dev
```

### Accès

| Service | URL |
|--------|-----|
| Dashboard Admin | http://localhost:3000 |
| Dashboard Client | http://localhost:3000/client |
| Navigation | http://localhost:3000/navigation |
| API + Swagger | http://localhost:8000 / http://localhost:8000/docs |

---

## 📁 Structure du projet

```
├── api/main.py              # API FastAPI
├── lib/                     # Logique métier (data_processor, config, cache, route_calculator, ml/)
├── scripts/                 # 01_data_cleaning, congestion_detection, 05_train_prediction_model, export_client_data
├── tests/                   # pytest (validators, api_integration, client_features, data_cleaning, congestion_detection)
├── app/                     # Next.js : page (admin), client/, navigation/
├── components/              # React (traffic-dashboard, client/, ui/)
├── data/                    # CSV, quality_report.json, junit.xml (rapport pytest)
├── models/                  # Modèles ML (LSTM, scalers)
└── public/data/             # Données statiques client (voies.json, graph.json, peak_hours.json)
```

---

## 🎯 Fonctionnalités

- **Indice de Fluidité (IF)** : `IF = (V_avg/V_limit) × (1 - O_rate)`. Classification : Fluide (≥0.7), Dense (0.4–0.7), Congestionné (0.2–0.4), Bloqué (<0.2).
- **Points noirs** : Vitesse < 10 km/h, occupation > 60 %, IF < 0.2.
- **Prédiction LSTM** : Horizon 30 min, entraînement via `scripts/05_train_prediction_model.py`.
- **Dashboard Admin** : Vue d'ensemble, heatmap, analyse, prédictions, pollution, alertes, filtres, itinéraires, historique, **rapport pytest** (onglet Tests ; générer avec `make test-report` ou `pytest --junitxml=data/junit.xml`).
- **Dashboard Client** : Recherche Départ → Arrivée, itinéraires alternatifs, carte, favoris/historique (localStorage).
- **API** : `/api/health`, `/api/stats`, `/api/traffic/hourly`, `/api/traffic/top-congested`, `/api/predictions/{voie_id}`, `/api/client/voies`, `/api/client/route/search`, `/api/client/traffic/map-data`, etc. Voir http://localhost:8000/docs.

---

## 🛠️ Technologies

| Côté | Stack |
|------|--------|
| **Backend** | Python, FastAPI, Uvicorn, Pydantic, Pandas, NumPy, TensorFlow/Keras (LSTM), SlowAPI, pytest |
| **Frontend** | Next.js 16, React 19, TypeScript, Tailwind CSS, Radix/shadcn/ui, Recharts, Leaflet, Lucide, Framer Motion, React Query, React Hook Form, Zod |

---

## 🧪 Tests

```bash
pytest tests/ -v --cov=lib --cov=api --cov=scripts
make test          # Tous les tests
make test-report   # Génère data/junit.xml pour l'onglet Tests du dashboard
make test-api      # Tests d'intégration API uniquement
```

Rapport pytest dans le Dashboard Admin (onglet **Tests**) : générer avec `pytest --junitxml=data/junit.xml` ou `make test-report`, puis lancer l'API et le dashboard.

---

## ⚙️ Configuration

Fichier `.env` (copier depuis `.env.example`) :

- `DATA_DIR`, `API_PORT` (défaut 8000), `CORS_ORIGINS` (ex. http://localhost:3000)
- `CACHE_ENABLED`, `CACHE_TTL_SECONDS`, `LOG_LEVEL`
- Fichiers de données : `RAW_DATA_FILE`, `CLEANED_DATA_FILE`, `ANALYZED_DATA_FILE`, `BLACKSPOTS_FILE`

---

## 🔧 Dépannage

- **API 503 / voies ou itinéraires indisponibles** : Vérifier que `data/trafic_cleaned.csv` existe (lancer `scripts/01_data_cleaning.py` et `scripts/export_client_data.py`), puis redémarrer l'API.
- **Rapport pytest vide ou 404** : Exécuter `make test-report` ou `pytest --junitxml=data/junit.xml`, puis actualiser l'onglet Tests.
- **Carte ou itinéraires vides** : Exécuter `python scripts/export_client_data.py` pour régénérer `public/data/`.

---

## 📝 Licence

Projet à but éducatif pour l'analyse du trafic urbain. Pour toute question, ouvrez une issue sur le dépôt.

---

**SOTU – Développé pour l'analyse de mobilité urbaine à Dakar**
