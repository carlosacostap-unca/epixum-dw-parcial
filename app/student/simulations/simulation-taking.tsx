"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AccountBar } from "@/app/_components/account-bar";
import { useAuth } from "@/app/_components/auth-provider";
import { FormattedContent } from "@/app/_components/formatted-content";
import { RoleGate } from "@/app/_components/role-gate";
import { LoadingBlock, Notice } from "@/app/_components/ui";
import { getBrowserPocketBase } from "@/lib/pocketbase/client";
import {
  calculateRiskLevel,
  getStudentSimulationSession,
  listSessionAnswers,
  listSessionIntegrityEvents,
  listSimulationQuestions,
  recordIntegrityEvent,
  saveSimulationAnswer,
  submitSimulationSession,
} from "@/lib/pocketbase/data";
import type { SimulationQuestionRecord, SimulationSessionRecord } from "@/lib/pocketbase/types";

type SaveState = "idle" | "saving" | "saved" | "error";

const TYPING_SPEED_THRESHOLD = 12;

export function SimulationTaking({ sessionId }: { sessionId: string }) {
  return (
    <RoleGate roles={["estudiante"]}>
      <SimulationTakingContent sessionId={sessionId} />
    </RoleGate>
  );
}

function SimulationTakingContent({ sessionId }: { sessionId: string }) {
  const { user } = useAuth();
  const [session, setSession] = useState<SimulationSessionRecord | null>(null);
  const [questions, setQuestions] = useState<SimulationQuestionRecord[]>([]);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [saveState, setSaveState] = useState<SaveState>("idle");
  const [error, setError] = useState<string | null>(null);
  const [monitoringAccepted, setMonitoringAccepted] = useState(false);
  const [monitoringWarning, setMonitoringWarning] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const saveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const hiddenSinceRef = useRef<number | null>(null);
  const typingRef = useRef<Record<string, TypingState>>({});
  const isSubmitted = session?.status === "submitted";
  const canShowSimulation = Boolean(session && !error && (isSubmitted || monitoringAccepted));

  useEffect(() => {
    let active = true;

    async function loadSimulation() {
      if (!user) return;

      try {
        const pb = getBrowserPocketBase();
        const [loadedSession, loadedQuestions] = await Promise.all([
          getStudentSimulationSession(pb, sessionId, user.id),
          listSimulationQuestions(pb, sessionId),
        ]);
        const existingAnswers = await listSessionAnswers(pb, loadedSession.id);

        if (!active) return;

        setSession(loadedSession);
        setQuestions(orderQuestions(loadedQuestions, loadedSession.questionOrder, loadedSession.id));
        setAnswers(Object.fromEntries(existingAnswers.map((answer) => [answer.question, answer.answerText || ""])));
        setMonitoringAccepted(loadedSession.status === "submitted");
        setMonitoringWarning(null);
        typingRef.current = {};
        setError(null);
      } catch (err) {
        if (active) {
          setError(readErrorMessage(err, "No se pudo abrir la simulacion."));
        }
      } finally {
        if (active) {
          setIsLoading(false);
        }
      }
    }

    loadSimulation();

    return () => {
      active = false;
    };
  }, [sessionId, user]);

  const recordEvent = useCallback(
    async (
      type: Parameters<typeof recordIntegrityEvent>[1]["type"],
      severity: Parameters<typeof recordIntegrityEvent>[1]["severity"],
      metadata?: Record<string, unknown>,
    ) => {
      if (!session || session.status !== "active") return null;

      return recordIntegrityEvent(getBrowserPocketBase(), {
        sessionId: session.id,
        type,
        severity,
        metadata,
      });
    },
    [session],
  );

  const handleSubmit = useCallback(async () => {
    if (!session || isSubmitting || session.status === "submitted") return;

    if (saveTimerRef.current) {
      clearTimeout(saveTimerRef.current);
      saveTimerRef.current = null;
    }

    setIsSubmitting(true);
    setError(null);

    try {
      const pb = getBrowserPocketBase();

      await Promise.all(
        questions.map((question) =>
          saveSimulationAnswer(pb, {
            sessionId: session.id,
            questionId: question.id,
            answerText: answers[question.id] || "",
          }),
        ),
      );

      const integrityEvents = await listSessionIntegrityEvents(pb, session.id);
      const riskLevel = calculateRiskLevel(integrityEvents);
      const submitted = await submitSimulationSession(pb, session.id, "manual", riskLevel);
      setSession(submitted);
      setSaveState("saved");
    } catch (err) {
      setError(readErrorMessage(err, "No se pudo entregar la simulacion."));
    } finally {
      setIsSubmitting(false);
    }
  }, [answers, isSubmitting, questions, session]);

  useEffect(() => {
    if (!session || session.status !== "active" || !monitoringAccepted) return;

    function markLost(source: string) {
      if (hiddenSinceRef.current !== null) return;

      hiddenSinceRef.current = Date.now();
      setMonitoringWarning("Volve a la simulacion. La perdida de foco quedo registrada.");
      void recordEvent("visibility_lost", "low", { source });
    }

    function markRestored(source: string) {
      if (hiddenSinceRef.current === null) return;

      const hiddenDurationMs = Date.now() - hiddenSinceRef.current;
      hiddenSinceRef.current = null;
      setMonitoringWarning(null);
      void recordEvent("visibility_restored", "low", { source, hiddenDurationMs });
    }

    function handleVisibilityChange() {
      if (document.hidden) {
        markLost("visibility_hidden");
      } else {
        markRestored("visibility_visible");
      }
    }

    window.addEventListener("blur", () => markLost("window_blur"));
    window.addEventListener("focus", () => markRestored("window_focus"));
    document.addEventListener("visibilitychange", handleVisibilityChange);

    return () => {
      window.removeEventListener("blur", () => markLost("window_blur"));
      window.removeEventListener("focus", () => markRestored("window_focus"));
      document.removeEventListener("visibilitychange", handleVisibilityChange);
    };
  }, [monitoringAccepted, recordEvent, session]);

  const answeredCount = useMemo(() => {
    return questions.filter((question) => answers[question.id]?.trim()).length;
  }, [answers, questions]);

  function updateAnswer(questionId: string, value: string, eventTime: number) {
    if (!session || isSubmitted) return;

    trackTyping(questionId, value, eventTime);
    setAnswers((current) => ({ ...current, [questionId]: value }));
    setSaveState("saving");

    if (saveTimerRef.current) {
      clearTimeout(saveTimerRef.current);
    }

    saveTimerRef.current = setTimeout(async () => {
      try {
        await saveSimulationAnswer(getBrowserPocketBase(), {
          sessionId: session.id,
          questionId,
          answerText: value,
        });
        setSaveState("saved");
      } catch (err) {
        setSaveState("error");
        setError(readErrorMessage(err, "No se pudo guardar la respuesta."));
      }
    }, 700);
  }

  function trackTyping(questionId: string, value: string, eventTime: number) {
    if (!session?.typingAnalysis || !session || isSubmitted) return;

    const now = Math.round(eventTime);
    const previous = typingRef.current[questionId] ?? {
      lastValue: answers[questionId] || "",
      lastAt: now,
      windowStartAt: now,
      windowStartLength: answers[questionId]?.length || 0,
      anomalyReported: false,
    };
    const windowStartLength =
      value.length < previous.windowStartLength ? previous.lastValue.length : previous.windowStartLength;
    const windowStartAt = value.length < previous.windowStartLength ? previous.lastAt : previous.windowStartAt;
    const elapsedMs = Math.max(now - windowStartAt, 1);
    const chars = Math.max(value.length - windowStartLength, 0);
    const charsPerSecond = chars / (elapsedMs / 1000);

    typingRef.current[questionId] = {
      lastValue: value,
      lastAt: now,
      windowStartAt,
      windowStartLength,
      anomalyReported: previous.anomalyReported,
    };

    if (previous.anomalyReported || chars < 20 || elapsedMs < 500 || charsPerSecond <= TYPING_SPEED_THRESHOLD) {
      return;
    }

    typingRef.current[questionId].anomalyReported = true;
    setMonitoringWarning("Se registro una velocidad de escritura inusualmente alta.");
    void recordEvent("typing_anomaly", "medium", {
      questionId,
      chars,
      elapsedMs,
      charsPerSecond: Number(charsPerSecond.toFixed(2)),
    });
  }

  function handlePaste(questionId: string) {
    if (!session || isSubmitted) return;

    setMonitoringWarning("Se registro un intento de pegado en una respuesta.");
    void recordEvent("paste_attempt", "medium", { questionId });
  }

  if (isLoading) {
    return <LoadingBlock label="Preparando simulacion..." />;
  }

  return (
    <div className="space-y-5">
      <AccountBar />
      {error ? (
        <Notice title="No se puede continuar" tone="rose">
          {error}
        </Notice>
      ) : null}
      {session ? (
        <section className="rounded-lg border border-slate-200 bg-white p-5">
          <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
            <div>
              <h2 className="text-2xl font-semibold text-slate-950">{session.title}</h2>
              <dl className="mt-4 grid gap-3 text-sm text-slate-600 sm:grid-cols-2">
                <div>
                  <dt className="font-semibold text-slate-900">Inicio</dt>
                  <dd>{formatDate(session.startedAt)}</dd>
                </div>
                <div>
                  <dt className="font-semibold text-slate-900">Entrega</dt>
                  <dd>{formatDate(session.submittedAt)}</dd>
                </div>
              </dl>
            </div>
            <div className="rounded-lg border border-slate-200 bg-slate-50 p-4 text-sm text-slate-700">
              <p className="font-semibold text-slate-950">
                {answeredCount} / {questions.length} respondidas
              </p>
              <p className="mt-1">{saveLabel(saveState)}</p>
            </div>
          </div>
        </section>
      ) : null}
      {monitoringWarning ? (
        <Notice title="Aviso de monitoreo" tone="amber">
          {monitoringWarning}
        </Notice>
      ) : null}
      {session && !error && !isSubmitted && !monitoringAccepted ? (
        <section className="rounded-lg border border-amber-200 bg-amber-50 p-5 text-amber-950">
          <h2 className="text-lg font-semibold">Aviso simple de monitoreo</h2>
          <p className="mt-2 text-sm leading-6">
            Durante esta simulacion se registraran eventos de integridad como foco de pantalla, intentos de pegado y
            velocidad de escritura.
          </p>
          <button
            className="mt-4 inline-flex h-10 items-center justify-center rounded-md bg-slate-950 px-4 text-sm font-semibold text-white transition hover:bg-slate-800"
            type="button"
            onClick={() => setMonitoringAccepted(true)}
          >
            Comenzar simulacion
          </button>
        </section>
      ) : null}
      {session && !error && monitoringAccepted && !isSubmitted ? (
        <Notice title="Monitoreo activo">
          Se registraran senales de integridad para revision docente. Estas senales no son una decision automatica
          sobre fraude.
        </Notice>
      ) : null}
      {canShowSimulation ? (
        <>
          {isSubmitted ? (
            <Notice title="Simulacion entregada">
              Tu entrega quedo registrada y las respuestas ya no se pueden editar.
            </Notice>
          ) : null}
          <section className="space-y-4">
            {questions.map((question, index) => (
              <article key={question.id} className="rounded-lg border border-slate-200 bg-white p-5">
                <label className="space-y-3">
                  <span className="block text-sm font-semibold uppercase text-teal-700">
                    Pregunta {index + 1} - {question.categoryName}
                  </span>
                  <FormattedContent className="text-slate-950" value={question.prompt} />
                  <textarea
                    className="min-h-36 w-full resize-y rounded-md border border-slate-300 px-3 py-2 text-sm outline-none focus:border-teal-600 disabled:bg-slate-50"
                    disabled={isSubmitted}
                    value={answers[question.id] || ""}
                    onChange={(event) => updateAnswer(question.id, event.target.value, event.timeStamp)}
                    onPaste={() => handlePaste(question.id)}
                    placeholder="Escribe tu respuesta"
                  />
                </label>
              </article>
            ))}
          </section>
          <div className="flex justify-end">
            <button
              className="inline-flex h-11 items-center justify-center rounded-md bg-slate-950 px-4 text-sm font-semibold text-white transition hover:bg-slate-800 disabled:opacity-50"
              type="button"
              disabled={isSubmitting || isSubmitted}
              onClick={handleSubmit}
            >
              {isSubmitting ? "Entregando..." : "Entregar simulacion"}
            </button>
          </div>
        </>
      ) : null}
    </div>
  );
}

type TypingState = {
  lastValue: string;
  lastAt: number;
  windowStartAt: number;
  windowStartLength: number;
  anomalyReported: boolean;
};

function orderQuestions(questions: SimulationQuestionRecord[], mode: SimulationSessionRecord["questionOrder"], seed: string) {
  const ordered = [...questions].sort((first, second) => first.order - second.order);

  if (mode !== "randomized") {
    return ordered;
  }

  return ordered
    .map((question) => ({ question, value: hash(`${seed}:${question.id}`) }))
    .sort((first, second) => first.value - second.value)
    .map((item) => item.question);
}

function hash(value: string) {
  let result = 0;

  for (let index = 0; index < value.length; index += 1) {
    result = (result * 31 + value.charCodeAt(index)) >>> 0;
  }

  return result;
}

function saveLabel(state: SaveState) {
  if (state === "saving") return "Guardando respuestas...";
  if (state === "saved") return "Respuestas guardadas.";
  if (state === "error") return "Hay respuestas sin guardar.";
  return "Aun no hay cambios por guardar.";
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
  const response = typeof error === "object" && error !== null && "response" in error ? error.response : null;

  if (response && typeof response === "object" && "message" in response && typeof response.message === "string") {
    return response.message;
  }

  if (error instanceof Error && error.message) {
    return error.message;
  }

  return fallback;
}
