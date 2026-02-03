"use client";

import { Clock, MapPin, Gauge, Wind } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import type { ComputedRoute } from "@/lib/client/types";

const trafficLabel: Record<string, string> = {
  fluide: "Fluide",
  dense: "Dense",
  congestionné: "Congestionné",
};

const trafficColorClass: Record<string, string> = {
  green: "bg-green-500/20 text-green-700 dark:text-green-400",
  orange: "bg-orange-500/20 text-orange-700 dark:text-orange-400",
  red: "bg-red-500/20 text-red-700 dark:text-red-400",
};

function pollutionLevel(avgOccupation: number): string {
  if (avgOccupation < 0.3) return "Faible";
  if (avgOccupation < 0.6) return "Moyen";
  return "Élevé";
}

interface RoutePanoramaProps {
  route: ComputedRoute;
  fromLabel: string;
  toLabel: string;
  className?: string;
}

export function RoutePanorama({
  route,
  fromLabel,
  toLabel,
  className,
}: RoutePanoramaProps) {
  const ifMean =
    route.segments.length > 0
      ? route.segments.reduce((s, x) => s + (x.fluidity_index ?? 0), 0) / route.segments.length
      : 0;

  return (
    <div className={cn("space-y-4", className)}>
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-base">Résumé du trajet</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div className="flex items-center gap-2">
            <MapPin className="h-4 w-4 text-muted-foreground" />
            <span className="text-sm font-medium">Distance</span>
            <span className="text-sm text-muted-foreground">{route.distance_km} km</span>
          </div>
          <div className="flex items-center gap-2">
            <Clock className="h-4 w-4 text-muted-foreground" />
            <span className="text-sm font-medium">Temps estimé</span>
            <span className="text-sm text-muted-foreground">{route.duration_minutes} min</span>
          </div>
          <div className="flex items-center gap-2">
            <Gauge className="h-4 w-4 text-muted-foreground" />
            <span className="text-sm font-medium">IF moyen</span>
            <span className="text-sm text-muted-foreground">{ifMean.toFixed(2)}</span>
          </div>
          <div className="flex items-center gap-2">
            <Wind className="h-4 w-4 text-muted-foreground" />
            <span className="text-sm font-medium">Pollution estimée</span>
            <span className="text-sm text-muted-foreground">
              {pollutionLevel(route.avg_occupation_rate)}
            </span>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-base">Détail segment par segment</CardTitle>
          <p className="text-muted-foreground text-sm">
            {fromLabel} → {toLabel}
          </p>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Voie</TableHead>
                <TableHead className="text-right">Longueur</TableHead>
                <TableHead className="text-right">Vitesse</TableHead>
                <TableHead className="text-right">IF</TableHead>
                <TableHead className="text-right">Temps</TableHead>
                <TableHead>État</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {route.segments.map((seg, i) => (
                <TableRow key={i}>
                  <TableCell className="font-medium">{seg.voie_id}</TableCell>
                  <TableCell className="text-right">{seg.distance_km.toFixed(2)} km</TableCell>
                  <TableCell className="text-right">{seg.vitesse_avg.toFixed(0)} km/h</TableCell>
                  <TableCell className="text-right">
                    {(seg.fluidity_index ?? 0).toFixed(2)}
                  </TableCell>
                  <TableCell className="text-right">{seg.time_minutes.toFixed(1)} min</TableCell>
                  <TableCell>
                    <Badge
                      variant="secondary"
                      className={cn("text-xs", trafficColorClass[seg.traffic_color])}
                    >
                      {trafficLabel[seg.traffic_status]}
                    </Badge>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
