"use client"

import { useState, useMemo } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Search, Filter, X, MapPin, Clock, TrendingUp, CheckCircle2 } from "lucide-react"
import { useDashboardFilter } from "@/contexts/dashboard-filter-context"
import { VOIES_ADMIN_DATA } from "@/lib/admin-voies-data"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"

interface FilterState {
  search: string
  zone: string
  ifMin: string
  ifMax: string
  hour: string
  status: string
}

export function AdvancedFilters() {
  const { applyFilter, isFilterActive } = useDashboardFilter()
  const [filters, setFilters] = useState<FilterState>({
    search: "",
    zone: "all",
    ifMin: "0",
    ifMax: "1",
    hour: "all",
    status: "all",
  })

  const filteredData = useMemo(() => {
    let filtered = [...VOIES_ADMIN_DATA]

    if (filters.search) {
      filtered = filtered.filter((point) =>
        point.voie.toLowerCase().includes(filters.search.toLowerCase())
      )
    }

    if (filters.zone !== "all") {
      if (filters.zone === "nord") {
        filtered = filtered.filter((p) => p.lat > 14.75)
      } else if (filters.zone === "sud") {
        filtered = filtered.filter((p) => p.lat <= 14.75)
      } else if (filters.zone === "centre") {
        filtered = filtered.filter((p) => p.lat > 14.72 && p.lat <= 14.75)
      }
    }

    const ifMin = parseFloat(filters.ifMin)
    const ifMax = parseFloat(filters.ifMax)
    filtered = filtered.filter((p) => p.ifMoyen >= ifMin && p.ifMoyen <= ifMax)

    if (filters.hour !== "all") {
      const hour = parseInt(filters.hour)
      filtered = filtered.filter((p) => p.hour === hour)
    }

    if (filters.status !== "all") {
      if (filters.status === "fluide") {
        filtered = filtered.filter((p) => p.ifMoyen >= 0.7)
      } else if (filters.status === "dense") {
        filtered = filtered.filter((p) => p.ifMoyen >= 0.4 && p.ifMoyen < 0.7)
      } else if (filters.status === "congestionne") {
        filtered = filtered.filter((p) => p.ifMoyen >= 0.2 && p.ifMoyen < 0.4)
      } else if (filters.status === "bloque") {
        filtered = filtered.filter((p) => p.ifMoyen < 0.2)
      }
    }

    return filtered
  }, [filters])

  const applyToDashboard = () => {
    applyFilter(
      filteredData.map((p) => p.voie),
      filteredData.map((p) => ({
        voie: p.voie,
        lat: p.lat,
        lon: p.lon,
        ifMoyen: p.ifMoyen,
        vitesseMoyenne: p.vitesseMoyenne,
        vitesseLimit: p.vitesseLimit,
        tauxOccupation: p.tauxOccupation,
        hour: p.hour,
      }))
    )
  }

  const clearFilters = () => {
    setFilters({
      search: "",
      zone: "all",
      ifMin: "0",
      ifMax: "1",
      hour: "all",
      status: "all",
    })
  }

  const activeFiltersCount = Object.values(filters).filter(
    (v) => v !== "all" && v !== "0" && v !== "1" && v !== ""
  ).length

  const getStatusLabel = (ifMoyen: number) => {
    if (ifMoyen >= 0.7) return "Fluide"
    if (ifMoyen >= 0.4) return "Dense"
    if (ifMoyen >= 0.2) return "Congestionné"
    return "Bloqué"
  }

  return (
    <Card className="bg-[#1e293b] border-gray-700">
      <CardHeader>
        <CardTitle className="text-white flex items-center gap-2">
          <Filter className="h-5 w-5 text-cyan-400" />
          Filtres Avancés
          {activeFiltersCount > 0 && (
            <Badge className="ml-2 bg-cyan-500">{activeFiltersCount}</Badge>
          )}
        </CardTitle>
        <CardDescription className="text-gray-400">
          Filtrez les voies puis appliquez au dashboard pour ne voir que ces axes partout (Vue d&apos;ensemble, Heatmap, Top routes, Export).
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
          <Input
            placeholder="Rechercher une route..."
            value={filters.search}
            onChange={(e) => setFilters({ ...filters, search: e.target.value })}
            className="pl-10 bg-[#0f172a] border-gray-700 text-white"
          />
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="text-sm text-gray-400 mb-2 flex items-center gap-1">
              <MapPin className="h-3 w-3" />
              Zone
            </label>
            <Select value={filters.zone} onValueChange={(value) => setFilters({ ...filters, zone: value })}>
              <SelectTrigger className="bg-[#0f172a] border-gray-700 text-white">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Toutes les zones</SelectItem>
                <SelectItem value="nord">Nord</SelectItem>
                <SelectItem value="centre">Centre</SelectItem>
                <SelectItem value="sud">Sud</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div>
            <label className="text-sm text-gray-400 mb-2 flex items-center gap-1">
              <TrendingUp className="h-3 w-3" />
              Statut
            </label>
            <Select value={filters.status} onValueChange={(value) => setFilters({ ...filters, status: value })}>
              <SelectTrigger className="bg-[#0f172a] border-gray-700 text-white">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Tous les statuts</SelectItem>
                <SelectItem value="fluide">Fluide (IF ≥ 0.7)</SelectItem>
                <SelectItem value="dense">Dense (0.4 ≤ IF &lt; 0.7)</SelectItem>
                <SelectItem value="congestionne">Congestionné (0.2 ≤ IF &lt; 0.4)</SelectItem>
                <SelectItem value="bloque">Bloqué (IF &lt; 0.2)</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div>
            <label className="text-sm text-gray-400 mb-2 flex items-center gap-1">
              <Clock className="h-3 w-3" />
              Heure
            </label>
            <Select value={filters.hour} onValueChange={(value) => setFilters({ ...filters, hour: value })}>
              <SelectTrigger className="bg-[#0f172a] border-gray-700 text-white">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Toutes les heures</SelectItem>
                {Array.from({ length: 24 }, (_, i) => (
                  <SelectItem key={i} value={i.toString()}>
                    {i.toString().padStart(2, "0")}:00
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div>
            <label className="text-sm text-gray-400 mb-2">IF Min</label>
            <Input
              type="number"
              min="0"
              max="1"
              step="0.1"
              value={filters.ifMin}
              onChange={(e) => setFilters({ ...filters, ifMin: e.target.value })}
              className="bg-[#0f172a] border-gray-700 text-white"
            />
          </div>
        </div>

        <div>
          <label className="text-sm text-gray-400 mb-2">IF Max</label>
          <Input
            type="number"
            min="0"
            max="1"
            step="0.1"
            value={filters.ifMax}
            onChange={(e) => setFilters({ ...filters, ifMax: e.target.value })}
            className="bg-[#0f172a] border-gray-700 text-white"
          />
        </div>

        {/* Tableau des résultats filtrés */}
        <div className="rounded-lg border border-gray-700 bg-[#0f172a] overflow-hidden">
          <div className="px-3 py-2 border-b border-gray-700 flex items-center justify-between">
            <span className="text-sm font-medium text-white">
              {filteredData.length} voie{filteredData.length > 1 ? "s" : ""} correspondante{filteredData.length > 1 ? "s" : ""}
            </span>
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={clearFilters}
                className="border-gray-600 text-gray-300 hover:bg-gray-800 h-8"
              >
                <X className="h-3 w-3 mr-1" />
                Réinit. filtres
              </Button>
              <Button
                size="sm"
                onClick={applyToDashboard}
                disabled={filteredData.length === 0}
                className="bg-cyan-500 hover:bg-cyan-600 text-white h-8"
              >
                <CheckCircle2 className="h-3 w-3 mr-1" />
                Appliquer au dashboard
              </Button>
            </div>
          </div>
          <div className="max-h-[280px] overflow-auto">
            <Table>
              <TableHeader>
                <TableRow className="border-gray-700 hover:bg-transparent">
                  <TableHead className="text-gray-400">Voie</TableHead>
                  <TableHead className="text-gray-400">IF</TableHead>
                  <TableHead className="text-gray-400">Vitesse</TableHead>
                  <TableHead className="text-gray-400">Occupation</TableHead>
                  <TableHead className="text-gray-400">Statut</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredData.map((point) => (
                  <TableRow key={point.voie} className="border-gray-700">
                    <TableCell className="font-medium text-white text-sm truncate max-w-[180px]" title={point.voie}>
                      {point.voie}
                    </TableCell>
                    <TableCell className="text-cyan-400 text-sm">{point.ifMoyen.toFixed(2)}</TableCell>
                    <TableCell className="text-gray-300 text-sm">{point.vitesseMoyenne.toFixed(0)} km/h</TableCell>
                    <TableCell className="text-gray-300 text-sm">{(point.tauxOccupation * 100).toFixed(0)}%</TableCell>
                    <TableCell>
                      <Badge
                        variant="outline"
                        className={
                          point.ifMoyen >= 0.7
                            ? "border-emerald-500 text-emerald-400"
                            : point.ifMoyen >= 0.4
                              ? "border-amber-500 text-amber-400"
                              : point.ifMoyen >= 0.2
                                ? "border-orange-500 text-orange-400"
                                : "border-red-500 text-red-400"
                        }
                      >
                        {getStatusLabel(point.ifMoyen)}
                      </Badge>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </div>

        {isFilterActive && (
          <p className="text-xs text-cyan-400">
            Un filtre est actif sur le dashboard. Les onglets Vue d&apos;ensemble, Heatmap et Top routes n&apos;affichent que les voies ci-dessus. L&apos;export utilise aussi ces données.
          </p>
        )}
      </CardContent>
    </Card>
  )
}
