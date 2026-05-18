#!/usr/bin/env node

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import PocketBase from "pocketbase";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const projectRoot = path.resolve(__dirname, "..", "..");

loadEnvFile(path.join(projectRoot, ".env.local"));

const PB_URL = normalizeUrl(
  process.env.POCKETBASE_URL ||
    process.env.NEXT_PUBLIC_POCKETBASE_URL ||
    process.env.PB_URL ||
    "http://127.0.0.1:8090",
);

const pb = new PocketBase(PB_URL);
pb.autoCancellation(false);

await authenticate();

const existingCollections = await pb.collections.getFullList({ sort: "name" });
const collectionByName = new Map(existingCollections.map((collection) => [collection.name, collection]));
const userCollection = collectionByName.get("users");

if (!userCollection) {
  throw new Error("No existe la coleccion auth `users`; creala primero desde PocketBase.");
}

await ensureUserProfileFields(userCollection);

const usersId = userCollection.id;
const deleted = [];

for (const collectionName of [
  "exam_answers",
  "exam_questions",
  "exam_sessions",
  "exams",
]) {
  const collection = collectionByName.get(collectionName);

  if (!collection) continue;

  await pb.collections.delete(collection.id);
  collectionByName.delete(collectionName);
  deleted.push(collectionName);
}

const definitions = [
  {
    name: "question_categories",
    type: "base",
    listRule: "@request.auth.role = 'admin' || teacher = @request.auth.id",
    viewRule: "@request.auth.role = 'admin' || teacher = @request.auth.id",
    createRule:
      "@request.auth.role = 'admin' || (@request.auth.role = 'docente' && teacher = @request.auth.id)",
    updateRule: "@request.auth.role = 'admin' || teacher = @request.auth.id",
    deleteRule: "@request.auth.role = 'admin' || teacher = @request.auth.id",
    fields: [
      textField("name", { required: true, max: 120, presentable: true }),
      relationField("teacher", usersId, { required: true }),
      createdField(),
      updatedField(),
    ],
    indexes: [
      "CREATE UNIQUE INDEX `idx_question_categories_teacher_name` ON `question_categories` (`teacher`, `name`)",
      "CREATE INDEX `idx_question_categories_teacher` ON `question_categories` (`teacher`)",
    ],
  },
  {
    name: "question_bank_questions",
    type: "base",
    listRule: "@request.auth.role = 'admin' || teacher = @request.auth.id",
    viewRule: "@request.auth.role = 'admin' || teacher = @request.auth.id",
    createRule:
      "@request.auth.role = 'admin' || (@request.auth.role = 'docente' && teacher = @request.auth.id && category.teacher = @request.auth.id)",
    updateRule:
      "@request.auth.role = 'admin' || (teacher = @request.auth.id && category.teacher = @request.auth.id)",
    deleteRule: "@request.auth.role = 'admin' || teacher = @request.auth.id",
    fields: [
      relationField("teacher", usersId, { required: true }),
      relationField("category", "question_categories", { required: true }),
      selectField("type", ["Para desarrollar", "Multiple choice"], { required: true }),
      editorField("prompt", { required: true, presentable: true }),
      editorField("solution", { required: true }),
      createdField(),
      updatedField(),
    ],
    indexes: [
      "CREATE INDEX `idx_question_bank_questions_teacher_category_updated` ON `question_bank_questions` (`teacher`, `category`, `updated`)",
    ],
  },
  {
    name: "simulation_sessions",
    type: "base",
    listRule:
      "@request.auth.role = 'admin' || student = @request.auth.id || teacher = @request.auth.id",
    viewRule:
      "@request.auth.role = 'admin' || student = @request.auth.id || teacher = @request.auth.id",
    createRule:
      "@request.auth.role = 'admin' || (@request.auth.role = 'estudiante' && student = @request.auth.id && teacher.role = 'docente')",
    updateRule:
      "@request.auth.role = 'admin' || student = @request.auth.id || teacher = @request.auth.id",
    deleteRule: "@request.auth.role = 'admin'",
    fields: [
      relationField("teacher", usersId, { required: true }),
      relationField("student", usersId, { required: true }),
      textField("title", { required: true, max: 255, presentable: true }),
      dateField("startedAt", { required: true }),
      dateField("submittedAt"),
      selectField("submissionMode", ["manual", "automatic"]),
      selectField("status", ["active", "submitted"], { required: true }),
      selectField("riskLevel", ["low", "medium", "high"]),
      boolField("cameraMonitoring"),
      boolField("typingAnalysis"),
      selectField("questionOrder", ["fixed", "randomized"], { required: true }),
      createdField(),
      updatedField(),
    ],
    indexes: [
      "CREATE INDEX `idx_simulation_sessions_teacher_status` ON `simulation_sessions` (`teacher`, `status`)",
      "CREATE INDEX `idx_simulation_sessions_student_status` ON `simulation_sessions` (`student`, `status`)",
    ],
  },
  {
    name: "simulation_questions",
    type: "base",
    listRule:
      "@request.auth.role = 'admin' || session.student = @request.auth.id || session.teacher = @request.auth.id",
    viewRule:
      "@request.auth.role = 'admin' || session.student = @request.auth.id || session.teacher = @request.auth.id",
    createRule:
      "@request.auth.role = 'admin' || (session.student = @request.auth.id && session.status = 'active' && bankQuestion.teacher = session.teacher)",
    updateRule:
      "@request.auth.role = 'admin' || (session.student = @request.auth.id && session.status = 'active')",
    deleteRule: "@request.auth.role = 'admin'",
    fields: [
      relationField("session", "simulation_sessions", { required: true, cascadeDelete: true }),
      relationField("bankQuestion", "question_bank_questions", { required: true }),
      editorField("prompt", { required: true, presentable: true }),
      selectField("type", ["Para desarrollar", "Multiple choice"], { required: true }),
      textField("categoryName", { required: true, max: 120 }),
      numberField("order", { required: true, min: 0 }),
      createdField(),
      updatedField(),
    ],
    indexes: [
      "CREATE INDEX `idx_simulation_questions_session_order` ON `simulation_questions` (`session`, `order`)",
      "CREATE INDEX `idx_simulation_questions_session_bank_question` ON `simulation_questions` (`session`, `bankQuestion`)",
    ],
  },
  {
    name: "simulation_answers",
    type: "base",
    listRule:
      "@request.auth.role = 'admin' || session.student = @request.auth.id || session.teacher = @request.auth.id",
    viewRule:
      "@request.auth.role = 'admin' || session.student = @request.auth.id || session.teacher = @request.auth.id",
    createRule:
      "@request.auth.role = 'admin' || (session.student = @request.auth.id && session.status = 'active')",
    updateRule:
      "@request.auth.role = 'admin' || (session.student = @request.auth.id && session.status = 'active')",
    deleteRule: "@request.auth.role = 'admin'",
    fields: [
      relationField("session", "simulation_sessions", { required: true, cascadeDelete: true }),
      relationField("question", "simulation_questions", { required: true }),
      editorField("answerText"),
      dateField("savedAt", { required: true }),
      createdField(),
      updatedField(),
    ],
    indexes: [
      "CREATE INDEX `idx_simulation_answers_session` ON `simulation_answers` (`session`)",
      "CREATE UNIQUE INDEX `idx_simulation_answers_session_question` ON `simulation_answers` (`session`, `question`)",
    ],
  },
  {
    name: "integrity_events",
    type: "base",
    listRule:
      "@request.auth.role = 'admin' || session.student = @request.auth.id || session.teacher = @request.auth.id",
    viewRule:
      "@request.auth.role = 'admin' || session.student = @request.auth.id || session.teacher = @request.auth.id",
    createRule:
      "@request.auth.role = 'admin' || (session.student = @request.auth.id && session.status = 'active')",
    updateRule: "@request.auth.role = 'admin'",
    deleteRule: "@request.auth.role = 'admin'",
    fields: [
      relationField("session", "simulation_sessions", { required: true, cascadeDelete: true }),
      selectField(
        "type",
        [
          "camera_available",
          "camera_denied",
          "camera_unavailable",
          "visibility_lost",
          "visibility_restored",
          "paste_attempt",
          "typing_anomaly",
        ],
        { required: true, presentable: true },
      ),
      selectField("severity", ["low", "medium", "high"], { required: true }),
      dateField("occurredAt", { required: true }),
      jsonField("metadata"),
      createdField(),
      updatedField(),
    ],
    indexes: [
      "CREATE INDEX `idx_integrity_events_session_time` ON `integrity_events` (`session`, `occurredAt`)",
      "CREATE INDEX `idx_integrity_events_type_severity` ON `integrity_events` (`type`, `severity`)",
    ],
  },
  {
    name: "camera_snapshots",
    type: "base",
    listRule:
      "@request.auth.role = 'admin' || session.student = @request.auth.id || session.teacher = @request.auth.id",
    viewRule:
      "@request.auth.role = 'admin' || session.student = @request.auth.id || session.teacher = @request.auth.id",
    createRule:
      "@request.auth.role = 'admin' || (session.student = @request.auth.id && session.status = 'active')",
    updateRule: "@request.auth.role = 'admin'",
    deleteRule: "@request.auth.role = 'admin'",
    fields: [
      relationField("session", "simulation_sessions", { required: true, cascadeDelete: true }),
      relationField("student", usersId, { required: true }),
      dateField("capturedAt", { required: true }),
      fileField("image", { required: true, mimeTypes: ["image/jpeg", "image/png", "image/webp"] }),
      createdField(),
      updatedField(),
    ],
    indexes: [
      "CREATE INDEX `idx_camera_snapshots_session_time` ON `camera_snapshots` (`session`, `capturedAt`)",
    ],
  },
  {
    name: "teacher_review_notes",
    type: "base",
    listRule: "@request.auth.role = 'admin' || session.teacher = @request.auth.id",
    viewRule: "@request.auth.role = 'admin' || session.teacher = @request.auth.id",
    createRule: "@request.auth.role = 'admin' || session.teacher = @request.auth.id",
    updateRule: "@request.auth.role = 'admin' || teacher = @request.auth.id",
    deleteRule: "@request.auth.role = 'admin' || teacher = @request.auth.id",
    fields: [
      relationField("session", "simulation_sessions", { required: true, cascadeDelete: true }),
      relationField("teacher", usersId, { required: true }),
      editorField("note", { required: true, presentable: true }),
      dateField("reviewedAt", { required: true }),
      createdField(),
      updatedField(),
    ],
    indexes: [
      "CREATE INDEX `idx_teacher_review_notes_session` ON `teacher_review_notes` (`session`)",
    ],
  },
  {
    name: "ai_preevaluations",
    type: "base",
    listRule: "@request.auth.role = 'admin' || teacher = @request.auth.id",
    viewRule: "@request.auth.role = 'admin' || teacher = @request.auth.id",
    createRule: "@request.auth.role = 'admin'",
    updateRule: "@request.auth.role = 'admin'",
    deleteRule: "@request.auth.role = 'admin'",
    fields: [
      relationField("session", "simulation_sessions", { required: true, cascadeDelete: true }),
      relationField("teacher", usersId, { required: true }),
      textField("model", { required: true, max: 120 }),
      numberField("suggestedScore", { required: false, min: 0, max: 10, onlyInt: false }),
      editorField("summary", { required: true, presentable: true }),
      jsonField("strengths"),
      jsonField("improvements"),
      jsonField("questionObservations"),
      editorField("suggestedFollowUp", { required: true }),
      jsonField("warnings"),
      jsonField("raw"),
      dateField("generatedAt", { required: true }),
      createdField(),
      updatedField(),
    ],
    indexes: [
      "CREATE INDEX `idx_ai_preevaluations_session_generated` ON `ai_preevaluations` (`session`, `generatedAt`)",
      "CREATE INDEX `idx_ai_preevaluations_teacher_generated` ON `ai_preevaluations` (`teacher`, `generatedAt`)",
    ],
  },
];

const created = [];
const updated = [];

for (const definition of definitions) {
  const resolvedDefinition = resolveCollectionRefs(definition);
  const existing = collectionByName.get(resolvedDefinition.name);

  if (existing) {
    const collection = await pb.collections.update(existing.id, mergeCollection(existing, resolvedDefinition));
    collectionByName.set(collection.name, collection);
    updated.push(resolvedDefinition.name);
    continue;
  }

  const collection = await pb.collections.create(resolvedDefinition);
  collectionByName.set(collection.name, collection);
  created.push(resolvedDefinition.name);
}

for (const legacyName of ["exam_answers", "exam_questions", "exam_sessions", "exams"]) {
  const legacy = collectionByName.get(legacyName);

  if (!legacy) continue;

  await pb.collections.delete(legacy.id);
  collectionByName.delete(legacyName);
  deleted.push(legacyName);
}

const refreshedCollections = await pb.collections.getFullList({ sort: "name" });
const names = new Set(refreshedCollections.map((collection) => collection.name));
const required = ["users", ...definitions.map((definition) => definition.name)];
const missing = required.filter((name) => !names.has(name));

console.log(
  JSON.stringify(
    {
      ok: missing.length === 0,
      url: PB_URL,
      created,
      updated,
      deleted,
      missing,
    },
    null,
    2,
  ),
);

async function authenticate() {
  if (process.env.POCKETBASE_ADMIN_TOKEN || process.env.PB_AUTH_TOKEN) {
    pb.authStore.save(process.env.POCKETBASE_ADMIN_TOKEN || process.env.PB_AUTH_TOKEN, null);
    return;
  }

  const adminEmail = process.env.POCKETBASE_ADMIN_EMAIL || process.env.PB_ADMIN_EMAIL;
  const adminPassword = process.env.POCKETBASE_ADMIN_PASSWORD || process.env.PB_ADMIN_PASSWORD;

  if (!adminEmail || !adminPassword) {
    throw new Error("Faltan POCKETBASE_ADMIN_EMAIL y POCKETBASE_ADMIN_PASSWORD en .env.local.");
  }

  await pb.collection("_superusers").authWithPassword(adminEmail, adminPassword);
}

async function ensureUserProfileFields(collection) {
  const fields = [...collection.fields];
  const byName = new Map(fields.map((field) => [field.name, field]));
  let changed = false;
  const userReadRule =
    "@request.auth.role = 'admin' || @request.auth.role = 'docente' || id = @request.auth.id";

  for (const field of [
    textField("firstName", { max: 255 }),
    textField("lastName", { max: 255 }),
    selectField("role", ["admin", "docente", "estudiante"], { required: true, presentable: true }),
  ]) {
    if (byName.has(field.name)) continue;
    fields.push(field);
    changed = true;
  }

  const rulesChanged = collection.listRule !== userReadRule || collection.viewRule !== userReadRule;

  if (!changed && !rulesChanged) return;

  await pb.collections.update(collection.id, {
    listRule: userReadRule,
    viewRule: userReadRule,
    fields,
    indexes: [
      ...collection.indexes,
      ...(collection.indexes.some((index) => index.includes("idx_users_role"))
        ? []
        : ["CREATE INDEX `idx_users_role` ON `users` (`role`)"]),
    ],
  });
}

function mergeCollection(existing, definition) {
  const existingFieldsByName = new Map(existing.fields.map((field) => [field.name, field]));
  const desiredFieldsByName = new Map(definition.fields.map((field) => [field.name, field]));
  const mergedFields = existing.fields
    .filter((field) => desiredFieldsByName.has(field.name))
    .map((field) => desiredFieldsByName.get(field.name) || field);

  for (const field of definition.fields) {
    if (existingFieldsByName.has(field.name)) continue;
    mergedFields.push(field);
  }

  return {
    ...definition,
    fields: mergedFields,
    indexes: mergeIndexes(existing.indexes, definition.indexes),
  };
}

function resolveCollectionRefs(definition) {
  return {
    ...definition,
    fields: definition.fields.map((fieldDefinition) => {
      if (fieldDefinition.type !== "relation") return fieldDefinition;

      const related = collectionByName.get(fieldDefinition.collectionId);
      if (!related) return fieldDefinition;

      return {
        ...fieldDefinition,
        collectionId: related.id,
      };
    }),
  };
}

function mergeIndexes(existingIndexes = [], desiredIndexes = []) {
  const existingNames = new Set(existingIndexes.map(indexName));
  const indexes = [...existingIndexes];

  for (const index of desiredIndexes) {
    if (existingNames.has(indexName(index))) continue;
    indexes.push(index);
  }

  return indexes;
}

function indexName(index) {
  return /INDEX\s+`([^`]+)`/i.exec(index)?.[1] || index;
}

function textField(name, options = {}) {
  return field(name, "text", {
    autogeneratePattern: "",
    max: options.max ?? 0,
    min: options.min ?? 0,
    pattern: "",
    primaryKey: false,
    required: Boolean(options.required),
    presentable: Boolean(options.presentable),
  });
}

function editorField(name, options = {}) {
  return field(name, "editor", {
    convertUrls: false,
    maxSize: options.maxSize ?? 0,
    required: Boolean(options.required),
    presentable: Boolean(options.presentable),
  });
}

function dateField(name, options = {}) {
  return field(name, "date", {
    max: "",
    min: "",
    required: Boolean(options.required),
    presentable: Boolean(options.presentable),
  });
}

function boolField(name, options = {}) {
  return field(name, "bool", {
    required: Boolean(options.required),
    presentable: Boolean(options.presentable),
  });
}

function numberField(name, options = {}) {
  return field(name, "number", {
    max: options.max ?? null,
    min: options.min ?? null,
    noDecimal: Boolean(options.noDecimal),
    onlyInt: options.onlyInt ?? true,
    required: Boolean(options.required),
    presentable: Boolean(options.presentable),
  });
}

function selectField(name, values, options = {}) {
  return field(name, "select", {
    maxSelect: options.maxSelect ?? 1,
    values,
    required: Boolean(options.required),
    presentable: Boolean(options.presentable),
  });
}

function relationField(name, collectionId, options = {}) {
  return field(name, "relation", {
    cascadeDelete: Boolean(options.cascadeDelete),
    collectionId,
    maxSelect: options.maxSelect ?? 1,
    minSelect: options.required ? 1 : 0,
    required: Boolean(options.required),
    presentable: Boolean(options.presentable),
  });
}

function jsonField(name, options = {}) {
  return field(name, "json", {
    maxSize: options.maxSize ?? 0,
    required: Boolean(options.required),
    presentable: Boolean(options.presentable),
  });
}

function fileField(name, options = {}) {
  return field(name, "file", {
    maxSelect: options.maxSelect ?? 1,
    maxSize: options.maxSize ?? 5242880,
    mimeTypes: options.mimeTypes ?? [],
    protected: Boolean(options.protected),
    required: Boolean(options.required),
    presentable: Boolean(options.presentable),
    thumbs: [],
  });
}

function createdField() {
  return autodateField("created", { onCreate: true, onUpdate: false });
}

function updatedField() {
  return autodateField("updated", { onCreate: true, onUpdate: true });
}

function autodateField(name, options = {}) {
  return field(name, "autodate", {
    onCreate: Boolean(options.onCreate),
    onUpdate: Boolean(options.onUpdate),
  });
}

function field(name, type, options) {
  return {
    hidden: false,
    id: fieldId(type, name),
    name,
    system: false,
    ...options,
    type,
  };
}

function fieldId(type, name) {
  let hash = 0;
  const input = `${type}:${name}`;

  for (let i = 0; i < input.length; i += 1) {
    hash = (hash * 31 + input.charCodeAt(i)) >>> 0;
  }

  return `${type}${String(hash).slice(0, 10)}`;
}

function loadEnvFile(filePath) {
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

    if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) {
      value = value.slice(1, -1);
    }

    process.env[key] = value;
  }
}

function normalizeUrl(value) {
  return String(value || "").trim().replace(/\/$/, "");
}
