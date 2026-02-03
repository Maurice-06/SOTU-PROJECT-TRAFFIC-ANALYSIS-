"""
Constantes centralisées pour le projet SOTU
Évite les magic numbers et améliore la maintenabilité
"""

# ============================================
# Seuils de classification du trafic (Indice de Fluidité)
# ============================================

# Seuils pour la classification de l'état du trafic
IF_FLUIDE = 0.7          # IF >= 0.7 : Trafic fluide
IF_DENSE = 0.4           # 0.4 <= IF < 0.7 : Trafic dense
IF_CONGESTIONNE = 0.2    # 0.2 <= IF < 0.4 : Trafic congestionné
# IF < 0.2 : Trafic bloqué

# ============================================
# Seuils de détection des points noirs
# ============================================

# Ces valeurs sont aussi dans Config mais définies ici pour référence
VITESSE_SEUIL_BLACKSPOT = 10.0        # km/h - Vitesse en dessous de laquelle c'est un point noir
OCCUPATION_SEUIL_BLACKSPOT = 0.6      # 60% - Taux d'occupation au-dessus duquel c'est un point noir
IF_SEUIL_BLACKSPOT = 0.2              # Indice de fluidité en dessous duquel c'est un point noir

# ============================================
# Seuils pour les alertes
# ============================================

# Seuil pour les alertes de vitesse critique
PCT_LIMITE_VITESSE_ALERTE = 30        # % - Vitesse < 30% de la limite = alerte
VITESSE_LIMITE_GRANDE_AVENUE = 60     # km/h - Vitesse limite minimale pour être considéré comme grande avenue

# ============================================
# Seuils pour la visualisation (occupation_rate)
# ============================================

OCCUPATION_FLUIDE = 0.3               # < 30% : Fluide (vert)
OCCUPATION_DENSE = 0.7                # 30-70% : Dense (orange)
# > 70% : Congestionné (rouge)

# ============================================
# Paramètres de calcul d'itinéraire
# ============================================

DISTANCE_MAX_CONNEXION_ROUTES = 2.0   # km - Distance maximale pour connecter deux routes dans le graphe
FACTEUR_PONDERATION_OCCUPATION = 2.0  # Facteur pour pondérer l'occupation dans le calcul de coût
FACTEUR_CORRECTION_VITESSE = 0.5      # Facteur de correction pour la vitesse effective

# ============================================
# Paramètres Machine Learning
# ============================================

SEQUENCE_LENGTH_DEFAULT = 60          # Minutes d'historique pour la prédiction LSTM
PREDICTION_HORIZON_DEFAULT = 30       # Minutes - Horizon de prédiction par défaut
BATCH_SIZE_DEFAULT = 32               # Taille du batch pour l'entraînement
EPOCHS_DEFAULT = 50                   # Nombre d'époques par défaut
VALIDATION_SPLIT_DEFAULT = 0.2        # 20% des données pour la validation

# ============================================
# Paramètres de qualité des données
# ============================================

VITESSE_MAX_REALISTE = 200            # km/h - Vitesse maximale réaliste en milieu urbain
VITESSE_MIN_VALIDE = 0                # km/h - Vitesse minimale valide
OCCUPATION_MIN = 0.0                  # Taux d'occupation minimum
OCCUPATION_MAX = 1.0                  # Taux d'occupation maximum
IF_MAX_ACCEPTABLE = 1.5               # IF maximum acceptable (tolérance pour erreurs de mesure)

# ============================================
# Paramètres de clustering spatial
# ============================================

DISTANCE_SEUIL_CLUSTER_KM = 0.05     # km (~50 mètres) - Distance seuil pour regrouper les points noirs

# ============================================
# Paramètres d'analyse temporelle
# ============================================

HEURE_POINTE_MATIN_DEBUT = 7         # Heure de début des heures de pointe du matin
HEURE_POINTE_MATIN_FIN = 9           # Heure de fin des heures de pointe du matin
HEURE_POINTE_SOIR_DEBUT = 17         # Heure de début des heures de pointe du soir
HEURE_POINTE_SOIR_FIN = 19           # Heure de fin des heures de pointe du soir

# ============================================
# États de trafic (strings)
# ============================================

ETAT_FLUIDE = "Fluide"
ETAT_DENSE = "Dense"
ETAT_CONGESTIONNE = "Congestionné"
ETAT_BLOQUE = "Bloqué"
ETAT_INCONNU = "Inconnu"

# ============================================
# Types d'alertes
# ============================================

TYPE_ALERTE_CRITIQUE = "critical"
TYPE_ALERTE_WARNING = "warning"
TYPE_ALERTE_INFO = "info"

# ============================================
# Codes couleur pour la visualisation
# ============================================

COULEUR_FLUIDE = "green"
COULEUR_DENSE = "orange"
COULEUR_CONGESTIONNE = "red"
COULEUR_BLOQUE = "red"

# ============================================
# Paramètres de performance
# ============================================

TOP_N_ROUTES_DEFAULT = 10            # Nombre par défaut de routes à afficher dans le top
MAX_ROUTES_ALTERNATIVES = 3          # Nombre maximum d'itinéraires alternatifs à proposer
