"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import type { HomeBanner } from "@/lib/home-banners";

export function BannerCarousel({ banners, compactBottom = false }: { banners: HomeBanner[]; compactBottom?: boolean }) {
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const [visible, setVisible] = useState(true);
  const count = banners.length;
  const activeIndex = count ? index % count : 0;

  useEffect(() => {
    const preference = window.matchMedia("(prefers-reduced-motion: reduce)");
    setPlaying(!preference.matches);
    const reduceMotion = () => { if (preference.matches) setPlaying(false); };
    const visibility = () => setVisible(!document.hidden);
    visibility();
    preference.addEventListener("change", reduceMotion);
    document.addEventListener("visibilitychange", visibility);
    return () => {
      preference.removeEventListener("change", reduceMotion);
      document.removeEventListener("visibilitychange", visibility);
    };
  }, []);

  useEffect(() => {
    if (count < 2 || !playing || hovered || focused || !visible) return;
    const timer = window.setInterval(() => setIndex((current) => (current + 1) % count), 6000);
    return () => window.clearInterval(timer);
  }, [count, playing, hovered, focused, visible]);

  if (!count) return null;
  const banner = banners[activeIndex];
  const photo = <Image alt={banner.alt} src={banner.image} fill unoptimized={banner.image.startsWith("/api/blob-image")}
    sizes="(min-width: 1440px) 1296px, 90vw" className={banner.launch ? "object-cover" : "object-contain"}
    style={banner.launch ? { objectPosition: banner.launch.position } : undefined} />;
  const content = <>{photo}{banner.launch && <>
    <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/15 to-transparent" />
    {banner.launch.status && <span className="absolute left-3 top-3 rounded bg-white px-3 py-1 text-xs text-navy">{banner.launch.status}</span>}
    <div className="absolute inset-x-5 bottom-6 text-white md:inset-x-7 md:bottom-8">
      <p className="mb-3 text-xs uppercase tracking-[.2em]">Lançamento</p>
      <h2 className="text-3xl font-light md:text-4xl">{banner.launch.name}</h2>
      {banner.launch.location && <p className="mt-2 text-sm md:text-base">{banner.launch.location}</p>}
      {banner.launch.areas && <p className="mt-3 text-sm">{banner.launch.areas}</p>}
      <span className="mt-6 inline-flex min-h-11 items-center rounded bg-white px-5 py-3 text-sm font-medium text-navy">Conhecer empreendimento <span aria-hidden="true" className="ml-2">→</span></span>
    </div>
  </>}</>;
  const move = (offset: number) => {
    setPlaying(false);
    setIndex((activeIndex + offset + count) % count);
  };

  return (
    <section aria-label="Banners da Inglaterra Premium" aria-roledescription={count > 1 ? "carrossel" : undefined}
      className={compactBottom ? "site-container pt-12 md:pt-20" : "site-container py-12 md:py-20"}
      onMouseEnter={() => setHovered(true)} onMouseLeave={() => setHovered(false)}
      onFocusCapture={() => setFocused(true)}
      onBlurCapture={(event) => { if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setFocused(false); }}>
      <div className={`relative overflow-hidden ${banner.launch ? "min-h-[420px] rounded-lg md:min-h-[360px]" : ""}`} style={{ aspectRatio: banner.launch ? "1240 / 555" : `${banners[0].width} / ${banners[0].height}` }}>
        <div className="absolute inset-0" role="group" aria-roledescription="slide" aria-label={`${activeIndex + 1} de ${count}`}>
          {banner.href ? <a className="nav-focus absolute inset-0 block" href={banner.href} target={/^(https?:)?\/\//i.test(banner.href) || /^\/imoveis\/[^/?#]+/.test(banner.href) ? "_blank" : undefined} rel="noopener noreferrer">{content}</a> : content}
        </div>
      </div>
      {count > 1 ? <div className="mt-3 flex items-center justify-end gap-2 text-navy">
        <span className="mr-2 text-sm" aria-live={playing ? "off" : "polite"}>{activeIndex + 1} / {count}</span>
        <button type="button" aria-label="Banner anterior" title="Banner anterior" className="nav-focus h-11 w-11 border border-navy/20" onClick={() => move(-1)}>&larr;</button>
        <button type="button" aria-label={playing ? "Pausar banners" : "Reproduzir banners"} title={playing ? "Pausar banners" : "Reproduzir banners"} className="nav-focus h-11 w-11 border border-navy/20" onClick={() => setPlaying(!playing)}>{playing ? "Ⅱ" : "▷"}</button>
        <button type="button" aria-label="Próximo banner" title="Próximo banner" className="nav-focus h-11 w-11 border border-navy/20" onClick={() => move(1)}>&rarr;</button>
      </div> : null}
    </section>
  );
}
