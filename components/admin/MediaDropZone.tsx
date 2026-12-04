"use client";
import { useRef, useState } from "react";
import { UploadCloud } from "lucide-react";
export function MediaDropZone({children}:{children:React.ReactNode}) {
  const ref=useRef<HTMLDivElement>(null);const [dragging,setDragging]=useState(false);
  return <div ref={ref} className="cms-drop-zone" data-dragging={dragging} onDragOver={e=>{e.preventDefault();setDragging(true);}} onDragLeave={()=>setDragging(false)} onDrop={e=>{
    e.preventDefault();setDragging(false);const input=ref.current?.querySelector<HTMLInputElement>('input[type="file"]');if(!input||input.disabled||input.matches(':disabled'))return;
    const transfer=new DataTransfer();Array.from(e.dataTransfer.files).slice(0,input.multiple?undefined:1).forEach(file=>transfer.items.add(file));input.files=transfer.files;input.dispatchEvent(new Event("change",{bubbles:true}));
  }}><p className="flex items-center gap-2 cms-muted text-sm mb-3"><UploadCloud size={18}/> Arraste um arquivo aqui ou selecione abaixo.</p>{children}</div>;
}
