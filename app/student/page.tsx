import { AppShell, ButtonLink } from "../_components/ui";
import { StudentDashboard } from "./student-dashboard";

export default function StudentPage() {
  return (
    <AppShell
      eyebrow="Area alumno"
      title="Simulacion de parcial"
      description="Inicia una simulacion dinamica compuesta con preguntas tomadas del banco docente."
      actions={<ButtonLink href="/login">Cuenta</ButtonLink>}
    >
      <StudentDashboard />
    </AppShell>
  );
}
