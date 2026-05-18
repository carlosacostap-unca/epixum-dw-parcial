import { AppShell, SecondaryLink } from "@/app/_components/ui";
import { QuestionBankManager } from "./question-bank-manager";

export default function QuestionBankPage() {
  return (
    <AppShell
      eyebrow="Panel docente"
      title="Banco de preguntas"
      description="Administra categorias y preguntas reutilizables con enunciado y solucion."
      actions={
        <SecondaryLink href="/teacher">Volver al panel</SecondaryLink>
      }
    >
      <QuestionBankManager />
    </AppShell>
  );
}
