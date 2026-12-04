"use client";
import { useEffect, useRef, useState } from "react";
export function UnsavedChanges({dirty,pending}:{dirty:boolean;pending:boolean}) {
  const dialog=useRef<HTMLDialogElement>(null);const leaving=useRef(false);const pendingForm=useRef<{form:HTMLFormElement;button:HTMLElement|null}|null>(null);const [destination,setDestination]=useState("");
  useEffect(()=>{
    if(!dirty||pending)return;
    const unload=(event:BeforeUnloadEvent)=>{if(leaving.current)return;event.preventDefault();event.returnValue="";};
    const click=(event:MouseEvent)=>{const link=(event.target as HTMLElement).closest<HTMLAnchorElement>("a[href]");if(!link||link.target==="_blank"||link.download||event.ctrlKey||event.metaKey||event.shiftKey||event.button!==0||link.getAttribute("href")?.startsWith("#"))return;event.preventDefault();event.stopPropagation();setDestination(link.href);dialog.current?.showModal();};
    const submit=(event:SubmitEvent)=>{if(leaving.current)return;const form=event.target as HTMLFormElement;if(form===dialog.current?.closest("form"))return;event.preventDefault();event.stopPropagation();pendingForm.current={form,button:event.submitter};dialog.current?.showModal();};
    const navigation=(window as unknown as {navigation?:EventTarget}).navigation;
    const traverse=(event:Event)=>{const e=event as Event & {navigationType:string;destination:{url:string}};if(e.navigationType!=="traverse"||!e.cancelable||leaving.current)return;e.preventDefault();setDestination(e.destination.url);dialog.current?.showModal();};
    window.addEventListener("beforeunload",unload);document.addEventListener("click",click,true);document.addEventListener("submit",submit,true);navigation?.addEventListener("navigate",traverse);
    return()=>{window.removeEventListener("beforeunload",unload);document.removeEventListener("click",click,true);document.removeEventListener("submit",submit,true);navigation?.removeEventListener("navigate",traverse);};
  },[dirty,pending]);
  return <dialog ref={dialog} className="cms-dialog" aria-label="Alterações não salvas" onCancel={()=>{pendingForm.current=null;}}><h2>Sair sem salvar?</h2><p>Há alterações pendentes. Os textos e arquivos ainda não salvos serão perdidos.</p><div className="cms-actions"><button type="button" className="cms-button" onClick={()=>{pendingForm.current=null;dialog.current?.close();}}>Continuar editando</button><button type="button" className="cms-button cms-button-primary" onClick={()=>{leaving.current=true;dialog.current?.close();if(pendingForm.current){const {form,button}=pendingForm.current;form.requestSubmit(button);}else window.location.assign(destination);}}>Sair sem salvar</button></div></dialog>;
}
