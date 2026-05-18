import PocketBase from "pocketbase";
import {
  SIMULATION_QUESTION_BLUEPRINT,
  SIMULATION_TITLE,
  type QuestionBankQuestionWithCategory,
} from "@/lib/pocketbase/data";
import { collections, resolveUserRole, type QuestionCategoryRecord, type UserRecord } from "@/lib/pocketbase/types";

export async function POST(request: Request) {
  try {
    const user = await authenticateStudent(request);
    const adminPb = await getAdminPocketBase();
    const selection = await selectQuestions(adminPb);

    if (!selection) {
      return Response.json(
        {
          error:
            "No hay un banco docente con preguntas suficientes: 5 de Interpretación teórica, 1 de Corrección de código y 1 de Implementar nueva característica.",
        },
        { status: 409 },
      );
    }

    const session = await adminPb.collection(collections.simulationSessions).create({
      teacher: selection.teacherId,
      student: user.id,
      title: SIMULATION_TITLE,
      startedAt: new Date().toISOString(),
      status: "active",
      riskLevel: "low",
      cameraMonitoring: false,
      typingAnalysis: true,
      questionOrder: "randomized",
    });

    await Promise.all(
      selection.questions.map((question, index) =>
        adminPb.collection(collections.simulationQuestions).create({
          session: session.id,
          bankQuestion: question.id,
          prompt: question.prompt,
          type: question.type,
          categoryName: question.expand?.category?.name || "",
          order: index + 1,
        }),
      ),
    );

    return Response.json({ sessionId: session.id });
  } catch (error) {
    return Response.json({ error: readErrorMessage(error) }, { status: 401 });
  }
}

async function authenticateStudent(request: Request) {
  const token = request.headers.get("authorization")?.replace(/^Bearer\s+/i, "").trim();

  if (!token) {
    throw new Error("No se recibio una sesion valida.");
  }

  const pb = new PocketBase(getPocketBaseUrl());
  pb.autoCancellation(false);
  pb.authStore.save(token, null);
  const auth = await pb.collection(collections.users).authRefresh<UserRecord>();

  if (resolveUserRole(auth.record) !== "estudiante") {
    throw new Error("Solo los estudiantes pueden iniciar simulaciones.");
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

async function selectQuestions(pb: PocketBase) {
  const categories = await pb.collection(collections.questionCategories).getFullList<QuestionCategoryRecord>({
    filter: SIMULATION_QUESTION_BLUEPRINT.map((item) => `name = "${item.category}"`).join(" || "),
    sort: "teacher,name",
  });
  const categoriesByTeacher = new Map<string, Map<string, QuestionCategoryRecord>>();

  for (const category of categories) {
    const group = categoriesByTeacher.get(category.teacher) ?? new Map<string, QuestionCategoryRecord>();
    group.set(category.name, category);
    categoriesByTeacher.set(category.teacher, group);
  }

  for (const [teacherId, teacherCategories] of categoriesByTeacher) {
    const selected: QuestionBankQuestionWithCategory[] = [];
    let hasEnoughQuestions = true;

    for (const requirement of SIMULATION_QUESTION_BLUEPRINT) {
      const category = teacherCategories.get(requirement.category);

      if (!category) {
        hasEnoughQuestions = false;
        break;
      }

      const questions = await pb.collection(collections.questionBankQuestions).getFullList<QuestionBankQuestionWithCategory>({
        filter: `teacher = "${teacherId}" && category = "${category.id}"`,
        expand: "category",
        sort: "-updated",
      });

      if (questions.length < requirement.count) {
        hasEnoughQuestions = false;
        break;
      }

      selected.push(...shuffle(questions).slice(0, requirement.count));
    }

    if (hasEnoughQuestions) {
      return {
        teacherId,
        questions: selected,
      };
    }
  }

  return null;
}

function shuffle<T>(items: T[]) {
  const shuffled = [...items];

  for (let index = shuffled.length - 1; index > 0; index -= 1) {
    const target = Math.floor(Math.random() * (index + 1));
    [shuffled[index], shuffled[target]] = [shuffled[target], shuffled[index]];
  }

  return shuffled;
}

function readErrorMessage(error: unknown) {
  if (error instanceof Error && error.message) {
    return error.message;
  }

  return "No se pudo iniciar la simulacion.";
}
