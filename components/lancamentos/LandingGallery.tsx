"use client";
import { useState } from "react";
import { Images } from "lucide-react";
import { GalleryLightbox } from "@/components/ui/GalleryLightbox";
type Image = { url: string; alt: string; position?: string };
export function LandingGallery({ images }: { images: Image[] }) {
  const [active, setActive] = useState<number | null>(null);
  const count = Math.min(images.length, 4);
  if (!count) return null;
  const layout = count === 1 ? "md:aspect-[2/1]" : count === 2 ? "md:aspect-[2/1] md:grid-cols-2" : "md:aspect-[2/1] md:grid-cols-4 md:grid-rows-2";
  return <>
    <div className={`grid grid-cols-2 gap-2 ${layout}`} aria-label="Fotografias do empreendimento">
      {images.slice(0, 4).map((image, index) => {
        const placement = index === 0
          ? `col-span-2 aspect-[4/3] ${count === 2 ? "md:col-span-1" : "md:col-span-2"} ${count >= 3 ? "md:row-span-2" : ""}`
          : index === 1 && count === 2 ? "col-span-2 aspect-[4/3] md:col-span-1"
          : index === 1 ? "aspect-[4/3] md:col-span-2"
          : index === 2 ? `aspect-[4/3] ${count === 3 ? "md:col-span-2" : ""}`
          : "hidden md:block";
        return <button type="button" key={`${image.url}-${index}`} className={`relative min-h-0 min-w-0 overflow-hidden cursor-zoom-in md:aspect-auto focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-terra ${placement}`} onClick={() => setActive(index)} aria-label={`Ampliar foto ${index + 1}: ${image.alt}`} aria-haspopup="dialog">
          <img src={image.url} alt={image.alt} loading="lazy" decoding="async" className="absolute inset-0 h-full w-full object-cover" style={{objectPosition:image.position || "center"}} />
        </button>;
      })}
    </div>
    <div className="mt-7 flex justify-center"><button type="button" onClick={() => setActive(0)} aria-haspopup="dialog" className="inline-flex min-h-12 items-center justify-center gap-3 border border-navy/30 px-6 py-3 text-sm text-navy transition-colors hover:bg-navy/5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-terra"><Images size={18} aria-hidden="true"/>Ver todas as fotos</button></div>
    {active !== null && <GalleryLightbox activeIndex={active} images={images} nome="Ambientes do empreendimento" showCaption={false} onSelect={setActive} onClose={() => setActive(null)} />}
  </>;
}
