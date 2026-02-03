"use client"

import { createContext, useContext, useState, useCallback, ReactNode } from "react"

export interface TrafficDataPointForFilter {
  voie: string
  lat: number
  lon: number
  ifMoyen: number
  vitesseMoyenne: number
  vitesseLimit: number
  tauxOccupation: number
  hour?: number
}

interface DashboardFilterContextValue {
  /** Voies actuellement filtrées (null = pas de filtre, tout afficher) */
  filteredVoies: string[] | null
  /** Données filtrées pour l'export (null = export des données par défaut) */
  filteredPointsForExport: TrafficDataPointForFilter[] | null
  /** Appliquer un filtre au dashboard et à l'export */
  applyFilter: (voies: string[], points: TrafficDataPointForFilter[]) => void
  /** Réinitialiser le filtre */
  clearFilter: () => void
  /** Indique si un filtre est actif */
  isFilterActive: boolean
}

const DashboardFilterContext = createContext<DashboardFilterContextValue | null>(null)

export function DashboardFilterProvider({ children }: { children: ReactNode }) {
  const [filteredVoies, setFilteredVoies] = useState<string[] | null>(null)
  const [filteredPointsForExport, setFilteredPointsForExport] = useState<TrafficDataPointForFilter[] | null>(null)

  const applyFilter = useCallback((voies: string[], points: TrafficDataPointForFilter[]) => {
    setFilteredVoies(voies)
    setFilteredPointsForExport(points)
  }, [])

  const clearFilter = useCallback(() => {
    setFilteredVoies(null)
    setFilteredPointsForExport(null)
  }, [])

  return (
    <DashboardFilterContext.Provider
      value={{
        filteredVoies,
        filteredPointsForExport,
        applyFilter,
        clearFilter,
        isFilterActive: filteredVoies !== null && filteredVoies.length > 0,
      }}
    >
      {children}
    </DashboardFilterContext.Provider>
  )
}

export function useDashboardFilter() {
  const ctx = useContext(DashboardFilterContext)
  if (!ctx) {
    return {
      filteredVoies: null,
      filteredPointsForExport: null,
      applyFilter: () => {},
      clearFilter: () => {},
      isFilterActive: false,
    }
  }
  return ctx
}
