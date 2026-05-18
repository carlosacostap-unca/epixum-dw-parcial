"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { AccountBar } from "../_components/account-bar";
import { useAuth } from "../_components/auth-provider";
import { Notice } from "../_components/ui";

export function LoginPanel() {
  const router = useRouter();
  const { error, isLoading, isReady, loginWithGoogle, user } = useAuth();

  useEffect(() => {
    if (!isReady || !user) {
      return;
    }

    if (user.role === "docente" || user.role === "admin") {
      router.push("/teacher");
      return;
    }

    if (user.role === "estudiante") {
      router.push("/student");
    }
  }, [isReady, router, user]);

  return (
    <div className="max-w-xl space-y-4">
      <AccountBar />
      <div className="rounded-lg border border-slate-200 bg-white p-6">
        <p className="text-sm leading-6 text-slate-600">
          PocketBase abre el flujo OAuth con Google y despues la aplicacion lee el rol configurado en la coleccion
          <span className="font-mono"> users</span>.
        </p>
        <button
          type="button"
          onClick={loginWithGoogle}
          disabled={isLoading}
          className="mt-5 inline-flex h-11 items-center justify-center rounded-md bg-slate-950 px-5 text-sm font-semibold text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {isLoading ? "Conectando..." : "Continuar con Google"}
        </button>
      </div>
      {error ? (
        <Notice title="No se pudo iniciar sesion" tone="rose">
          {error}
        </Notice>
      ) : null}
    </div>
  );
}
