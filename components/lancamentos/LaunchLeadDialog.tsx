"use client";
import { trackGoogleEvent } from "@/lib/google-analytics-client";
import { useRef, useState, type ReactNode } from "react";
import { getVisitAttribution } from "@/lib/lead-attribution";
import { brazilianPhone } from "@/lib/property-contact";
import { INQUIRY_CONSENT } from "@/lib/property-inquiry";
import { PRIVACY_POLICY_PATH } from "@/lib/privacy-policy";

export function LaunchLeadDialog({ nome, slug, preview, children }: { nome: string; slug: string; preview: boolean; children: ReactNode }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const trigger = useRef<HTMLElement | null>(null);
  const submitting = useRef(false);
  const [cta, setCta] = useState("contato");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const [whatsapp, setWhatsapp] = useState("");
  return <div onClick={event => {
    const target = event.target instanceof Element ? event.target.closest<HTMLAnchorElement>('a[href="#contato"]') : null;
    if (!target) return;
    event.preventDefault(); trigger.current = target; setCta(target.dataset.launchCta || "contato");
    setError(""); dialog.current?.showModal();
  }}>
    {children}
    <dialog ref={dialog} onClose={() => trigger.current?.focus()} aria-labelledby="launch-lead-title" className="fixed inset-0 m-auto max-h-[90dvh] w-[calc(100%-2rem)] max-w-md overflow-y-auto border border-navy/15 bg-offwhite p-6 text-navy shadow-xl backdrop:bg-navy/50 sm:p-8">
      <button type="button" aria-label="Fechar formulário" onClick={() => dialog.current?.close()} className="absolute right-3 top-3 flex h-10 w-10 items-center justify-center text-2xl">×</button>
      <p className="mb-3 pr-8 text-xs uppercase tracking-widest text-terra">Inglaterra Premium</p>
      <h2 id="launch-lead-title" className="pr-5 text-2xl font-light">Receber informações sobre {nome}</h2>
      <p className="my-4 text-sm text-navy/75">Preencha seus dados para continuar o atendimento pelo WhatsApp.</p>
      {preview && <p className="mb-4 text-sm text-terra">Prévia: este formulário não envia dados.</p>}
      <form aria-busy={pending} onSubmit={async event => {
        event.preventDefault(); if (submitting.current || preview) return;
        const data = new FormData(event.currentTarget);
        if (!brazilianPhone(String(data.get("phone") ?? ""))) { setError("Informe um telefone válido com DDD."); return; }
        submitting.current = true; setPending(true); setError("");
        try {
          const response = await fetch("/api/lancamentos/contato", { method: "POST", headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ name: data.get("name"), phone: data.get("phone"), email: data.get("email"), consent: data.get("consent") === "on", slug, cta, attribution: getVisitAttribution() }),
            signal: AbortSignal.timeout(30000),
          });
          const result = await response.json();
          if (response.status !== 200 || result.ok !== true) { setError(result.message || "Não foi possível confirmar o cadastro."); return; }
          trackGoogleEvent("generate_lead", { source: "lancamento", journey: "compra" });
          const destination = new URL(result.whatsapp);
          if (destination.origin !== "https://wa.me" || destination.pathname !== "/5543967271660") throw new Error("destination");
          setWhatsapp(destination.toString()); window.location.assign(destination.toString());
        } catch { setError("Não foi possível confirmar o envio. Aguarde antes de tentar novamente."); }
        finally { submitting.current = false; setPending(false); }
      }}>
        <fieldset disabled={pending || preview} className="space-y-4">
          <legend className="sr-only">Dados para contato</legend>
          {([ ["name","Nome","text","name",120], ["phone","Telefone com DDD","tel","tel",30], ["email","E-mail","email","email",254] ] as const).map(([name,label,type,autoComplete,maxLength]) => <label key={name} className="block text-sm">{label}<input name={name} type={type} autoComplete={autoComplete} maxLength={maxLength} required minLength={name === "name" ? 2 : undefined} className="mt-1 block min-h-11 w-full border border-navy/20 bg-offwhite px-3 py-2 outline-none focus:border-terra" /></label>)}
          <label className="flex items-start gap-2 text-xs leading-relaxed"><input type="checkbox" name="consent" required className="mt-1" /><span>{INQUIRY_CONSENT} <a href={PRIVACY_POLICY_PATH} target="_blank" rel="noopener noreferrer" className="underline">Ler política</a></span></label>
          <button type="submit" className="min-h-12 w-full bg-[#A6402A] px-5 py-3 text-sm text-white disabled:opacity-60">{pending ? "Enviando…" : "Continuar no WhatsApp"}</button>
        </fieldset>
        {error && <p role="alert" className="mt-4 text-sm text-terra">{error}</p>}
        {whatsapp && <a href={whatsapp} className="mt-4 block text-sm underline">Cadastro realizado. Abrir WhatsApp</a>}
      </form>
    </dialog>
  </div>;
}
