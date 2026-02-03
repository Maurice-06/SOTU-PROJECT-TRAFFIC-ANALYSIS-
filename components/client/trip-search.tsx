"use client";

import { useState, useRef, useEffect } from "react";
import { MapPin, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { ScrollArea } from "@/components/ui/scroll-area";
import { cn } from "@/lib/utils";
import type { Voie } from "@/lib/client/types";

interface TripSearchProps {
  voies: Voie[];
  fromVoie: Voie | null;
  toVoie: Voie | null;
  onFromChange: (v: Voie | null) => void;
  onToChange: (v: Voie | null) => void;
  onSearch: () => void;
  searching?: boolean;
  disabled?: boolean;
}

export function TripSearch({
  voies,
  fromVoie,
  toVoie,
  onFromChange,
  onToChange,
  onSearch,
  searching = false,
  disabled = false,
}: TripSearchProps) {
  const [fromOpen, setFromOpen] = useState(false);
  const [toOpen, setToOpen] = useState(false);
  const [fromQuery, setFromQuery] = useState("");
  const [toQuery, setToQuery] = useState("");
  const fromInputRef = useRef<HTMLInputElement>(null);
  const toInputRef = useRef<HTMLInputElement>(null);

  const filterVoies = (q: string, limit = 15) => {
    const ql = q.trim().toLowerCase();
    if (!ql) return voies.slice(0, limit);
    return voies.filter((v) => v.voie_id.toLowerCase().includes(ql)).slice(0, limit);
  };

  const fromSuggestions = filterVoies(fromQuery);
  const toSuggestions = filterVoies(toQuery);

  useEffect(() => {
    if (fromVoie) setFromQuery(fromVoie.voie_id);
  }, [fromVoie?.voie_id]);
  useEffect(() => {
    if (toVoie) setToQuery(toVoie.voie_id);
  }, [toVoie?.voie_id]);

  const canSearch = fromVoie && toVoie && fromVoie.voie_id !== toVoie.voie_id;

  const shortcutVoies = voies.slice(0, 6);

  return (
    <div className="space-y-3">
      {shortcutVoies.length > 0 && (
        <div className="flex flex-wrap gap-2">
          <span className="text-muted-foreground text-xs self-center">Raccourcis :</span>
          {shortcutVoies.map((v) => (
            <button
              key={v.voie_id}
              type="button"
              className="rounded-md border bg-muted/50 px-2 py-1 text-xs hover:bg-muted"
              onClick={() => {
                if (!fromVoie) {
                  onFromChange(v);
                  setFromQuery(v.voie_id);
                } else if (!toVoie) {
                  onToChange(v);
                  setToQuery(v.voie_id);
                } else {
                  onFromChange(v);
                  setFromQuery(v.voie_id);
                }
              }}
            >
              {v.voie_id.length > 22 ? v.voie_id.slice(0, 22) + "…" : v.voie_id}
            </button>
          ))}
        </div>
      )}
      <div className="grid gap-2 sm:grid-cols-2">
        <Popover open={fromOpen} onOpenChange={setFromOpen}>
          <PopoverTrigger asChild>
            <div className="relative flex items-center">
              <MapPin className="absolute left-3 h-4 w-4 text-muted-foreground" />
              <Input
                ref={fromInputRef}
                placeholder="Départ (voie)"
                value={fromQuery}
                onChange={(e) => setFromQuery(e.target.value)}
                onFocus={() => setFromOpen(true)}
                className="pl-9"
                disabled={disabled}
              />
            </div>
          </PopoverTrigger>
          <PopoverContent className="w-[var(--radix-popover-trigger-width)] p-0" align="start">
            <ScrollArea className="h-[220px]">
              <ul className="p-1">
                {fromSuggestions.map((v) => (
                  <li key={v.voie_id}>
                    <button
                      type="button"
                      className={cn(
                        "w-full rounded-md px-3 py-2 text-left text-sm hover:bg-accent",
                        fromVoie?.voie_id === v.voie_id && "bg-accent"
                      )}
                      onClick={() => {
                        onFromChange(v);
                        setFromQuery(v.voie_id);
                        setFromOpen(false);
                      }}
                    >
                      {v.voie_id}
                    </button>
                  </li>
                ))}
                {fromSuggestions.length === 0 && (
                  <li className="px-3 py-4 text-sm text-muted-foreground">
                    Aucune voie trouvée
                  </li>
                )}
              </ul>
            </ScrollArea>
          </PopoverContent>
        </Popover>

        <Popover open={toOpen} onOpenChange={setToOpen}>
          <PopoverTrigger asChild>
            <div className="relative flex items-center">
              <MapPin className="absolute left-3 h-4 w-4 text-muted-foreground" />
              <Input
                ref={toInputRef}
                placeholder="Arrivée (voie)"
                value={toQuery}
                onChange={(e) => setToQuery(e.target.value)}
                onFocus={() => setToOpen(true)}
                className="pl-9"
                disabled={disabled}
              />
            </div>
          </PopoverTrigger>
          <PopoverContent className="w-[var(--radix-popover-trigger-width)] p-0" align="start">
            <ScrollArea className="h-[220px]">
              <ul className="p-1">
                {toSuggestions.map((v) => (
                  <li key={v.voie_id}>
                    <button
                      type="button"
                      className={cn(
                        "w-full rounded-md px-3 py-2 text-left text-sm hover:bg-accent",
                        toVoie?.voie_id === v.voie_id && "bg-accent"
                      )}
                      onClick={() => {
                        onToChange(v);
                        setToQuery(v.voie_id);
                        setToOpen(false);
                      }}
                    >
                      {v.voie_id}
                    </button>
                  </li>
                ))}
                {toSuggestions.length === 0 && (
                  <li className="px-3 py-4 text-sm text-muted-foreground">
                    Aucune voie trouvée
                  </li>
                )}
              </ul>
            </ScrollArea>
          </PopoverContent>
        </Popover>
      </div>

      <Button
        onClick={onSearch}
        disabled={!canSearch || searching || disabled}
        className="w-full sm:w-auto"
      >
        <Search className="mr-2 h-4 w-4" />
        {searching ? "Recherche..." : "Tracer l'itinéraire"}
      </Button>
    </div>
  );
}
