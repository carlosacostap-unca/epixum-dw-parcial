import { AppShell, SecondaryLink } from "@/app/_components/ui";
import { SubmissionReport } from "./submission-report";

export default async function TeacherSimulationSubmissionReportPage({
  params,
}: {
  params: Promise<{ sessionId: string }>;
}) {
  const { sessionId } = await params;

  return (
    <AppShell
      eyebrow="Panel docente"
      title="Reporte de entrega"
      description="Revisa respuestas, capturas, eventos de integridad y notas docentes de una entrega."
      actions={<SecondaryLink href="/teacher/simulations/submissions">Volver</SecondaryLink>}
    >
      <SubmissionReport sessionId={sessionId} />
    </AppShell>
  );
}
