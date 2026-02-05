# RAPPORT DE PROJET DE FIN D'ETUDES (LICENCE)
# SOTU - SYSTEME D'OPTIMISATION DU TRAFIC URBAIN
#
# Version: 1.0 (fevrier 2026)
#
# NOTE:
# - Ce document est redige en ASCII pour respecter les contraintes de format.
# - Les champs administratifs non communiques sont completes par "Non communique".
#

# PAGES PRELIMINAIRES

## Page de garde

- Etablissement: Universite Cheikh Anta Diop de Dakar (UCAD)
- Filiere et diplome: Licence en Informatique (parcours Genie logiciel)
- Titre du projet: SOTU - Systeme d'Optimisation du Trafic Urbain
- Mention: "Projet de Fin d'Etudes pour l'obtention de la Licence en Informatique"
- Etudiant: Maurice-06
- Encadrant academique: Non communique
- Encadrant professionnel: Non applicable (PFE academique)
- Entreprise d'accueil: Non applicable
- Annee universitaire: 2025-2026

## Page blanche

Cette page est laissee volontairement blanche (a inserer si requis par l'etablissement).

## Attestation de stage / certificat d'entreprise

Non applicable (PFE academique).

## Mention legale

"L'etablissement n'entend donner aucune approbation ni improbation aux opinions emises dans ce rapport. Ces opinions doivent etre considerees comme propres a leurs auteurs."

## Dedicaces

Nous dedions ce travail a nos familles et a toutes les personnes qui nous ont soutenus moralement et intellectuellement pendant la realisation de ce projet.

## Remerciements

Nous remercions notre encadrant academique pour son accompagnement methodologique et son suivi rigoureux. Nous exprimons egalement notre gratitude aux membres du jury pour leurs remarques et suggestions. Enfin, nous remercions notre entourage pour son soutien, sa patience et son encouragement.

## Resume et mots-cles

### Resume (FR)

Ce projet presente SOTU (Systeme d'Optimisation du Trafic Urbain), une solution complete d'analyse du trafic routier a Dakar. Le systeme couvre un cycle complet: nettoyage et enrichissement de donnees GPS, calcul d'un Indice de Fluidite (IF), detection des zones de congestion critique (points noirs), prediction de congestion a 30 minutes par un modele LSTM, et exposition des resultats via une API FastAPI et deux interfaces web (dashboard admin et assistant client). L'architecture est modulaire: scripts de traitement, librairie metier, API securisee (caching, rate limiting, metriques Prometheus), et frontends Next.js. Les resultats montrent un IF moyen d'environ 0.54, 607 points noirs detectes (environ 6.08% des releves), et une qualite globale des donnees estimee a 93.11/100. Les tests automatises (74/74) confirment la stabilite des fonctions cles. Le projet demontre la faisabilite d'une approche data-driven pour la gestion de la mobilite urbaine et ouvre des perspectives d'industrialisation et d'amelioration predictive.

Mots-cles (max 5): Trafic urbain, Indice de fluidite, LSTM, FastAPI, Visualisation.

### Abstract (EN)

This project introduces SOTU (Urban Traffic Optimization System), an end-to-end solution for traffic analysis in Dakar. The pipeline includes GPS data cleaning and enrichment, computation of a Fluidity Index (FI), blackspot detection for critical congestion zones, 30-minute traffic prediction using an LSTM model, and results exposure through a FastAPI backend with two web dashboards (admin and client). The architecture is modular: processing scripts, a business-logic library, a secured API (caching, rate limiting, Prometheus metrics), and a Next.js frontend. Results show an average FI of about 0.54, 607 detected blackspots (~6.08% of records), and an estimated data quality score of 93.11/100. Automated tests (74/74) validate key modules. This work demonstrates the relevance of data-driven traffic management and opens the way to production-grade deployment and advanced predictive features.

Keywords (max 5): Urban traffic, Fluidity index, LSTM, FastAPI, Visualization.

## Sommaire / Table des matieres (indicatif)

- Pages preliminaires .................................................... i
- Introduction generale .................................................. 1
- CHAPITRE I. CONTEXTE GENERAL DU PROJET ................................. 3
- CHAPITRE II. REVUE DE LITTERATURE / GENERALITES ....................... 8
- CHAPITRE III. ANALYSE ET CONCEPTION / METHODOLOGIE DETAILLEE ......... 15
- CHAPITRE IV. REALISATION / RESULTATS ET DISCUSSION ................... 23
- Conclusion generale ................................................... 30
- Bibliographie ......................................................... 32
- Annexes ............................................................... 35

## Liste des figures

- Figure 3.1: Architecture generale SOTU
- Figure 3.2: Pipeline data engineering et algorithmique
- Figure 4.1: Dashboard admin - Vue d'ensemble
- Figure 4.2: Dashboard admin - Heatmap
- Figure 4.3: Assistant client - Itineraire et alternatives
- Figure 4.4: Rapport de tests (pytest)

## Liste des tableaux

- Tableau 2.1: Comparaison des approches de prediction
- Tableau 2.2: Comparaison des technologies retenues
- Tableau 3.1: Cartographie modules / responsabilites
- Tableau 4.1: Metriques de qualite des donnees
- Tableau 4.2: Synthese des performances et resultats

## Liste des abreviations et acronymes

- API: Application Programming Interface
- FI / IF: Fluidity Index / Indice de Fluidite
- LSTM: Long Short-Term Memory
- OSRM: Open Source Routing Machine
- GPS: Global Positioning System
- ML: Machine Learning
- UI: User Interface
- UX: User Experience
- CSV: Comma Separated Values
- KPI: Key Performance Indicator

# CORPS DU RAPPORT

## Introduction generale

### Contexte general du domaine et du projet

La gestion du trafic urbain est un enjeu majeur pour les villes modernes. Les congestions chroniques affectent la mobilite, la productivite economique, la qualite de l'air et la securite routiere. Dans ce contexte, les donnees issues de capteurs et de dispositifs GPS offrent une opportunite de comprendre finement le comportement du trafic et d'identifier les axes prioritaires d'intervention. Le projet SOTU s'inscrit dans cette dynamique en proposant un systeme d'optimisation du trafic a Dakar base sur l'analyse de donnees et la prediction.

L'essor des technologies de collecte de donnees (capteurs fixes, GPS embarques, applications mobiles) rend possible une vision plus fine du reseau routier. Toutefois, ces donnees sont souvent brutes et heterogenes. Leur exploitation requiert un travail de nettoyage, de normalisation et d'analyse pour transformer des mesures isolees en informations utiles. SOTU vise a combler cet ecart en proposant un pipeline complet allant de la donnee brute a la visualisation.

### Problematique

La problematique centrale peut etre formulee ainsi: comment transformer des donnees GPS brutes en indicateurs pertinents capables d'expliquer l'etat du trafic, de detecter les zones critiques et d'anticiper les congestions, tout en proposant une restitution claire pour des utilisateurs techniques et non techniques ?

### Justification et interet du sujet

Sur le plan academique, le sujet permet d'integrer des competences en data engineering, algorithmique, machine learning, developpement d'API et visualisation interactive. Sur le plan pratique, il contribue a une meilleure comprehension des dynamiques de trafic a Dakar et propose des outils d'aide a la decision pour la gestion urbaine. Le choix d'une solution modulaire permet egalement d'anticiper une evolution vers des donnees temps reel.

Au-dela de l'aspect technique, le projet est pertinent pour la planification urbaine: identification des zones critiques, priorisation des actions correctives, et optimisation des itineraire. Il constitue une base pour des applications futures telles que la regulation dynamique des feux ou la recommandation d'horaires de depart.

### Objectif general et objectifs specifiques

Objectif general: concevoir un systeme complet d'analyse, de prediction et de visualisation du trafic urbain a Dakar.

Objectifs specifiques:
- Nettoyer et enrichir un jeu de donnees GPS urbain.
- Calculer un Indice de Fluidite (IF) pour chaque voie et pour chaque heure.
- Detecter automatiquement les zones de congestion critique (points noirs).
- Entraine un modele LSTM pour predire l'IF a 30 minutes.
- Exposer les resultats via une API REST et des dashboards interactifs.

### Demarche / methodologie globale adoptee

La demarche adoptee est iterative et secompose en quatre phases: (1) data engineering (nettoyage, enrichissement), (2) algorithmique (IF, points noirs), (3) machine learning (LSTM), (4) integration (API + dashboards). Les resultats sont valides par des tests automatises et par un rapport de qualite des donnees.

### Annonce du plan

Le rapport est structure en quatre chapitres. Le Chapitre I presente le contexte du projet et la problematique. Le Chapitre II propose une revue des concepts et technologies pertinents. Le Chapitre III detaille l'analyse et la conception de la solution. Le Chapitre IV decrit la realisation, presente les resultats et discute les apports et limites. Une conclusion generale synthese les acquis et les perspectives.

### Delimitation du projet

Le projet se concentre sur l'analyse de donnees GPS historiques issues d'un dataset fixe. Les donnees temps reel, l'integration de capteurs en streaming et la prise en compte de facteurs exogenes (meteo en direct, incidents en cours) ne sont pas inclus dans cette version. Le perimetre geographique correspond aux axes routiers identifies dans le dataset, ce qui implique qu'un itineraire peut etre partiellement "hors reseau" pour des points non couverts.

### Contributions du projet

Les contributions principales sont:
- un pipeline de nettoyage et d'enrichissement reutilisable;
- un indicateur de fluidite interpretable et classe;
- une detection de points noirs avec clustering spatial;
- une prediction de congestion a court terme par LSTM;
- une API robuste (caching, rate limiting, metriques);
- deux interfaces adaptees a des profils differents (admin et client).

### Methodes de validation

La validation combine plusieurs niveaux: (1) verification de la qualite des donnees via un rapport automatique, (2) tests unitaires et d'integration avec pytest, (3) evaluation empirique des resultats par inspection des distributions IF, et (4) verification fonctionnelle des dashboards (stats, heatmap, routes, tests).

## **CHAPITRE I. CONTEXTE GENERAL DU PROJET**

### 1.1 Presentation de l'organisme d'accueil

#### 1.1.1 Cadre institutionnel

Le projet a ete realise dans un cadre academique de licence. L'organisme d'accueil est l'etablissement universitaire (Universite Cheikh Anta Diop de Dakar) qui assure la formation, la supervision et la validation scientifique du travail.

#### 1.1.2 Nature et positionnement du projet

Le projet est un PFE (Projet de Fin d'Etudes) a vocation appliquee. Il vise a consolider les competences acquises durant la formation en informatique, tout en repondant a un besoin concret lie a la mobilite urbaine.

#### 1.1.3 Parties prenantes

Les parties prenantes identifiees sont:
- L'etudiant, responsable de la conception et de la mise en oeuvre.
- L'encadrant academique, garant de la rigueur scientifique.
- Les utilisateurs finaux potentiels: gestionnaires de trafic, autorites locales, conducteurs et citoyens.

### 1.2 Contexte et cadre du projet

#### 1.2.1 Mobilite urbaine a Dakar

Dakar est une metropole en forte croissance demographique et economique. Les axes routiers principaux sont soumis a des pressions importantes, notamment aux heures de pointe. Les congestions entrainent des retards importants, une augmentation de la pollution et une degradation de la qualite de vie.

#### 1.2.2 Situation existante et limites

Dans un contexte ou la gestion du trafic repose souvent sur des observations ponctuelles, l'absence d'outils d'analyse automatises limite la capacite de diagnostic. Les donnees GPS brutes ne sont pas directement exploitables sans traitement. Les limites principales sont la non-uniformite des donnees, les valeurs aberrantes, et le manque de visualisations synthetiques.

#### 1.2.3 Opportunites offertes par la donnee

La disponibilite de donnees GPS et de capteurs permet d'etablir des indicateurs de performance du reseau routier (vitesse moyenne, occupation, IF). Ces indicateurs sont essentiels pour classer les zones a risque, planifier des interventions et anticiper les congestions.

#### 1.2.4 Enjeux socio-economiques

Les congestions ont des effets directs sur les couts de transport, le temps perdu et les emissions. Une heure de retard par jour pour un grand nombre d'usagers se traduit par des pertes economiques importantes. Le projet SOTU s'inscrit donc dans une perspective d'optimisation globale, ou l'information issue des donnees permet d'orienter des decisions plus rationnelles (priorisation de travaux, regulation de flux, sensibilisation des usagers).

#### 1.2.5 Contraintes locales et realites d'exploitation

La couverture des capteurs n'est pas uniforme et certaines zones peuvent manquer d'observations. Les limites d'infrastructure (signalisation, voies etroites, travaux) influencent les mesures. Le projet tient compte de ces contraintes en proposant des methodes robustes (nettoyage, seuils, fallback) et en explicitant les limites d'interpretation.

### 1.3 Problematique detaillee et objectifs

#### 1.3.1 Formulation de la problematique

La problematique s'articule autour de la transformation de donnees brutes en information utile. Elle se declenche sur trois questions:
- Comment assurer la qualite des donnees dans un contexte urbain heterogene ?
- Comment mesurer la fluidite d'un axe routier de maniere stable et interpretable ?
- Comment anticiper les congestions a court terme pour guider les decisions ?

#### 1.3.2 Objectif general

L'objectif general est la conception d'un systeme complet, modulaire et extensible pour l'analyse et l'optimisation du trafic urbain a Dakar.

#### 1.3.3 Objectifs specifiques mesurables

- Obtenir une qualite de donnees superieure a 90% sur les criteres de completude et exactitude.
- Calculer un IF par voie et par heure avec des classifications interpretable.
- Detecter les points noirs avec un taux de detection explicite.
- Entraine un modele de prediction a 30 minutes.
- Fournir des dashboards avec plusieurs vues (statistiques, heatmap, itineraire, tests).

#### 1.3.4 Indicateurs de succes

Les indicateurs de succes retenus sont:
- Score de qualite des donnees superieur a 80/100.
- Nombre de points noirs detectes et interpretable par les usagers.
- Disponibilite des endpoints API sans erreurs 5xx dans les scenarios de test.
- Temps de reponse acceptable des endpoints (cache actif).
- Tests automatises sans echec et rapport pytest valide.

### 1.4 Methodologie generale de travail

#### 1.4.1 Approche et cycle de travail

Le projet suit un cycle iteratif. Une premiere version fonctionnelle est construite pour valider le pipeline de donnees, ensuite enrichie par des modules ML et des interfaces utilisateur. Cette approche permet d'identifier rapidement les limites et d'ajuster les choix techniques.

#### 1.4.2 Organisation et roles

- Etudiant: conception, developpement, tests.
- Encadrant: validation methodologique.
- Utilisateurs: evaluation des interfaces (scenario d'usage).

#### 1.4.3 Planification globale

Les phases sont organisees autour des scripts du projet:
- Phase 1: nettoyage et enrichissement (01_data_cleaning.py)
- Phase 2: calcul IF et points noirs (congestion_detection.py)
- Phase 3: entrainement ML (05_train_prediction_model.py)
- Phase 4: qualite et tests (03_quality_metrics.py, pytest)

#### 1.4.4 Livrables attendus

Les livrables principaux sont:
- fichiers de donnees nettoyees et analysees;
- modele LSTM entraine et versionne;
- API operationnelle avec documentation;
- dashboards web (admin et client);
- rapport de qualite et rapport de tests.

#### 1.4.5 Gestion des risques

Les risques identifies incluent la qualite inegale des donnees, la sur-interpretation des predictions, et la surcharge des endpoints. Des mesures de mitigation sont prevues: validation stricte, seuils explicites, cache, et limitation de requetes.

### 1.5 Synthese du contexte

En synthese, le projet s'inscrit dans un besoin reel de comprehension du trafic. Il se positionne a l'intersection du traitement de donnees, de l'algorithmique et de l'aide a la decision. Cette synthese permet d'introduire la revue de litterature et de justifier les choix techniques.

### 1.6 Hypotheses de travail

Les hypotheses principales sont:
- les mesures de vitesse et d'occupation sont suffisamment fiables pour calculer l'IF;
- les patterns temporels observables sur l'historique sont utiles pour une prediction a 30 minutes;
- les voies peuvent etre reliees par proximite geographique pour construire un graphe exploitable.

Ces hypotheses guident la conception et permettent de cadrer les limites du projet.

## **CHAPITRE II. REVUE DE LITTERATURE / GENERALITES**

### 2.1 Definitions des concepts cles

#### 2.1.1 Trafic urbain

Le trafic urbain est le flux de vehicules circulant dans un espace restreint. Il est caracterise par des variations temporelles (heures de pointe), spatiales (axes congestionnes) et contextuelles (meteo, incidents).

#### 2.1.2 Indice de fluidite

L'Indice de Fluidite (IF) est un indicateur composite, calcule par la formule:

IF = (V_avg / V_limit) * (1 - O_rate)

Ou V_avg est la vitesse moyenne, V_limit la vitesse limite, et O_rate le taux d'occupation. L'IF permet une interpretation simple:
- IF >= 0.7: trafic fluide
- 0.4 <= IF < 0.7: trafic dense
- 0.2 <= IF < 0.4: trafic congestionne
- IF < 0.2: trafic bloque

#### 2.1.3 Points noirs

Les points noirs correspondent aux zones de congestion critique. Ils sont definis par une vitesse tres faible, un taux d'occupation eleve et un IF inferieur a un seuil critique. Leur detection permet de cibler des actions prioritaires.

#### 2.1.4 Indicateurs de performance (KPI)

Au-dela de l'IF, plusieurs indicateurs sont frequemment utilises dans la litterature:
- vitesse moyenne par axe et par heure;
- taux d'occupation moyen;
- indice de retard (difference entre temps optimal et temps estime);
- taux de points noirs (ratio points critiques / total).
Ces indicateurs permettent de suivre l'evolution globale du trafic et d'identifier les zones sensibles.

#### 2.1.5 Series temporelles et saisonnalite

Les donnees de trafic sont fortement saisonnalisees (variations par heure, jour, semaine). Une analyse temporelle est donc indispensable pour identifier les cycles et adapter les predictions. Les variables temporelles ajoutees (heure, jour_semaine, heure_pointe) contribuent a capturer cette saisonnalite.

### 2.2 Theories, modeles et travaux anterieurs

#### 2.2.1 Approches statistiques

Les methodes ARIMA ou les regressions lineaires sont souvent utilisees pour predire des series temporelles de trafic. Elles sont interpretable mais peuvent etre limitees pour les comportements non lineaires.

#### 2.2.2 Approches machine learning

Les approches supervises (forets aleatoires, XGBoost) permettent d'exploiter des variables supplementaires (heure, jour, meteo) pour predire la congestion. Elles sont efficaces mais necessitent une calibration rigoureuse.

#### 2.2.3 Reseaux de neurones recurrentes

Les LSTM sont adaptes aux donnees temporelles, car ils capturent des dependances longues. Dans le contexte du trafic, ils offrent une capacite de prediction a court terme, notamment pour des horizons de 15 a 60 minutes.

Dans SOTU, la sequence d'entree est definie sur 60 minutes, ce qui permet d'observer les tendances recentes tout en conservant une fenetre suffisante pour les patterns repetitifs. Les donnees sont normalisees via un MinMaxScaler pour stabiliser l'entrainement. Cette normalisation est un pre-requis important pour les reseaux de neurones recurrentes.

#### 2.2.4 Modeles de graphe et routage

Les graphes representent un reseau de voies et de connexions. Les algorithmes de plus court chemin (Dijkstra, A*) sont utilises pour optimiser les itineraire. Dans SOTU, le graphe est construit a partir des positions des voies et la distance entre elles.

L'algorithme de Dijkstra a une complexite de l'ordre de O(E log V) lorsqu'il utilise une file de priorite. Cette complexite est acceptable pour un nombre moderes de voies (quelques dizaines a centaines), ce qui correspond au volume du dataset SOTU.

#### 2.2.5 Evaluation des modeles predictifs

L'evaluation des modeles de prediction de trafic repose classiquement sur des metriques comme MAE, RMSE, ou MAPE. Le choix d'une metrique depend du contexte: MAE est robuste aux outliers, RMSE penalise davantage les erreurs fortes. Dans un projet applique comme SOTU, l'objectif est surtout d'obtenir une prediction stabile et utile pour la prise de decision.

#### 2.2.6 Interpretabilite et acceptation

Les methodes ML complexes offrent de bonnes performances mais peuvent etre difficiles a interpreter. L'utilisation d'un indicateur explicite (IF) permet de fournir une lecture simple et d'augmenter l'acceptation par les acteurs non techniques. SOTU combine donc un coeur predictif LSTM avec des indicateurs facilement interpretable.

### 2.3 Technologies, outils et justification des choix

#### Tableau 2.1: Comparaison des approches de prediction

| Approche | Avantages | Limites | Justification du choix |
|---|---|---|---|
| ARIMA | Simple, interpretable | Sensible aux non linearites | Non retenu |
| Regression | Rapide, explicable | Moins performant sur sequence longue | Non retenu |
| LSTM | Capture dependances temporelles | Entrainement plus couteux | Retenu |

#### Tableau 2.2: Comparaison des technologies

| Domaine | Technologie retenue | Alternatives | Justification |
|---|---|---|---|
| Backend | FastAPI | Flask, Django | Performance, typage, docs auto |
| Data | Pandas, NumPy | Polars | Ecosysteme stable |
| ML | TensorFlow / Keras | PyTorch | Simplicite d'integration |
| Frontend | Next.js | Vue, Angular | SSR/CSR, ecosys React |
| Carte | Leaflet | Mapbox | Open source, gratuit |

#### 2.3.1 Choix du stack web

Le choix de Next.js s'explique par sa flexibilite (CSR/SSR), sa compatibilite TypeScript et son ecosysteme. Le backend FastAPI facilite la creation rapide d'API typees et documentees automatiquement, ce qui reduit le temps d'integration et ameliore la maintenabilite.

#### 2.3.2 Choix de la cartographie et du routage

Leaflet est retenu pour l'affichage cartographique car il est open source et s'integre facilement a React. Pour les itineraires, OSRM est utilise en fallback pour les zones hors dataset. Cette combinaison permet d'offrir une carte fonctionnelle sans cout d'API payantes.

### 2.4 Methodes de collecte et d'analyse des donnees

#### 2.4.1 Nature des donnees

Les donnees proviennent d'un fichier CSV contenant des relevets GPS: capteur_id, lat, lon, voie_id, vitesse_avg, vitesse_limit, occupation_rate, horodatage.

#### 2.4.2 Nettoyage et enrichissement

Le nettoyage consiste a:
- retirer les vitesses negatives ou irreelles
- corriger les taux d'occupation hors bornes
- supprimer les lignes incoherentes
- enrichir avec heure, jour, heure_pointe et pourcentage de vitesse

#### 2.4.3 Evaluation de la qualite

La qualite est evaluee par:
- completude (valeurs non nulles)
- exactitude (plages valides)
- coherence (IF dans les bornes)
- couverture de tests (estimee)

#### 2.4.4 Processus de validation des donnees

Le processus inclut une validation de schema (CSVValidator) et des controles de plages. Les erreurs sont journalisees pour permettre un diagnostic rapide. Cette validation est executee a l'import et constitue une barriere de qualite avant l'analyse.

#### 2.4.5 Limites des donnees et biais potentiels

Les donnees peuvent contenir des biais de couverture (zones sous-representees), des horodatages incomplets ou des capteurs temporaires. Ces limites doivent etre mentionnees lors de l'interpretation des resultats pour eviter des conclusions trop generalistes.

### 2.5 Normes, standards et bonnes pratiques

Les projets d'analyse de trafic se basent sur des standards implicites: formats de donnees (CSV, JSON), conventions d'API REST (verbs HTTP, codes de statut), et bonnes pratiques d'observabilite (metriques, logs). SOTU respecte ces principes en exposant des endpoints coherents, des payloads JSON simples et des logs structures.

### 2.6 Synthese de la revue

La revue de litterature montre que la combinaison d'indicateurs interpretable (IF) et de modeles LSTM est pertinente pour le trafic. Le recours a un graphe routier et a Dijkstra reste un choix robuste pour l'optimisation d'itineraire. Les outils retenus (FastAPI, Next.js, Leaflet) sont alignes avec les pratiques modernes de developpement de systemes data-driven.

### 2.7 Ouvertures scientifiques

Les travaux recents montrent l'interet d'integrer des donnees multi-sources (meteo, evenements, reseaux sociaux). Dans une evolution future, SOTU pourrait incorporer ces sources et utiliser des architectures plus recentes (Transformers temporels) afin d'accroitre la precision.

### 2.8 Comparaison avec des solutions existantes

Des solutions comme Waze ou Google Maps offrent des itineraire en temps reel mais reposent sur des infrastructures lourdes et des donnees proprietaires. SOTU propose une approche locale et transparente, plus adapte a un contexte academique et a la maitrise des donnees. Cette difference justifie le choix d'une architecture modulaire et d'un dataset local.

## **CHAPITRE III. ANALYSE ET CONCEPTION / METHODOLOGIE DETAILLEE**

### 3.1 Expression des besoins

#### 3.1.1 Besoins fonctionnels

- Calculer des statistiques globales (vitesse, occupation, IF).
- Visualiser l'evolution horaire du trafic.
- Identifier les axes congestionnes et les points noirs.
- Estimer et predire l'etat du trafic a court terme.
- Calculer des itineraires optimises a partir du dataset.
- Offrir deux interfaces: admin (analyse) et client (navigation).

#### 3.1.2 Besoins non fonctionnels

- Performance: mise en cache des endpoints et optimisation des types pandas.
- Robustesse: validateurs stricts, gestion d'erreurs centralisee.
- Observabilite: metriques Prometheus, logs structures.
- Reproductibilite: scripts clairs et tests automatises.

#### 3.1.3 Contraintes

- Donnees basees sur dataset statique.
- Pas de temps reel dans la version actuelle.
- Compatibilite avec un poste standard de developpement.

#### 3.1.4 Exigences de securite

Les entrees utilisateurs (IDs, coordonnees) doivent etre validees afin d'eviter des erreurs ou des injections. Les API doivent limiter les abus via rate limiting et fournir des messages d'erreur clairs. Ces exigences sont prises en compte dans la conception.

### 3.2 Modelisation

#### 3.2.1 Diagramme de flux (conceptuel)

Le flux principal suit la sequence suivante:
CSV brut -> nettoyage -> enrichissement -> IF -> points noirs -> modele ML -> API -> dashboards.

![Figure 3.1 - Architecture generale SOTU](figures/fig1_architecture.svg)

#### 3.2.2 Cas d'utilisation

Cas d'utilisation admin:
- Consultation des stats globales
- Heatmap et top routes congestionnees
- Prediction et estimation temps de trajet
- Export et rapport de tests

Cas d'utilisation client:
- Recherche d'itineraire par voies
- Itineraires alternatifs
- Carte interactive et panorama
- Recommandations horaires

#### 3.2.3 Modele de donnees

Les entites principales sont:
- Voie (voie_id, lat, lon, stats)
- Capteur (capteur_id, position)
- Releve (horodatage, vitesse, occupation, IF)
- Itineraire (path, segments, duree)

#### Tableau 3.1: Cartographie modules / responsabilites

| Module | Responsabilite principale | Output |
|---|---|---|
| scripts/01_data_cleaning.py | Nettoyage et enrichissement | trafic_cleaned.csv |
| scripts/congestion_detection.py | IF, points noirs, stats routes | trafic_analyzed.csv, points_noirs.csv |
| scripts/05_train_prediction_model.py | Entrainement LSTM | modele + version |
| lib/data_processor.py | Stats globales, heatmap | JSON stats |
| lib/route_calculator_dataset.py | Graphe, routage, alternatives | Itineraires |
| api/main.py | Exposition API REST | Endpoints |
| app/* + components/* | Dashboards web | UI |

#### 3.2.4 Modeles UML et sequences (description)

Les diagrammes UML peuvent etre resumes ainsi:
- diagramme de sequence pour l'appel /api/stats: requete -> cache -> data processor -> reponse JSON;
- diagramme de sequence pour /api/client/route/search: validation -> calcul de routes -> reponse triee;
- diagramme de composants: scripts -> librairie -> API -> UI.
Ces modeles montrent la separation des responsabilites et la modularite de la solution.

### 3.3 Conception detaillee

#### 3.3.1 Pipeline de nettoyage

Le module `scripts/01_data_cleaning.py` implemente:
- detection d'anomalies
- corrections de vitesses et d'occupation
- enrichissement temporel
- sauvegarde du fichier nettoye

#### 3.3.2 Calcul IF et points noirs

Le module `scripts/congestion_detection.py`:
- calcule l'IF selon la formule standard
- classe l'etat de trafic
- detecte les points noirs
- regroupe les zones critiques (clustering spatial)
- genere des alertes par axe

#### 3.3.3 Prediction LSTM

Le module `lib/ml/congestion_predictor.py`:
- prepare des sequences de 60 minutes
- utilise 3 couches LSTM (50 unites chacune)
- applique dropout pour limiter le surapprentissage
- sauvegarde le modele et les scalers

Le script `05_train_prediction_model.py` automatise:
- chargement des donnees
- entrainement
- versioning du modele

L'entrainement utilise un early stopping pour eviter le surapprentissage. Le batch size par defaut est 32 et la validation correspond a 20% des donnees. Ces choix assurent un compromis entre vitesse d'apprentissage et generalisation.

#### 3.3.4 Conception de l'API

L'API FastAPI (`api/main.py`) expose:
- `/api/stats`, `/api/traffic/hourly`, `/api/traffic/top-congested`
- `/api/predictions/{voie_id}`
- `/api/client/route/search`, `/api/client/traffic/map-data`

Des mecanismes de cache et de rate limiting reduisent la charge et garantissent la stabilite.

#### 3.3.5 Routage et graphe client

Le module `lib/route_calculator_dataset.py`:
- construit un graphe a partir des positions des voies
- connecte les voies proches (seuil 3.5 km)
- calcule plusieurs chemins (Dijkstra + penalite)
- estime distance, temps et IF moyen

Le cout d'une arrete est calcule comme: distance * (1 + occupation * 2). Cette ponderation penalise les segments congestionnes et favorise les routes plus fluides. Un mecanisme de penalite est ajoute pour generer des itineraires alternatifs.

#### 3.3.6 Observabilite et securite

Le module `lib/metrics.py` expose des metriques Prometheus:
- requetes API, durees, erreurs
- predictions ML
- taille du cache

Le module `lib/validators.py` renforce la securite:
- validation des chemins
- validation des coordonnees
- validation des IDs de voie

#### 3.3.7 Gestion du cache

Le module `lib/cache.py` implemente un cache en memoire avec TTL. Les endpoints critiques utilisent le decorateur `@cached` pour stocker temporairement les reponses. Cela reduit la charge et stabilise les temps de reponse, surtout pour les statistiques globales ou les tops congestionnes.

#### 3.3.8 Limitation de requetes

Le module `lib/rate_limiter.py` applique des limites par endpoint (ex: 30/minute pour /api/stats, 10/minute pour la recherche d'itineraires). En mode test, les limites sont desactivees pour faciliter les tests unitaires.

#### 3.3.9 Versioning des modeles ML

Le module `lib/ml/model_versioning.py` gere les versions du modele LSTM. Chaque entrainement genere un identifiant de version et stocke les metriques associees. Cela assure la tracabilite et permet des comparaisons futures.

#### 3.3.10 Export JSON pour le client

Le script `scripts/export_client_data.py` genere des fichiers JSON statiques (voies, graphe, heures de pointe, stats horaires). Cela permet au dashboard client de fonctionner sans API, en exploitant directement le dataset.

### 3.4 Architecture retenue

#### 3.4.1 Architecture globale

L'architecture est en couches:
1. Scripts de traitement
2. Librairie metier
3. API FastAPI
4. Dashboards Next.js

![Figure 3.2 - Pipeline data engineering et algorithmique](figures/fig2_pipeline.svg)

#### 3.4.2 Deploiement local

Deux processus sont lances:
- API FastAPI (port 8000)
- Dashboard Next.js (port 3000)

#### 3.4.3 Scalabilite

L'architecture permet d'ajouter:
- un stockage base sur base de donnees
- un serveur OSRM local
- des flux temps reel

### 3.5 Analyse fonctionnelle et role des modules

Cette section detaille les roles fonctionnels des composants majeurs.

#### 3.5.1 Modules data

- CSVValidator: controle des schema et des types.
- TrafficDataProcessor: statistiques globales, heatmap, alertes.
- Scripts de traitement: nettoyage, IF, points noirs.

#### 3.5.2 Modules ML

- CongestionPredictor: preparation de sequences, prediction IF.
- ModelVersionManager: sauvegarde et suivi des versions.

#### 3.5.3 Modules API

- Endpoints stats/traffic: exposition des aggregats.
- Endpoints client: itineraire, map-data, peak-hours.
- Middleware: logging, metriques, gestion d'erreurs.

#### 3.5.4 Modules UI

- Dashboard admin: analyse avancee et KPIs.
- Dashboard client: experience utilisateur simplifiee.
- Composants UI: cartes, graphiques, tableaux, alertes.

### 3.6 Strategie de tests et qualite

La strategie de tests repose sur pytest et couvre:
- validations (validators, csv_validator)
- traitement de donnees (data_cleaning, congestion_detection)
- API (integration)
- features client (itineraires, chargement JSON)

Le rapport JUnit est expose dans le dashboard admin, ce qui relie directement la qualite logicielle a l'interface.

### 3.7 Choix d'implementation algorithmique

Le calcul de distance utilise la formule de Haversine, adaptee aux distances terrestres. Le cout de l'arrete dans le graphe est pondere par l'occupation, ce qui penalise les segments congestionnes. Cette approche simple est suffisante pour un prototype robuste et interpretable.

### 3.8 Conception de l'interface utilisateur

La UI est concue autour d'une separation claire entre admin et client. Les composants sont mutualises (UI kit) et les graphiques sont charges en mode lazy pour optimiser les performances initiales. Cette conception facilite l'evolution de l'interface sans modifier le coeur data.

### 3.9 Gestion de la configuration

La configuration est centralisee dans `lib/config.py` et chargee via des variables d'environnement. Cette organisation permet de parametrer le comportement sans modifier le code (ports, chemins de donnees, seuils de congestion, TTL du cache). Cette separation entre code et configuration est une bonne pratique pour un passage en production.

### 3.10 Gouvernance des donnees

La gouvernance des donnees couvre la qualite, la tracabilite et la reutilisation. Les fichiers de sortie (trafic_cleaned.csv, trafic_analyzed.csv) sont versionnables et peuvent etre audites. Les logs permettent de conserver un historique d'execution, ce qui facilite le diagnostic en cas d'erreurs.

### 3.11 Interoperabilite et portabilite

Le choix de formats standards (CSV, JSON) assure l'interoperabilite avec d'autres outils. La portabilite est renforcee par l'absence de dependances proprietaires. Un changement de dataset ou de ville necessite principalement une adaptation des fichiers de donnees et des parametres, sans refonte du code.

## **CHAPITRE IV. REALISATION / RESULTATS ET DISCUSSION**

### 4.1 Environnement de travail

#### 4.1.1 Materiel

Le developpement est realisable sur un poste standard:
- CPU multi-coeurs
- 8 a 16 Go RAM
- Stockage SSD

#### 4.1.2 Logiciel et outils

| Composant | Version / Usage |
|---|---|
| Python | 3.8+ |
| FastAPI | API REST |
| Uvicorn | Serveur ASGI |
| Pandas / NumPy | Traitement de donnees |
| TensorFlow / Keras | LSTM |
| Next.js / React | Frontend |
| Tailwind / Recharts / Leaflet | UI et cartes |
| Pytest | Tests automatiques |

#### 4.1.3 Configuration et prerequis

La configuration est centralisee dans un fichier `.env`. Les variables definissent les chemins des donnees, les parametres API, les seuils de congestion et les options de cache. Cette approche permet d'adapter rapidement l'application a un nouvel environnement sans modifier le code.

### 4.2 Description de la realisation

#### 4.2.1 Nettoyage et enrichissement

Le script 01_data_cleaning.py charge le CSV brut, detecte les anomalies, corrige les valeurs aberrantes et enrichit les donnees. Les variables temporelles (heure, jour) sont derivees de l'horodatage, ce qui permet des analyses horaires.

Les regles principales appliquent:
- vitesse negative -> NaN;
- vitesse > 200 km/h -> NaN;
- occupation < 0 -> 0;
- occupation > 1 -> 1;
- suppression des lignes incoherentes (coordonnees nulles + voie manquante).

#### 4.2.2 Detection de congestion

Le script congestion_detection.py calcule l'IF, classe l'etat du trafic et detecte les points noirs. Il genere des fichiers de sortie: trafic_analyzed.csv, points_noirs.csv et stats_routes.csv.

Le clustering spatial regroupe les points noirs proches pour identifier des zones critiques plutot que des points isoles. Cette approche facilite la lecture des cartes et des dashboards.

#### 4.2.3 Entrainement du modele LSTM

Le script 05_train_prediction_model.py prepare les sequences, entraine le modele, puis sauvegarde la version avec ses metriques. Le systeme de versioning garantit la tracabilite des modeles.

#### 4.2.4 API FastAPI

L'API assure:
- la mise a disposition des statistiques globales
- les predictions (via un chargement paresseux du modele)
- les donnees cartographiques pour le dashboard
- le calcul d'itineraire base sur dataset

La documentation interactive (Swagger) permet de tester les endpoints et de verifier les schemas. Cela facilite l'integration et le debogage pendant la phase de developpement.

#### 4.2.5 Dashboard admin

Le dashboard admin fournit:
- vue d'ensemble (stats globales)
- heatmap et top routes congestionnees
- prediction et estimation de temps de trajet
- alertes et filtres
- rapport de tests

![Figure 4.1 - Dashboard admin - Vue d'ensemble](figures/fig3_admin_overview.svg)

![Figure 4.2 - Dashboard admin - Heatmap](figures/fig4_admin_heatmap.svg)

#### 4.2.6 Dashboard client

Le dashboard client permet:
- selection de voies depart / arrivee
- calcul d'itineraire via graphe
- alternatives et panorama detaille
- recherche par carte (OSRM en fallback)

![Figure 4.3 - Assistant client - Itineraire et alternatives](figures/fig5_client_itinerary.svg)

#### 4.2.7 Rapport de tests

Un onglet "Tests" affiche le rapport pytest via un fichier JUnit XML. Ce rapport est charge par l'API et expose en JSON.

![Figure 4.4 - Rapport de tests (pytest)](figures/fig6_tests_report.svg)

#### 4.2.8 Export des donnees pour le client

Le script `scripts/export_client_data.py` produit des fichiers JSON statiques (voies.json, graph.json, peak_hours.json, voie_stats_by_hour.json). Ces fichiers sont consommes directement par le dashboard client, ce qui permet un fonctionnement sans requetes API et limite les latences.

#### 4.2.9 Gestion des erreurs et robustesse

Les exceptions sont centralisees via des handlers. Les erreurs de configuration, d'absence de donnees ou de modele sont retournees avec des messages clairs. Les validateurs empechent les injections d'IDs malicieux et les coordonnees invalides.

#### 4.2.10 Optimisations de performance

Plusieurs optimisations sont mises en place:
- chargement paresseux du modele LSTM (lazy load);
- cache des endpoints frequents;
- reduction de la memoire via downcast des types Pandas;
- pagination des endpoints volumineux.

### 4.3 Presentation structuree des resultats

#### 4.3.1 Qualite des donnees

Le rapport de qualite indique:
- completude globale: 99.81%
- qualite globale: 93.11/100

Ces resultats montrent que le dataset est globalement fiable, avec des valeurs manquantes limitees. La colonne voie_id est la seule a presenter une leger baisse de completude (99.5%), ce qui reste acceptable pour l'analyse.

Tableau 4.1: Metriques de qualite des donnees (extraits)

| Indicateur | Valeur |
|---|---|
| Completude voie_id | 99.5% |
| Vitesse positive | 99.17% |
| Occupation valide | 100% |
| IF dans plage | 99.17% |

#### 4.3.2 Performance algorithmique

Distribution des etats:
- Dense: 47.24%
- Fluide: 30.01%
- Bloque: 17.77%
- Congestionne: 4.15%
- Inconnu: 0.83%

IF moyen: 0.54, IF median: 0.602, IF max: 1.023, IF min: 0.005.

#### 4.3.3 Points noirs

Nombre de points noirs detectes: 607
Taux de points noirs: 6.08%

Ces zones correspondent a des segments a vitesse tres faible et occupation elevee.

#### 4.3.4 Tests et validation

Le rapport pytest indique:
- 74 tests executes
- 0 erreurs
- 0 echecs
- duree totale: 5.671 s

#### 4.3.5 Metriques d'observabilite

L'API expose:
- compteur de requetes (sotu_api_requests_total)
- histogramme de duree (sotu_api_request_duration_seconds)
- metriques ML (sotu_ml_predictions_total)
- statistiques cache (hits, misses, taille)

#### 4.3.6 Synthese des resultats

Tableau 4.2: Synthese des performances et resultats

| Indicateur | Valeur | Interpretation |
|---|---|---|
| IF moyen | 0.54 | Trafic globalement dense |
| Points noirs | 607 (6.08%) | Zones critiques identifiables |
| Qualite donnees | 93.11/100 | Donnees exploitables |
| Tests | 74/74 OK | Robustesse logicielle |
| Dataset | 9 983 releves | Volume coherent |

Dans l'ensemble, les resultats sont coherents avec les objectifs: le systeme detecte les zones critiques, fournit des statistiques exploitables et propose un socle de prediction. Les tests confirment que les modules essentiels se comportent comme attendu.

#### 4.3.7 Analyse des temps de calcul

Le traitement initial (nettoyage + IF) depend du volume du dataset. Avec un dataset de 9 983 releves, le temps d'execution reste compatible avec un usage local. Les endpoints caches affichent des temps de reponse faibles, ce qui confirme l'efficacite du cache en memoire.

#### 4.3.8 Etude de cas (scenario d'itineraire)

Un scenario type consiste a choisir une voie de depart et une voie d'arrivee a partir du dashboard client. Le calcul d'itineraire utilise le graphe et renvoie plusieurs alternatives. Chaque route est enrichie avec des segments, une duree estimee, une distance et un statut de trafic. Cette presentation permet a l'utilisateur de comparer rapidement des solutions, par exemple en preferant un itineraire plus fluide mais plus long.

#### 4.3.9 Qualite logicielle et couverture

Le rapport de qualite indique une couverture estimee a environ 80% pour le coeur data. Cette valeur n'est pas une mesure exacte de pytest-cov, mais donne un ordre de grandeur de la robustesse. L'integration du rapport pytest dans l'UI renforce la transparence vis-a-vis des utilisateurs techniques.

### 4.4 Discussion critique des resultats

#### 4.4.1 Conformite aux objectifs

Les objectifs initiaux sont globalement atteints. L'IF fournit une mesure interpretable et stable, les points noirs mettent en evidence des zones critiques, et la prediction LSTM permet une anticipation a court terme. Les dashboards offrent une restitution claire et differenciee pour les profils admin et client. L'API, accompagnee de logs et metriques, constitue un socle solide pour une exploitation future.

#### 4.4.2 Pertinence des resultats

La distribution des etats (pres de la moitie en "Dense") est compatible avec un contexte urbain sature. Les points noirs representent une proportion realiste (6.08%) et sont suffisamment localises pour cibler des interventions. Les indicateurs de qualite confirment que les donnees sont globalement fiables.

#### 4.4.3 Impact pour les utilisateurs

Pour un gestionnaire de trafic, le systeme apporte des informations synthetiques (top routes, heatmap) et une aide a la decision. Pour un utilisateur final, l'assistant client propose des itineraire alternatifs sans dependance a un backend en temps reel, ce qui facilite un usage hors ligne ou en environnement contraint.

#### 4.4.4 Limites d'interpretation

Certaines fonctionnalites sont encore simulees (pollution forecast, panels de prediction UI). Cela limite la validation en contexte reel. De plus, les donnees restent statiques, ce qui empeche une integration temps reel et peut biaiser la perception de l'instantane.

#### 4.4.5 Comparaison aux objectifs specifiques

Chaque objectif specifique trouve une correspondance claire dans les livrables: le nettoyage et l'enrichissement sont realises, l'IF est calcule et interpretable, les points noirs sont identifies, le modele LSTM est entraine, et les dashboards offrent une restitution claire. Cette correspondance confirme la coherence globale du projet.

### 4.5 Limites et pistes d'amelioration

#### 4.5.1 Points forts

- Architecture modulaire separant scripts, librairie, API et UI.
- Qualite des donnees elevee (score 93.11/100).
- Tests automatisees complets (74/74).
- Routage client base sur dataset sans dependance API.
- Observabilite via Prometheus et logs structures.

#### 4.5.2 Axes d'amelioration

- Integrer des flux temps reel pour un suivi live.
- Remplacer les panneaux simules par des calculs reels.
- Ajouter des metriques ML avancees (MAE, RMSE).
- Industrialiser le stockage (base de donnees).
- Augmenter la couverture de tests (pytest-cov).

#### 4.5.3 Perspectives techniques et evolutions

- Ajouter une couche d'event streaming (Kafka, Redis Streams).
- Construire un modele hybride (LSTM + variables exogenes).
- Ameliorer la precision des itineraire par calibration du graphe.
- Introduire un module d'alertes proactives (SMS, email, push).

#### 4.5.4 Extensions fonctionnelles envisagees

- Module de recommandations horaires personnalisees.
- Integration de profils vehicules (bus, taxi, poids lourds).
- Historisation des itineraires pour analyses longitudinales.
- Tableau de bord decisionnel pour la planification urbaine.

### 4.6 Examen du code et bonnes pratiques

#### 4.6.1 Structure et lisibilite

La separation en scripts, librairie, API et UI facilite la navigation. Les noms de fonctions et de fichiers sont explicites. Les docstrings presentes dans les modules Python rendent le code auto-documente.

#### 4.6.2 Gestion des erreurs

La presence d'exceptions personnalisees et de handlers centralises limite les crashs et fournit des messages clairs. Cette approche est essentielle pour la robustesse en contexte urbain.

#### 4.6.3 Performance et optimisation

Le code utilise des optimisations simples (downcast Pandas, cache TTL) qui reduisent la consommation memoire et ameliorent la reactivite de l'API. L'utilisation d'un chargement paresseux du modele LSTM evite un demarrage trop lent.

#### 4.6.4 Maintenabilite

Le versioning des modeles, la structure des dossiers et la presence de tests automatises renforcent la maintenabilite. Le decoupage en modules facilite l'ajout de nouvelles fonctionnalites.

### 4.7 Synthese et recommandations operationnelles

Pour une mise en production, les recommandations prioritaires sont:
- disposer d'un stockage persistant (base de donnees);
- automatiser le recalcul quotidien de l'IF;
- integrer des flux temps reel progressifs;
- mettre en place un monitoring continu.

### 4.8 Limites rencontrees et lecons apprises

Les principales limites rencontrees concernent l'heterogeneite du dataset et la non-uniformite spatiale. L'absence de donnees temps reel impose un contexte d'analyse historique. Ces limites ont conduit a privilegier la robustesse et la transparence des indicateurs. La lecon principale est qu'une solution de trafic efficace doit combiner des indicateurs simples, des mecanismes de prediction et une interface claire pour les utilisateurs.

# Conclusion generale

Ce projet a permis de concevoir une solution complete d'analyse du trafic urbain a Dakar. La chaine de traitement (data engineering, IF, points noirs, LSTM, API, dashboards) a ete mise en oeuvre avec succes, tout en restant modulaire et extensible. Les resultats obtenus (IF moyen 0.54, 607 points noirs, qualite 93.11/100) confirment la pertinence de l'approche. Les interfaces utilisateur apportent une visualisation claire et une aide a la decision.

Sur le plan scientifique, le projet met en evidence l'interet d'un indicateur simple (IF) combine a une prediction LSTM. Sur le plan technique, l'architecture illustre une integration coherente entre scripts de traitement, API securisee et visualisation web. Sur le plan pratique, la solution propose un socle re-utilisable pour les acteurs de la mobilite.

Les limites principales sont liees a l'absence de donnees temps reel et a certaines fonctionnalites encore simulees. Le dataset statique peut limiter la generalisation des predictions et la precision des itineraire hors reseau. Ces limites sont clairement identifiees et ouvrent des axes d'amelioration.

Les perspectives futures incluent l'integration de flux live, l'amelioration des modeles, et une mise en production a l'echelle urbaine. Le projet constitue ainsi une base solide pour des travaux futurs, tout en consolidant des competences en data engineering, ML, API et front-end.

# BIBLIOGRAPHIE (APA)

- Cormen, T. H., Leiserson, C. E., Rivest, R. L., & Stein, C. (2009). Introduction to Algorithms (3rd ed.). MIT Press.
- Dijkstra, E. W. (1959). A note on two problems in connexion with graphs. Numerische Mathematik, 1(1), 269-271.
- FastAPI. (2024). FastAPI Documentation. https://fastapi.tiangolo.com (consulted 2026-02-04)
- Goodfellow, I., Bengio, Y., & Courville, A. (2016). Deep Learning. MIT Press.
- Hochreiter, S., & Schmidhuber, J. (1997). Long Short-Term Memory. Neural Computation, 9(8), 1735-1780.
- Keras. (2024). Keras Documentation. https://keras.io (consulted 2026-02-04)
- Leaflet. (2024). Leaflet Documentation. https://leafletjs.com (consulted 2026-02-04)
- Next.js. (2024). Next.js Documentation. https://nextjs.org/docs (consulted 2026-02-04)
- NumPy. (2024). NumPy Documentation. https://numpy.org/doc (consulted 2026-02-04)
- OpenStreetMap. (2024). OpenStreetMap Documentation. https://www.openstreetmap.org (consulted 2026-02-04)
- OSRM. (2024). Open Source Routing Machine. https://project-osrm.org (consulted 2026-02-04)
- Pandas. (2024). Pandas Documentation. https://pandas.pydata.org/docs (consulted 2026-02-04)
- Prometheus. (2024). Prometheus Documentation. https://prometheus.io/docs (consulted 2026-02-04)
- Pytest. (2024). Pytest Documentation. https://docs.pytest.org (consulted 2026-02-04)
- Recharts. (2024). Recharts Documentation. https://recharts.org (consulted 2026-02-04)
- TensorFlow. (2024). TensorFlow Documentation. https://www.tensorflow.org (consulted 2026-02-04)
- Tufte, E. (2001). The Visual Display of Quantitative Information (2nd ed.). Graphics Press.
- Waze. (2024). Waze Product Overview. https://www.waze.com (consulted 2026-02-04)

# ANNEXES

## Annexe A - Extraits de code cles

- scripts/01_data_cleaning.py (nettoyage et enrichissement)
- scripts/congestion_detection.py (IF, points noirs)
- lib/ml/congestion_predictor.py (LSTM)
- lib/route_calculator_dataset.py (graphe et Dijkstra)

## Annexe B - Captures d'ecran

- figures/fig3_admin_overview.svg: Dashboard admin - Vue d'ensemble
- figures/fig4_admin_heatmap.svg: Dashboard admin - Heatmap
- figures/fig5_client_itinerary.svg: Assistant client - Itineraire
- figures/fig6_tests_report.svg: Rapport pytest

## Annexe C - Donnees exportees pour le client

- public/data/voies.json
- public/data/graph.json
- public/data/peak_hours.json
- public/data/voie_stats_by_hour.json

## Annexe D - Commandes utiles

- python scripts/01_data_cleaning.py
- python scripts/congestion_detection.py
- python scripts/05_train_prediction_model.py
- python scripts/export_client_data.py
- pytest --junitxml=data/junit.xml
