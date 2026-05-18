import { AppShell, SecondaryLink } from "../_components/ui";
import { TeacherDashboard } from "./teacher-dashboard";

export default function TeacherPage() {
  return (
    <AppShell
      eyebrow="Panel docente"
      title="Banco y simulaciones"
      description="Administra el banco de preguntas y revisa entregas de simulaciones dinamicas."
      actions={
        <>
          <SecondaryLink href="/login">Cuenta</SecondaryLink>
          <SecondaryLink href="/teacher/question-bank">Banco de preguntas</SecondaryLink>
        </>
      }
    >
      <TeacherDashboard />
    </AppShell>
  );
}
