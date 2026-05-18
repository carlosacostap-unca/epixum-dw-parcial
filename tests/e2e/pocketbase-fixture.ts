import fs from "node:fs";
import path from "node:path";
import PocketBase, { type RecordModel } from "pocketbase";

type TestAuth = {
  token: string;
  record: RecordModel;
};

export type E2ESeed = {
  runId: string;
  lowSessionId: string;
  highSessionId: string;
  teacherBankCategoryName: string;
  teacherBankQuestionPrompt: string;
  teacherBankQuestionSolution: string;
  otherTeacherCategoryName: string;
  otherTeacherQuestionPrompt: string;
  teacher: TestAuth;
  otherTeacher: TestAuth;
  student: TestAuth;
  otherStudent: TestAuth;
  lowStudentName: string;
  highStudentName: string;
  simulationTitle: string;
  answerText: string;
};

const password = "Playwright-test-12345";
let simulationStudentSequence = 0;

export async function createE2ESeed(): Promise<E2ESeed> {
  loadEnvFile(path.join(process.cwd(), ".env.local"));

  const pb = await getAdminPocketBase();
  const runId = `pw-${Date.now()}`;
  const simulationTitle = `Playwright Simulacion ${runId}`;
  const teacher = await createUser(pb, runId, "docente", "Docente Playwright");
  const otherTeacher = await createUser(pb, runId, "docente", "Docente Aislado");
  const student = await createUser(pb, runId, "estudiante", "Alumno Playwright Bajo");
  const otherStudent = await createUser(pb, runId, "estudiante", "Alumno Playwright Alto");
  const now = new Date();
  const submittedAt = new Date(now.getTime() - 2 * 60 * 1000).toISOString();
  const startedAt = new Date(now.getTime() - 20 * 60 * 1000).toISOString();
  const bank = await createRequiredBank(pb, teacher.record.id, runId);
  const lowSession = await createSubmittedSession(pb, teacher.record.id, student.record.id, simulationTitle, startedAt, submittedAt, "low");
  const highSession = await createSubmittedSession(
    pb,
    teacher.record.id,
    otherStudent.record.id,
    simulationTitle,
    startedAt,
    submittedAt,
    "high",
  );
  const firstQuestion = await createSimulationQuestion(pb, lowSession.id, bank.firstQuestion.id, bank.firstQuestion.prompt, "Interpretación teórica", 1);
  const highQuestion = await createSimulationQuestion(pb, highSession.id, bank.firstQuestion.id, bank.firstQuestion.prompt, "Interpretación teórica", 1);
  const answerText = "Una prueba end-to-end verifica un flujo completo de usuario.";

  await pb.collection("simulation_answers").create({
    session: lowSession.id,
    question: firstQuestion.id,
    answerText,
    savedAt: submittedAt,
  });
  await pb.collection("simulation_answers").create({
    session: highSession.id,
    question: highQuestion.id,
    answerText: `${answerText} Esta entrega incluye senales de riesgo.`,
    savedAt: submittedAt,
  });
  await pb.collection("integrity_events").create({
    session: highSession.id,
    type: "paste_attempt",
    severity: "medium",
    occurredAt: submittedAt,
    metadata: { questionId: highQuestion.id },
  });
  await pb.collection("integrity_events").create({
    session: highSession.id,
    type: "camera_unavailable",
    severity: "high",
    occurredAt: submittedAt,
    metadata: { reason: "playwright_fixture" },
  });
  await createSnapshot(pb, highSession.id, otherStudent.record.id, submittedAt, runId);
  await pb.collection("ai_preevaluations").create({
    session: highSession.id,
    teacher: teacher.record.id,
    model: "gpt-5.4-mini",
    suggestedScore: 6.5,
    summary: `Preevaluacion IA ${runId}: la respuesta cubre parcialmente el objetivo.`,
    strengths: ["Reconoce el flujo general de una prueba end-to-end."],
    improvements: ["Conviene pedir mayor precision sobre entradas, acciones y resultados esperados."],
    questionObservations: [
      {
        questionId: highQuestion.id,
        categoryName: "Interpretación teórica",
        observation: "La respuesta es pertinente, aunque podria justificar con mas detalle.",
        suggestedReview: "Revisar si diferencia claramente flujo completo y prueba unitaria.",
      },
    ],
    suggestedFollowUp: "Contrastar manualmente con la solucion esperada antes de definir una calificacion.",
    warnings: ["Esta preevaluacion no reemplaza la revision docente."],
    raw: { source: "playwright_fixture" },
    generatedAt: submittedAt,
  });

  const otherTeacherCategoryName = `Categoria ajena ${runId}`;
  const otherTeacherQuestionPrompt = `Pregunta ajena ${runId}`;
  const otherTeacherCategory = await pb.collection("question_categories").create({
    name: otherTeacherCategoryName,
    teacher: otherTeacher.record.id,
  });

  await pb.collection("question_bank_questions").create({
    teacher: otherTeacher.record.id,
    category: otherTeacherCategory.id,
    type: "Para desarrollar",
    prompt: otherTeacherQuestionPrompt,
    solution: "Solucion que no debe ver otro docente.",
  });

  return {
    runId,
    lowSessionId: lowSession.id,
    highSessionId: highSession.id,
    teacherBankCategoryName: "Interpretación teórica",
    teacherBankQuestionPrompt: bank.firstQuestion.prompt,
    teacherBankQuestionSolution: bank.firstQuestion.solution,
    otherTeacherCategoryName,
    otherTeacherQuestionPrompt,
    teacher,
    otherTeacher,
    student,
    otherStudent,
    lowStudentName: "Alumno Playwright Bajo",
    highStudentName: "Alumno Playwright Alto",
    simulationTitle,
    answerText,
  };
}

export async function cleanupE2ESeed(seed: E2ESeed | undefined) {
  if (!seed) return;

  const pb = await getAdminPocketBase();

  await cleanupSimulationRecords(pb, seed.runId);
  await cleanupQuestionBankRecords(pb, seed.runId);
  await cleanupUsersByRunId(pb, seed.runId);
}

export async function createStudentForSimulation(seed: E2ESeed) {
  const pb = await getAdminPocketBase();
  simulationStudentSequence += 1;
  return createUser(pb, seed.runId, "estudiante", `Alumno Playwright Flujo ${simulationStudentSequence}`);
}

async function createRequiredBank(pb: PocketBase, teacherId: string, runId: string) {
  const categories = await Promise.all(
    ["Interpretación teórica", "Corrección de código", "Implementar nueva característica"].map((name) =>
      pb.collection("question_categories").create({ name, teacher: teacherId }),
    ),
  );
  const byName = new Map(categories.map((category) => [category.name, category]));
  const createdQuestions = [];

  for (let index = 1; index <= 5; index += 1) {
    createdQuestions.push(
      await pb.collection("question_bank_questions").create({
        teacher: teacherId,
        category: byName.get("Interpretación teórica")?.id,
        type: "Para desarrollar",
        prompt: `Pregunta del banco docente ${runId} interpretacion ${index}`,
        solution: `Solucion privada del banco ${runId} interpretacion ${index}`,
      }),
    );
  }

  for (const categoryName of ["Corrección de código", "Implementar nueva característica"]) {
    await pb.collection("question_bank_questions").create({
      teacher: teacherId,
      category: byName.get(categoryName)?.id,
      type: "Para desarrollar",
      prompt: `Pregunta del banco docente ${runId} ${categoryName}`,
      solution: `Solucion privada del banco ${runId} ${categoryName}`,
    });
  }

  return {
    firstQuestion: createdQuestions[0],
  };
}

async function getAdminPocketBase() {
  loadEnvFile(path.join(process.cwd(), ".env.local"));

  const url = normalizeUrl(process.env.POCKETBASE_URL || process.env.NEXT_PUBLIC_POCKETBASE_URL);
  const email = process.env.POCKETBASE_ADMIN_EMAIL;
  const adminPassword = process.env.POCKETBASE_ADMIN_PASSWORD;

  if (!url || !email || !adminPassword) {
    throw new Error("Playwright necesita POCKETBASE_URL, POCKETBASE_ADMIN_EMAIL y POCKETBASE_ADMIN_PASSWORD.");
  }

  const pb = new PocketBase(url);
  pb.autoCancellation(false);
  await pb.collection("_superusers").authWithPassword(email, adminPassword);
  return pb;
}

async function createUser(pb: PocketBase, runId: string, role: "docente" | "estudiante", name: string) {
  const safeName = name.toLowerCase().replace(/[^a-z0-9]+/g, "-");
  const email = `${runId}-${safeName}@example.test`;

  const record = await pb.collection("users").create({
    email,
    password,
    passwordConfirm: password,
    verified: true,
    name,
    firstName: name.split(" ")[0],
    lastName: name.split(" ").slice(1).join(" "),
    role,
  });

  const authPb = new PocketBase(normalizeUrl(process.env.POCKETBASE_URL || process.env.NEXT_PUBLIC_POCKETBASE_URL));
  authPb.autoCancellation(false);
  const auth = await authPb.collection("users").authWithPassword(email, password);

  return { token: auth.token, record: auth.record ?? record };
}

async function createSubmittedSession(
  pb: PocketBase,
  teacherId: string,
  studentId: string,
  title: string,
  startedAt: string,
  submittedAt: string,
  riskLevel: "low" | "medium" | "high",
) {
  return pb.collection("simulation_sessions").create({
    teacher: teacherId,
    student: studentId,
    title,
    startedAt,
    submittedAt,
    submissionMode: "manual",
    status: "submitted",
    riskLevel,
    cameraMonitoring: false,
    typingAnalysis: true,
    questionOrder: "fixed",
  });
}

async function createSimulationQuestion(
  pb: PocketBase,
  sessionId: string,
  bankQuestionId: string,
  prompt: string,
  categoryName: string,
  order: number,
) {
  return pb.collection("simulation_questions").create({
    session: sessionId,
    bankQuestion: bankQuestionId,
    prompt,
    type: "Para desarrollar",
    categoryName,
    order,
  });
}

async function createSnapshot(
  pb: PocketBase,
  sessionId: string,
  studentId: string,
  capturedAt: string,
  runId: string,
) {
  const pngBytes = Uint8Array.from([
    137, 80, 78, 71, 13, 10, 26, 10, 0, 0, 0, 13, 73, 72, 68, 82, 0, 0, 0, 1, 0, 0,
    0, 1, 8, 2, 0, 0, 0, 144, 119, 83, 222, 0, 0, 0, 12, 73, 68, 65, 84, 8, 215,
    99, 248, 207, 192, 0, 0, 3, 1, 1, 0, 24, 221, 141, 176, 0, 0, 0, 0, 73, 69,
    68, 174, 66, 96, 130,
  ]);
  const formData = new FormData();

  formData.append("session", sessionId);
  formData.append("student", studentId);
  formData.append("capturedAt", capturedAt);
  formData.append("image", new Blob([pngBytes], { type: "image/png" }), `snapshot-${runId}.png`);

  await pb.collection("camera_snapshots").create(formData);
}

async function deleteRecord(pb: PocketBase, collection: string, id: string) {
  try {
    await pb.collection(collection).delete(id);
  } catch {
    // Cleanup should be best-effort so failed tests still report the real assertion failure.
  }
}

async function cleanupQuestionBankRecords(pb: PocketBase, runId: string) {
  const questions = await pb.collection("question_bank_questions").getFullList({
    filter: `prompt ~ "${runId}"`,
  });

  for (const question of questions) {
    await deleteRecord(pb, "question_bank_questions", question.id);
  }

  const categories = await pb.collection("question_categories").getFullList({
    filter: `teacher.email ~ "${runId}" || name ~ "${runId}"`,
  });

  for (const category of categories) {
    await deleteRecord(pb, "question_categories", category.id);
  }
}

async function cleanupSimulationRecords(pb: PocketBase, runId: string) {
  const sessions = await pb.collection("simulation_sessions").getFullList({
    filter: `title ~ "${runId}" || student.email ~ "${runId}"`,
  });

  for (const session of sessions) {
    await deleteRecord(pb, "simulation_sessions", session.id);
  }
}

async function cleanupUsersByRunId(pb: PocketBase, runId: string) {
  const users = await pb.collection("users").getFullList({
    filter: `email ~ "${runId}"`,
  });

  for (const user of users) {
    await deleteRecord(pb, "users", user.id);
  }
}

function loadEnvFile(filePath: string) {
  if (!fs.existsSync(filePath)) return;

  const content = fs.readFileSync(filePath, "utf8");

  for (const line of content.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;

    const separator = trimmed.indexOf("=");
    if (separator === -1) continue;

    const key = trimmed.slice(0, separator).trim();
    let value = trimmed.slice(separator + 1).trim();

    if (!key || process.env[key] !== undefined) continue;

    if ((value.startsWith("\"") && value.endsWith("\"")) || (value.startsWith("'") && value.endsWith("'"))) {
      value = value.slice(1, -1);
    }

    process.env[key] = value;
  }
}

function normalizeUrl(value: string | undefined) {
  return String(value || "").trim().replace(/\/$/, "");
}
