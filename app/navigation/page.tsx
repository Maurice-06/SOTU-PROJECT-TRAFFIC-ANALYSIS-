"use client";

import { useRouter } from "next/navigation";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { BarChart3, Navigation, ArrowRight } from "lucide-react";

export default function NavigationPage() {
  const router = useRouter();

  return (
    <main className="min-h-screen bg-gradient-to-br from-gray-900 via-blue-900 to-indigo-900 flex items-center justify-center p-4">
      <div className="max-w-4xl w-full space-y-6">
        {/* Header */}
        <div className="text-center space-y-2">
          <div className="flex items-center justify-center gap-3 mb-4">
            <div className="flex items-center gap-2 bg-cyan-500/20 px-4 py-2 rounded-lg border border-cyan-500/30">
              <span className="text-cyan-400 font-bold text-2xl tracking-wider">SOTU</span>
            </div>
          </div>
          <h1 className="text-4xl font-bold text-white">
            Système d'Optimisation du Trafic Urbain
          </h1>
          <p className="text-gray-300 text-lg">
            Choisissez votre interface
          </p>
        </div>

        {/* Cards */}
        <div className="grid md:grid-cols-2 gap-6">
          {/* Dashboard Admin */}
          <Card className="bg-[#1e293b] border-gray-700 hover:border-cyan-500 transition-all cursor-pointer group">
            <CardHeader>
              <div className="flex items-center gap-3 mb-2">
                <div className="p-3 bg-cyan-500/20 rounded-lg group-hover:bg-cyan-500/30 transition-colors">
                  <BarChart3 className="h-8 w-8 text-cyan-400" />
                </div>
                <CardTitle className="text-white text-2xl">Dashboard Admin</CardTitle>
              </div>
              <CardDescription className="text-gray-400">
                Interface d'analyse et de gestion complète du trafic urbain
              </CardDescription>
            </CardHeader>
            <CardContent>
              <ul className="space-y-2 text-sm text-gray-300 mb-6">
                <li className="flex items-center gap-2">
                  <ArrowRight className="h-4 w-4 text-cyan-400" />
                  Visualisations avancées et statistiques détaillées
                </li>
                <li className="flex items-center gap-2">
                  <ArrowRight className="h-4 w-4 text-cyan-400" />
                  Prédictions ML et analyses historiques
                </li>
                <li className="flex items-center gap-2">
                  <ArrowRight className="h-4 w-4 text-cyan-400" />
                  Export de données et filtres avancés
                </li>
                <li className="flex items-center gap-2">
                  <ArrowRight className="h-4 w-4 text-cyan-400" />
                  Gestion des points noirs et alertes
                </li>
              </ul>
              <Button
                onClick={() => router.push("/")}
                className="w-full bg-cyan-600 hover:bg-cyan-700 text-white"
                size="lg"
              >
                Accéder au Dashboard Admin
                <ArrowRight className="h-5 w-5 ml-2" />
              </Button>
            </CardContent>
          </Card>

          {/* Dashboard Client */}
          <Card className="bg-white dark:bg-gray-800 border-gray-300 dark:border-gray-700 hover:border-blue-500 transition-all cursor-pointer group">
            <CardHeader>
              <div className="flex items-center gap-3 mb-2">
                <div className="p-3 bg-blue-500/20 rounded-lg group-hover:bg-blue-500/30 transition-colors">
                  <Navigation className="h-8 w-8 text-blue-600 dark:text-blue-400" />
                </div>
                <CardTitle className="text-gray-900 dark:text-white text-2xl">
                  Assistant Client
                </CardTitle>
              </div>
              <CardDescription className="text-gray-600 dark:text-gray-400">
                Interface simple et intuitive pour vous aider dans votre circulation
              </CardDescription>
            </CardHeader>
            <CardContent>
              <ul className="space-y-2 text-sm text-gray-700 dark:text-gray-300 mb-6">
                <li className="flex items-center gap-2">
                  <ArrowRight className="h-4 w-4 text-blue-600 dark:text-blue-400" />
                  Recherche d'itinéraires optimaux
                </li>
                <li className="flex items-center gap-2">
                  <ArrowRight className="h-4 w-4 text-blue-600 dark:text-blue-400" />
                  Carte interactive avec trafic en temps réel
                </li>
                <li className="flex items-center gap-2">
                  <ArrowRight className="h-4 w-4 text-blue-600 dark:text-blue-400" />
                  Alertes de congestion et prédictions
                </li>
                <li className="flex items-center gap-2">
                  <ArrowRight className="h-4 w-4 text-blue-600 dark:text-blue-400" />
                  Favoris et historique de vos trajets
                </li>
              </ul>
              <Button
                onClick={() => router.push("/client")}
                className="w-full bg-blue-600 hover:bg-blue-700 text-white"
                size="lg"
              >
                Accéder à l'Assistant Client
                <ArrowRight className="h-5 w-5 ml-2" />
              </Button>
            </CardContent>
          </Card>
        </div>

        {/* Footer note */}
        <p className="text-center text-gray-400 text-sm">
          Les deux interfaces partagent les mêmes données en temps réel
        </p>
      </div>
    </main>
  );
}
