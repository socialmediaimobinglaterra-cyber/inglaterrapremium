"use client";
import { useRef, useState } from "react";
type Image = { url: string; alt: string; position?: string };
export function LandingGallery({ images }: { images: Image[] }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [active, setActive] = useState<Image | null>(null);
  return <>
    <div className="grid grid-cols-2 gap-x-4 gap-y-7 md:grid-cols-3">
      {images.map((image,index)=><button type="button" key={`${image.url}-${index}`} className="text-left" onClick={()=>{setActive(image);dialog.current?.showModal();}} aria-label={`Ampliar: ${image.alt}`}>
        <img src={image.url} alt={image.alt} loading="lazy" decoding="async" className="aspect-[2/1] w-full object-contain"/>
        <span className="mt-2 block text-sm">{image.alt.split(" — ")[0]}</span>
      </button>)}
    </div>
    <dialog ref={dialog} className="m-auto max-h-[95vh] w-[min(1200px,95vw)] bg-offwhite p-5 backdrop:bg-black/85" onClick={e=>{if(e.target===dialog.current)dialog.current.close();}} aria-label="Imagem ampliada do empreendimento">
      <form method="dialog" className="mb-3 text-right"><button className="border border-navy/20 px-4 py-2" type="submit">Fechar</button></form>
      {active&&<><img src={active.url} alt={active.alt} className="max-h-[75vh] w-full object-contain"/><p className="mt-3 text-sm">{active.alt}</p></>}
    </dialog>
  </>;
}
