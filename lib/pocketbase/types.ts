import type { RecordModel } from "pocketbase";

export const collections = {
  users: "users",
  questionCategories: "question_categories",
  questionBankQuestions: "question_bank_questions",
  simulationSessions: "simulation_sessions",
  simulationQuestions: "simulation_questions",
  simulationAnswers: "simulation_answers",
  integrityEvents: "integrity_events",
  cameraSnapshots: "camera_snapshots",
  reviewNotes: "teacher_review_notes",
  aiPreevaluations: "ai_preevaluations",
} as const;

export type UserRole = "admin" | "docente" | "estudiante";

export type QuestionOrderMode = "fixed" | "randomized";

export type QuestionBankQuestionType = "Para desarrollar" | "Multiple choice";

export type RiskLevel = "low" | "medium" | "high";

export type IntegrityEventType =
  | "camera_available"
  | "camera_denied"
  | "camera_unavailable"
  | "visibility_lost"
  | "visibility_restored"
  | "paste_attempt"
  | "typing_anomaly";

export type AuthUser = {
  id: string;
  email: string;
  name: string;
  role: UserRole | null;
  avatar?: string;
};

export type UserRecord = RecordModel & {
  email: string;
  name?: string;
  firstName?: string;
  lastName?: string;
  role?: UserRole;
  avatar?: string;
};

export type SimulationSessionRecord = RecordModel & {
  teacher: string;
  student: string;
  title: string;
  startedAt: string;
  submittedAt?: string;
  submissionMode?: "manual" | "automatic";
  status: "active" | "submitted";
  riskLevel?: RiskLevel;
  cameraMonitoring: boolean;
  typingAnalysis: boolean;
  questionOrder: QuestionOrderMode;
};

export type SimulationQuestionRecord = RecordModel & {
  session: string;
  bankQuestion?: string;
  prompt: string;
  type: QuestionBankQuestionType;
  categoryName: string;
  order: number;
};

export type QuestionCategoryRecord = RecordModel & {
  name: string;
  teacher: string;
};

export type QuestionBankQuestionRecord = RecordModel & {
  teacher: string;
  category: string;
  type: QuestionBankQuestionType;
  prompt: string;
  solution: string;
};

export type SimulationAnswerRecord = RecordModel & {
  session: string;
  question: string;
  answerText: string;
  savedAt: string;
};

export type IntegrityEventRecord = RecordModel & {
  session: string;
  type: IntegrityEventType;
  severity: RiskLevel;
  occurredAt: string;
  metadata?: Record<string, unknown>;
};

export type CameraSnapshotRecord = RecordModel & {
  session: string;
  student: string;
  capturedAt: string;
  image: string;
};

export type TeacherReviewNoteRecord = RecordModel & {
  session: string;
  teacher: string;
  note: string;
  reviewedAt: string;
};

export type AiPreevaluationRecord = RecordModel & {
  session: string;
  teacher: string;
  model: string;
  suggestedScore?: number;
  summary: string;
  strengths?: string[];
  improvements?: string[];
  questionObservations?: Array<{
    questionId: string;
    categoryName: string;
    observation: string;
    suggestedReview: string;
  }>;
  suggestedFollowUp: string;
  warnings?: string[];
  raw?: Record<string, unknown>;
  generatedAt: string;
};

export function resolveUserRole(record: RecordModel | null | undefined): UserRole | null {
  const role = record?.role;

  if (role === "admin" || role === "docente" || role === "estudiante") {
    return role;
  }

  return null;
}

export function toAuthUser(record: RecordModel | null | undefined): AuthUser | null {
  if (!record) {
    return null;
  }

  const displayName =
    String(record.name || "").trim() ||
    [record.firstName, record.lastName].filter(Boolean).join(" ").trim() ||
    String(record.email || "Usuario");

  return {
    id: record.id,
    email: String(record.email || ""),
    name: displayName,
    role: resolveUserRole(record),
    avatar: typeof record.avatar === "string" ? record.avatar : undefined,
  };
}
