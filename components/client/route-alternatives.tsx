"use client";

import { Clock, MapPin } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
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

interface RouteAlternativesProps {
  routes: ComputedRoute[];
  selectedIndex: number;
  onSelect: (index: number) => void;
  className?: string;
}

export function RouteAlternatives({
  routes,
  selectedIndex,
  onSelect,
  className,
}: RouteAlternativesProps) {
  if (routes.length === 0) return null;

  return (
    <Card className={className}>
      <CardHeader className="pb-2">
        <CardTitle className="text-base">Itinéraire{routes.length > 1 ? "s" : ""}</CardTitle>
        <p className="text-muted-foreground text-sm">
          {routes.length} option{routes.length > 1 ? "s" : ""} disponible{routes.length > 1 ? "s" : ""}
        </p>
      </CardHeader>
      <CardContent className="flex flex-wrap gap-2">
        {routes.map((r, i) => (
          <Button
            key={r.id}
            variant={selectedIndex === i ? "default" : "outline"}
            size="sm"
            className="flex items-center gap-2"
            onClick={() => onSelect(i)}
          >
            <span className="font-medium">Option {i + 1}</span>
            <span className="text-muted-foreground text-xs">
              {r.duration_minutes} min · {r.distance_km} km
            </span>
            <Badge
              variant="secondary"
              className={cn("text-xs", trafficColorClass[r.traffic_color])}
            >
              {trafficLabel[r.traffic_status]}
            </Badge>
          </Button>
        ))}
      </CardContent>
    </Card>
  );
}
