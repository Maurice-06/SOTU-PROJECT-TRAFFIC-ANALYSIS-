# Dashboard Client SOTU — Spécification « Tracer un Itinéraire »

> **Référence unique** pour la section itinéraire du **dashboard client**. Aucune modification du dashboard admin. Données **uniquement** issues du dataset du projet ; **pas d’API**, **pas de données en temps réel**.

**Principes :**
- **Pas d’API** : le client ne appelle pas de backend (pas de FastAPI, pas de service externe). Toutes les données viennent de fichiers statiques dérivés du dataset.
- **Pas de temps réel** : tout est basé sur le dataset déjà présent (`data/trafic_cleaned.csv` ou fichiers dérivés). Aucun flux live, aucun polling.
- **Dataset** : `data/trafic_cleaned.csv` (voies, `occupation_rate`, `vitesse_avg`, `vitesse_limit`, `lat`, `lon`, `capteur_id`, `horodatage`). Indice de Fluidité : `IF = (V_avg / V_limit) × (1 - O_rate)`.
- **Frontend** : Next.js, TypeScript, Tailwind, shadcn/ui, Leaflet / react-leaflet, Recharts.

**Données côté client :**  
Fichiers JSON statiques (ex. dans `public/data/` ou importés au build), générés **une fois** à partir du dataset par un script (ex. Node ou Python) : liste des voies avec stats, graphe des connexions, heures de pointe par voie, etc. Le calcul d’itinéraires se fait **côté client** à partir de ces JSON (graphe + Dijkstra en TS) ou à partir de routes pré-calculées exportées en JSON.

---

## 1. Sélection du parcours

- **Liste des voies** : chargée depuis un fichier statique (ex. `public/data/voies.json`) contenant les voies du dataset avec `voie_id`, `lat`, `lon`, `avg_occupation_rate`, `avg_speed`, etc.
- **Option 1 — Sélection manuelle** : listes déroulantes Départ / Arrivée alimentées par `voies.json`.
- **Option 2 — Recherche par nom de voie** : champ de recherche avec autocomplétion sur `voie_id` (données du même fichier). Une fois Départ et Arrivée choisis, le calcul d’itinéraire se lance côté client (voir données ci‑dessus).
- **Option 3 — Sélection par zone / coordonnées** : clic sur la carte ou saisie de coordonnées ; la voie la plus proche est trouvée côté client à partir des positions dans le dataset (rayon raisonnable).
- **Champ de recherche** : autocomplétion uniquement sur les données chargées (pas d’appel réseau).

---

## 2. Options de trajet

- **Critères d’optimisation (boutons radio)** — tri/filtrage **côté client** sur les itinéraires calculés :
  - **Trajet le plus rapide** : tri par temps estimé (vitesse moyenne des segments du dataset).
  - **Trajet le plus fluide** : tri par IF moyen (calculé à partir de `occupation_rate`, `vitesse_avg`, `vitesse_limit` du dataset).
  - **Trajet le moins « polluant »** : proxy = faible `occupation_rate` moyen (tri par occupation croissante).
  - **Trajet le plus court** : tri par distance.
- **Préférences (toggles)** :
  - Éviter les axes congestionnés : filtrer ou pénaliser les itinéraires avec un segment à `occupation_rate` > seuil ou IF < 0.4 (données dataset).
  - Éviter les zones à « pollution » élevée : même logique (proxy = `occupation_rate`).
  - Inclure les routes secondaires : option d’affichage / filtre pour usage futur si le dataset est enrichi.

---

## 3. Visualisation de l’itinéraire

- **Carte** : Leaflet / react-leaflet, centrée sur Dakar, fond OpenStreetMap (pas d’API carto externe pour les données).
- **Trajet** : polyline(s) dessinées à partir des coordonnées des segments (données dataset). **Code couleur par segment** selon l’IF (ou `occupation_rate` si IF non disponible) :
  - Vert : fluide (IF ≥ 0.7 ou occupation < 0.3).
  - Jaune / Orange : moyen (IF 0.4–0.7 ou occupation 0.3–0.7).
  - Rouge : congestionné (IF < 0.4 ou occupation > 0.7).
- **Points d’intérêt** (données dataset uniquement) :
  - Marqueurs pour les capteurs (positions connues dans le dataset).
  - Icônes d’alerte sur les zones critiques (segments à fort `occupation_rate` ou heures de pointe).
  - Repères des heures de pointe : issus d’un fichier statique pré-calculé (ex. `peak_hours.json`) à partir du dataset.

---

## 4. Panorama du trajet

- **Résumé** (par itinéraire, calculé côté client à partir des segments) :
  - Distance totale (km), temps estimé (minutes), IF moyen, niveau « pollution » (Faible / Moyen / Élevé selon `occupation_rate`).
- **Détail segment par segment** : tableau basé sur les segments (voie, longueur, vitesse moyenne, IF, temps sur le segment, état du trafic). Toutes les valeurs viennent du dataset (stats agrégées dans les JSON statiques).

---

## 5. Prédictions / recommandations (basées sur le dataset uniquement)

- **Pas de prédiction temps réel** : pas d’appel à un modèle LSTM ni à un service. On utilise uniquement des **recommandations horaires** dérivées du dataset.
- **Heure de départ** : sélecteur d’heure (0–23) ; les stats par heure sont lues depuis des données pré-calculées (ex. stats par voie et par heure dans les JSON).
- **Recommandations horaires** : à partir des heures de pointe pré-calculées (fichier type `peak_hours.json`), afficher des messages du type : « Meilleur départ : 10h–11h (IF moyen : 0.82) », « À éviter : 8h–9h (congestion dans le dataset) ».
- **Graphique de variation** : Recharts, axe X = segments ou heures, axe Y = IF (ou occupation) ; données = agrégats par heure déjà présents dans le dataset (exportés en JSON).

---

## 6. Comparaisons alternatives

- **Bouton « Voir alternatives »** : le calcul client produit jusqu’à 2–3 itinéraires ; les afficher côte à côte ou au choix.
- **Tableau comparatif** : distance, temps, fluidité (IF moyen), « pollution » (proxy occupation), à partir des mêmes données statiques.
- **Carte** : basculer entre les alternatives (un trajet à la fois ou plusieurs avec couleurs différentes).

---

## 7. Fonctionnalités interactives

- **Survol d’un segment** : infobulle avec détails du segment (voie, longueur, vitesse, IF, état) ; mise en évidence sur la carte. Données = JSON chargés.
- **Clic sur un segment** : fenêtre détaillée avec « historique » = évolution par heure **dans le dataset** (données pré-calculées par voie/heure), heures de pointe, état (fluide / dense / congestionné). Aucun appel API.
- **Partage et sauvegarde** :
  - Partager : lien (query params) ou QR code vers le même parcours (Départ/Arrivée/critères).
  - Favoris : localStorage (ex. hooks `use-favorites.ts`).
  - Impression : résumé + liste des voies.

---

## 8. Alertes (basées sur le dataset)

- **Pas d’alertes temps réel** : pas de flux ni de mise à jour live.
- **Bannière d’alerte** : affichée si, **d’après les données du dataset**, l’itinéraire contient des segments très congestionnés (`occupation_rate` élevé ou IF bas) ou traverse des heures de pointe pour les voies concernées (données pré-calculées).
- **Réajustement** : bouton « Recalculer » qui relance le calcul d’itinéraire côté client avec les mêmes ou d’autres critères (toujours à partir des données statiques).

---

## 9. Personnalisation client

- **Profil (optionnel)** : type de véhicule, préférences sauvegardées (critère par défaut, toggles), historique des itinéraires (localStorage).
- **Paramètres d’affichage** : unité de distance (km / miles), thème carte (clair / sombre), niveau de détail.

---

## 10. Intégration externe

- **Bouton « Ouvrir dans… »** : ouvrir Google Maps, Waze ou l’app GPS avec les coordonnées (pas d’API : simple lien avec lat/lon ou adresse saisie).
- **Export** : téléchargement des coordonnées du trajet et/ou instructions étape par étape (générées côté client à partir des voies et segments).

---

## 11. Vue mobile

- Interface responsive (Tailwind).
- Carte plein écran optionnelle.
- Instructions vocales / notifications push : option future (hors périmètre dataset).

---

## 12. Design et stack

- **Carte** : OpenStreetMap (Leaflet), pas d’API de données externes.
- **Couleurs du trajet** : selon IF ou `occupation_rate` (données dataset).
- **Icônes** : alertes, départ/arrivée, capteurs, état du trafic (shadcn ou lib du projet).
- **Chargement** : squelette ou spinner pendant le calcul d’itinéraire côté client ou le chargement des JSON (pas d’attente réseau API).

---

## 13. Flux utilisateur

1. Chargement des données statiques (voies, graphe, heures de pointe, etc.) au montage de la page.
2. Sélection Départ → Arrivée (voies ou carte).
3. Choix du critère d’optimisation et des préférences.
4. **Calcul d’itinéraire côté client** (graphe + Dijkstra sur les JSON) ou sélection parmi des routes pré-calculées.
5. Affichage des 1 à 3 itinéraires sur la carte + panorama + détail segments.
6. Exploration (survol, clic segment), alternatives, recommandations horaires (données dataset).
7. Partage / favoris / impression ou « Ouvrir dans… » (lien externe).

---

## Données statiques à prévoir (sans API)

| Donnée | Source | Usage |
|--------|--------|--------|
| Liste des voies + stats | Export depuis `trafic_cleaned.csv` → ex. `voies.json` | Sélection, autocomplétion, calcul d’itinéraire |
| Graphe des connexions | Export du graphe (voies à < 2 km) → ex. `graph.json` | Calcul d’itinéraire côté client (Dijkstra) |
| Heures de pointe par voie | Agrégat par voie/heure depuis le dataset → ex. `peak_hours.json` | Recommandations horaires, alertes |
| Stats par voie et par heure (optionnel) | Agrégat dataset | Graphique « variation », détail au clic segment |

Un script (Node ou Python) peut générer ces JSON à partir de `data/trafic_cleaned.csv` (et de la logique actuelle dans `lib/route_calculator_dataset.py`) ; le dashboard client ne fait qu’importer ou charger ces fichiers (fetch depuis `/data/…` ou import au build).
