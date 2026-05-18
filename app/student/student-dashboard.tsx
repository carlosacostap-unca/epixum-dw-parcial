"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { AccountBar } from "../_components/account-bar";
import { useAuth } from "../_components/auth-provider";
import { RoleGate } from "../_components/role-gate";
import { EmptyState, LoadingBlock, Notice, Stat } from "../_components/ui";
import { getBrowserPocketBase } from "@/lib/pocketbase/client";
import { listStudentSimulationSessions, SIMULATION_QUESTION_BLUEPRINT } from "@/lib/pocketbase/data";
import type { SimulationSessionRecord } from "@/lib/pocketbase/types";

export function StudentDashboard() {
  return (
    <RoleGate roles={["estudiante"]}>
      <StudentDashboardContent />
    </RoleGate>
  );
}

function StudentDashboardContent() {
  const { user } = useAuth();
  const [sessions, setSessions] = useState<SimulationSessionRecord[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isStarting, setIsStarting] = useState(false);

  useEffect(() => {
    let active = true;

    async function loadSessions() {
      if (!user) return;

      try {
        const pb = getBrowserPocketBase();
        const data = await listStudentSimulationSessions(pb, user.id);

        if (active) {
          setSessions(data);
          setError(null);
        }
      } catch (err) {
        if (active) {
          setError(readErrorMessage(err, "No se pudieron cargar tus simulaciones."));
        }
      } finally {
        if (active) {
          setIsLoading(false);
        }
      }
    }

    loadSessions();

    return () => {
      active = false;
    };
  }, [user]);

  const counts = useMemo(() => {
    return {
      total: sessions.length,
      active: sessions.filter((session) => session.status === "active").length,
      submitted: sessions.filter((session) => session.status === "submitted").length,
    };
  }, [sessions]);
  const activeSession = sessions.find((session) => session.status === "active");

  async function startSimulation() {
    setIsStarting(true);
    setError(null);

    try {
      const pb = getBrowserPocketBase();
      const response = await fetch("/api/simulations/start", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${pb.authStore.token}`,
        },
      });
      const payload = (await response.json()) as { sessionId?: string; error?: string };

      if (!response.ok || !payload.sessionId) {
        throw new Error(payload.error || "No se pudo iniciar la simulacion.");
      }

      window.location.href = `/student/simulations/${payload.sessionId}`;
    } catch (err) {
      setError(readErrorMessage(err, "No se pudo iniciar la simulacion."));
      setIsStarting(false);
    }
  }

  return (
    <div className="space-y-5">
      <AccountBar />
      {isLoading ? <LoadingBlock label="Buscando simulaciones..." /> : null}
      {error ? (
        <Notice title="No se puede iniciar la simulacion" tone="amber">
          {error}
        </Notice>
      ) : null}
      <div className="grid gap-4 md:grid-cols-3">
        <Stat label="Simulaciones" value={counts.total} tone="teal" />
        <Stat label="En curso" value={counts.active} />
        <Stat label="Entregadas" value={counts.submitted} tone="teal" />
      </div>
      <section className="rounded-lg border border-slate-200 bg-white p-5">
        <div className="grid gap-5 md:grid-cols-[1fr_auto] md:items-start">
          <div>
            <h2 className="text-xl font-semibold text-slate-950">Simulacion dinamica de parcial</h2>
            <p className="mt-2 text-sm leading-6 text-slate-600">
              La simulacion se arma automaticamente desde el banco de preguntas docente al momento de comenzar.
            </p>
            <ul className="mt-4 space-y-2 text-sm text-slate-700">
              {SIMULATION_QUESTION_BLUEPRINT.map((item) => (
                <li key={item.category}>
                  {item.count} de {item.category}
                </li>
              ))}
            </ul>
          </div>
          <div className="flex flex-col gap-2">
            {activeSession ? (
              <Link
                className="inline-flex h-11 items-center justify-center rounded-md bg-slate-950 px-4 text-sm font-semibold text-white transition hover:bg-slate-800"
                href={`/student/simulations/${activeSession.id}`}
              >
                Continuar simulacion
              </Link>
            ) : null}
            <button
              className="inline-flex h-11 items-center justify-center rounded-md border border-slate-300 bg-white px-4 text-sm font-semibold text-slate-800 transition hover:bg-slate-50 disabled:opacity-50"
              type="button"
              disabled={isStarting}
              onClick={startSimulation}
            >
              {isStarting ? "Preparando..." : "Iniciar nueva simulacion"}
            </button>
          </div>
        </div>
      </section>
      {sessions.length ? (
        <div className="overflow-hidden rounded-lg border border-slate-200 bg-white">
          <table className="w-full min-w-[680px] text-left text-sm">
            <thead className="bg-slate-50 text-slate-600">
              <tr>
                <th className="px-4 py-3 font-semibold">Simulacion</th>
                <th className="px-4 py-3 font-semibold">Inicio</th>
                <th className="px-4 py-3 font-semibold">Entrega</th>
                <th className="px-4 py-3 font-semibold">Estado</th>
                <th className="px-4 py-3 font-semibold">Accion</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {sessions.map((session) => (
                <tr key={session.id}>
                  <td className="px-4 py-3 font-medium text-slate-950">{session.title}</td>
                  <td className="px-4 py-3 text-slate-600">{formatDate(session.startedAt)}</td>
                  <td className="px-4 py-3 text-slate-600">{formatDate(session.submittedAt)}</td>
                  <td className="px-4 py-3 text-slate-600">{session.status}</td>
                  <td className="px-4 py-3">
                    <Link
                      className="font-semibold text-teal-700 hover:text-teal-900"
                      href={`/student/simulations/${session.id}`}
                    >
                      {session.status === "active" ? "Continuar" : "Ver entrega"}
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : !isLoading ? (
        <EmptyState
          title="Todavia no iniciaste simulaciones"
          description="Cuando inicies una simulacion, sus preguntas se tomaran del banco disponible."
        />
      ) : null}
    </div>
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
