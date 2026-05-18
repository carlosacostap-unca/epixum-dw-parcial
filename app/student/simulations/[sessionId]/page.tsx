import { AppShell, SecondaryLink } from "@/app/_components/ui";
import { SimulationTaking } from "../simulation-taking";

export default async function StudentSimulationPage({
  params,
}: {
  params: Promise<{ sessionId: string }>;
}) {
  const { sessionId } = await params;

  return (
    <AppShell
      eyebrow="Area alumno"
      title="Rendir simulacion"
      description="Responde las preguntas generadas desde el banco. Tus respuestas se guardan automaticamente."
      actions={<SecondaryLink href="/student">Volver</SecondaryLink>}
    >
      <SimulationTaking sessionId={sessionId} />
    </AppShell>
  );
}
