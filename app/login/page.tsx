import { LoginPanel } from "./login-panel";
import { AppShell } from "../_components/ui";

export default function LoginPage() {
  return (
    <AppShell
      eyebrow="Acceso"
      title="Ingresar con Google"
      description="Los usuarios ya deben existir en PocketBase con rol docente, estudiante o admin."
    >
      <LoginPanel />
    </AppShell>
  );
}
