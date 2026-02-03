"use client";

import { useState, useEffect } from "react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import {
  CheckCircle2,
  XCircle,
  AlertCircle,
  SkipForward,
  Clock,
  FlaskConical,
  ChevronDown,
  ChevronRight,
  RefreshCw,
  Loader2,
} from "lucide-react";

const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

type TestStatus = "passed" | "failed" | "error" | "skipped";

interface TestCase {
  name: string;
  classname: string;
  status: TestStatus;
  time: number;
  message: string;
}

interface PytestReport {
  total: number;
  passed: number;
  failed: number;
  errors: number;
  skipped: number;
  duration_seconds: number;
  success: boolean;
  tests: TestCase[];
  generated_at?: string;
}

function StatusIcon({ status }: { status: TestStatus }) {
  switch (status) {
    case "passed":
      return <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" />;
    case "failed":
    case "error":
      return <XCircle className="h-4 w-4 text-red-400 shrink-0" />;
    case "skipped":
      return <SkipForward className="h-4 w-4 text-gray-400 shrink-0" />;
    default:
      return <AlertCircle className="h-4 w-4 text-gray-400 shrink-0" />;
  }
}

function StatusBadge({ status }: { status: TestStatus }) {
  const styles: Record<TestStatus, string> = {
    passed: "bg-emerald-500/20 text-emerald-400 border-emerald-500/50",
    failed: "bg-red-500/20 text-red-400 border-red-500/50",
    error: "bg-red-500/20 text-red-400 border-red-500/50",
    skipped: "bg-gray-500/20 text-gray-400 border-gray-500/50",
  };
  const labels: Record<TestStatus, string> = {
    passed: "Réussi",
    failed: "Échoué",
    error: "Erreur",
    skipped: "Ignoré",
  };
  return (
    <Badge variant="outline" className={styles[status]}>
      {labels[status]}
    </Badge>
  );
}

export function PytestReportPanel() {
  const [report, setReport] = useState<PytestReport | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [expandedFailures, setExpandedFailures] = useState<Set<number>>(new Set());

  const fetchReport = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`${API_BASE}/api/admin/pytest-report`);
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.detail || `Erreur ${res.status}`);
      }
      const data: PytestReport = await res.json();
      setReport(data);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Impossible de charger le rapport");
      setReport(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchReport();
  }, []);

  const toggleExpanded = (index: number) => {
    setExpandedFailures((prev) => {
      const next = new Set(prev);
      if (next.has(index)) next.delete(index);
      else next.add(index);
      return next;
    });
  };

  if (loading) {
    return (
      <Card className="bg-[#1e293b] border-gray-700">
        <CardContent className="flex items-center justify-center py-16">
          <Loader2 className="h-8 w-8 animate-spin text-cyan-400" />
          <span className="ml-3 text-gray-400">Chargement du rapport pytest…</span>
        </CardContent>
      </Card>
    );
  }

  if (error) {
    return (
      <Card className="bg-[#1e293b] border-gray-700">
        <CardHeader>
          <CardTitle className="text-white flex items-center gap-2">
            <FlaskConical className="h-5 w-5" />
            Rapport pytest
          </CardTitle>
          <CardDescription className="text-gray-400">
            Résultats des tests unitaires et d’intégration
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Alert variant="destructive" className="border-red-500/50 bg-red-500/10">
            <AlertCircle className="h-4 w-4" />
            <AlertDescription className="text-red-200">
              {error}
              <p className="mt-2 text-sm text-gray-400">
                Générez le rapport avec :{" "}
                <code className="bg-black/30 px-1 rounded">pytest --junitxml=data/junit.xml</code>
              </p>
            </AlertDescription>
          </Alert>
          <button
            type="button"
            onClick={fetchReport}
            className="mt-4 flex items-center gap-2 text-cyan-400 hover:text-cyan-300"
          >
            <RefreshCw className="h-4 w-4" />
            Réessayer
          </button>
        </CardContent>
      </Card>
    );
  }

  if (!report) return null;

  const failedOrError = report.tests.filter((t) => t.status === "failed" || t.status === "error");

  return (
    <div className="space-y-4">
      <Card className="bg-[#1e293b] border-gray-700">
        <CardHeader>
          <div className="flex items-center justify-between flex-wrap gap-2">
            <div>
              <CardTitle className="text-white flex items-center gap-2">
                <FlaskConical className="h-5 w-5" />
                Rapport pytest
              </CardTitle>
              <CardDescription className="text-gray-400">
                {report.generated_at
                  ? `Généré le ${new Date(report.generated_at).toLocaleString("fr-FR")}`
                  : "Résultats des tests unitaires et d’intégration"}
              </CardDescription>
            </div>
            <button
              type="button"
              onClick={fetchReport}
              className="flex items-center gap-2 text-sm text-cyan-400 hover:text-cyan-300"
            >
              <RefreshCw className="h-4 w-4" />
              Actualiser
            </button>
          </div>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Résumé */}
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-4">
            <div className="bg-[#0f172a] rounded-lg p-4 border border-gray-700">
              <p className="text-xs text-gray-400 uppercase tracking-wider">Total</p>
              <p className="text-2xl font-bold text-white">{report.total}</p>
            </div>
            <div className="bg-[#0f172a] rounded-lg p-4 border border-emerald-500/30">
              <p className="text-xs text-emerald-400 uppercase tracking-wider">Réussis</p>
              <p className="text-2xl font-bold text-emerald-400">{report.passed}</p>
            </div>
            <div className="bg-[#0f172a] rounded-lg p-4 border border-red-500/30">
              <p className="text-xs text-red-400 uppercase tracking-wider">Échoués</p>
              <p className="text-2xl font-bold text-red-400">{report.failed}</p>
            </div>
            <div className="bg-[#0f172a] rounded-lg p-4 border border-red-500/30">
              <p className="text-xs text-red-400 uppercase tracking-wider">Erreurs</p>
              <p className="text-2xl font-bold text-red-400">{report.errors}</p>
            </div>
            <div className="bg-[#0f172a] rounded-lg p-4 border border-gray-600">
              <p className="text-xs text-gray-400 uppercase tracking-wider">Ignorés</p>
              <p className="text-2xl font-bold text-gray-400">{report.skipped}</p>
            </div>
            <div className="bg-[#0f172a] rounded-lg p-4 border border-cyan-500/30 flex flex-col justify-center">
              <div className="flex items-center gap-2">
                <Clock className="h-5 w-5 text-cyan-400" />
                <span className="text-xs text-cyan-400 uppercase tracking-wider">Durée</span>
              </div>
              <p className="text-2xl font-bold text-cyan-400">{report.duration_seconds}s</p>
            </div>
          </div>

          {/* Statut global */}
          <div className="flex items-center gap-3">
            {report.success ? (
              <Badge className="bg-emerald-500/20 text-emerald-400 border-emerald-500/50 text-base px-4 py-1">
                <CheckCircle2 className="h-4 w-4 mr-1" />
                Tous les tests sont passés
              </Badge>
            ) : (
              <Badge className="bg-red-500/20 text-red-400 border-red-500/50 text-base px-4 py-1">
                <XCircle className="h-4 w-4 mr-1" />
                {report.failed + report.errors} test(s) en échec
              </Badge>
            )}
          </div>

          {/* Liste des tests */}
          <div>
            <h4 className="text-sm font-medium text-white mb-3">Détail des tests ({report.tests.length})</h4>
            <div className="rounded-lg border border-gray-700 overflow-hidden">
              <div className="max-h-[420px] overflow-y-auto bg-[#0f172a]/50">
                {report.tests.map((test, index) => (
                  <div
                    key={`${test.classname}-${test.name}-${index}`}
                    className="border-b border-gray-700/80 last:border-0"
                  >
                    <div
                      className="flex items-center gap-3 px-4 py-3 hover:bg-white/5 cursor-pointer"
                      onClick={() =>
                        (test.status === "failed" || test.status === "error") && test.message
                          ? toggleExpanded(index)
                          : undefined
                      }
                    >
                      {(test.status === "failed" || test.status === "error") && test.message ? (
                        expandedFailures.has(index) ? (
                          <ChevronDown className="h-4 w-4 text-gray-400 shrink-0" />
                        ) : (
                          <ChevronRight className="h-4 w-4 text-gray-400 shrink-0" />
                        )
                      ) : (
                        <span className="w-4 shrink-0" />
                      )}
                      <StatusIcon status={test.status} />
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-medium text-white truncate" title={test.name}>
                          {test.name}
                        </p>
                        {test.classname && (
                          <p className="text-xs text-gray-500 truncate">{test.classname}</p>
                        )}
                      </div>
                      <span className="text-xs text-gray-400 shrink-0">{test.time}s</span>
                      <StatusBadge status={test.status} />
                    </div>
                    {(test.status === "failed" || test.status === "error") &&
                      test.message &&
                      expandedFailures.has(index) && (
                        <div className="px-4 pb-3 pl-11">
                          <pre className="text-xs text-red-200 bg-red-950/30 border border-red-500/30 rounded p-3 overflow-x-auto whitespace-pre-wrap font-mono">
                            {test.message}
                          </pre>
                        </div>
                      )}
                  </div>
                ))}
              </div>
            </div>
          </div>

          {failedOrError.length > 0 && (
            <Alert className="border-amber-500/50 bg-amber-500/10">
              <AlertCircle className="h-4 w-4 text-amber-400" />
              <AlertDescription>
                <span className="text-amber-200">
                  {failedOrError.length} test(s) en échec. Dépliez une ligne pour voir le message d’erreur.
                </span>
              </AlertDescription>
            </Alert>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
