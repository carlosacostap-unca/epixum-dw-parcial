"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";
import { AccountBar } from "@/app/_components/account-bar";
import { useAuth } from "@/app/_components/auth-provider";
import { FormattedContent } from "@/app/_components/formatted-content";
import { RoleGate } from "@/app/_components/role-gate";
import { EmptyState, LoadingBlock, Notice, Stat } from "@/app/_components/ui";
import { getBrowserPocketBase } from "@/lib/pocketbase/client";
import {
  createTeacherReviewNote,
  getTeacherSimulationSubmission,
  listSessionAnswers,
  listSessionCameraSnapshots,
  listSessionIntegrityEvents,
  listSessionAiPreevaluations,
  listTeacherReviewNotes,
  type SimulationAnswerWithQuestion,
  type SimulationSessionWithStudent,
  type TeacherReviewNoteWithTeacher,
} from "@/lib/pocketbase/data";
import type {
  AiPreevaluationRecord,
  CameraSnapshotRecord,
  IntegrityEventRecord,
  RiskLevel,
  UserRecord,
} from "@/lib/pocketbase/types";

type ReportData = {
  session: SimulationSessionWithStudent;
  answers: SimulationAnswerWithQuestion[];
  events: IntegrityEventRecord[];
  snapshots: Array<CameraSnapshotRecord & { imageUrl: string }>;
  notes: TeacherReviewNoteWithTeacher[];
  preevaluations: AiPreevaluationRecord[];
};

export function SubmissionReport({ sessionId }: { sessionId: string }) {
  return (
    <RoleGate roles={["docente", "admin"]}>
      <SubmissionReportContent sessionId={sessionId} />
    </RoleGate>
  );
}

function SubmissionReportContent({ sessionId }: { sessionId: string }) {
  const { user } = useAuth();
  const [report, setReport] = useState<ReportData | null>(null);
  const [note, setNote] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSavingNote, setIsSavingNote] = useState(false);
  const [isGeneratingPreevaluation, setIsGeneratingPreevaluation] = useState(false);

  useEffect(() => {
    let active = true;

    async function loadReport() {
      if (!user) return;

      try {
        const pb = getBrowserPocketBase();
        const [session, answers, events, snapshots, notes, preevaluations] = await Promise.all([
          getTeacherSimulationSubmission(pb, user.id, sessionId),
          listSessionAnswers(pb, sessionId),
          listSessionIntegrityEvents(pb, sessionId),
          listSessionCameraSnapshots(pb, sessionId),
          listTeacherReviewNotes(pb, sessionId),
          listSessionAiPreevaluations(pb, sessionId),
        ]);

        if (!active) return;

        setReport({
          session,
          answers,
          events,
          snapshots: snapshots.map((snapshot) => ({
            ...snapshot,
            imageUrl: pb.files.getURL(snapshot, snapshot.image),
          })),
          notes,
          preevaluations,
        });
        setError(null);
      } catch (err) {
        if (active) {
          setError(readErrorMessage(err, "No se pudo cargar el reporte de entrega."));
        }
      } finally {
        if (active) {
          setIsLoading(false);
        }
      }
    }

    loadReport();

    return () => {
      active = false;
    };
  }, [sessionId, user]);

  const eventSummary = useMemo(() => {
    const events = report?.events ?? [];

    return {
      total: events.length,
      high: events.filter((event) => event.severity === "high").length,
      medium: events.filter((event) => event.severity === "medium").length,
      focusLosses: events.filter((event) => event.type === "visibility_lost").length,
    };
  }, [report]);

  async function handleSaveNote(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setSuccess(null);

    if (!user || !report) return;

    const cleanNote = note.trim();

    if (!cleanNote) {
      setError("Escribe una nota antes de guardarla.");
      return;
    }

    setIsSavingNote(true);

    try {
      const pb = getBrowserPocketBase();
      await createTeacherReviewNote(pb, {
        sessionId: report.session.id,
        teacherId: user.id,
        note: cleanNote,
      });
      const notes = await listTeacherReviewNotes(pb, report.session.id);
      setReport((current) => (current ? { ...current, notes } : current));
      setNote("");
      setSuccess("Nota docente guardada.");
    } catch (err) {
      setError(readErrorMessage(err, "No se pudo guardar la nota docente."));
    } finally {
      setIsSavingNote(false);
    }
  }

  async function handleGeneratePreevaluation() {
    setError(null);
    setSuccess(null);

    if (!report) return;

    setIsGeneratingPreevaluation(true);

    try {
      const pb = getBrowserPocketBase();
      const response = await fetch(`/api/simulations/${report.session.id}/preevaluate`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${pb.authStore.token}`,
        },
      });
      const payload = (await response.json()) as AiPreevaluationRecord | { error?: string };

      if (!response.ok || "error" in payload) {
        throw new Error(payload.error || "No se pudo generar la preevaluacion.");
      }

      const savedPreevaluation = payload as AiPreevaluationRecord;
      setReport((current) =>
        current ? { ...current, preevaluations: [savedPreevaluation, ...current.preevaluations] } : current,
      );
      setSuccess("Preevaluacion con IA generada.");
    } catch (err) {
      setError(readErrorMessage(err, "No se pudo generar la preevaluacion con IA."));
    } finally {
      setIsGeneratingPreevaluation(false);
    }
  }

  if (isLoading) {
    return <LoadingBlock label="Cargando reporte..." />;
  }

  return (
    <div className="space-y-5">
      <AccountBar />
      {error ? (
        <Notice title="Hay algo para revisar" tone="rose">
          {error}
        </Notice>
      ) : null}
      {success ? <Notice title="Cambios guardados">{success}</Notice> : null}
      {report ? (
        <>
          <section className="rounded-lg border border-slate-200 bg-white p-5">
            <div className="grid gap-5 md:grid-cols-[1fr_auto] md:items-start">
              <div>
                <p className="text-sm font-semibold uppercase text-teal-700">{report.session.title}</p>
                <h2 className="mt-2 text-2xl font-semibold text-slate-950">
                  {userLabel(report.session.expand?.student)}
                </h2>
                <p className="mt-1 text-sm text-slate-600">{report.session.expand?.student?.email || "Sin email"}</p>
              </div>
              <RiskBadge risk={report.session.riskLevel || "low"} />
            </div>
            <dl className="mt-5 grid gap-4 text-sm text-slate-600 md:grid-cols-4">
              <div>
                <dt className="font-semibold text-slate-900">Inicio</dt>
                <dd className="mt-1">{formatDate(report.session.startedAt)}</dd>
              </div>
              <div>
                <dt className="font-semibold text-slate-900">Entrega</dt>
                <dd className="mt-1">{formatDate(report.session.submittedAt)}</dd>
              </div>
              <div>
                <dt className="font-semibold text-slate-900">Modo</dt>
                <dd className="mt-1">{report.session.submissionMode || "manual"}</dd>
              </div>
              <div>
                <dt className="font-semibold text-slate-900">Estado</dt>
                <dd className="mt-1">{report.session.status}</dd>
              </div>
            </dl>
          </section>
          <div className="grid gap-4 md:grid-cols-4">
            <Stat label="Eventos" value={eventSummary.total} />
            <Stat label="Severidad media" value={eventSummary.medium} tone={eventSummary.medium ? "amber" : "slate"} />
            <Stat label="Severidad alta" value={eventSummary.high} tone={eventSummary.high ? "rose" : "slate"} />
            <Stat label="Perdidas de foco" value={eventSummary.focusLosses} />
          </div>
          <section className="rounded-lg border border-slate-200 bg-white p-5">
            <h2 className="text-xl font-semibold text-slate-950">Respuestas</h2>
            <div className="mt-4 space-y-4">
              {report.answers.length ? (
                report.answers.map((answer, index) => (
                  <article key={answer.id} className="rounded-lg border border-slate-200 p-4">
                    <p className="text-sm font-semibold uppercase text-teal-700">Pregunta {index + 1}</p>
                    <div className="mt-2">
                      <FormattedContent value={answer.expand?.question?.prompt || "Pregunta sin enunciado"} />
                    </div>
                    <div className="mt-3 rounded-md bg-slate-50 p-3">
                      <FormattedContent value={answer.answerText || "Sin respuesta"} />
                    </div>
                  </article>
                ))
              ) : (
                <EmptyState
                  title="No hay respuestas guardadas"
                  description="Esta entrega no tiene respuestas asociadas para mostrar."
                />
              )}
            </div>
          </section>
          <section className="rounded-lg border border-slate-200 bg-white p-5">
            <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
              <div>
                <h2 className="text-xl font-semibold text-slate-950">Preevaluacion con IA</h2>
                <p className="mt-2 text-sm leading-6 text-slate-600">
                  Es una lectura preliminar para orientar la revision docente. No es una nota final ni una decision
                  automatica.
                </p>
              </div>
              <button
                className="inline-flex h-10 items-center justify-center rounded-md bg-slate-950 px-4 text-sm font-semibold text-white transition hover:bg-slate-800 disabled:opacity-50"
                type="button"
                disabled={isGeneratingPreevaluation}
                onClick={handleGeneratePreevaluation}
              >
                {isGeneratingPreevaluation
                  ? "Generando..."
                  : report.preevaluations.length
                    ? "Regenerar preevaluacion"
                    : "Generar preevaluacion"}
              </button>
            </div>
            {report.preevaluations.length ? (
              <AiPreevaluationView preevaluation={report.preevaluations[0]} />
            ) : (
              <EmptyState
                title="Sin preevaluacion generada"
                description="Genera una primera lectura asistida cuando quieras acelerar la revision inicial."
              />
            )}
          </section>
          <section className="rounded-lg border border-slate-200 bg-white p-5">
            <h2 className="text-xl font-semibold text-slate-950">Capturas de camara</h2>
            {report.snapshots.length ? (
              <div className="mt-4 grid gap-4 md:grid-cols-3">
                {report.snapshots.map((snapshot) => (
                  <figure key={snapshot.id} className="rounded-lg border border-slate-200 p-3">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      alt={`Captura de camara del ${formatDate(snapshot.capturedAt)}`}
                      className="aspect-video w-full rounded-md bg-slate-100 object-cover"
                      src={snapshot.imageUrl}
                    />
                    <figcaption className="mt-2 text-sm text-slate-600">{formatDate(snapshot.capturedAt)}</figcaption>
                  </figure>
                ))}
              </div>
            ) : (
              <EmptyState
                title="No hay capturas para esta entrega"
                description="Si la simulacion no tenia camara activada o todavia no se alcanzo el intervalo de captura, no habra imagenes."
              />
            )}
          </section>
          <section className="rounded-lg border border-slate-200 bg-white p-5">
            <h2 className="text-xl font-semibold text-slate-950">Linea de tiempo de integridad</h2>
            {report.events.length ? (
              <ol className="mt-4 divide-y divide-slate-100">
                {report.events.map((event) => (
                  <li key={event.id} className="grid gap-3 py-4 md:grid-cols-[180px_1fr_auto]">
                    <p className="text-sm text-slate-600">{formatDate(event.occurredAt)}</p>
                    <div>
                      <p className="font-semibold text-slate-950">{eventLabel(event.type)}</p>
                      {event.metadata ? (
                        <p className="mt-1 break-words text-sm text-slate-600">{metadataLabel(event.metadata)}</p>
                      ) : null}
                    </div>
                    <RiskBadge risk={event.severity} />
                  </li>
                ))}
              </ol>
            ) : (
              <EmptyState
                title="Sin eventos registrados"
                description="No se registraron eventos sospechosos o de monitoreo para esta entrega."
              />
            )}
          </section>
          <section className="rounded-lg border border-slate-200 bg-white p-5">
            <h2 className="text-xl font-semibold text-slate-950">Notas docentes</h2>
            <form className="mt-4 space-y-3" onSubmit={handleSaveNote}>
              <textarea
                className="min-h-24 w-full resize-y rounded-md border border-slate-300 px-3 py-2 text-sm outline-none focus:border-teal-600"
                value={note}
                onChange={(event) => setNote(event.target.value)}
                placeholder="Agregar observaciones para la revision"
              />
              <div className="flex justify-end">
                <button
                  className="inline-flex h-10 items-center justify-center rounded-md bg-slate-950 px-4 text-sm font-semibold text-white transition hover:bg-slate-800 disabled:opacity-50"
                  type="submit"
                  disabled={isSavingNote}
                >
                  {isSavingNote ? "Guardando..." : "Guardar nota"}
                </button>
              </div>
            </form>
            {report.notes.length ? (
              <div className="mt-4 space-y-3">
                {report.notes.map((item) => (
                  <article key={item.id} className="rounded-lg border border-slate-200 p-4">
                    <p className="text-sm font-semibold text-slate-950">{userLabel(item.expand?.teacher)}</p>
                    <p className="mt-1 text-xs text-slate-500">{formatDate(item.reviewedAt)}</p>
                    <div className="mt-3">
                      <FormattedContent value={item.note} />
                    </div>
                  </article>
                ))}
              </div>
            ) : (
              <p className="mt-4 text-sm text-slate-600">Todavia no hay notas docentes para esta entrega.</p>
            )}
          </section>
        </>
      ) : !error ? (
        <EmptyState title="Reporte no disponible" description="No se encontro la entrega solicitada." />
      ) : null}
    </div>
  );
}

function AiPreevaluationView({ preevaluation }: { preevaluation: AiPreevaluationRecord }) {
  return (
    <div className="mt-5 space-y-4">
      <div className="rounded-lg border border-teal-200 bg-teal-50 p-4 text-sm leading-6 text-teal-950">
        <div className="grid gap-4 md:grid-cols-[auto_1fr] md:items-start">
          {typeof preevaluation.suggestedScore === "number" ? (
            <div className="rounded-lg border border-teal-300 bg-white px-4 py-3 text-center text-teal-950">
              <p className="text-xs font-semibold uppercase text-teal-700">Nota sugerida</p>
              <p className="mt-1 text-3xl font-semibold">{formatScore(preevaluation.suggestedScore)}</p>
              <p className="text-xs text-teal-700">sobre 10</p>
            </div>
          ) : null}
          <div>
            <p className="font-semibold">Resumen</p>
            <FormattedContent className="mt-2" value={preevaluation.summary} />
          </div>
        </div>
        <p className="mt-3 text-xs text-teal-800">
          La nota es una sugerencia revisable por el docente. Modelo: {preevaluation.model} · Generada:{" "}
          {formatDate(preevaluation.generatedAt)}
        </p>
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        <ListPanel title="Fortalezas" items={preevaluation.strengths ?? []} />
        <ListPanel title="Aspectos a revisar" items={preevaluation.improvements ?? []} />
      </div>
      {preevaluation.questionObservations?.length ? (
        <div className="space-y-3">
          <h3 className="font-semibold text-slate-950">Observaciones por pregunta</h3>
          {preevaluation.questionObservations.map((item, index) => (
            <article key={`${item.questionId}-${index}`} className="rounded-lg border border-slate-200 p-4">
              <p className="text-sm font-semibold uppercase text-teal-700">
                Pregunta {index + 1} - {item.categoryName}
              </p>
              <FormattedContent className="mt-2" value={item.observation} />
              <div className="mt-2">
                <p className="text-sm font-semibold text-slate-900">Sugerencia</p>
                <FormattedContent className="mt-1" value={item.suggestedReview} />
              </div>
            </article>
          ))}
        </div>
      ) : null}
      <div className="rounded-lg border border-slate-200 bg-slate-50 p-4 text-sm leading-6 text-slate-700">
        <p className="font-semibold text-slate-950">Siguiente paso sugerido</p>
        <FormattedContent className="mt-2" value={preevaluation.suggestedFollowUp} />
      </div>
      {preevaluation.warnings?.length ? <ListPanel title="Advertencias" items={preevaluation.warnings} /> : null}
    </div>
  );
}

function ListPanel({ title, items }: { title: string; items: string[] }) {
  return (
    <div className="rounded-lg border border-slate-200 p-4">
      <p className="font-semibold text-slate-950">{title}</p>
      {items.length ? (
        <ul className="mt-3 space-y-3">
          {items.map((item, index) => (
            <li key={`${title}-${index}`}>
              <FormattedContent value={item} />
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-3 text-sm text-slate-600">Sin elementos destacados.</p>
      )}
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
  if (risk === "high") return "riesgo alto";
  if (risk === "medium") return "riesgo medio";
  return "riesgo bajo";
}

function formatScore(value: number) {
  return Number.isInteger(value) ? String(value) : value.toFixed(1);
}

function eventLabel(type: IntegrityEventRecord["type"]) {
  const labels: Record<IntegrityEventRecord["type"], string> = {
    camera_available: "Camara disponible",
    camera_denied: "Camara denegada",
    camera_unavailable: "Camara no disponible",
    visibility_lost: "Perdida de foco",
    visibility_restored: "Foco restaurado",
    paste_attempt: "Intento de pegado",
    typing_anomaly: "Velocidad de escritura inusual",
  };

  return labels[type];
}

function metadataLabel(metadata: Record<string, unknown>) {
  const entries = Object.entries(metadata);

  if (!entries.length) {
    return "Sin metadatos adicionales";
  }

  return entries.map(([key, value]) => `${key}: ${String(value)}`).join(" | ");
}

function userLabel(user: UserRecord | undefined) {
  if (!user) return "Usuario sin datos";

  return (
    String(user.name || "").trim() ||
    [user.firstName, user.lastName].filter(Boolean).join(" ").trim() ||
    user.email ||
    "Usuario"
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
