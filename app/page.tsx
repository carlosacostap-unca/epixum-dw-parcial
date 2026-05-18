import { AppShell, ButtonLink, Notice, SecondaryLink, Stat } from "./_components/ui";

export default function Home() {
  return (
    <AppShell
      eyebrow="Simulaciones dinamicas"
      title="Banco de preguntas con rendidas dinamicas"
      description="Una plataforma para docentes que administran preguntas reutilizables y estudiantes que rinden simulaciones armadas automaticamente desde ese banco."
      actions={
        <>
          <ButtonLink href="/login">Ingresar</ButtonLink>
          <SecondaryLink href="/teacher">Panel docente</SecondaryLink>
        </>
      }
    >
      <div className="grid gap-4 md:grid-cols-4">
        <Stat label="Roles" value="2" tone="teal" />
        <Stat label="Preguntas" value="Banco" />
        <Stat label="Capturas" value="10 min" tone="amber" />
        <Stat label="Correccion automatica" value="No" tone="rose" />
      </div>

      <div className="mt-8 grid gap-4 lg:grid-cols-3">
        <Notice title="Docentes">
          Gestionan categorias y preguntas reutilizables, y revisan entregas de simulaciones generadas desde el banco.
        </Notice>
        <Notice title="Alumnos">
          Ingresan con Google, inician una simulacion dinamica, responden preguntas de texto y entregan su intento.
        </Notice>
        <Notice title="Integridad">
          La app registra foco, visibilidad, pegado, tipeo, estado de camara y capturas si la camara esta habilitada.
        </Notice>
      </div>
    </AppShell>
  );
}
