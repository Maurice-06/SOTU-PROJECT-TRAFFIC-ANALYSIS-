"use client";

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Activity,
  AlertTriangle,
  BarChart3,
  Brain,
  FlaskConical,
  Layers,
  Sparkles,
  TrendingUp,
  X,
} from "lucide-react";
import dynamic from "next/dynamic";
import { DashboardNavbar } from "@/components/dashboard-navbar";
import { DashboardFilterProvider, useDashboardFilter } from "@/contexts/dashboard-filter-context";

// Lazy load OverviewStats pour améliorer les performances initiales
const OverviewStats = dynamic(() => import("@/components/overview-stats").then(mod => ({ default: mod.OverviewStats })), {
  loading: () => <div className="h-64 bg-[#1e293b] rounded-lg animate-pulse" />
});

// Lazy loading des composants lourds pour améliorer les performances
const HourlyChart = dynamic(() => import("@/components/hourly-chart").then(mod => ({ default: mod.HourlyChart })), {
  loading: () => <div className="h-64 bg-[#1e293b] rounded-lg animate-pulse" />
});

const TopCongestedRoads = dynamic(() => import("@/components/top-congested-roads").then(mod => ({ default: mod.TopCongestedRoads })), {
  loading: () => <div className="h-64 bg-[#1e293b] rounded-lg animate-pulse" />
});

const TrafficHeatmap = dynamic(() => import("@/components/traffic-heatmap").then(mod => ({ default: mod.TrafficHeatmap })), {
  loading: () => <div className="h-96 bg-[#1e293b] rounded-lg animate-pulse" />
});

const TrafficMap = dynamic(() => import("@/components/traffic-map").then(mod => ({ default: mod.TrafficMap })), {
  loading: () => <div className="h-64 bg-[#1e293b] rounded-lg animate-pulse" />
});

// Dynamically import the map component to avoid SSR issues with leaflet
const InteractiveTrafficMap = dynamic(
  () => import("@/components/interactive-traffic-map").then((mod) => ({ default: mod.InteractiveTrafficMap })),
  { 
    ssr: false,
    loading: () => (
      <div className="bg-[#1e293b] border border-gray-700 rounded-lg p-6">
        <div className="aspect-video bg-[#0f172a] rounded-lg flex items-center justify-center">
          <p className="text-gray-400">Chargement de la carte...</p>
        </div>
      </div>
    )
  }
);

const AlertsPanel = dynamic(() => import("@/components/alerts-panel").then(mod => ({ default: mod.AlertsPanel })), {
  loading: () => <div className="h-96 bg-[#1e293b] rounded-lg animate-pulse" />
});

const PredictionPanel = dynamic(() => import("@/components/prediction-panel").then(mod => ({ default: mod.PredictionPanel })), {
  loading: () => <div className="h-64 bg-[#1e293b] rounded-lg animate-pulse" />
});

const TravelTimeEstimator = dynamic(() => import("@/components/travel-time-estimator").then(mod => ({ default: mod.TravelTimeEstimator })), {
  loading: () => <div className="h-64 bg-[#1e293b] rounded-lg animate-pulse" />
});

const PollutionForecast = dynamic(() => import("@/components/pollution-forecast").then(mod => ({ default: mod.PollutionForecast })), {
  loading: () => <div className="h-96 bg-[#1e293b] rounded-lg animate-pulse" />
});

const DataExport = dynamic(() => import("@/components/data-export").then(mod => ({ default: mod.DataExport })), {
  loading: () => <div className="h-64 bg-[#1e293b] rounded-lg animate-pulse" />
});

const AdvancedFilters = dynamic(() => import("@/components/advanced-filters").then(mod => ({ default: mod.AdvancedFilters })), {
  loading: () => <div className="h-64 bg-[#1e293b] rounded-lg animate-pulse" />
});

const RouteOptimizer = dynamic(() => import("@/components/route-optimizer").then(mod => ({ default: mod.RouteOptimizer })), {
  loading: () => <div className="h-96 bg-[#1e293b] rounded-lg animate-pulse" />
});

const HistoryComparison = dynamic(() => import("@/components/history-comparison").then(mod => ({ default: mod.HistoryComparison })), {
  loading: () => <div className="h-96 bg-[#1e293b] rounded-lg animate-pulse" />
});

const PytestReportPanel = dynamic(() => import("@/components/pytest-report-panel").then(mod => ({ default: mod.PytestReportPanel })), {
  loading: () => <div className="h-64 bg-[#1e293b] rounded-lg animate-pulse" />
});

function TrafficDashboardContent() {
  const { filteredVoies, isFilterActive, clearFilter } = useDashboardFilter();

  return (
    <div className="full-width space-y-6 bg-[#0f172a] min-h-screen">
      {/* Navigation Bar */}
      <DashboardNavbar variant="dark" />

      {/* Header */}
      <div className="space-y-2 px-4">
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2 bg-cyan-500/20 px-4 py-2 rounded-lg border border-cyan-500/30">
            <span className="text-cyan-400 font-bold text-xl tracking-wider">SOTU</span>
          </div>
          <h1 className="text-4xl font-bold tracking-tight text-white">
            Système d&apos;Optimisation du Trafic Urbain
          </h1>
        </div>
        <p className="text-gray-400 text-pretty ml-1">
          Analyse du trafic routier à Dakar - Détection des zones
          de congestion, prédiction de pollution et recommandations
        </p>
      </div>

      {/* Banner filtre actif */}
      {isFilterActive && filteredVoies && (
        <div className="mx-4 flex items-center justify-between gap-4 rounded-lg border border-cyan-500/50 bg-cyan-500/10 px-4 py-2">
          <span className="text-sm text-cyan-300">
            Filtre actif : <strong>{filteredVoies.length}</strong> voie{filteredVoies.length > 1 ? "s" : ""} affichée{filteredVoies.length > 1 ? "s" : ""} dans Vue d&apos;ensemble, Heatmap et Top routes.
          </span>
          <Button
            variant="ghost"
            size="sm"
            onClick={clearFilter}
            className="text-cyan-400 hover:text-cyan-300 hover:bg-cyan-500/20 shrink-0"
          >
            <X className="h-4 w-4 mr-1" />
            Réinitialiser le filtre
          </Button>
        </div>
      )}

      {/* Overview Statistics */}
      <div className="px-4">
        <OverviewStats />
      </div>

      {/* Main Dashboard Tabs */}
      <Tabs defaultValue="overview" className="space-y-4 px-4">
        <TabsList className="grid w-full grid-cols-10 lg:grid-cols-11 lg:w-auto bg-[#1e293b] border border-gray-700">
          <TabsTrigger
            value="overview"
            className="gap-2 data-[state=active]:bg-cyan-500/20 data-[state=active]:text-cyan-400"
          >
            <BarChart3 className="h-4 w-4" />
            <span className="hidden sm:inline">Vue d'ensemble</span>
          </TabsTrigger>
          <TabsTrigger
            value="map"
            className="gap-2 data-[state=active]:bg-cyan-500/20 data-[state=active]:text-cyan-400"
          >
            <Layers className="h-4 w-4" />
            <span className="hidden sm:inline">Heatmap</span>
          </TabsTrigger>
          <TabsTrigger
            value="analysis"
            className="gap-2 data-[state=active]:bg-cyan-500/20 data-[state=active]:text-cyan-400"
          >
            <TrendingUp className="h-4 w-4" />
            <span className="hidden sm:inline">Analyse</span>
          </TabsTrigger>
          <TabsTrigger
            value="predictions"
            className="gap-2 data-[state=active]:bg-purple-500/20 data-[state=active]:text-purple-400"
          >
            <Brain className="h-4 w-4" />
            <span className="hidden sm:inline">Prédictions</span>
          </TabsTrigger>
          <TabsTrigger
            value="pollution"
            className="gap-2 data-[state=active]:bg-purple-500/20 data-[state=active]:text-purple-400"
          >
            <Sparkles className="h-4 w-4" />
            <span className="hidden sm:inline">Pollution</span>
          </TabsTrigger>
          <TabsTrigger
            value="alerts"
            className="gap-2 data-[state=active]:bg-red-500/20 data-[state=active]:text-red-400"
          >
            <AlertTriangle className="h-4 w-4" />
            <span className="hidden sm:inline">Alertes</span>
          </TabsTrigger>
          <TabsTrigger
            value="filters"
            className="gap-2 data-[state=active]:bg-cyan-500/20 data-[state=active]:text-cyan-400"
          >
            <Activity className="h-4 w-4" />
            <span className="hidden sm:inline">Filtres</span>
          </TabsTrigger>
          <TabsTrigger
            value="routes"
            className="gap-2 data-[state=active]:bg-emerald-500/20 data-[state=active]:text-emerald-400"
          >
            <Activity className="h-4 w-4" />
            <span className="hidden sm:inline">Itinéraires</span>
          </TabsTrigger>
          <TabsTrigger
            value="history"
            className="gap-2 data-[state=active]:bg-purple-500/20 data-[state=active]:text-purple-400"
          >
            <TrendingUp className="h-4 w-4" />
            <span className="hidden sm:inline">Historique</span>
          </TabsTrigger>
          <TabsTrigger
            value="tests"
            className="gap-2 data-[state=active]:bg-amber-500/20 data-[state=active]:text-amber-400"
          >
            <FlaskConical className="h-4 w-4" />
            <span className="hidden sm:inline">Tests</span>
          </TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="space-y-4">
          <HourlyChart />
          <InteractiveTrafficMap />
          <div className="grid gap-4 md:grid-cols-2">
            <TopCongestedRoads voieFilter={filteredVoies} />
            <TrafficMap voieFilter={filteredVoies} />
          </div>
        </TabsContent>

        <TabsContent value="map" className="space-y-4">
          <InteractiveTrafficMap />
          <div className="grid gap-4 md:grid-cols-3">
            <TrafficMap voieFilter={filteredVoies} />
            <Card className="md:col-span-1 bg-[#1e293b] border-gray-700">
              <CardHeader>
                <CardTitle className="text-white">Légende Night City</CardTitle>
                <CardDescription className="text-gray-400">
                  Code couleur de l'Indice de Fluidité
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-3">
                  <div className="flex items-center gap-3 p-3 rounded-lg bg-[#0f172a] border border-emerald-500/30">
                    <div className="w-4 h-4 rounded-full bg-emerald-500 shadow-[0_0_10px_rgba(16,185,129,0.5)]" />
                    <div>
                      <p className="font-medium text-white">Fluide</p>
                      <p className="text-xs text-gray-400">IF ≥ 0.7</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3 p-3 rounded-lg bg-[#0f172a] border border-amber-500/30">
                    <div className="w-4 h-4 rounded-full bg-amber-500 shadow-[0_0_10px_rgba(245,158,11,0.5)]" />
                    <div>
                      <p className="font-medium text-white">Dense</p>
                      <p className="text-xs text-gray-400">IF 0.4 - 0.7</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3 p-3 rounded-lg bg-[#0f172a] border border-orange-500/30">
                    <div className="w-4 h-4 rounded-full bg-orange-500 shadow-[0_0_10px_rgba(249,115,22,0.5)]" />
                    <div>
                      <p className="font-medium text-white">Congestionné</p>
                      <p className="text-xs text-gray-400">IF 0.2 - 0.4</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3 p-3 rounded-lg bg-[#0f172a] border border-red-500/30 animate-pulse">
                    <div className="w-4 h-4 rounded-full bg-red-500 shadow-[0_0_10px_rgba(239,68,68,0.5)]" />
                    <div>
                      <p className="font-medium text-white">Bloqué</p>
                      <p className="text-xs text-gray-400">IF {'<'} 0.2</p>
                    </div>
                  </div>
                </div>
                <div className="pt-4 border-t border-gray-700">
                  <h4 className="font-medium text-white mb-2">Marqueurs Spéciaux</h4>
                  <div className="space-y-2 text-sm">
                    <div className="flex items-center gap-2">
                      <div className="w-4 h-4 bg-red-500 rounded-full animate-pulse flex items-center justify-center">
                        <AlertTriangle className="h-3 w-3 text-white" />
                      </div>
                      <span className="text-gray-300">Vitesse {'<'} 30% limite</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <div className="w-4 h-4 bg-purple-500 rounded-full" />
                      <span className="text-gray-300">Heure de pointe</span>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="analysis" className="space-y-4">
          <div className="grid gap-4 md:grid-cols-2">
            <HourlyChart compact />
            <TopCongestedRoads compact voieFilter={filteredVoies} />
          </div>
          <TrafficHeatmap />
        </TabsContent>

        <TabsContent value="predictions" className="space-y-4">
          <div className="grid gap-4 md:grid-cols-2">
            <PredictionPanel voieId="voie_001" currentFluidityIndex={0.567} />
            <TravelTimeEstimator />
          </div>
          <div className="grid gap-4 md:grid-cols-2">
            <Card className="bg-[#1e293b] border-gray-700">
              <CardHeader>
                <CardTitle className="text-white">ML Prédictif</CardTitle>
                <CardDescription className="text-gray-400">
                  Modèle LSTM entraîné sur données historiques
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div className="bg-[#0f172a] p-4 rounded-lg text-center">
                      <p className="text-2xl font-bold text-purple-400">92%</p>
                      <p className="text-xs text-gray-400">Précision du modèle</p>
                    </div>
                    <div className="bg-[#0f172a] p-4 rounded-lg text-center">
                      <p className="text-2xl font-bold text-cyan-400">30min</p>
                      <p className="text-xs text-gray-400">Horizon de prédiction</p>
                    </div>
                  </div>
                  <div className="bg-[#0f172a] p-4 rounded-lg">
                    <h4 className="font-medium text-white mb-2">Features utilisées</h4>
                    <div className="flex flex-wrap gap-2">
                      <Badge variant="outline" className="border-purple-500 text-purple-400">
                        Vitesse Moyenne
                      </Badge>
                      <Badge variant="outline" className="border-cyan-500 text-cyan-400">
                        Taux Occupation
                      </Badge>
                      <Badge variant="outline" className="border-emerald-500 text-emerald-400">
                        Indice Fluidité
                      </Badge>
                      <Badge variant="outline" className="border-amber-500 text-amber-400">
                        Heure
                      </Badge>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
            <Card className="bg-[#1e293b] border-gray-700">
              <CardHeader>
                <CardTitle className="text-white">Top Axes à Risque</CardTitle>
                <CardDescription className="text-gray-400">
                  Prédiction de congestion pour les 30 prochaines minutes
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {[
                    { voie: "Avenue Malick Sy", risk: 0.85 },
                    { voie: "Rue de la SIPRES", risk: 0.78 },
                    { voie: "Route de la Pyrotechnie", risk: 0.72 },
                    { voie: "Avenue Cheikh Ahmed Tidiane Sy", risk: 0.65 },
                  ].map((item, index) => (
                    <div
                      key={index}
                      className="flex items-center justify-between p-3 bg-[#0f172a] rounded-lg"
                    >
                      <span className="text-white font-medium">{item.voie}</span>
                      <Badge
                        className={
                          item.risk >= 0.8
                            ? "bg-red-500"
                            : item.risk >= 0.6
                              ? "bg-orange-500"
                              : "bg-yellow-500"
                        }
                      >
                        {(item.risk * 100).toFixed(0)}% risque
                      </Badge>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="pollution" className="space-y-4">
          <PollutionForecast />
          <div className="grid gap-4 md:grid-cols-2">
            <Card className="bg-[#1e293b] border-gray-700">
              <CardHeader>
                <CardTitle className="text-white">Impact Environnemental</CardTitle>
                <CardDescription className="text-gray-400">
                  Estimation des émissions par zone
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="flex items-center justify-between p-3 bg-red-500/10 border border-red-500/30 rounded-lg">
                    <div className="flex items-center gap-3">
                      <div className="p-2 bg-red-500/20 rounded-lg">
                        <Activity className="h-4 w-4 text-red-400" />
                      </div>
                      <span className="text-white font-medium">Centre-Ville</span>
                    </div>
                    <Badge className="bg-red-500">Élevé</Badge>
                  </div>
                  <div className="flex items-center justify-between p-3 bg-orange-500/10 border border-orange-500/30 rounded-lg">
                    <div className="flex items-center gap-3">
                      <div className="p-2 bg-orange-500/20 rounded-lg">
                        <Activity className="h-4 w-4 text-orange-400" />
                      </div>
                      <span className="text-white font-medium">Périphérie Nord</span>
                    </div>
                    <Badge className="bg-orange-500">Modéré</Badge>
                  </div>
                  <div className="flex items-center justify-between p-3 bg-amber-500/10 border border-amber-500/30 rounded-lg">
                    <div className="flex items-center gap-3">
                      <div className="p-2 bg-amber-500/20 rounded-lg">
                        <Activity className="h-4 w-4 text-amber-400" />
                      </div>
                      <span className="text-white font-medium">Zones Industrielles</span>
                    </div>
                    <Badge className="bg-amber-500 text-black">Faible</Badge>
                  </div>
                </div>
              </CardContent>
            </Card>
            <Card className="bg-[#1e293b] border-gray-700">
              <CardHeader>
                <CardTitle className="text-white">Réductions CO2 Potentielles</CardTitle>
                <CardDescription className="text-gray-400">
                  Scénarios d'optimisation du trafic
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="bg-[#0f172a] p-4 rounded-lg">
                    <div className="flex justify-between items-center mb-2">
                      <span className="text-gray-400">Réduction vitesse (-10 km/h)</span>
                      <span className="text-emerald-400 font-bold">-15%</span>
                    </div>
                    <div className="w-full bg-gray-700 rounded-full h-2">
                      <div
                        className="bg-emerald-500 h-2 rounded-full"
                        style={{ width: "15%" }}
                      />
                    </div>
                  </div>
                  <div className="bg-[#0f172a] p-4 rounded-lg">
                    <div className="flex justify-between items-center mb-2">
                      <span className="text-gray-400">Voies de bus temporaires</span>
                      <span className="text-cyan-400 font-bold">-22%</span>
                    </div>
                    <div className="w-full bg-gray-700 rounded-full h-2">
                      <div
                        className="bg-cyan-500 h-2 rounded-full"
                        style={{ width: "22%" }}
                      />
                    </div>
                  </div>
                  <div className="bg-[#0f172a] p-4 rounded-lg">
                    <div className="flex justify-between items-center mb-2">
                      <span className="text-gray-400">Interdiction poids lourds</span>
                      <span className="text-purple-400 font-bold">-18%</span>
                    </div>
                    <div className="w-full bg-gray-700 rounded-full h-2">
                      <div
                        className="bg-purple-500 h-2 rounded-full"
                        style={{ width: "18%" }}
                      />
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="alerts" className="space-y-4">
          <AlertsPanel />
        </TabsContent>

        <TabsContent value="filters" className="space-y-4">
          <div className="grid gap-4 md:grid-cols-2">
            <AdvancedFilters />
            <DataExport />
          </div>
        </TabsContent>

        <TabsContent value="routes" className="space-y-4">
          <RouteOptimizer />
        </TabsContent>

        <TabsContent value="history" className="space-y-4">
          <HistoryComparison />
        </TabsContent>

        <TabsContent value="tests" className="space-y-4">
          <PytestReportPanel />
        </TabsContent>
      </Tabs>

      {/* Footer Info */}
      <Card className="bg-[#1e293b] border-gray-700 mx-4">
        <CardContent className="pt-6">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <p className="text-sm font-medium text-white">Phase du Projet</p>
              <div className="flex gap-2 flex-wrap">
                <Badge className="bg-emerald-500/20 border-emerald-500 text-emerald-400 border">
                  Data Engineering ✓
                </Badge>
                <Badge className="bg-emerald-500/20 border-emerald-500 text-emerald-400 border">
                  Algorithmique ✓
                </Badge>
                <Badge className="bg-purple-500/20 border-purple-500 text-purple-400 border">
                  Visualisation Avancée ✓
                </Badge>
                <Badge className="bg-emerald-500/20 border-emerald-500 text-emerald-400 border">
                  ML Prédictif ✓
                </Badge>
                <Badge className="bg-gray-700 border-gray-600 text-gray-300 border">
                  Qualité Logicielle
                </Badge>
              </div>
            </div>
            <div className="text-sm text-gray-400">
              <div className="flex items-center gap-2">
                <span>Données de 10,000 relevés GPS analysés</span>
                <span className="text-cyan-400">•</span>
                <span>Thème Night City</span>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

export function TrafficDashboard() {
  return (
    <DashboardFilterProvider>
      <TrafficDashboardContent />
    </DashboardFilterProvider>
  );
}

