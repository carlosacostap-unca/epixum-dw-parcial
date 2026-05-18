"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { AccountBar } from "@/app/_components/account-bar";
import { useAuth } from "@/app/_components/auth-provider";
import { RoleGate } from "@/app/_components/role-gate";
import { EmptyState, LoadingBlock, Notice, Stat } from "@/app/_components/ui";
import { getBrowserPocketBase } from "@/lib/pocketbase/client";
import { listTeacherSimulationSubmissions, type SimulationSessionWithStudent } from "@/lib/pocketbase/data";
import type { RiskLevel, UserRecord } from "@/lib/pocketbase/types";

type RiskFilter = RiskLevel | "all";
type SortMode = "submitted_desc" | "submitted_asc" | "risk_desc";

const riskRank: Record<RiskLevel, number> = {
  high: 3,
  medium: 2,
  low: 1,
};

export function SubmissionList() {
  return (
    <RoleGate roles={["docente", "admin"]}>
      <SubmissionListContent />
    </RoleGate>
  );
}

function SubmissionListContent() {
  const { user } = useAuth();
  const [submissions, setSubmissions] = useState<SimulationSessionWithStudent[]>([]);
  const [riskFilter, setRiskFilter] = useState<RiskFilter>("all");
  const [sortMode, setSortMode] = useState<SortMode>("submitted_desc");
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let active = true;

    async function loadSubmissions() {
      if (!user) return;

      try {
        const loadedSubmissions = await listTeacherSimulationSubmissions(getBrowserPocketBase(), user.id);

        if (!active) return;

        setSubmissions(loadedSubmissions);
        setError(null);
      } catch (err) {
        if (active) {
          setError(readErrorMessage(err, "No se pudieron cargar las entregas de simulaciones."));
        }
      } finally {
        if (active) {
          setIsLoading(false);
        }
      }
    }

    loadSubmissions();

    return () => {
      active = false;
    };
  }, [user]);

  const filteredSubmissions = useMemo(() => {
    const filtered =
      riskFilter === "all"
        ? submissions
        : submissions.filter((submission) => (submission.riskLevel || "low") === riskFilter);

    return [...filtered].sort((first, second) => {
      if (sortMode === "risk_desc") {
        return riskRank[second.riskLevel || "low"] - riskRank[first.riskLevel || "low"];
      }

      const firstSubmitted = new Date(first.submittedAt || first.updated).getTime();
      const secondSubmitted = new Date(second.submittedAt || second.updated).getTime();

      return sortMode === "submitted_asc" ? firstSubmitted - secondSubmitted : secondSubmitted - firstSubmitted;
    });
  }, [riskFilter, sortMode, submissions]);

  const counts = useMemo(() => {
    return {
      total: submissions.length,
      low: submissions.filter((submission) => (submission.riskLevel || "low") === "low").length,
      medium: submissions.filter((submission) => submission.riskLevel === "medium").length,
      high: submissions.filter((submission) => submission.riskLevel === "high").length,
    };
  }, [submissions]);

  return (
    <div className="space-y-5">
      <AccountBar />
      {isLoading ? <LoadingBlock label="Cargando entregas..." /> : null}
      {error ? (
        <Notice title="No se pudieron cargar las entregas" tone="rose">
          {error}
        </Notice>
      ) : null}
      <div className="grid gap-4 md:grid-cols-4">
        <Stat label="Entregas" value={counts.total} tone="teal" />
        <Stat label="Riesgo bajo" value={counts.low} />
        <Stat label="Riesgo medio" value={counts.medium} tone={counts.medium ? "amber" : "slate"} />
        <Stat label="Riesgo alto" value={counts.high} tone={counts.high ? "rose" : "slate"} />
      </div>
      <section className="rounded-lg border border-slate-200 bg-white p-5">
        <div className="grid gap-4 md:grid-cols-2">
          <label className="space-y-2">
            <span className="text-sm font-semibold text-slate-800">Filtrar por riesgo</span>
            <select
              className="h-11 w-full rounded-md border border-slate-300 px-3 text-sm outline-none focus:border-teal-600"
              value={riskFilter}
              onChange={(event) => setRiskFilter(event.target.value as RiskFilter)}
            >
              <option value="all">Todos</option>
              <option value="high">Alto</option>
              <option value="medium">Medio</option>
              <option value="low">Bajo</option>
            </select>
          </label>
          <label className="space-y-2">
            <span className="text-sm font-semibold text-slate-800">Ordenar</span>
            <select
              className="h-11 w-full rounded-md border border-slate-300 px-3 text-sm outline-none focus:border-teal-600"
              value={sortMode}
              onChange={(event) => setSortMode(event.target.value as SortMode)}
            >
              <option value="submitted_desc">Mas recientes primero</option>
              <option value="submitted_asc">Mas antiguas primero</option>
              <option value="risk_desc">Mayor riesgo primero</option>
            </select>
          </label>
        </div>
      </section>
      {filteredSubmissions.length ? (
        <div className="overflow-hidden rounded-lg border border-slate-200 bg-white">
          <table className="w-full min-w-[760px] text-left text-sm">
            <thead className="bg-slate-50 text-slate-600">
              <tr>
                <th className="px-4 py-3 font-semibold">Alumno</th>
                <th className="px-4 py-3 font-semibold">Inicio</th>
                <th className="px-4 py-3 font-semibold">Entrega</th>
                <th className="px-4 py-3 font-semibold">Modo</th>
                <th className="px-4 py-3 font-semibold">Riesgo</th>
                <th className="px-4 py-3 font-semibold">Accion</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredSubmissions.map((submission) => (
                <tr key={submission.id}>
                  <td className="px-4 py-3">
                    <p className="font-medium text-slate-950">{userLabel(submission.expand?.student)}</p>
                    <p className="mt-1 text-slate-500">{submission.expand?.student?.email || "Sin email"}</p>
                  </td>
                  <td className="px-4 py-3 text-slate-600">{formatDate(submission.startedAt)}</td>
                  <td className="px-4 py-3 text-slate-600">{formatDate(submission.submittedAt)}</td>
                  <td className="px-4 py-3 text-slate-600">{submission.submissionMode || "manual"}</td>
                  <td className="px-4 py-3">
                    <RiskBadge risk={submission.riskLevel || "low"} />
                  </td>
                  <td className="px-4 py-3">
                    <Link
                      className="font-semibold text-teal-700 hover:text-teal-900"
                      href={`/teacher/simulations/submissions/${submission.id}`}
                    >
                      Ver reporte
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : !isLoading ? (
        <EmptyState
          title="No hay entregas para mostrar"
          description="Cuando los alumnos entreguen simulaciones, van a aparecer aca con su resumen de riesgo."
        />
      ) : null}
    </div>
  );
}

function RiskBadge({ risk }: { risk: RiskLevel }) {
  const className = {
    low: "border-teal-200 bg-teal-50 text-teal-800",
    medium: "border-amber-200 bg-amber-50 text-amber-800",
    high: "border-rose-200 bg-rose-50 text-rose-800",
  }[risk];

  return (
    <span className={`inline-flex rounded-md border px-2 py-1 text-xs font-semibold uppercase ${className}`}>
      {riskLabel(risk)}
    </span>
  );
}

function riskLabel(risk: RiskLevel) {
  if (risk === "high") return "alto";
  if (risk === "medium") return "medio";
  return "bajo";
}

function userLabel(user: UserRecord | undefined) {
  if (!user) return "Alumno sin datos";

  return (
    String(user.name || "").trim() ||
    [user.firstName, user.lastName].filter(Boolean).join(" ").trim() ||
    user.email ||
    "Alumno"
  );
}

function formatDate(value: string | undefined) {
  if (!value) {
    return "Sin fecha";
  }

  return new Intl.DateTimeFormat("es-AR", {
    dateStyle: "short",
    timeStyle: "short",
  }).format(new Date(value));
}

function readErrorMessage(error: unknown, fallback: string) {
  if (error instanceof Error && error.message) {
    return error.message;
  }

  return fallback;
}
