import PocketBase from "pocketbase";
import { createAiPreevaluation } from "@/lib/pocketbase/data";
import { collections, resolveUserRole, type UserRecord } from "@/lib/pocketbase/types";

const DEFAULT_MODEL = "gpt-5.4-mini";

type PreevaluationOutput = {
  suggestedScore: number;
  summary: string;
  strengths: string[];
  improvements: string[];
  questionObservations: Array<{
    questionId: string;
    categoryName: string;
    observation: string;
    suggestedReview: string;
  }>;
  suggestedFollowUp: string;
  warnings: string[];
};

export async function POST(
  request: Request,
  { params }: { params: Promise<{ sessionId: string }> },
) {
  try {
    const { sessionId } = await params;
    const teacher = await authenticateTeacher(request);
    const adminPb = await getAdminPocketBase();
    const session = await adminPb.collection(collections.simulationSessions).getOne(sessionId);

    if (session.teacher !== teacher.id || session.status !== "submitted") {
      return Response.json({ error: "No se puede preevaluar esta entrega." }, { status: 403 });
    }

    const context = await buildSubmissionContext(adminPb, sessionId);
    const model = process.env.OPENAI_PREEVALUATION_MODEL || DEFAULT_MODEL;
    const output = normalizePreevaluationOutput(await generatePreevaluation(model, context));
    const saved = await createAiPreevaluation(adminPb, {
      sessionId,
      teacherId: teacher.id,
      model,
      ...output,
      raw: output,
    });

    return Response.json(saved);
  } catch (error) {
    const message = error instanceof Error && error.message ? error.message : "No se pudo generar la preevaluacion.";
    return Response.json({ error: message }, { status: 500 });
  }
}

async function authenticateTeacher(request: Request) {
  const token = request.headers.get("authorization")?.replace(/^Bearer\s+/i, "").trim();

  if (!token) {
    throw new Error("No se recibio una sesion valida.");
  }

  const pb = new PocketBase(getPocketBaseUrl());
  pb.autoCancellation(false);
  pb.authStore.save(token, null);
  const auth = await pb.collection(collections.users).authRefresh<UserRecord>();
  const role = resolveUserRole(auth.record);

  if (role !== "docente" && role !== "admin") {
    throw new Error("Solo los docentes pueden generar preevaluaciones.");
  }

  return auth.record;
}

async function getAdminPocketBase() {
  const pb = new PocketBase(getPocketBaseUrl());
  pb.autoCancellation(false);
  const email = process.env.POCKETBASE_ADMIN_EMAIL;
  const password = process.env.POCKETBASE_ADMIN_PASSWORD;

  if (!email || !password) {
    throw new Error("Faltan credenciales administrativas de PocketBase.");
  }

  await pb.collection("_superusers").authWithPassword(email, password);
  return pb;
}

function getPocketBaseUrl() {
  const url = process.env.POCKETBASE_URL || process.env.NEXT_PUBLIC_POCKETBASE_URL;

  if (!url) {
    throw new Error("Falta configurar POCKETBASE_URL.");
  }

  return url.replace(/\/$/, "");
}

async function buildSubmissionContext(pb: PocketBase, sessionId: string) {
  const [questions, answers] = await Promise.all([
    pb.collection(collections.simulationQuestions).getFullList({
      filter: `session = "${sessionId}"`,
      sort: "order",
      expand: "bankQuestion",
    }),
    pb.collection(collections.simulationAnswers).getFullList({
      filter: `session = "${sessionId}"`,
    }),
  ]);
  const answersByQuestion = new Map(answers.map((answer) => [answer.question, answer.answerText || ""]));

  return questions.map((question, index) => ({
    number: index + 1,
    questionId: question.id,
    categoryName: question.categoryName || "",
    type: question.type || "Para desarrollar",
    prompt: question.prompt || "",
    studentAnswer: answersByQuestion.get(question.id) || "",
    expectedSolution: question.expand?.bankQuestion?.solution || "",
  }));
}

async function generatePreevaluation(model: string, context: Awaited<ReturnType<typeof buildSubmissionContext>>) {
  const apiKey = process.env.OPENAI_API_KEY;

  if (!apiKey) {
    throw new Error("Falta OPENAI_API_KEY en el entorno.");
  }

  const response = await fetch("https://api.openai.com/v1/responses", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model,
      input: [
        {
          role: "developer",
          content: [
            {
              type: "input_text",
              text:
                "Actua como asistente docente de Diseno Web. Genera una preevaluacion breve, concreta y revisable por un docente. Incluye una nota numerica sugerida de 0 a 10, donde 0 es ausencia total de respuesta pertinente y 10 es una respuesta excelente segun la consigna y la solucion esperada. No afirmes fraude. Usa la solucion esperada solo como criterio de contraste.",
            },
          ],
        },
        {
          role: "user",
          content: [
            {
              type: "input_text",
              text: JSON.stringify({ questions: context }, null, 2),
            },
          ],
        },
      ],
      max_output_tokens: 1800,
      text: {
        format: {
          type: "json_schema",
          name: "submission_preevaluation",
          strict: true,
          schema: {
            type: "object",
            additionalProperties: false,
            required: [
              "suggestedScore",
              "summary",
              "strengths",
              "improvements",
              "questionObservations",
              "suggestedFollowUp",
              "warnings",
            ],
            properties: {
              suggestedScore: { type: "number", minimum: 0, maximum: 10 },
              summary: { type: "string" },
              strengths: { type: "array", items: { type: "string" } },
              improvements: { type: "array", items: { type: "string" } },
              questionObservations: {
                type: "array",
                items: {
                  type: "object",
                  additionalProperties: false,
                  required: ["questionId", "categoryName", "observation", "suggestedReview"],
                  properties: {
                    questionId: { type: "string" },
                    categoryName: { type: "string" },
                    observation: { type: "string" },
                    suggestedReview: { type: "string" },
                  },
                },
              },
              suggestedFollowUp: { type: "string" },
              warnings: { type: "array", items: { type: "string" } },
            },
          },
        },
      },
    }),
  });
  const payload = await response.json();

  if (!response.ok) {
    throw new Error(payload?.error?.message || "OpenAI no pudo generar la preevaluacion.");
  }

  return parsePreevaluationOutput(payload);
}

function parsePreevaluationOutput(payload: Record<string, unknown>): PreevaluationOutput {
  const outputText =
    typeof payload.output_text === "string"
      ? payload.output_text
      : (payload.output as Array<{ content?: Array<{ type?: string; text?: string }> }> | undefined)
          ?.flatMap((item) => item.content ?? [])
          .find((item) => item.type === "output_text")?.text;

  if (!outputText) {
    throw new Error("OpenAI no devolvio una preevaluacion interpretable.");
  }

  return JSON.parse(outputText) as PreevaluationOutput;
}

function normalizePreevaluationOutput(output: PreevaluationOutput): PreevaluationOutput {
  return {
    ...output,
    suggestedScore: clampScore(output.suggestedScore),
  };
}

function clampScore(value: number) {
  const parsed = Number(value);

  if (!Number.isFinite(parsed)) {
    return 0;
  }

  return Math.min(10, Math.max(0, Number(parsed.toFixed(1))));
}
