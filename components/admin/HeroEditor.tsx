"use client";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Monitor, Smartphone } from "lucide-react";
import { LancamentoHero } from "@/components/lancamentos/LancamentoHero";
import { launchHeroImage, normalizeHeroSettings, type LancamentoHeroSettings } from "@/lib/lancamento-hero";

export function HeroEditor({initial, nome, cidade, bairro, status, construtoraNome, image}:{initial:unknown;nome:string;cidade:string;bairro:string;status:string;construtoraNome:string;image:string|null}) {
  const [hero,setHero]=useState(()=>normalizeHeroSettings(initial));
  const [mode,setMode]=useState<"desktop"|"mobile">("desktop");
  const [mount,setMount]=useState<HTMLElement|null>(null);
  const [scale,setScale]=useState(.5);const container=useRef<HTMLDivElement>(null);
  const width=mode==="desktop"?1440:390;const height=mode==="desktop"?900:844;
  useEffect(()=>{const el=container.current;if(!el)return;const observer=new ResizeObserver(()=>setScale(Math.min(1,el.clientWidth/width)));observer.observe(el);return()=>observer.disconnect();},[width]);
  const update=<K extends keyof LancamentoHeroSettings>(key:K,value:LancamentoHeroSettings[K])=>setHero(current=>({...current,[key]:value}));
  const ranges=[
    {key:"desktopX",name:"hero_desktop_x",label:"Posição horizontal — desktop",max:100},
    {key:"desktopY",name:"hero_desktop_y",label:"Posição vertical — desktop",max:100},
    {key:"mobileX",name:"hero_mobile_x",label:"Posição horizontal — celular",max:100},
    {key:"mobileY",name:"hero_mobile_y",label:"Posição vertical — celular",max:100},
    {key:"overlay",name:"hero_overlay",label:"Sobreposição",max:60},
  ] as const;
  return <div className="space-y-5"><div><h2 className="text-xl font-light">Composição do hero</h2><p className="cms-muted mt-2">Ajuste o enquadramento e confira o resultado antes de salvar.</p></div>
    <div className="grid gap-4 md:grid-cols-3"><label>Imagem do hero<select className="mt-2 w-full" name="hero_image_source" value={hero.imageSource} onChange={e=>update("imageSource",e.target.value as "official"|"cover")}><option value="official">Oficial, quando disponível</option><option value="cover">Capa cadastrada</option></select></label><label>Alinhamento do conteúdo<select className="mt-2 w-full" name="hero_alignment" value={hero.alignment} onChange={e=>update("alignment",e.target.value as LancamentoHeroSettings["alignment"])}><option value="left">Esquerda</option><option value="center">Centro</option><option value="right">Direita</option></select></label><label>Cor dos textos<select className="mt-2 w-full" name="hero_text_color" value={hero.textColor} onChange={e=>update("textColor",e.target.value as "light"|"dark")}><option value="dark">Escura</option><option value="light">Clara</option></select></label></div>
    <p className="cms-muted text-sm">A imagem oficial está disponível para The View, Londrina. Os demais empreendimentos utilizam a capa. A caixa branca mantém os textos internos escuros, conforme a página pública.</p>
    <div className="cms-actions" aria-label="Dispositivo da prévia"><button type="button" className="cms-button" aria-pressed={mode==="desktop"} onClick={()=>setMode("desktop")}><Monitor size={18}/> Desktop</button><button type="button" className="cms-button" aria-pressed={mode==="mobile"} onClick={()=>setMode("mobile")}><Smartphone size={18}/> Mobile</button><span className="cms-muted text-sm">Prévia local · alterações ainda não salvas</span></div>
    <div className="cms-hero-stage"><div ref={container} className="cms-hero-preview" style={{height:height*scale}}>
      <iframe title={`Prévia do hero — ${mode}`} srcDoc="<!doctype html><html lang='pt-BR'><head></head><body style='margin:0'><div id='preview-root'></div></body></html>" onLoad={event=>{
        const doc=event.currentTarget.contentDocument;if(!doc)return;
        doc.documentElement.className=document.documentElement.className;
        document.querySelectorAll('style,link[rel="stylesheet"]').forEach(node=>doc.head.appendChild(node.cloneNode(true)));
        const style=doc.createElement("style");style.textContent="body{font-family:var(--font-dm-sans, sans-serif),sans-serif} a{pointer-events:none}";doc.head.appendChild(style);
        setMount(doc.getElementById("preview-root"));
      }} style={{width,height,transform:`scale(${scale})`,transformOrigin:"top left",border:0,pointerEvents:"none",display:"block",marginLeft:mode==="mobile"?`max(0px, calc((100% - ${width*scale}px) / 2))`:0}} tabIndex={-1}/>
      {mount&&createPortal(<LancamentoHero nome={nome} cidade={cidade} bairro={bairro} status={status} construtoraNome={construtoraNome} image={launchHeroImage({nome,cidade,image,hero})} alt={nome} settings={hero}/>,mount)}
    </div>
    <div className="grid gap-5 content-start">{ranges.map(({key,name,label,max})=><label key={key} hidden={key!=="overlay"&&!key.startsWith(mode)}>{label}<div className="cms-range mt-2"><input type="range" min={0} max={max} value={hero[key]} onChange={e=>update(key,Number(e.target.value))} aria-label={label}/><input type="number" name={name} min={0} max={max} value={hero[key]} onChange={e=>update(key,Math.max(0,Math.min(max,Number(e.target.value))))} aria-label={`${label} em porcentagem`}/></div></label>)}</div></div>
    <p className="cms-muted text-sm">Posição: 0% corresponde à esquerda ou ao topo; 100%, à direita ou à base. Sobreposição de 0% mantém a fotografia sem camada adicional.</p>
  </div>;
}
