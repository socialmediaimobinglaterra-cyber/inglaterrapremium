"use client";
import { useRef } from "react";
import { useFormStatus } from "react-dom";
function Submit({ label }: { label: string }) { const { pending } = useFormStatus(); return <button className="cms-button cms-button-primary" disabled={pending}>{pending ? "Processando…" : label}</button>; }
export function ConfirmAction({ action, id, label, description }: { action: (form: FormData) => void | Promise<void>; id: string; label: string; description: string }) {
  const dialog=useRef<HTMLDialogElement>(null);
  return <><button type="button" className="cms-button" onClick={()=>dialog.current?.showModal()}>{label}</button><dialog ref={dialog} className="cms-dialog" aria-label={label} onClick={e=>{if(e.target===e.currentTarget)dialog.current?.close();}}><h2>{label}</h2><p>{description}</p><form action={action}><input type="hidden" name="id" value={id}/><div className="cms-actions"><button type="button" className="cms-button" onClick={()=>dialog.current?.close()}>Cancelar</button><Submit label="Confirmar"/></div></form></dialog></>;
}
