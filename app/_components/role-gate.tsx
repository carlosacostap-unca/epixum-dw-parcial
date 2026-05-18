"use client";

import type { ReactNode } from "react";
import { type UserRole } from "@/lib/pocketbase/types";
import { EmptyState, LoadingBlock, Notice } from "./ui";
import { useAuth } from "./auth-provider";

export function RoleGate({
  roles,
  children,
}: {
  roles: UserRole[];
  children: ReactNode;
}) {
  const { isReady, user, hasRole } = useAuth();

  if (!isReady) {
    return <LoadingBlock label="Restaurando sesion..." />;
  }

  if (!user) {
    return (
      <Notice title="Inicio de sesion requerido" tone="amber">
        Ingresa con Google para continuar.
      </Notice>
    );
  }

  if (!hasRole(roles)) {
    return (
      <EmptyState
        title="No tenes permisos para esta seccion"
        description="Tu usuario esta autenticado, pero el rol configurado en PocketBase no habilita esta pantalla."
      />
    );
  }

  return <>{children}</>;
}
