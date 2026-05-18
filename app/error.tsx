"use client";

import { AppShell, Notice } from "./_components/ui";

export default function Error({ error, reset }: { error: Error; reset: () => void }) {
  return (
    <AppShell title="Algo no salio bien">
      <Notice title="Error de aplicacion" tone="rose">
        <p>{error.message}</p>
        <button
          type="button"
          onClick={reset}
          className="mt-4 rounded-md bg-rose-950 px-4 py-2 text-sm font-semibold text-white"
        >
          Reintentar
        </button>
      </Notice>
    </AppShell>
  );
}
