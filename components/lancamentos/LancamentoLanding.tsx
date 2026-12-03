import Link from "next/link";
import { DevelopmentContact } from "@/components/contact/DevelopmentContact";
import { LandingGallery } from "./LandingGallery";
import type { LancamentoDetail } from "@/lib/queries/lancamentos";

const eyebrow="mb-4 text-xs font-semibold uppercase tracking-[.18em] text-terra";
const title="text-3xl font-light leading-[1.15] tracking-tight md:text-[44px]";
const section="border-t border-navy/15 py-12 md:py-20";
const cta="inline-flex justify-center bg-terra px-6 py-4 text-xs uppercase tracking-widest text-white";
export function LancamentoLanding({ lancamento: l, preview=false }: { lancamento: LancamentoDetail; preview?: boolean }) {
  const commonImage = l.galeria.find(image => /rooftop|academia|gourmet|coworking/i.test(image.alt));
  const facts=[
    l.metragens?{value:l.metragens,label:"Metragens informadas"}:null,
    l.tipologias.length?{value:`${l.tipologias.length} opções`,label:"Tipologias"}:null,
    l.construtoraNome?{value:l.construtoraNome,label:"Incorporadora / construtora"}:null,
    l.faixa?{value:l.faixa,label:"Valores"}:null,
  ].filter((item):item is {value:string;label:string}=>Boolean(item));
  return <main className="bg-offwhite pb-20 text-navy md:pb-0">
    {preview&&<div className="bg-navy p-4 text-center text-sm text-white">Prévia privada · Dados ainda sujeitos à revisão · <Link href={`/admin/lancamentos?editar=${l.id}`} className="underline">Voltar ao cadastro</Link></div>}
    <div className="site-container pt-24 md:pt-28">
      <p className="mb-7 text-sm text-navy/70"><Link href="/">Início</Link> / Lançamentos / {l.nome}</p>
      {l.status&&<span className="mb-5 inline-block bg-navy px-3 py-2 text-xs uppercase tracking-widest text-white">{l.status}</span>}
      <div className="mb-7 grid gap-6 md:grid-cols-[1.7fr_1fr] md:items-end md:gap-12">
        <div><h1 className="text-[44px] font-light leading-[1.15] tracking-tight md:text-[68px]">{l.nome}<span className="sr-only"> — lançamento em {l.bairro}, {l.cidade}</span></h1><p className="mt-4 text-xl font-light">{l.subtitulo || `Lançamento em ${l.bairro}, ${l.cidade}.`}</p></div>
        <div><p className="mb-5 text-base text-navy/75">{[l.construtoraNome&&`Um projeto de ${l.construtoraNome}.`, l.entrega].filter(Boolean).join(" ") || `Conheça ${l.nome} e converse com nossa equipe.`}</p><a href="#contato" className={cta}>Receber informações</a></div>
      </div>
      {l.image&&<><img src={l.image} alt={l.capa?.alt || `Fachada de ${l.nome}, ${l.bairro}, ${l.cidade}`} fetchPriority="high" className="aspect-[2/1] w-full object-contain"/><p className="mt-2 text-xs text-navy/70">Perspectiva do empreendimento · Imagem ilustrativa.</p></>}
      {facts.length>0&&<section aria-label="Resumo do empreendimento" className="mt-7 grid grid-cols-2 divide-x divide-navy/15 border border-navy/15 md:flex">{facts.map(f=><div key={f.label} className="flex-1 p-5 text-center"><strong className="block text-2xl font-light">{f.value}</strong><span className="mt-1 block text-xs uppercase tracking-wide text-navy/70">{f.label}</span></div>)}</section>}
      <section className="grid gap-10 py-12 md:grid-cols-[1.6fr_1fr] md:gap-20 md:py-20">
        <div><p className={eyebrow}>Sobre o empreendimento</p><h2 className={title}>Conheça o {l.nome}.</h2>{[l.descricao,l.descricao2].filter(Boolean).map((p,i)=><p key={i} className="mt-6 whitespace-pre-line text-base leading-relaxed text-navy/75">{p}</p>)}</div>
        {l.diferenciais.length>0&&<div><h2 className={eyebrow}>Características gerais</h2><ul>{l.diferenciais.map((d,i)=><li className="border-b border-navy/15 py-4 text-base" key={i}><span className="mr-3 text-terra">▪</span>{d}</li>)}</ul></div>}
      </section>
      {l.tipologias.length>0&&<section className={section} id="unidades"><p className={eyebrow}>Tipologias e metragens</p><h2 className={title}>Qual espaço combina<br/>com o seu momento?</h2><p className="mt-5 max-w-2xl text-base text-navy/75">Conheça as opções do projeto e consulte a disponibilidade com nossa equipe.</p>
        <div className="mt-8 grid grid-cols-2 gap-4 lg:grid-cols-4">{l.tipologias.map((t,i)=><article key={i} className="border border-navy/15 p-5 md:p-6"><h3 className="text-xs uppercase tracking-widest">{t.nome}</h3><p className="my-6 text-3xl font-light md:text-4xl">{t.metragem}</p>{t.quantidade&&<p className="text-sm text-navy/70">{t.quantidade} unidades no projeto</p>}<a href="#contato" className="mt-6 block border-t border-navy/15 pt-4 text-sm text-terra">Consultar disponibilidade</a></article>)}</div>
        <p className="mt-4 text-sm text-navy/70">Quantidades totais do projeto; não representam estoque disponível. {l.observacaoAreas}</p></section>}
      {l.areasComuns.length>0&&<section className={section}><p className={eyebrow}>Áreas comuns</p><h2 className={title}>Espaços para viver além<br/>do seu apartamento.</h2><div className={`mt-8 grid items-center gap-10 ${commonImage ? "md:grid-cols-[1.55fr_1fr]" : ""}`}>
        {commonImage&&<img src={commonImage.url} alt={commonImage.alt} loading="lazy" className="aspect-[2/1] w-full object-contain"/>}
        <div className="flex flex-wrap gap-3">{l.areasComuns.map((a,i)=><span key={i} className="border border-navy/15 px-4 py-2 text-base">{a}</span>)}</div></div></section>}
      {l.galeria.length>0&&<section className={section} id="galeria"><p className={eyebrow}>Galeria do empreendimento</p><h2 className={`${title} mb-8`}>Conheça os ambientes.</h2><LandingGallery images={l.galeria}/><p className="mt-5 text-sm text-navy/70">Imagens meramente ilustrativas do empreendimento.</p></section>}
      <section className={`${section} grid gap-10 md:grid-cols-2 md:gap-16`}><div><p className={eyebrow}>Localização</p><h2 className={title}>{l.bairro}.<br/>{l.cidade}, {l.estado}.</h2>{l.localizacaoTexto&&<p className="mt-6 text-base leading-relaxed text-navy/75">{l.localizacaoTexto}</p>}{l.endereco&&<p className="mt-4 text-base">{l.endereco}</p>}<a href="#contato" className={`${cta} mt-6`}>Conhecer o {l.nome}</a></div>
        <div className="border border-navy/15 bg-sand/10 p-8"><p className={eyebrow}>{l.nome}</p><h3 className="text-3xl font-light">{l.bairro}<br/>{l.cidade}, {l.estado}</h3>{l.latitude!==null&&l.longitude!==null&&<a href={`https://www.google.com/maps?q=${l.latitude},${l.longitude}`} target="_blank" rel="noreferrer" className="mt-6 inline-block text-terra underline">Ver localização no mapa</a>}<p className="mt-6 text-base text-navy/75">Converse com a Inglaterra Premium para conhecer a localização e as opções do empreendimento.</p></div></section>
      <section className={`${section} grid gap-10 md:grid-cols-[1.25fr_1fr] md:gap-20`}>
        <div><p className={eyebrow}>Perguntas frequentes</p><h2 className={title}>Saiba mais sobre<br/>o {l.nome}.</h2><div className="mt-7">{l.perguntas.map((p,i)=><details key={i} className="border-b border-navy/15"><summary className="cursor-pointer py-5 text-base">{p.pergunta}</summary><p className="pb-5 text-base leading-relaxed text-navy/75">{p.resposta}</p></details>)}<details className="border-b border-navy/15"><summary className="cursor-pointer py-5 text-base">Como consultar valores e unidades disponíveis?</summary><p className="pb-5 text-base leading-relaxed text-navy/75">Solicite atendimento à Inglaterra Premium para consultar as condições comerciais e a disponibilidade atual do {l.nome}.</p></details></div></div>
        <aside id="contato" className="scroll-mt-24 self-start bg-navy p-7 text-white md:p-10"><p className="mb-4 text-xs uppercase tracking-widest text-terra-light">Atendimento Inglaterra Premium</p><h2 className="text-3xl font-light leading-tight">Seu próximo passo<br/>começa aqui.</h2><p className="my-6 text-base text-white/80">Receba mais informações sobre o {l.nome} e converse sobre as opções do empreendimento.</p>
          {preview?<p className="border border-white/20 p-4 text-sm">Formulário disponível após publicação. Esta prévia não envia contatos.</p>:<DevelopmentContact nome={l.nome}/>}
        </aside>
      </section>
    </div>
    <div className="fixed inset-x-0 bottom-0 z-40 border-t border-navy/15 bg-offwhite p-3 md:hidden"><a href="#contato" className={`${cta} w-full`}>Tenho interesse no {l.nome}</a></div>
  </main>;
}
