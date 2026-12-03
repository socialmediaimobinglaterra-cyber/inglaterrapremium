"use client";

import { useActionState } from "react";
import { publishSavedLancamentoAction } from "@/app/admin/lancamentos/actions";

export function PublishLaunchButton({ id }: { id: string }) {
  const [state, action, pending] = useActionState(publishSavedLancamentoAction, {});
  return <form action={action}>
    <input type="hidden" name="id" value={id} />
    <button type="submit" disabled={pending} className="bg-terra px-3 py-2 text-[10px] font-semibold uppercase tracking-[0.14em] text-white disabled:opacity-50">
      {pending ? "Publicando..." : "Publicar"}
    </button>
    {state.error && <p role="alert" className="mt-2 max-w-xs text-sm text-terra">{state.error}</p>}
  </form>;
}
