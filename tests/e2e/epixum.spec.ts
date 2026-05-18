import { expect, test, type Page } from "@playwright/test";
import {
  cleanupE2ESeed,
  createE2ESeed,
  createStudentForSimulation,
  type E2ESeed,
} from "./pocketbase-fixture";

let seed: E2ESeed | undefined;

test.describe.configure({ mode: "serial" });

test.beforeAll(async () => {
  seed = await createE2ESeed();
});

test.afterAll(async () => {
  await cleanupE2ESeed(seed);
});

test("docente revisa entregas de simulaciones, filtra riesgo y agrega una nota", async ({ page }) => {
  const data = requireSeed();

  await signIn(page, data.teacher);
  await page.goto("/teacher");

  await expect(page.getByRole("heading", { name: "Banco y simulaciones" })).toBeVisible();
  await expect(page.getByText(data.simulationTitle).first()).toBeVisible();
  await expect(page.getByText("Participantes")).toBeVisible();
  await expect(page.getByText("Con riesgo")).toBeVisible();

  await page.goto("/teacher/simulations/submissions");
  await expect(page.getByRole("heading", { name: "Entregas de simulaciones" })).toBeVisible();
  await expect(page.getByText(data.lowStudentName)).toBeVisible();
  await expect(page.getByText(data.highStudentName)).toBeVisible();

  await page.getByLabel("Filtrar por riesgo").selectOption("high");
  await expect(page.getByText(data.highStudentName)).toBeVisible();
  await expect(page.getByText(data.lowStudentName)).toHaveCount(0);

  await page.getByRole("link", { name: "Ver reporte" }).click();
  await expect(page.getByRole("heading", { name: "Reporte de entrega" })).toBeVisible();
  await expect(page.getByText(data.highStudentName)).toBeVisible();
  await expect(page.getByRole("heading", { name: "Respuestas" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Preevaluacion con IA" })).toBeVisible();
  await expect(page.getByText("Nota sugerida")).toBeVisible();
  await expect(page.getByText("6.5")).toBeVisible();
  await expect(page.getByText(`Preevaluacion IA ${data.runId}`)).toBeVisible();
  await expect(page.getByText("no reemplaza la revision docente")).toBeVisible();
  await expect(page.getByRole("heading", { name: "Capturas de camara" })).toBeVisible();
  await expect(page.getByAltText(/Captura de camara/)).toBeVisible();
  await expect(page.getByText("Linea de tiempo de integridad")).toBeVisible();
  await expect(page.getByText("Camara no disponible")).toBeVisible();

  await page.getByPlaceholder("Agregar observaciones para la revision").fill("Nota guardada por Playwright");
  await page.getByRole("button", { name: "Guardar nota" }).click();
  await expect(page.getByText("Nota docente guardada.")).toBeVisible();
  await expect(page.getByText("Nota guardada por Playwright")).toBeVisible();
});

test("estudiante no puede abrir pantallas docentes ni reportes de otros alumnos", async ({ page }) => {
  const data = requireSeed();

  await signIn(page, data.student);
  await page.goto("/teacher");

  await expect(page.getByText("No tenes permisos para esta seccion")).toBeVisible();

  await page.goto("/teacher/question-bank");
  await expect(page.getByText("No tenes permisos para esta seccion")).toBeVisible();
  await expect(page.getByText(data.otherTeacherQuestionPrompt)).toHaveCount(0);

  await page.goto(`/teacher/simulations/submissions/${data.highSessionId}`);
  await expect(page.getByText("No tenes permisos para esta seccion")).toBeVisible();
  await expect(page.getByText(data.answerText)).toHaveCount(0);
});

test("docente gestiona categorias y preguntas del banco", async ({ page }) => {
  const data = requireSeed();
  const categoryName = `Categoria Banco ${data.runId}`;
  const questionPrompt = `Explique que representa el DOM ${data.runId}\n\`\`\`html\n<section>Contenido</section>\n\`\`\``;
  const updatedPrompt = `Explique que representa el DOM actualizado ${data.runId}`;

  await signIn(page, data.teacher);
  await page.goto("/teacher/question-bank");

  await expect(page.getByRole("heading", { name: "Banco de preguntas" })).toBeVisible();
  await expect(page.getByText(data.otherTeacherCategoryName)).toHaveCount(0);
  await expect(page.getByText(data.otherTeacherQuestionPrompt)).toHaveCount(0);
  await expect(page.getByText(data.teacherBankQuestionPrompt, { exact: true })).toBeVisible();

  await page.getByPlaceholder("Nueva categoria").fill(categoryName);
  await page.getByRole("button", { name: "Crear" }).click();
  await expect(page.getByText("Categoria creada.")).toBeVisible();
  await expect(page.getByRole("button", { name: categoryName })).toBeVisible();

  await expect(page.getByLabel("Tipo")).toHaveValue("Para desarrollar");
  await page.getByLabel("Tipo").selectOption("Multiple choice");
  await page.getByLabel("Enunciado").fill(questionPrompt);
  await page.getByLabel("Solucion").fill("El DOM es la representacion en objetos del documento HTML.");
  await page.getByRole("button", { name: "Guardar pregunta" }).click();
  await expect(page.getByText("Pregunta creada.")).toBeVisible();
  await expect(page.getByText(`Explique que representa el DOM ${data.runId}`)).toBeVisible();
  await expect(page.locator("pre code").filter({ hasText: "<section>Contenido</section>" })).toBeVisible();
  await expect(page.locator("pre code span.text-sky-300").filter({ hasText: "<section" })).toBeVisible();
  await expect(
    page.locator("article").filter({ hasText: `Explique que representa el DOM ${data.runId}` }).getByText("Multiple choice"),
  ).toBeVisible();

  await page.getByRole("button", { name: "Eliminar" }).first().click();
  await expect(page.getByText("primero reasigna o elimina sus preguntas")).toBeVisible();

  await page.getByRole("button", { name: "Editar" }).click();
  await page.getByLabel("Enunciado").fill(updatedPrompt);
  await page.getByRole("button", { name: "Actualizar pregunta" }).click();
  await expect(page.getByText("Pregunta actualizada.")).toBeVisible();
  await expect(page.getByText(updatedPrompt)).toBeVisible();

  await page.getByRole("button", { name: "Eliminar" }).last().click();
  await expect(page.getByText("Pregunta eliminada.")).toBeVisible();
  await expect(page.getByText(updatedPrompt)).toHaveCount(0);

  await page.getByRole("button", { name: "Eliminar" }).first().click();
  await expect(page.getByText("Categoria eliminada.")).toBeVisible();
});

test("alumno inicia una simulacion dinamica y no ve soluciones del banco", async ({ page }) => {
  const data = requireSeed();
  const simulationStudent = await createStudentForSimulation(data);

  await signIn(page, simulationStudent);
  await page.goto("/student");

  await expect(page.getByRole("heading", { name: "Simulacion de parcial" })).toBeVisible();
  await expect(page.getByText("5 de Interpretación teórica")).toBeVisible();
  await page.getByRole("button", { name: "Iniciar nueva simulacion" }).click();
  await expect(page.getByText("Aviso simple de monitoreo")).toBeVisible();
  await page.getByRole("button", { name: "Comenzar simulacion" }).click();
  await expect(page.getByPlaceholder("Escribe tu respuesta")).toHaveCount(7);
  await expect(page.getByText(data.teacherBankQuestionSolution)).toHaveCount(0);
});

test("alumno rinde una simulacion y entrega respuestas", async ({ page }) => {
  const data = requireSeed();
  const simulationStudent = await createStudentForSimulation(data);

  await signIn(page, simulationStudent);
  await page.goto("/student");

  await page.getByRole("button", { name: "Iniciar nueva simulacion" }).click();
  await expect(page.getByText("Aviso simple de monitoreo")).toBeVisible();
  await page.getByRole("button", { name: "Comenzar simulacion" }).click();
  await expect(page.getByText("Monitoreo activo")).toBeVisible();

  await page.getByPlaceholder("Escribe tu respuesta").first().fill("Respuesta escrita desde una prueba automatizada.");
  await expect(page.getByText("Respuestas guardadas.")).toBeVisible();
  await page.getByRole("button", { name: "Entregar simulacion" }).click();
  await expect(page.getByText("Simulacion entregada")).toBeVisible();
});

async function signIn(page: Page, auth: { token: string; record: unknown }) {
  await page.addInitScript((state) => {
    window.localStorage.setItem("pocketbase_auth", JSON.stringify(state));
  }, auth);
  await page.goto("/");
}

function requireSeed() {
  if (!seed) {
    throw new Error("No existe seed de Playwright.");
  }

  return seed;
}
