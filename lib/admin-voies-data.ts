/**
 * Données partagées des voies pour le dashboard admin (filtres, itinéraires, export).
 * À terme, remplacer par un appel API.
 */
export interface TrafficDataPointAdmin {
  voie: string
  lat: number
  lon: number
  ifMoyen: number
  vitesseMoyenne: number
  vitesseLimit: number
  tauxOccupation: number
  hour?: number
}

export const VOIES_ADMIN_DATA: TrafficDataPointAdmin[] = [
  { voie: "Avenue Malick Sy", lat: 14.6838, lon: -17.4492, ifMoyen: 0.185, vitesseMoyenne: 24.5, vitesseLimit: 60, tauxOccupation: 0.85, hour: 8 },
  { voie: "Corniche des Almadies", lat: 14.7525, lon: -17.5157, ifMoyen: 0.542, vitesseMoyenne: 52.3, vitesseLimit: 80, tauxOccupation: 0.45, hour: 10 },
  { voie: "VDN 2", lat: 14.7656, lon: -17.4241, ifMoyen: 0.678, vitesseMoyenne: 58.2, vitesseLimit: 70, tauxOccupation: 0.32, hour: 14 },
  { voie: "Route de Ngor", lat: 14.7479, lon: -17.5046, ifMoyen: 0.456, vitesseMoyenne: 48.7, vitesseLimit: 50, tauxOccupation: 0.54, hour: 18 },
  { voie: "Boulevard de l'Emergence", lat: 14.7458, lon: -17.4201, ifMoyen: 0.623, vitesseMoyenne: 54.1, vitesseLimit: 60, tauxOccupation: 0.38, hour: 12 },
  { voie: "Rue de la SIPRES", lat: 14.7296, lon: -17.4593, ifMoyen: 0.201, vitesseMoyenne: 26.3, vitesseLimit: 40, tauxOccupation: 0.8, hour: 8 },
  { voie: "Route de Fass Mbao", lat: 14.758, lon: -17.3197, ifMoyen: 0.587, vitesseMoyenne: 61.2, vitesseLimit: 55, tauxOccupation: 0.41, hour: 16 },
  { voie: "Avenue de la Renaissance", lat: 14.7422, lon: -17.4748, ifMoyen: 0.389, vitesseMoyenne: 42.8, vitesseLimit: 65, tauxOccupation: 0.61, hour: 9 },
  { voie: "Avenue Birago Diop", lat: 14.71, lon: -17.46, ifMoyen: 0.248, vitesseMoyenne: 30.2, vitesseLimit: 50, tauxOccupation: 0.49, hour: 8 },
  { voie: "Route de la Pyrotechnie", lat: 14.7156, lon: -17.4752, ifMoyen: 0.235, vitesseMoyenne: 28.8, vitesseLimit: 50, tauxOccupation: 0.52, hour: 17 },
]

export const VOIES_NAMES = VOIES_ADMIN_DATA.map((p) => p.voie)
