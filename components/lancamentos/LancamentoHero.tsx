"use client";

import { useEffect, useState, type CSSProperties } from "react";
import Image from "next/image";
import { normalizeHeroSettings, type LancamentoHeroSettings } from "@/lib/lancamento-hero";

type Props = {
  nome: string; status: string | null; bairro: string; cidade: string;
  construtoraNome: string | null; image: string | null; alt: string;
  settings: LancamentoHeroSettings;
};
export function LancamentoHero({ nome, status, bairro, cidade, construtoraNome, image, alt, settings }: Props) {
  const hero = normalizeHeroSettings(settings);
  const [headerHeight, setHeaderHeight] = useState(73);
  useEffect(() => {
    const nav = document.querySelector('nav[aria-label="Navegação principal"]');
    if (!nav) return;
    const measure = () => setHeaderHeight(Math.ceil(nav.getBoundingClientRect().height));
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(nav);
    return () => observer.disconnect();
  }, []);
  const alignment = {
    left: "mr-auto items-start text-left",
    center: "mx-auto items-center text-center",
    right: "ml-auto items-start text-left",
  }[hero.alignment];
  const style = {
    marginTop: headerHeight,
    minHeight: `calc(100svh - ${headerHeight}px)`,
    "--hero-desktop": `${hero.desktopX}% ${hero.desktopY}%`,
    "--hero-mobile": `${hero.mobileX}% ${hero.mobileY}%`,
  } as CSSProperties;
  return <section aria-label={`Apresentação do ${nome}`} style={style} className={`relative isolate flex w-full items-center overflow-hidden bg-offwhite ${image && hero.textColor === "light" ? "text-white" : "text-navy"}`}>
    {image && (image.startsWith("/lancamentos/") ? <Image src={image} alt={alt} fill priority sizes="100vw" quality={90} className="-z-20 object-cover object-[position:var(--hero-mobile)] md:object-[position:var(--hero-desktop)]" /> : <img src={image} alt={alt} fetchPriority="high" className="absolute inset-0 -z-20 h-full w-full object-cover object-[position:var(--hero-mobile)] md:object-[position:var(--hero-desktop)]" />)}
    {image && hero.overlay > 0 && <div aria-hidden="true" style={{ opacity: hero.overlay / 100 }} className={`absolute inset-0 -z-10 ${hero.textColor === "light" ? "bg-black" : "bg-white"}`} />}
    <div className="site-container w-full py-24 md:py-20">
      <div className={`flex w-full max-w-lg flex-col bg-white/80 p-6 text-navy sm:p-8 md:w-[44%] lg:p-10 ${alignment}`}>
        {status && <p className="mb-5 text-[10px] font-medium uppercase tracking-[.3em] md:text-xs">{status}</p>}
        <h1 className="break-words text-[clamp(2.5rem,7vw,5.5rem)] font-light leading-[1.05] tracking-tight">{nome}</h1>
        <p className="mt-5 text-base font-light md:text-xl">{[bairro, cidade].filter(Boolean).join(" · ")}</p>
        {construtoraNome && <p className="mt-3 text-xs leading-relaxed md:text-sm">Construtora: {construtoraNome}</p>}
        <a href="#contato" data-launch-cta="hero" className="mt-8 inline-flex min-h-12 items-center justify-center bg-[#A6402A] px-7 py-4 text-sm font-medium text-white transition-colors hover:bg-[#893522] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-current">Receber informações <span aria-hidden="true" className="ml-3">→</span></a>
      </div>
    </div>
    <a href="#conteudo-empreendimento" aria-label="Ir para a próxima seção" onClick={event => {
      const target = document.getElementById("conteudo-empreendimento");
      if (!target) return;
      event.preventDefault();
      target.scrollIntoView({ behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "start" });
    }} className="absolute bottom-20 left-1/2 flex h-11 w-11 -translate-x-1/2 items-center justify-center focus-visible:outline focus-visible:outline-2 md:bottom-5">
      <svg aria-hidden="true" viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="m6 9 6 6 6-6" /></svg>
    </a>
  </section>;
}
