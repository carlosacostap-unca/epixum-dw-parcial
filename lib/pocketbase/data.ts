import type PocketBase from "pocketbase";
import {
  collections,
  type AiPreevaluationRecord,
  type CameraSnapshotRecord,
  type IntegrityEventRecord,
  type IntegrityEventType,
  type QuestionBankQuestionRecord,
  type QuestionBankQuestionType,
  type QuestionCategoryRecord,
  type RiskLevel,
  type SimulationAnswerRecord,
  type SimulationQuestionRecord,
  type SimulationSessionRecord,
  type TeacherReviewNoteRecord,
  type UserRecord,
} from "./types";

export const SIMULATION_TITLE = "Simulacion de parcial";
export const SIMULATION_QUESTION_BLUEPRINT = [
  { category: "Interpretación teórica", count: 5 },
  { category: "Corrección de código", count: 1 },
  { category: "Implementar nueva característica", count: 1 },
] as const;

export type QuestionCategoryInput = {
  name: string;
  teacher: string;
};

export type QuestionBankQuestionInput = {
  teacher: string;
  category: string;
  type: QuestionBankQuestionType;
  prompt: string;
  solution: string;
};

export type SimulationSessionWithStudent = SimulationSessionRecord & {
  expand?: {
    student?: UserRecord;
  };
};

export type SimulationAnswerWithQuestion = SimulationAnswerRecord & {
  expand?: {
    question?: SimulationQuestionRecord;
  };
};

export type TeacherReviewNoteWithTeacher = TeacherReviewNoteRecord & {
  expand?: {
    teacher?: UserRecord;
  };
};

export type AiPreevaluationInput = {
  sessionId: string;
  teacherId: string;
  model: string;
  suggestedScore: number;
  summary: string;
  strengths: string[];
  improvements: string[];
  questionObservations: NonNullable<AiPreevaluationRecord["questionObservations"]>;
  suggestedFollowUp: string;
  warnings: string[];
  raw: Record<string, unknown>;
};

export type QuestionBankQuestionWithCategory = QuestionBankQuestionRecord & {
  expand?: {
    category?: QuestionCategoryRecord;
  };
};

export async function listTeacherQuestionCategories(pb: PocketBase, teacherId: string) {
  return pb.collection(collections.questionCategories).getFullList<QuestionCategoryRecord>({
    filter: pb.filter("teacher = {:teacherId}", { teacherId }),
    sort: "name",
  });
}

export async function getTeacherQuestionCategory(pb: PocketBase, categoryId: string, teacherId: string) {
  return pb.collection(collections.questionCategories).getFirstListItem<QuestionCategoryRecord>(
    pb.filter("id = {:categoryId} && teacher = {:teacherId}", { categoryId, teacherId }),
  );
}

export async function createQuestionCategory(pb: PocketBase, input: QuestionCategoryInput) {
  return pb.collection(collections.questionCategories).create<QuestionCategoryRecord>({
    name: input.name.trim(),
    teacher: input.teacher,
  });
}

export async function updateQuestionCategory(pb: PocketBase, categoryId: string, input: Partial<QuestionCategoryInput>) {
  return pb.collection(collections.questionCategories).update<QuestionCategoryRecord>(categoryId, {
    ...(typeof input.name === "string" ? { name: input.name.trim() } : {}),
  });
}

export async function deleteQuestionCategory(pb: PocketBase, categoryId: string) {
  return pb.collection(collections.questionCategories).delete(categoryId);
}

export async function countQuestionsByCategory(pb: PocketBase, categoryId: string, teacherId: string) {
  const result = await pb.collection(collections.questionBankQuestions).getList<QuestionBankQuestionRecord>(1, 1, {
    filter: pb.filter("category = {:categoryId} && teacher = {:teacherId}", { categoryId, teacherId }),
    fields: "id",
  });

  return result.totalItems;
}

export async function listTeacherBankQuestions(pb: PocketBase, teacherId: string, categoryId?: string) {
  const filter = categoryId
    ? pb.filter("teacher = {:teacherId} && category = {:categoryId}", { teacherId, categoryId })
    : pb.filter("teacher = {:teacherId}", { teacherId });

  return pb.collection(collections.questionBankQuestions).getFullList<QuestionBankQuestionWithCategory>({
    filter,
    sort: "-updated",
    expand: "category",
  });
}

export async function createQuestionBankQuestion(pb: PocketBase, input: QuestionBankQuestionInput) {
  return pb.collection(collections.questionBankQuestions).create<QuestionBankQuestionRecord>({
    teacher: input.teacher,
    category: input.category,
    type: input.type,
    prompt: input.prompt.trim(),
    solution: input.solution.trim(),
  });
}

export async function updateQuestionBankQuestion(
  pb: PocketBase,
  questionId: string,
  input: Partial<QuestionBankQuestionInput>,
) {
  return pb.collection(collections.questionBankQuestions).update<QuestionBankQuestionRecord>(questionId, {
    ...(input.category ? { category: input.category } : {}),
    ...(input.type ? { type: input.type } : {}),
    ...(typeof input.prompt === "string" ? { prompt: input.prompt.trim() } : {}),
    ...(typeof input.solution === "string" ? { solution: input.solution.trim() } : {}),
  });
}

export async function deleteQuestionBankQuestion(pb: PocketBase, questionId: string) {
  return pb.collection(collections.questionBankQuestions).delete(questionId);
}

export async function listStudentSimulationSessions(pb: PocketBase, studentId: string) {
  return pb.collection(collections.simulationSessions).getFullList<SimulationSessionRecord>({
    filter: pb.filter("student = {:studentId}", { studentId }),
    sort: "-created",
  });
}

export async function getStudentSimulationSession(pb: PocketBase, sessionId: string, studentId: string) {
  return pb.collection(collections.simulationSessions).getFirstListItem<SimulationSessionRecord>(
    pb.filter("id = {:sessionId} && student = {:studentId}", { sessionId, studentId }),
  );
}

export async function listSimulationQuestions(pb: PocketBase, sessionId: string) {
  return pb.collection(collections.simulationQuestions).getFullList<SimulationQuestionRecord>({
    filter: pb.filter("session = {:sessionId}", { sessionId }),
    sort: "order",
  });
}

export async function listTeacherSimulationSubmissions(pb: PocketBase, teacherId: string) {
  return pb.collection(collections.simulationSessions).getFullList<SimulationSessionWithStudent>({
    filter: pb.filter("teacher = {:teacherId} && status = 'submitted'", { teacherId }),
    sort: "-submittedAt",
    expand: "student",
  });
}

export async function listTeacherSimulationSessions(pb: PocketBase, teacherId: string) {
  return pb.collection(collections.simulationSessions).getFullList<SimulationSessionWithStudent>({
    filter: pb.filter("teacher = {:teacherId}", { teacherId }),
    sort: "-updated",
    expand: "student",
  });
}

export async function getTeacherSimulationSubmission(pb: PocketBase, teacherId: string, sessionId: string) {
  return pb.collection(collections.simulationSessions).getFirstListItem<SimulationSessionWithStudent>(
    pb.filter("id = {:sessionId} && teacher = {:teacherId} && status = 'submitted'", { sessionId, teacherId }),
    { expand: "student" },
  );
}

export async function saveSimulationAnswer(
  pb: PocketBase,
  input: { sessionId: string; questionId: string; answerText: string },
) {
  const payload = {
    session: input.sessionId,
    question: input.questionId,
    answerText: input.answerText,
    savedAt: new Date().toISOString(),
  };

  try {
    const existing = await pb.collection(collections.simulationAnswers).getFirstListItem<SimulationAnswerRecord>(
      pb.filter("session = {:sessionId} && question = {:questionId}", {
        sessionId: input.sessionId,
        questionId: input.questionId,
      }),
    );

    return pb.collection(collections.simulationAnswers).update<SimulationAnswerRecord>(existing.id, payload);
  } catch {
    return pb.collection(collections.simulationAnswers).create<SimulationAnswerRecord>(payload);
  }
}

export async function submitSimulationSession(
  pb: PocketBase,
  sessionId: string,
  submissionMode: "manual" | "automatic" = "manual",
  riskLevel?: RiskLevel,
) {
  return pb.collection(collections.simulationSessions).update<SimulationSessionRecord>(sessionId, {
    status: "submitted",
    submittedAt: new Date().toISOString(),
    submissionMode,
    ...(riskLevel ? { riskLevel } : {}),
  });
}

export async function recordIntegrityEvent(
  pb: PocketBase,
  input: {
    sessionId: string;
    type: IntegrityEventType;
    severity: RiskLevel;
    metadata?: Record<string, unknown>;
  },
) {
  return pb.collection(collections.integrityEvents).create<IntegrityEventRecord>({
    session: input.sessionId,
    type: input.type,
    severity: input.severity,
    occurredAt: new Date().toISOString(),
    metadata: input.metadata ?? {},
  });
}

export async function createCameraSnapshot(
  pb: PocketBase,
  input: { sessionId: string; studentId: string; blob: Blob; capturedAt?: string },
) {
  const capturedAt = input.capturedAt ?? new Date().toISOString();
  const formData = new FormData();
  const safeTimestamp = capturedAt.replace(/[:.]/g, "-");

  formData.append("session", input.sessionId);
  formData.append("student", input.studentId);
  formData.append("capturedAt", capturedAt);
  formData.append("image", input.blob, `snapshot-${input.sessionId}-${safeTimestamp}.jpg`);

  return pb.collection(collections.cameraSnapshots).create<CameraSnapshotRecord>(formData);
}

export function calculateRiskLevel(events: IntegrityEventRecord[]): RiskLevel {
  const cameraFailure = events.some((event) => event.type === "camera_denied" || event.type === "camera_unavailable");
  const highSeverityCount = events.filter((event) => event.severity === "high").length;
  const visibilityLossCount = events.filter((event) => event.type === "visibility_lost").length;
  const hasMediumSignal = events.some((event) => event.type === "paste_attempt" || event.type === "typing_anomaly");

  if (cameraFailure || highSeverityCount >= 3) {
    return "high";
  }

  if (hasMediumSignal || visibilityLossCount >= 2) {
    return "medium";
  }

  return "low";
}

export async function listSessionAnswers(pb: PocketBase, sessionId: string) {
  return pb.collection(collections.simulationAnswers).getFullList<SimulationAnswerWithQuestion>({
    filter: pb.filter("session = {:sessionId}", { sessionId }),
    sort: "created",
    expand: "question",
  });
}

export async function listSessionIntegrityEvents(pb: PocketBase, sessionId: string) {
  return pb.collection(collections.integrityEvents).getFullList<IntegrityEventRecord>({
    filter: pb.filter("session = {:sessionId}", { sessionId }),
    sort: "occurredAt",
  });
}

export async function listSessionCameraSnapshots(pb: PocketBase, sessionId: string) {
  return pb.collection(collections.cameraSnapshots).getFullList<CameraSnapshotRecord>({
    filter: pb.filter("session = {:sessionId}", { sessionId }),
    sort: "capturedAt",
  });
}

export async function listTeacherReviewNotes(pb: PocketBase, sessionId: string) {
  return pb.collection(collections.reviewNotes).getFullList<TeacherReviewNoteWithTeacher>({
    filter: pb.filter("session = {:sessionId}", { sessionId }),
    sort: "-reviewedAt",
    expand: "teacher",
  });
}

export async function createTeacherReviewNote(
  pb: PocketBase,
  input: { sessionId: string; teacherId: string; note: string },
) {
  return pb.collection(collections.reviewNotes).create<TeacherReviewNoteRecord>({
    session: input.sessionId,
    teacher: input.teacherId,
    note: input.note,
    reviewedAt: new Date().toISOString(),
  });
}

export async function listSessionAiPreevaluations(pb: PocketBase, sessionId: string) {
  return pb.collection(collections.aiPreevaluations).getFullList<AiPreevaluationRecord>({
    filter: pb.filter("session = {:sessionId}", { sessionId }),
    sort: "-generatedAt",
  });
}

export async function createAiPreevaluation(pb: PocketBase, input: AiPreevaluationInput) {
  return pb.collection(collections.aiPreevaluations).create<AiPreevaluationRecord>({
    session: input.sessionId,
    teacher: input.teacherId,
    model: input.model,
    suggestedScore: input.suggestedScore,
    summary: input.summary,
    strengths: input.strengths,
    improvements: input.improvements,
    questionObservations: input.questionObservations,
    suggestedFollowUp: input.suggestedFollowUp,
    warnings: input.warnings,
    raw: input.raw,
    generatedAt: new Date().toISOString(),
  });
}
