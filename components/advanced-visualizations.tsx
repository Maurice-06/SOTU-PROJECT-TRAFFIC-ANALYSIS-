"use client";

import { useState, useEffect, useRef } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Play, Pause, RotateCcw, Layers, Zap, Activity } from "lucide-react";

interface TrafficFlow {
  id: string;
  from: { lat: number; lon: number };
  to: { lat: number; lon: number };
  intensity: number;
  speed: number;
  color: string;
}

export function AdvancedVisualizations() {
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentFrame, setCurrentFrame] = useState(0);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animationRef = useRef<number | undefined>(undefined);

  // Données de flux de trafic simulées
  const trafficFlows: TrafficFlow[] = [
    {
      id: "1",
      from: { lat: 14.6838, lon: -17.4492 },
      to: { lat: 14.7525, lon: -17.5157 },
      intensity: 0.8,
      speed: 45,
      color: "#ef4444",
    },
    {
      id: "2",
      from: { lat: 14.7656, lon: -17.4241 },
      to: { lat: 14.7458, lon: -17.4201 },
      intensity: 0.6,
      speed: 55,
      color: "#f59e0b",
    },
    {
      id: "3",
      from: { lat: 14.7479, lon: -17.5046 },
      to: { lat: 14.7296, lon: -17.4593 },
      intensity: 0.4,
      speed: 65,
      color: "#10b981",
    },
  ];

  // Heatmap temporelle animée - données par heure
  const heatmapData = Array.from({ length: 24 }, (_, hour) => {
    const congestionFactor = hour >= 7 && hour <= 9 ? 0.3 : hour >= 17 && hour <= 19 ? 0.35 : 0.6;
    return {
      hour,
      intensity: 1 - congestionFactor,
      color: congestionFactor < 0.4 ? "#ef4444" : congestionFactor < 0.6 ? "#f59e0b" : "#10b981",
    };
  });

  useEffect(() => {
    if (!isPlaying) return;

    const animate = () => {
      setCurrentFrame((prev) => (prev + 1) % 24);
      animationRef.current = requestAnimationFrame(animate);
    };

    animationRef.current = requestAnimationFrame(animate);
    return () => {
      if (animationRef.current) {
        cancelAnimationFrame(animationRef.current);
      }
    };
  }, [isPlaying]);

  // Dessiner les flux de trafic animés
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const width = canvas.width;
    const height = canvas.height;

    const draw = () => {
      ctx.clearRect(0, 0, width, height);

      // Dessiner les routes de base
      trafficFlows.forEach((flow, index) => {
        const progress = (currentFrame / 24 + index * 0.3) % 1;

        // Coordonnées normalisées (simulation)
        const x1 = (flow.from.lon + 17.5) * 100;
        const y1 = (flow.from.lat - 14.7) * 100;
        const x2 = (flow.to.lon + 17.5) * 100;
        const y2 = (flow.to.lat - 14.7) * 100;

        // Ligne de base
        ctx.strokeStyle = flow.color + "40";
        ctx.lineWidth = 8;
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.stroke();

        // Particules animées
        const particleX = x1 + (x2 - x1) * progress;
        const particleY = y1 + (y2 - y1) * progress;

        // Gradient pour l'effet de mouvement
        const gradient = ctx.createLinearGradient(x1, y1, x2, y2);
        gradient.addColorStop(0, flow.color + "00");
        // S'assurer que les valeurs sont dans la plage [0, 1]
        const stop1 = Math.max(0, Math.min(1, progress - 0.1));
        const stop2 = Math.max(0, Math.min(1, progress));
        const stop3 = Math.max(0, Math.min(1, progress + 0.1));
        if (stop1 > 0) gradient.addColorStop(stop1, flow.color + "00");
        gradient.addColorStop(stop2, flow.color);
        if (stop3 < 1) gradient.addColorStop(stop3, flow.color + "00");
        gradient.addColorStop(1, flow.color + "00");

        ctx.strokeStyle = gradient;
        ctx.lineWidth = 12;
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.stroke();

        // Point de particule
        ctx.fillStyle = flow.color;
        ctx.beginPath();
        ctx.arc(particleX, particleY, 6, 0, Math.PI * 2);
        ctx.fill();
        ctx.shadowBlur = 15;
        ctx.shadowColor = flow.color;
        ctx.fill();
        ctx.shadowBlur = 0;
      });
    };

    draw();
    const interval = setInterval(draw, 50);

    return () => clearInterval(interval);
  }, [currentFrame, trafficFlows]);

  return (
    <Card className="bg-[#1e293b] border-gray-700">
      <CardHeader>
        <CardTitle className="text-white flex items-center gap-2">
          <Layers className="h-5 w-5 text-cyan-400" />
          Visualisations Avancées
        </CardTitle>
        <CardDescription className="text-gray-400">
          Graphiques 3D, animations de flux et heatmap temporelle
        </CardDescription>
      </CardHeader>
      <CardContent>
        <Tabs defaultValue="flow" className="space-y-4">
          <TabsList className="grid w-full grid-cols-3 bg-[#0f172a] border border-gray-700">
            <TabsTrigger value="flow" className="data-[state=active]:bg-cyan-500/20">
              <Zap className="h-4 w-4 mr-2" />
              Flux Animé
            </TabsTrigger>
            <TabsTrigger value="heatmap" className="data-[state=active]:bg-cyan-500/20">
              <Activity className="h-4 w-4 mr-2" />
              Heatmap Temporelle
            </TabsTrigger>
            <TabsTrigger value="3d" className="data-[state=active]:bg-cyan-500/20">
              <Layers className="h-4 w-4 mr-2" />
              Vue 3D
            </TabsTrigger>
          </TabsList>

          {/* Animation de flux de trafic */}
          <TabsContent value="flow" className="space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Badge className="bg-cyan-500">Animation en temps réel</Badge>
                <span className="text-sm text-gray-400">
                  Frame: {currentFrame.toString().padStart(2, "0")}:00
                </span>
              </div>
              <div className="flex gap-2">
                <Button
                  onClick={() => setIsPlaying(!isPlaying)}
                  size="sm"
                  className="bg-cyan-500 hover:bg-cyan-600"
                >
                  {isPlaying ? (
                    <>
                      <Pause className="h-4 w-4 mr-1" />
                      Pause
                    </>
                  ) : (
                    <>
                      <Play className="h-4 w-4 mr-1" />
                      Play
                    </>
                  )}
                </Button>
                <Button
                  onClick={() => {
                    setCurrentFrame(0);
                    setIsPlaying(false);
                  }}
                  size="sm"
                  variant="outline"
                  className="border-gray-700"
                >
                  <RotateCcw className="h-4 w-4" />
                </Button>
              </div>
            </div>

            <div className="bg-[#0f172a] rounded-lg border border-gray-700 p-4">
              <canvas
                ref={canvasRef}
                width={600}
                height={400}
                className="w-full h-auto rounded-lg"
                style={{ maxHeight: "400px" }}
              />
            </div>

            <div className="grid grid-cols-3 gap-4">
              {trafficFlows.map((flow) => (
                <div
                  key={flow.id}
                  className="bg-[#0f172a] p-3 rounded-lg border border-gray-700"
                >
                  <div className="flex items-center gap-2 mb-2">
                    <div
                      className="w-3 h-3 rounded-full"
                      style={{ backgroundColor: flow.color }}
                    />
                    <span className="text-sm text-white font-medium">Flux {flow.id}</span>
                  </div>
                  <div className="text-xs text-gray-400 space-y-1">
                    <div>Intensité: {(flow.intensity * 100).toFixed(0)}%</div>
                    <div>Vitesse: {flow.speed} km/h</div>
                  </div>
                </div>
              ))}
            </div>
          </TabsContent>

          {/* Heatmap temporelle animée */}
          <TabsContent value="heatmap" className="space-y-4">
            <div className="bg-[#0f172a] p-4 rounded-lg border border-gray-700">
              <div className="grid grid-cols-12 gap-2">
                {heatmapData.map((data, index) => (
                  <div
                    key={index}
                    className="relative group cursor-pointer"
                    title={`${data.hour.toString().padStart(2, "0")}:00 - Intensité: ${(data.intensity * 100).toFixed(0)}%`}
                  >
                    <div
                      className="w-full h-20 rounded transition-all hover:scale-110"
                      style={{
                        backgroundColor: data.color,
                        opacity: data.intensity,
                        boxShadow: currentFrame === data.hour
                          ? `0 0 20px ${data.color}`
                          : "none",
                        border: currentFrame === data.hour ? `2px solid ${data.color}` : "none",
                      }}
                    />
                    <div className="absolute bottom-0 left-0 right-0 text-center text-xs text-gray-300 bg-black/50 rounded-b">
                      {data.hour.toString().padStart(2, "0")}h
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="flex items-center justify-center gap-4 text-sm">
              <div className="flex items-center gap-2">
                <div className="w-4 h-4 rounded bg-emerald-500" />
                <span className="text-gray-300">Fluide</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-4 h-4 rounded bg-amber-500" />
                <span className="text-gray-300">Dense</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-4 h-4 rounded bg-red-500" />
                <span className="text-gray-300">Congestionné</span>
              </div>
            </div>
          </TabsContent>

          {/* Vue 3D simulée */}
          <TabsContent value="3d" className="space-y-4">
            <div className="bg-[#0f172a] rounded-lg border border-gray-700 p-6 relative overflow-hidden">
              {/* Simulation 3D avec perspective CSS */}
              <div className="perspective-1000">
                <div
                  className="transform-style-preserve-3d"
                  style={{
                    transform: `rotateX(15deg) rotateY(${currentFrame * 15}deg)`,
                    transition: "transform 0.1s ease-out",
                  }}
                >
                  {/* Barres 3D pour représenter le trafic */}
                  {heatmapData.slice(0, 12).map((data, index) => {
                    const height = data.intensity * 150;
                    const angle = (index / 12) * Math.PI * 2;
                    const radius = 100;
                    const x = Math.cos(angle) * radius;
                    const z = Math.sin(angle) * radius;

                    return (
                      <div
                        key={index}
                        className="absolute"
                        style={{
                          left: `calc(50% + ${x}px)`,
                          top: `calc(50% - ${height / 2}px)`,
                          transform: `translateZ(${z}px)`,
                          width: "20px",
                          height: `${height}px`,
                          backgroundColor: data.color,
                          opacity: 0.8,
                          borderRadius: "4px 4px 0 0",
                          boxShadow: `0 0 10px ${data.color}`,
                        }}
                      />
                    );
                  })}
                </div>
              </div>

              {/* Légende */}
              <div className="absolute bottom-4 left-4 right-4">
                <div className="bg-black/70 p-3 rounded-lg">
                  <p className="text-white text-sm text-center">
                    Visualisation 3D du trafic par heure - Rotation automatique
                  </p>
                </div>
              </div>
            </div>

            <div className="text-center text-sm text-gray-400">
              <p>Vue 3D interactive montrant l'intensité du trafic sur 12 heures</p>
            </div>
          </TabsContent>
        </Tabs>
      </CardContent>

      <style jsx global>{`
        .perspective-1000 {
          perspective: 1000px;
          perspective-origin: center center;
          height: 300px;
          position: relative;
        }
        .transform-style-preserve-3d {
          transform-style: preserve-3d;
          width: 100%;
          height: 100%;
          position: relative;
        }
      `}</style>
    </Card>
  );
}
