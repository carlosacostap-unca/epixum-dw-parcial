"use client";

import { useEffect, useMemo, useState } from "react";
import { AccountBar } from "@/app/_components/account-bar";
import { useAuth } from "@/app/_components/auth-provider";
import { FormattedContent } from "@/app/_components/formatted-content";
import { RoleGate } from "@/app/_components/role-gate";
import { EmptyState, LoadingBlock, Notice, Stat } from "@/app/_components/ui";
import { getBrowserPocketBase } from "@/lib/pocketbase/client";
import {
  countQuestionsByCategory,
  createQuestionBankQuestion,
  createQuestionCategory,
  deleteQuestionBankQuestion,
  deleteQuestionCategory,
  listTeacherBankQuestions,
  listTeacherQuestionCategories,
  updateQuestionBankQuestion,
  updateQuestionCategory,
  type QuestionBankQuestionWithCategory,
} from "@/lib/pocketbase/data";
import type { QuestionBankQuestionType, QuestionCategoryRecord } from "@/lib/pocketbase/types";

type QuestionFormState = {
  id: string | null;
  prompt: string;
  solution: string;
  category: string;
  type: QuestionBankQuestionType;
};

const emptyQuestionForm = (category = ""): QuestionFormState => ({
  id: null,
  prompt: "",
  solution: "",
  category,
  type: "Para desarrollar",
});

const questionTypes: QuestionBankQuestionType[] = ["Para desarrollar", "Multiple choice"];

export function QuestionBankManager() {
  return (
    <RoleGate roles={["docente", "admin"]}>
      <QuestionBankContent />
    </RoleGate>
  );
}

function QuestionBankContent() {
  const { user } = useAuth();
  const [categories, setCategories] = useState<QuestionCategoryRecord[]>([]);
  const [questions, setQuestions] = useState<QuestionBankQuestionWithCategory[]>([]);
  const [selectedCategoryId, setSelectedCategoryId] = useState("");
  const [categoryName, setCategoryName] = useState("");
  const [editingCategoryId, setEditingCategoryId] = useState<string | null>(null);
  const [editingCategoryName, setEditingCategoryName] = useState("");
  const [questionForm, setQuestionForm] = useState<QuestionFormState>(() => emptyQuestionForm());
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    async function load() {
      if (!user) return;

      setIsLoading(true);

      try {
        const pb = getBrowserPocketBase();
        const [categoryData, questionData] = await Promise.all([
          listTeacherQuestionCategories(pb, user.id),
          listTeacherBankQuestions(pb, user.id, selectedCategoryId || undefined),
        ]);

        if (!active) return;

        setCategories(categoryData);
        setQuestions(questionData);
        setError(null);
      } catch (err) {
        if (active) {
          setError(readErrorMessage(err, "No se pudo cargar el banco de preguntas."));
          setQuestions([]);
        }
      } finally {
        if (active) {
          setIsLoading(false);
        }
      }
    }

    load();

    return () => {
      active = false;
    };
  }, [selectedCategoryId, user]);

  const selectedCategory = useMemo(
    () => categories.find((category) => category.id === selectedCategoryId) ?? null,
    [categories, selectedCategoryId],
  );

  const groupedCounts = useMemo(() => {
    const counts = new Map<string, number>();

    for (const question of questions) {
      counts.set(question.category, (counts.get(question.category) ?? 0) + 1);
    }

    return counts;
  }, [questions]);

  async function refreshQuestions(categoryId = selectedCategoryId) {
    if (!user) return;

    const pb = getBrowserPocketBase();
    const [categoryData, questionData] = await Promise.all([
      listTeacherQuestionCategories(pb, user.id),
      listTeacherBankQuestions(pb, user.id, categoryId || undefined),
    ]);

    setCategories(categoryData);
    setQuestions(questionData);
  }

  function selectCategory(categoryId: string) {
    setSelectedCategoryId(categoryId);
    setQuestionForm((current) => {
      if (current.id) {
        return current;
      }

      return { ...current, category: categoryId || current.category };
    });
  }

  async function handleCreateCategory() {
    setError(null);
    setSuccess(null);

    if (!user) {
      setError("Tenes que iniciar sesion como docente.");
      return;
    }

    if (!categoryName.trim()) {
      setError("El nombre de la categoria es obligatorio.");
      return;
    }

    setIsSaving(true);

    try {
      const pb = getBrowserPocketBase();
      const created = await createQuestionCategory(pb, { name: categoryName, teacher: user.id });
      setCategoryName("");
      selectCategory(created.id);
      await refreshQuestions(created.id);
      setSuccess("Categoria creada.");
    } catch (err) {
      setError(readErrorMessage(err, "No se pudo crear la categoria."));
    } finally {
      setIsSaving(false);
    }
  }

  async function handleRenameCategory() {
    setError(null);
    setSuccess(null);

    if (!editingCategoryId) return;

    if (!editingCategoryName.trim()) {
      setError("El nombre de la categoria es obligatorio.");
      return;
    }

    setIsSaving(true);

    try {
      const pb = getBrowserPocketBase();
      await updateQuestionCategory(pb, editingCategoryId, { name: editingCategoryName });
      setEditingCategoryId(null);
      setEditingCategoryName("");
      await refreshQuestions();
      setSuccess("Categoria actualizada.");
    } catch (err) {
      setError(readErrorMessage(err, "No se pudo actualizar la categoria."));
    } finally {
      setIsSaving(false);
    }
  }

  async function handleDeleteCategory(category: QuestionCategoryRecord) {
    setError(null);
    setSuccess(null);

    if (!user) {
      setError("Tenes que iniciar sesion como docente.");
      return;
    }

    setIsSaving(true);

    try {
      const pb = getBrowserPocketBase();
      const assignedQuestions = await countQuestionsByCategory(pb, category.id, user.id);

      if (assignedQuestions > 0) {
        setError("Para eliminar esta categoria, primero reasigna o elimina sus preguntas.");
        return;
      }

      await deleteQuestionCategory(pb, category.id);

      if (selectedCategoryId === category.id) {
        selectCategory("");
      }

      await refreshQuestions(selectedCategoryId === category.id ? "" : selectedCategoryId);
      setSuccess("Categoria eliminada.");
    } catch (err) {
      setError(readErrorMessage(err, "No se pudo eliminar la categoria."));
    } finally {
      setIsSaving(false);
    }
  }

  async function handleSaveQuestion() {
    setError(null);
    setSuccess(null);

    if (!user) {
      setError("Tenes que iniciar sesion como docente.");
      return;
    }

    const errors = validateQuestionForm(questionForm, categories);

    if (errors.length) {
      setError(errors.join(" "));
      return;
    }

    setIsSaving(true);

    try {
      const pb = getBrowserPocketBase();
      const payload = {
        teacher: user.id,
        category: questionForm.category,
        type: questionForm.type,
        prompt: questionForm.prompt,
        solution: questionForm.solution,
      };

      if (questionForm.id) {
        await updateQuestionBankQuestion(pb, questionForm.id, payload);
        setSuccess("Pregunta actualizada.");
      } else {
        await createQuestionBankQuestion(pb, payload);
        setSuccess("Pregunta creada.");
      }

      setQuestionForm(emptyQuestionForm(selectedCategoryId));
      await refreshQuestions();
    } catch (err) {
      setError(readErrorMessage(err, "No se pudo guardar la pregunta."));
    } finally {
      setIsSaving(false);
    }
  }

  function startEditQuestion(question: QuestionBankQuestionWithCategory) {
    setQuestionForm({
      id: question.id,
      prompt: question.prompt,
      solution: question.solution,
      category: question.category,
      type: question.type,
    });
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function handleDeleteQuestion(questionId: string) {
    setError(null);
    setSuccess(null);
    setIsSaving(true);

    try {
      const pb = getBrowserPocketBase();
      await deleteQuestionBankQuestion(pb, questionId);
      await refreshQuestions();
      setSuccess("Pregunta eliminada.");
    } catch (err) {
      setError(readErrorMessage(err, "No se pudo eliminar la pregunta."));
    } finally {
      setIsSaving(false);
    }
  }

  if (isLoading) {
    return <LoadingBlock label="Cargando banco de preguntas..." />;
  }

  return (
    <div className="space-y-5">
      <AccountBar />
      {error ? (
        <Notice title="Hay algo para revisar" tone="rose">
          {error}
        </Notice>
      ) : null}
      {success ? <Notice title="Operacion completada">{success}</Notice> : null}
      <div className="grid gap-4 md:grid-cols-3">
        <Stat label="Categorias" value={categories.length} tone="teal" />
        <Stat label="Preguntas visibles" value={questions.length} />
        <Stat label="Filtro activo" value={selectedCategory ? "Si" : "No"} />
      </div>

      <div className="grid gap-5 lg:grid-cols-[320px_1fr]">
        <section className="rounded-lg border border-slate-200 bg-white p-5">
          <h2 className="text-lg font-semibold text-slate-950">Categorias</h2>
          <div className="mt-4 flex gap-2">
            <input
              className="h-10 min-w-0 flex-1 rounded-md border border-slate-300 px-3 text-sm outline-none focus:border-teal-600"
              value={categoryName}
              onChange={(event) => setCategoryName(event.target.value)}
              placeholder="Nueva categoria"
            />
            <button
              className="h-10 rounded-md bg-slate-950 px-3 text-sm font-semibold text-white disabled:opacity-50"
              type="button"
              disabled={isSaving}
              onClick={handleCreateCategory}
            >
              Crear
            </button>
          </div>
          <div className="mt-4 space-y-2">
            <button
              className={`flex w-full items-center justify-between rounded-md border px-3 py-2 text-left text-sm ${
                selectedCategoryId === "" ? "border-teal-500 bg-teal-50" : "border-slate-200 bg-white"
              }`}
              type="button"
              onClick={() => selectCategory("")}
            >
              <span className="font-semibold text-slate-800">Todas</span>
              <span className="text-slate-500">{questions.length}</span>
            </button>
            {categories.map((category) => (
              <div
                key={category.id}
                className={`rounded-md border p-3 ${
                  selectedCategoryId === category.id ? "border-teal-500 bg-teal-50" : "border-slate-200"
                }`}
              >
                {editingCategoryId === category.id ? (
                  <div className="space-y-2">
                    <input
                      className="h-10 w-full rounded-md border border-slate-300 px-3 text-sm outline-none focus:border-teal-600"
                      value={editingCategoryName}
                      onChange={(event) => setEditingCategoryName(event.target.value)}
                    />
                    <div className="flex gap-2">
                      <button
                        className="h-9 rounded-md bg-slate-950 px-3 text-sm font-semibold text-white"
                        type="button"
                        onClick={handleRenameCategory}
                      >
                        Guardar
                      </button>
                      <button
                        className="h-9 rounded-md border border-slate-300 px-3 text-sm font-semibold text-slate-700"
                        type="button"
                        onClick={() => setEditingCategoryId(null)}
                      >
                        Cancelar
                      </button>
                    </div>
                  </div>
                ) : (
                  <>
                    <button
                      className="flex w-full items-center justify-between text-left"
                      type="button"
                      onClick={() => selectCategory(category.id)}
                    >
                      <span className="font-semibold text-slate-800">{category.name}</span>
                      <span className="text-sm text-slate-500">{groupedCounts.get(category.id) ?? 0}</span>
                    </button>
                    <div className="mt-3 flex gap-2">
                      <button
                        className="h-8 rounded-md border border-slate-300 px-2 text-xs font-semibold text-slate-700"
                        type="button"
                        onClick={() => {
                          setEditingCategoryId(category.id);
                          setEditingCategoryName(category.name);
                        }}
                      >
                        Renombrar
                      </button>
                      <button
                        className="h-8 rounded-md border border-rose-200 px-2 text-xs font-semibold text-rose-700"
                        type="button"
                        disabled={isSaving}
                        onClick={() => handleDeleteCategory(category)}
                      >
                        Eliminar
                      </button>
                    </div>
                  </>
                )}
              </div>
            ))}
          </div>
        </section>

        <div className="space-y-5">
          <section className="rounded-lg border border-slate-200 bg-white p-5">
            <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
              <div>
                <h2 className="text-lg font-semibold text-slate-950">
                  {questionForm.id ? "Editar pregunta" : "Nueva pregunta"}
                </h2>
                <p className="mt-1 text-sm text-slate-600">
                  Cada pregunta necesita tipo, enunciado, solucion y categoria.
                </p>
              </div>
              {questionForm.id ? (
                <button
                  className="h-10 rounded-md border border-slate-300 px-3 text-sm font-semibold text-slate-700"
                  type="button"
                  onClick={() => setQuestionForm(emptyQuestionForm(selectedCategoryId))}
                >
                  Cancelar edicion
                </button>
              ) : null}
            </div>
            <div className="mt-4 grid gap-4">
              <label className="space-y-2">
                <span className="text-sm font-semibold text-slate-800">Categoria</span>
                <select
                  className="h-11 w-full rounded-md border border-slate-300 px-3 text-sm outline-none focus:border-teal-600"
                  value={questionForm.category}
                  onChange={(event) => setQuestionForm((current) => ({ ...current, category: event.target.value }))}
                >
                  <option value="">Seleccionar categoria</option>
                  {categories.map((category) => (
                    <option key={category.id} value={category.id}>
                      {category.name}
                    </option>
                  ))}
                </select>
              </label>
              <label className="space-y-2">
                <span className="text-sm font-semibold text-slate-800">Tipo</span>
                <select
                  className="h-11 w-full rounded-md border border-slate-300 px-3 text-sm outline-none focus:border-teal-600"
                  value={questionForm.type}
                  onChange={(event) =>
                    setQuestionForm((current) => ({
                      ...current,
                      type: event.target.value as QuestionBankQuestionType,
                    }))
                  }
                >
                  {questionTypes.map((type) => (
                    <option key={type} value={type}>
                      {type}
                    </option>
                  ))}
                </select>
              </label>
              <label className="space-y-2">
                <span className="text-sm font-semibold text-slate-800">Enunciado</span>
                <textarea
                  className="min-h-28 w-full resize-y rounded-md border border-slate-300 px-3 py-2 text-sm outline-none focus:border-teal-600"
                  value={questionForm.prompt}
                  onChange={(event) => setQuestionForm((current) => ({ ...current, prompt: event.target.value }))}
                  placeholder="Escribe el enunciado"
                />
              </label>
              <label className="space-y-2">
                <span className="text-sm font-semibold text-slate-800">Solucion</span>
                <textarea
                  className="min-h-28 w-full resize-y rounded-md border border-slate-300 px-3 py-2 text-sm outline-none focus:border-teal-600"
                  value={questionForm.solution}
                  onChange={(event) => setQuestionForm((current) => ({ ...current, solution: event.target.value }))}
                  placeholder="Escribe la solucion esperada"
                />
              </label>
              <div className="flex justify-end">
                <button
                  className="h-11 rounded-md bg-slate-950 px-4 text-sm font-semibold text-white disabled:opacity-50"
                  type="button"
                  disabled={isSaving}
                  onClick={handleSaveQuestion}
                >
                  {isSaving ? "Guardando..." : questionForm.id ? "Actualizar pregunta" : "Guardar pregunta"}
                </button>
              </div>
            </div>
          </section>

          <section className="rounded-lg border border-slate-200 bg-white p-5">
            <div className="flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
              <div>
                <h2 className="text-lg font-semibold text-slate-950">Preguntas</h2>
                <p className="mt-1 text-sm text-slate-600">
                  {selectedCategory ? `Filtradas por ${selectedCategory.name}.` : "Mostrando todas las categorias."}
                </p>
              </div>
              {selectedCategory ? (
                <button
                  className="h-10 rounded-md border border-slate-300 px-3 text-sm font-semibold text-slate-700"
                  type="button"
                  onClick={() => selectCategory("")}
                >
                  Ver todas
                </button>
              ) : null}
            </div>
            <div className="mt-4 space-y-3">
              {questions.length ? (
                questions.map((question) => (
                  <article key={question.id} className="rounded-lg border border-slate-200 p-4">
                    <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
                      <div>
                        <div className="flex flex-wrap gap-2 text-xs font-semibold uppercase">
                          <span className="text-teal-700">{question.expand?.category?.name ?? "Categoria"}</span>
                          <span className="rounded-md bg-slate-100 px-2 py-0.5 text-slate-600">{question.type}</span>
                        </div>
                        <FormattedContent className="mt-2" value={question.prompt} />
                        <p className="mt-3 text-xs font-semibold uppercase text-slate-600">Solucion</p>
                        <FormattedContent className="mt-1" value={question.solution} />
                      </div>
                      <div className="flex shrink-0 gap-2">
                        <button
                          className="h-9 rounded-md border border-slate-300 px-3 text-sm font-semibold text-slate-700"
                          type="button"
                          onClick={() => startEditQuestion(question)}
                        >
                          Editar
                        </button>
                        <button
                          className="h-9 rounded-md border border-rose-200 px-3 text-sm font-semibold text-rose-700"
                          type="button"
                          disabled={isSaving}
                          onClick={() => handleDeleteQuestion(question.id)}
                        >
                          Eliminar
                        </button>
                      </div>
                    </div>
                  </article>
                ))
              ) : (
                <EmptyState
                  title="Todavia no hay preguntas"
                  description="Crea una pregunta con su enunciado, solucion y categoria para empezar a armar el banco."
                />
              )}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}

function validateQuestionForm(form: QuestionFormState, categories: QuestionCategoryRecord[]) {
  const errors: string[] = [];

  if (!form.category || !categories.some((category) => category.id === form.category)) {
    errors.push("La categoria es obligatoria.");
  }

  if (!questionTypes.includes(form.type)) {
    errors.push("El tipo de pregunta es obligatorio.");
  }

  if (!form.prompt.trim()) {
    errors.push("El enunciado es obligatorio.");
  }

  if (!form.solution.trim()) {
    errors.push("La solucion es obligatoria.");
  }

  return errors;
}

function readErrorMessage(error: unknown, fallback: string) {
  const response = typeof error === "object" && error !== null && "response" in error ? error.response : null;

  if (response && typeof response === "object" && "data" in response) {
    const fieldErrors = Object.values(response.data as Record<string, { message?: string }>)
      .map((value) => value?.message)
      .filter(Boolean);

    if (fieldErrors.length) {
      return fieldErrors.join(" ");
    }
  }

  if (error instanceof Error && error.message) {
    return error.message;
  }

  return fallback;
}
