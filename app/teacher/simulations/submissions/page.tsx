import { AppShell, SecondaryLink } from "@/app/_components/ui";
import { SubmissionList } from "./submission-list";

export default function TeacherSimulationSubmissionsPage() {
  return (
    <AppShell
      eyebrow="Panel docente"
      title="Entregas de simulaciones"
      description="Revisa alumnos, horarios de entrega y senales de riesgo antes de abrir el reporte individual."
      actions={<SecondaryLink href="/teacher">Volver</SecondaryLink>}
    >
      <SubmissionList />
    </AppShell>
  );
}
