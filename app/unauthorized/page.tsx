import { AppShell, EmptyState, SecondaryLink } from "../_components/ui";

export default function UnauthorizedPage() {
  return (
    <AppShell title="Acceso no autorizado">
      <EmptyState
        title="Tu rol no habilita esta seccion"
        description="Revisa en PocketBase que tu usuario tenga rol docente, estudiante o admin."
      />
      <div className="mt-4">
        <SecondaryLink href="/login">Volver al login</SecondaryLink>
      </div>
    </AppShell>
  );
}
