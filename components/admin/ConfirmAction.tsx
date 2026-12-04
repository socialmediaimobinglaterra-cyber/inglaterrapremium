"use client";
import { useRef, type ReactNode } from "react";
import { useFormStatus } from "react-dom";
function Submit({ label }: { label: string }) { const { pending } = useFormStatus(); return <button className="cms-button cms-button-primary" disabled={pending}>{pending ? "Processando…" : label}</button>; }
export function ConfirmAction({ action, id, label, description, renderTrigger }: { action: (form: FormData) => void | Promise<void>; id: string; label: string; description: string; renderTrigger?: (open: () => void) => ReactNode }) {
  const dialog=useRef<HTMLDialogElement>(null);
  const trigger = useRef<HTMLElement | null>(null);
  function open() { trigger.current = document.activeElement as HTMLElement | null; dialog.current?.showModal(); }
  return <>{renderTrigger ? renderTrigger(open) : <button type="button" className="cms-button" onClick={open}>{label}</button>}<dialog onClose={() => trigger.current?.focus()} ref={dialog} className="cms-dialog" aria-label={label} onClick={e=>{if(e.target===e.currentTarget)dialog.current?.close();}}><h2>{label}</h2><p>{description}</p><form action={action}><input type="hidden" name="id" value={id}/><div className="cms-actions"><button type="button" className="cms-button" onClick={()=>dialog.current?.close()}>Cancelar</button><Submit label="Confirmar"/></div></form></dialog></>;
}
