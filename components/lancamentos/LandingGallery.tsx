"use client";
import { useState } from "react";
import { GalleryLightbox } from "@/components/ui/GalleryLightbox";
type Image = { url: string; alt: string; position?: string };
export function LandingGallery({ images }: { images: Image[] }) {
  const [active, setActive] = useState<number | null>(null);
  return <>
    <div className="grid grid-cols-2 gap-x-4 gap-y-7 md:grid-cols-3">
      {images.map((image,index)=><button type="button" key={`${image.url}-${index}`} className="cursor-zoom-in text-left" onClick={()=>setActive(index)} aria-label={`Ampliar: ${image.alt}`}>
        <img src={image.url} alt={image.alt} loading="lazy" decoding="async" className="aspect-[2/1] w-full object-contain"/>
        <span className="mt-2 block text-sm">{image.alt.split(" — ")[0]}</span>
      </button>)}
    </div>
    {active !== null && <GalleryLightbox activeIndex={active} images={images} nome="Ambientes do empreendimento" onSelect={setActive} onClose={()=>setActive(null)} />}
  </>;
}
