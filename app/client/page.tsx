"use client";

import { useState, useMemo } from "react";
import Link from "next/link";
import { ArrowLeft, MapPin, List } from "lucide-react";
import { useClientData } from "@/lib/hooks/use-client-data";
import { findRoutes, getVoieByPosition } from "@/lib/client/route-calculator";
import { fetchOsrmRoute } from "@/lib/client/osrm";
import { getOsrmPathSegmentsWithTraffic, getOsrmTrafficSummary } from "@/lib/client/osrm-traffic";
import type { Voie } from "@/lib/client/types";
import type { OptimizeCriteria } from "@/lib/client/types";
import { TripSearch } from "@/components/client/trip-search";
import { ItineraryMap } from "@/components/client/itinerary-map";
import { MapPickPoints } from "@/components/client/map-pick-points";
import { RoutePanorama } from "@/components/client/route-panorama";
import { RouteAlternatives } from "@/components/client/route-alternatives";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Skeleton } from "@/components/ui/skeleton";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

function sortRoutes(
  routes: ReturnType<typeof findRoutes>,
  criteria: OptimizeCriteria
): ReturnType<typeof findRoutes> {
  const copy = [...routes];
  switch (criteria) {
    case "fastest":
      copy.sort((a, b) => a.duration_minutes - b.duration_minutes);
      break;
    case "shortest":
      copy.sort((a, b) => a.distance_km - b.distance_km);
      break;
    case "fluent":
      copy.sort(
        (a, b) =>
          (b.segments.reduce((s, x) => s + (x.fluidity_index ?? 0), 0) / b.segments.length) -
          (a.segments.reduce((s, x) => s + (x.fluidity_index ?? 0), 0) / a.segments.length)
      );
      break;
    case "least_pollution":
      copy.sort((a, b) => a.avg_occupation_rate - b.avg_occupation_rate);
      break;
    default:
      break;
  }
  return copy;
}

type SearchMode = "voies" | "carte";

export default function ClientPage() {
  const { data, loading, error } = useClientData();
  const [searchMode, setSearchMode] = useState<SearchMode>("voies");
  const [fromVoie, setFromVoie] = useState<Voie | null>(null);
  const [toVoie, setToVoie] = useState<Voie | null>(null);
  const [routes, setRoutes] = useState<ReturnType<typeof findRoutes>>([]);
  const [osrmRoute, setOsrmRoute] = useState<{
    path: [number, number][];
    distance_km: number;
    duration_minutes: number;
  } | null>(null);
  const [searching, setSearching] = useState(false);
  const [selectedRouteIndex, setSelectedRouteIndex] = useState(0);
  const [hour, setHour] = useState<number | null>(null);
  const [optimizeCriteria, setOptimizeCriteria] = useState<OptimizeCriteria>("fastest");

  const handleSearch = () => {
    if (!data || !fromVoie || !toVoie) return;
    setSearching(true);
    setOsrmRoute(null);
    setTimeout(() => {
      const raw = findRoutes(fromVoie.voie_id, toVoie.voie_id, {
        voies: data.voies,
        graph: data.graph,
        statsByHour: data.statsByHour,
        hour,
        maxRoutes: 3,
      });
      const sorted = sortRoutes(raw, optimizeCriteria);
      setRoutes(sorted);
      setSelectedRouteIndex(0);
      setSearching(false);
    }, 100);
  };

  const handleMapPointsSelected = async (
    from: { lat: number; lon: number },
    to: { lat: number; lon: number }
  ) => {
    if (!data) return;
    setSearching(true);
    setRoutes([]);
    setOsrmRoute(null);

    const osrm = await fetchOsrmRoute(from, to);
    if (osrm) {
      setOsrmRoute(osrm);
      setSelectedRouteIndex(0);
      setSearching(false);
      return;
    }

    const nearFrom = getVoieByPosition(from.lat, from.lon, data.voies, 2);
    const nearTo = getVoieByPosition(to.lat, to.lon, data.voies, 2);
    if (nearFrom && nearTo) {
      const raw = findRoutes(nearFrom.voie_id, nearTo.voie_id, {
        voies: data.voies,
        graph: data.graph,
        statsByHour: data.statsByHour,
        hour,
        maxRoutes: 3,
      });
      const sorted = sortRoutes(raw, optimizeCriteria);
      setRoutes(sorted);
      setSelectedRouteIndex(0);
    }
    setSearching(false);
  };

  const selectedRoute = routes[selectedRouteIndex] ?? null;
  const hasResults = routes.length > 0 || osrmRoute !== null;

  const osrmSegmentsAndSummary = useMemo(() => {
    if (!osrmRoute || !data) return null;
    const segments = getOsrmPathSegmentsWithTraffic(
      osrmRoute.path,
      data.voies,
      data.statsByHour,
      hour
    );
    const summary = getOsrmTrafficSummary(segments);
    return { segments, summary };
  }, [osrmRoute, data, hour]);

  if (loading) {
    return (
      <main className="min-h-screen bg-background">
        <div className="container mx-auto max-w-6xl space-y-6 p-4 py-8">
          <Skeleton className="h-10 w-48" />
          <Skeleton className="h-64 w-full rounded-lg" />
          <Skeleton className="h-48 w-full rounded-lg" />
        </div>
      </main>
    );
  }

  if (error || !data) {
    return (
      <main className="min-h-screen bg-background">
        <div className="container mx-auto max-w-6xl p-4 py-8">
          <Alert variant="destructive">
            <AlertDescription>
              {error ?? "Données non disponibles."} Exécutez{" "}
              <code className="rounded bg-muted px-1">python3 scripts/export_client_data.py</code>{" "}
              pour générer les fichiers dans <code className="rounded bg-muted px-1">public/data/</code>.
            </AlertDescription>
          </Alert>
          <Button asChild variant="outline" className="mt-4">
            <Link href="/">
              <ArrowLeft className="mr-2 h-4 w-4" />
              Retour
            </Link>
          </Button>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-background">
      <div className="border-b bg-card">
        <div className="container mx-auto flex max-w-6xl items-center gap-4 p-4">
          <Button asChild variant="ghost" size="icon">
            <Link href="/">
              <ArrowLeft className="h-4 w-4" />
            </Link>
          </Button>
          <div>
            <h1 className="text-lg font-semibold">Tracer un itinéraire</h1>
            <p className="text-muted-foreground text-sm">
              Dashboard client · Données du dataset SOTU (Dakar)
            </p>
          </div>
        </div>
      </div>

      <div className="container mx-auto max-w-6xl space-y-6 p-4 py-6">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Sélection du parcours</CardTitle>
            <p className="text-muted-foreground text-sm">
              Par voies (réseau SOTU avec trafic) ou par carte (tout Dakar, itinéraire hors réseau).
            </p>
          </CardHeader>
          <CardContent className="space-y-4">
            <Tabs value={searchMode} onValueChange={(v) => setSearchMode(v as SearchMode)}>
              <TabsList className="grid w-full max-w-md grid-cols-2">
                <TabsTrigger value="voies" className="gap-2">
                  <List className="h-4 w-4" />
                  Par voies SOTU
                </TabsTrigger>
                <TabsTrigger value="carte" className="gap-2">
                  <MapPin className="h-4 w-4" />
                  Par carte
                </TabsTrigger>
              </TabsList>
              <TabsContent value="voies" className="space-y-4 pt-4">
                <TripSearch
                  voies={data.voies}
                  fromVoie={fromVoie}
                  toVoie={toVoie}
                  onFromChange={setFromVoie}
                  onToChange={setToVoie}
                  onSearch={handleSearch}
                  searching={searching}
                />
              </TabsContent>
              <TabsContent value="carte" className="pt-4">
                <MapPickPoints onPointsSelected={handleMapPointsSelected} />
                {searching && (
                  <p className="mt-2 text-center text-sm text-muted-foreground">
                    Calcul de l&apos;itinéraire...
                  </p>
                )}
              </TabsContent>
            </Tabs>

            <div className="flex flex-wrap items-center gap-4 border-t pt-4">
              <div className="flex items-center gap-2">
                <Label className="text-sm">Heure de départ (optionnel)</Label>
                <select
                  className="rounded-md border bg-background px-3 py-1.5 text-sm"
                  value={hour ?? ""}
                  onChange={(e) => setHour(e.target.value === "" ? null : Number(e.target.value))}
                >
                  <option value="">Moyenne</option>
                  {Array.from({ length: 24 }, (_, i) => (
                    <option key={i} value={i}>
                      {i}h
                    </option>
                  ))}
                </select>
              </div>
              {searchMode === "voies" && (
              <div className="flex items-center gap-2">
                <Label className="text-sm">Critère d&apos;optimisation</Label>
                <RadioGroup
                  value={optimizeCriteria}
                  onValueChange={(v) => setOptimizeCriteria(v as OptimizeCriteria)}
                  className="flex flex-wrap gap-2"
                >
                  <div className="flex items-center gap-1.5">
                    <RadioGroupItem value="fastest" id="opt-fastest" />
                    <Label htmlFor="opt-fastest" className="text-sm font-normal cursor-pointer">
                      Plus rapide
                    </Label>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <RadioGroupItem value="fluent" id="opt-fluent" />
                    <Label htmlFor="opt-fluent" className="text-sm font-normal cursor-pointer">
                      Plus fluide
                    </Label>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <RadioGroupItem value="least_pollution" id="opt-pollution" />
                    <Label htmlFor="opt-pollution" className="text-sm font-normal cursor-pointer">
                      Moins polluant
                    </Label>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <RadioGroupItem value="shortest" id="opt-shortest" />
                    <Label htmlFor="opt-shortest" className="text-sm font-normal cursor-pointer">
                      Plus court
                    </Label>
                  </div>
                </RadioGroup>
              </div>
              )}
            </div>
          </CardContent>
        </Card>

        <div className="rounded-md border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-200">
          <strong>Heures de pointe</strong> : 7h–9h et 17h–19h. Choisir une heure permet d&apos;affiner le temps de trajet et l&apos;état du trafic (voies SOTU et Par carte).
        </div>

        {hasResults && (
          <>
            {routes.length > 0 && (
              <RouteAlternatives
                routes={routes}
                selectedIndex={selectedRouteIndex}
                onSelect={setSelectedRouteIndex}
              />
            )}

            <div className="grid gap-6 lg:grid-cols-5">
              <div className="lg:col-span-3">
                <Card>
                  <CardHeader>
                    <CardTitle className="text-base">Carte de l&apos;itinéraire</CardTitle>
                    <p className="text-muted-foreground text-sm">
                      {osrmRoute
                        ? "Trafic SOTU sur les tronçons proches des voies du dataset (vert/orange/rouge) ; gris = hors réseau"
                        : "Vert = fluide, Orange = dense, Rouge = congestionné"}
                    </p>
                  </CardHeader>
                  <CardContent className="p-0">
                    <ItineraryMap
                      routes={routes}
                      selectedRouteIndex={selectedRouteIndex}
                      externalRoute={
                        osrmRoute && osrmSegmentsAndSummary
                          ? {
                              path: osrmRoute.path,
                              distance_km: osrmRoute.distance_km,
                              duration_minutes: osrmRoute.duration_minutes,
                              label: "Itinéraire carte (OSRM) + trafic SOTU",
                              segments: osrmSegmentsAndSummary.segments,
                            }
                          : null
                      }
                      className="h-[360px]"
                    />
                  </CardContent>
                </Card>
              </div>
              <div className="lg:col-span-2">
                {selectedRoute && (
                  <RoutePanorama
                    route={selectedRoute}
                    fromLabel={fromVoie?.voie_id ?? "Départ"}
                    toLabel={toVoie?.voie_id ?? "Arrivée"}
                  />
                )}
                {osrmRoute && !selectedRoute && (
                  <Card>
                    <CardHeader>
                      <CardTitle className="text-base">Résumé · Par carte</CardTitle>
                      <p className="text-muted-foreground text-sm">
                        Itinéraire OSRM avec données de trafic SOTU sur les tronçons proches des voies du dataset.
                      </p>
                    </CardHeader>
                    <CardContent className="grid gap-3 sm:grid-cols-2">
                      <div>
                        <p className="text-sm font-medium text-muted-foreground">Distance</p>
                        <p className="text-lg font-semibold">{osrmRoute.distance_km} km</p>
                      </div>
                      <div>
                        <p className="text-sm font-medium text-muted-foreground">Temps estimé</p>
                        <p className="text-lg font-semibold">~{osrmRoute.duration_minutes} min</p>
                      </div>
                      {osrmSegmentsAndSummary && (osrmSegmentsAndSummary.summary.kmWithTraffic > 0 || osrmSegmentsAndSummary.summary.kmOffNetwork > 0) && (
                        <>
                          <div className="sm:col-span-2 border-t pt-3 mt-1">
                            <p className="text-sm font-medium text-muted-foreground mb-2">Trafic sur l&apos;itinéraire</p>
                            <div className="flex flex-wrap gap-3 text-sm">
                              {osrmSegmentsAndSummary.summary.kmWithTraffic > 0 && (
                                <span className="rounded bg-emerald-500/15 px-2 py-1 text-emerald-700 dark:text-emerald-400">
                                  {osrmSegmentsAndSummary.summary.kmWithTraffic} km avec données SOTU
                                </span>
                              )}
                              {osrmSegmentsAndSummary.summary.kmOffNetwork > 0 && (
                                <span className="rounded bg-muted px-2 py-1 text-muted-foreground">
                                  {osrmSegmentsAndSummary.summary.kmOffNetwork} km hors réseau
                                </span>
                              )}
                            </div>
                            {osrmSegmentsAndSummary.summary.avgOccupationWithTraffic != null && osrmSegmentsAndSummary.summary.kmWithTraffic > 0 && (
                              <p className="text-sm mt-2 text-muted-foreground">
                                Indice de fluidité moyen (tronçons SOTU) :{" "}
                                <strong>{((1 - osrmSegmentsAndSummary.summary.avgOccupationWithTraffic) * 100).toFixed(0)} %</strong>
                              </p>
                            )}
                          </div>
                        </>
                      )}
                    </CardContent>
                  </Card>
                )}
              </div>
            </div>
          </>
        )}

        {!loading && data && searchMode === "voies" && routes.length === 0 && !osrmRoute && fromVoie && toVoie && !searching && (
          <Alert>
            <AlertDescription>
              Aucun itinéraire trouvé entre ces deux voies. Le graphe ne les relie peut-être pas (connexion &lt; 2 km). Essayez <strong>Par carte</strong> pour un itinéraire hors réseau SOTU.
            </AlertDescription>
          </Alert>
        )}
      </div>
    </main>
  );
}
