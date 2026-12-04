"use client";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { LancamentoLanding } from "@/components/lancamentos/LancamentoLanding";
import type { LancamentoDetail } from "@/lib/queries/lancamentos";
export function LocalLaunchPreview({data,onClose}:{data:LancamentoDetail;onClose:()=>void}) {
  const dialog=useRef<HTMLDialogElement>(null);const [mount,setMount]=useState<HTMLElement|null>(null);const [mobile,setMobile]=useState(false);
  useEffect(()=>{dialog.current?.showModal();},[]);
  return <dialog ref={dialog} className="cms-dialog cms-full-preview" aria-label="Prévia local da landing page" onClose={onClose}><div className="cms-actions mb-3"><strong className="mr-auto">Prévia local · alterações não salvas</strong><button type="button" className="cms-button" aria-pressed={!mobile} onClick={()=>setMobile(false)}>Desktop</button><button type="button" className="cms-button" aria-pressed={mobile} onClick={()=>setMobile(true)}>Mobile</button><button type="button" className="cms-button" onClick={()=>dialog.current?.close()}>Fechar prévia</button></div>
    <iframe title="Prévia completa da landing page" style={{width:mobile?"min(390px,100%)":"100%",height:"74vh",display:"block",margin:"auto",border:0}} srcDoc="<!doctype html><html lang='pt-BR'><head></head><body style='margin:0'><div id='preview-root'></div></body></html>" onLoad={event=>{const doc=event.currentTarget.contentDocument;if(!doc)return;doc.documentElement.className=document.documentElement.className;document.querySelectorAll('style,link[rel="stylesheet"]').forEach(node=>doc.head.appendChild(node.cloneNode(true)));const style=doc.createElement("style");style.textContent='body{font-family:var(--font-dm-sans, "DM Sans"),sans-serif}';doc.head.appendChild(style);doc.addEventListener("click",event=>{const anchor=(event.target as HTMLElement).closest("a");if(anchor&&!anchor.getAttribute("href")?.startsWith("#"))event.preventDefault();});setMount(doc.getElementById("preview-root"));}}/>
    {mount&&createPortal(<LancamentoLanding lancamento={data} preview/>,mount)}
  </dialog>;
}
