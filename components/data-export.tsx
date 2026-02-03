"use client";

import { useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Download, FileText, FileSpreadsheet } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { useDashboardFilter } from "@/contexts/dashboard-filter-context";

interface TrafficDataPoint {
  voie: string;
  lat: number;
  lon: number;
  ifMoyen: number;
  vitesseMoyenne: number;
  vitesseLimit: number;
  tauxOccupation: number;
  timestamp?: string;
}

interface ExportData {
  points: TrafficDataPoint[];
  summary: {
    totalPoints: number;
    avgIF: number;
    avgSpeed: number;
    avgOccupation: number;
  };
}

export function DataExport() {
  const [isExporting, setIsExporting] = useState(false);
  const { filteredPointsForExport, isFilterActive } = useDashboardFilter();

  const generateExportData = (): ExportData => {
    if (filteredPointsForExport && filteredPointsForExport.length > 0) {
      const points: TrafficDataPoint[] = filteredPointsForExport.map((p) => ({
        voie: p.voie,
        lat: p.lat,
        lon: p.lon,
        ifMoyen: p.ifMoyen,
        vitesseMoyenne: p.vitesseMoyenne,
        vitesseLimit: p.vitesseLimit,
        tauxOccupation: p.tauxOccupation,
        timestamp: new Date().toISOString(),
      }));
      const avgIF = points.reduce((sum, p) => sum + p.ifMoyen, 0) / points.length;
      const avgSpeed = points.reduce((sum, p) => sum + p.vitesseMoyenne, 0) / points.length;
      const avgOccupation = points.reduce((sum, p) => sum + p.tauxOccupation, 0) / points.length;
      return {
        points,
        summary: { totalPoints: points.length, avgIF, avgSpeed, avgOccupation },
      };
    }

    const baseLocations = [
      { voie: "Avenue Malick Sy", lat: 14.6838, lon: -17.4492, vitesseLimit: 60 },
      { voie: "Corniche des Almadies", lat: 14.7525, lon: -17.5157, vitesseLimit: 80 },
      { voie: "VDN 2", lat: 14.7656, lon: -17.4241, vitesseLimit: 70 },
      { voie: "Route de Ngor", lat: 14.7479, lon: -17.5046, vitesseLimit: 50 },
      { voie: "Boulevard de l'Emergence", lat: 14.7458, lon: -17.4201, vitesseLimit: 60 },
      { voie: "Rue de la SIPRES", lat: 14.7296, lon: -17.4593, vitesseLimit: 40 },
      { voie: "Route de Fass Mbao", lat: 14.758, lon: -17.3197, vitesseLimit: 55 },
      { voie: "Avenue de la Renaissance", lat: 14.7422, lon: -17.4748, vitesseLimit: 65 },
    ];

    const points: TrafficDataPoint[] = baseLocations.map((loc) => {
      const vitesseMoyenne = Math.max(15, loc.vitesseLimit * (0.3 + Math.random() * 0.5));
      const ifMoyen = Math.min(0.95, Math.max(0.1, vitesseMoyenne / loc.vitesseLimit));
      const tauxOccupation = Math.min(0.95, Math.max(0.1, 1 - ifMoyen * 0.8));
      return {
        ...loc,
        ifMoyen,
        vitesseMoyenne,
        tauxOccupation,
        timestamp: new Date().toISOString(),
      };
    });

    const avgIF = points.reduce((sum, p) => sum + p.ifMoyen, 0) / points.length;
    const avgSpeed = points.reduce((sum, p) => sum + p.vitesseMoyenne, 0) / points.length;
    const avgOccupation = points.reduce((sum, p) => sum + p.tauxOccupation, 0) / points.length;
    return {
      points,
      summary: { totalPoints: points.length, avgIF, avgSpeed, avgOccupation },
    };
  };

  const exportToCSV = () => {
    setIsExporting(true);
    const data = generateExportData();

    // Créer le contenu CSV
    const headers = ["Voie", "Latitude", "Longitude", "IF Moyen", "Vitesse Moyenne (km/h)", "Vitesse Limite (km/h)", "Taux Occupation (%)", "Timestamp"];
    const rows = data.points.map((point) => [
      point.voie,
      point.lat.toString(),
      point.lon.toString(),
      point.ifMoyen.toFixed(3),
      point.vitesseMoyenne.toFixed(2),
      point.vitesseLimit.toString(),
      (point.tauxOccupation * 100).toFixed(2),
      point.timestamp || "",
    ]);

    const csvContent = [
      headers.join(","),
      ...rows.map((row) => row.join(",")),
    ].join("\n");

    // Ajouter BOM pour Excel
    const BOM = "\uFEFF";
    const blob = new Blob([BOM + csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `traffic_data_${new Date().toISOString().split("T")[0]}.csv`;
    link.click();
    URL.revokeObjectURL(url);

    setTimeout(() => setIsExporting(false), 1000);
  };

  const exportToPDF = async () => {
    setIsExporting(true);
    try {
      // Utiliser jsPDF via import dynamique
      const { jsPDF } = await import("jspdf");
      const doc = new jsPDF();

      const data = generateExportData();

      // En-tête
      doc.setFontSize(18);
      doc.text("Rapport de Trafic - SOTU", 14, 20);
      doc.setFontSize(12);
      doc.text(`Date: ${new Date().toLocaleDateString("fr-FR")}`, 14, 30);

      // Résumé
      doc.setFontSize(14);
      doc.text("Résumé", 14, 45);
      doc.setFontSize(10);
      doc.text(`Total de points: ${data.summary.totalPoints}`, 14, 55);
      doc.text(`IF Moyen: ${data.summary.avgIF.toFixed(3)}`, 14, 60);
      doc.text(`Vitesse Moyenne: ${data.summary.avgSpeed.toFixed(2)} km/h`, 14, 65);
      doc.text(`Taux Occupation Moyen: ${(data.summary.avgOccupation * 100).toFixed(2)}%`, 14, 70);

      // Tableau des données
      let yPos = 85;
      doc.setFontSize(12);
      doc.text("Détails par Voie", 14, yPos);
      yPos += 10;

      doc.setFontSize(8);
      const tableHeaders = ["Voie", "IF", "Vitesse", "Occupation"];
      const colWidths = [80, 20, 30, 30];
      let xPos = 14;

      // En-têtes du tableau
      doc.setFont(undefined, "bold");
      tableHeaders.forEach((header, i) => {
        doc.text(header, xPos, yPos);
        xPos += colWidths[i];
      });

      yPos += 5;
      doc.setFont(undefined, "normal");

      // Données du tableau
      data.points.slice(0, 20).forEach((point) => {
        if (yPos > 280) {
          doc.addPage();
          yPos = 20;
        }
        xPos = 14;
        const row = [
          point.voie.substring(0, 30),
          point.ifMoyen.toFixed(2),
          `${point.vitesseMoyenne.toFixed(0)} km/h`,
          `${(point.tauxOccupation * 100).toFixed(0)}%`,
        ];
        row.forEach((cell, i) => {
          doc.text(cell, xPos, yPos);
          xPos += colWidths[i];
        });
        yPos += 7;
      });

      doc.save(`traffic_report_${new Date().toISOString().split("T")[0]}.pdf`);
    } catch (error) {
      console.error("Erreur lors de l'export PDF:", error);
      alert("Erreur lors de l'export PDF. Veuillez installer jspdf: npm install jspdf");
    }
    setTimeout(() => setIsExporting(false), 1000);
  };

  return (
    <Card className="bg-[#1e293b] border-gray-700">
      <CardHeader>
        <CardTitle className="text-white flex items-center gap-2">
          <Download className="h-5 w-5 text-cyan-400" />
          Export de Données
        </CardTitle>
        <CardDescription className="text-gray-400">
          {isFilterActive && filteredPointsForExport
            ? `Export des ${filteredPointsForExport.length} voie(s) filtrée(s) — CSV ou PDF`
            : "Téléchargez les données de trafic au format CSV ou PDF"}
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid grid-cols-2 gap-4">
          <Button
            onClick={exportToCSV}
            disabled={isExporting}
            className="bg-emerald-500 hover:bg-emerald-600 text-white"
          >
            <FileSpreadsheet className="h-4 w-4 mr-2" />
            {isExporting ? "Export..." : "Exporter CSV"}
          </Button>
          <Button
            onClick={exportToPDF}
            disabled={isExporting}
            className="bg-red-500 hover:bg-red-600 text-white"
          >
            <FileText className="h-4 w-4 mr-2" />
            {isExporting ? "Export..." : "Exporter PDF"}
          </Button>
        </div>

        <div className="bg-[#0f172a] p-4 rounded-lg border border-gray-700">
          <p className="text-sm text-gray-400 mb-2">Formats disponibles:</p>
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <Badge variant="outline" className="border-emerald-500 text-emerald-400">
                CSV
              </Badge>
              <span className="text-sm text-gray-300">
                Compatible Excel, contient toutes les données brutes
              </span>
            </div>
            <div className="flex items-center gap-2">
              <Badge variant="outline" className="border-red-500 text-red-400">
                PDF
              </Badge>
              <span className="text-sm text-gray-300">
                Rapport formaté avec résumé et tableau détaillé
              </span>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
