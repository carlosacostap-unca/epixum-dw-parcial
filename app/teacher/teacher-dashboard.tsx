"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { AccountBar } from "../_components/account-bar";
import { useAuth } from "../_components/auth-provider";
import { RoleGate } from "../_components/role-gate";
import { EmptyState, LoadingBlock, Notice, Stat } from "../_components/ui";
import { getBrowserPocketBase } from "@/lib/pocketbase/client";
import {
  listTeacherQuestionCategories,
  listTeacherSimulationSessions,
  type SimulationSessionWithStudent,
} from "@/lib/pocketbase/data";
import type { QuestionCategoryRecord, UserRecord } from "@/lib/pocketbase/types";

export function TeacherDashboard() {
  return (
    <RoleGate roles={["docente", "admin"]}>
      <TeacherDashboardContent />
    </RoleGate>
  );
}

function TeacherDashboardContent() {
  const { user } = useAuth();
  const [categories, setCategories] = useState<QuestionCategoryRecord[]>([]);
  const [sessions, setSessions] = useState<SimulationSessionWithStudent[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let active = true;

    async function loadDashboard() {
      if (!user) return;

      try {
        const pb = getBrowserPocketBase();
        const [categoryData, sessionData] = await Promise.all([
          listTeacherQuestionCategories(pb, user.id),
          listTeacherSimulationSessions(pb, user.id),
        ]);

        if (active) {
          setCategories(categoryData);
          setSessions(sessionData);
          setError(null);
        }
      } catch (err) {
        if (active) {
          const message = err instanceof Error ? err.message : "No se pudo cargar el panel docente.";
          setSessions([]);
          setError(message);
        }
      } finally {
        if (active) {
          setIsLoading(false);
        }
      }
    }

    loadDashboard();

    return () => {
      active = false;
    };
  }, [user]);

  const counts = useMemo(() => {
    return {
      categories: categories.length,
      participants: new Set(sessions.map((session) => session.student)).size,
      activeSessions: sessions.filter((session) => session.status === "active").length,
      submittedSessions: sessions.filter((session) => session.status === "submitted").length,
      flaggedSessions: sessions.filter((session) => session.riskLevel === "medium" || session.riskLevel === "high")
        .length,
    };
  }, [categories, sessions]);
  const submittedSessions = sessions.filter((session) => session.status === "submitted");

  return (
    <div className="space-y-5">
      <AccountBar />
      {isLoading ? <LoadingBlock label="Cargando simulaciones del docente..." /> : null}
      {error ? (
        <Notice title="PocketBase todavia no devolvio el panel" tone="amber">
          {error}
        </Notice>
      ) : null}
      <div className="grid gap-4 md:grid-cols-5">
        <Stat label="Categorias" value={counts.categories} tone="teal" />
        <Stat label="Participantes" value={counts.participants} />
        <Stat label="En curso" value={counts.activeSessions} />
        <Stat label="Entregas" value={counts.submittedSessions} tone="teal" />
        <Stat label="Con riesgo" value={counts.flaggedSessions} tone={counts.flaggedSessions ? "rose" : "slate"} />
      </div>
      {submittedSessions.length ? (
        <div className="overflow-hidden rounded-lg border border-slate-200 bg-white">
          <table className="w-full min-w-[720px] text-left text-sm">
            <thead className="bg-slate-50 text-slate-600">
              <tr>
                <th className="px-4 py-3 font-semibold">Alumno</th>
                <th className="px-4 py-3 font-semibold">Simulacion</th>
                <th className="px-4 py-3 font-semibold">Entrega</th>
                <th className="px-4 py-3 font-semibold">Riesgo</th>
                <th className="px-4 py-3 font-semibold">Accion</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {submittedSessions.map((session) => (
                <tr key={session.id}>
                  <td className="px-4 py-3">
                    <p className="font-medium text-slate-950">{userLabel(session.expand?.student)}</p>
                    <p className="mt-1 text-slate-500">{session.expand?.student?.email || "Sin email"}</p>
                  </td>
                  <td className="px-4 py-3 text-slate-600">{session.title}</td>
                  <td className="px-4 py-3 text-slate-600">{formatDate(session.submittedAt)}</td>
                  <td className="px-4 py-3 text-slate-600">{riskLabel(session.riskLevel)}</td>
                  <td className="px-4 py-3">
                    <Link
                      className="font-semibold text-teal-700 hover:text-teal-900"
                      href={`/teacher/simulations/submissions/${session.id}`}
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
          title="Todavia no hay entregas de simulaciones"
          description="Cuando los alumnos entreguen simulaciones armadas desde tu banco, van a aparecer aca."
        />
      ) : null}
    </div>
  );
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

function riskLabel(value: string | undefined) {
  if (value === "high") return "alto";
  if (value === "medium") return "medio";
  return "bajo";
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
