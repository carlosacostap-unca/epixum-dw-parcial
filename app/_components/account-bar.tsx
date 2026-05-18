"use client";

import { useRouter } from "next/navigation";
import { useAuth } from "./auth-provider";

export function AccountBar() {
  const router = useRouter();
  const { user, logout, isReady } = useAuth();

  if (!isReady || !user) {
    return null;
  }

  return (
    <div className="flex flex-wrap items-center gap-3 rounded-lg border border-slate-200 bg-white p-3 text-sm">
      <div>
        <p className="font-semibold text-slate-950">{user.name}</p>
        <p className="text-slate-500">{user.email} - {user.role ?? "sin rol"}</p>
      </div>
      <button
        type="button"
        onClick={() => {
          logout();
          router.push("/login");
        }}
        className="ml-auto rounded-md border border-slate-300 px-3 py-2 font-semibold text-slate-700 hover:bg-slate-50"
      >
        Cerrar sesion
      </button>
    </div>
  );
}
