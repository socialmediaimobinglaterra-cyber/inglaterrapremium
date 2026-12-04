"use client";

import { useEffect, useRef, useState } from "react";
import type { PDFDocumentProxy } from "pdfjs-dist";
import { embeddedBookImages, bookPhotoCanvas } from "@/lib/pdf-book-photos";
import type { BookDraft } from "@/lib/lancamento-content";
import { suggestBookImages, type ImageReview } from "@/lib/book-image-review";
import { reviewPendingBookPages } from "@/lib/book-review-progress";
import { LancamentoForm, type LancamentoFormData } from "./LancamentoForm";

type Candidate = { page: number; sourcePage: number; imageIndex: number; text: string; thumbnail: string; selected: boolean; label: string; uploaded?: string };
type BookMedia = Pick<LancamentoFormData, "capa" | "galeria">;
export function LancamentoBookEditor({ lancamento, initialMode = "manual" }: { lancamento?: LancamentoFormData | null; initialMode?: "manual"|"pdf" }) {
  const [draft, setDraft] = useState<LancamentoFormData | null>(lancamento ?? null);
  const [version, setVersion] = useState(0);
  const [importBusy, setImportBusy] = useState(false);
  const [showImport,setShowImport]=useState(initialMode === "pdf");
  return <div aria-busy={importBusy}>
    <LancamentoForm lancamento={draft} initialDirty={version>0} importer={!lancamento?.id ? (openMedia)=><div className="space-y-4">
      <button type="button" className="cms-button" onClick={()=>setShowImport(v=>!v)}>{showImport ? "Recolher importação do book" : "Importar book em PDF"}</button>
      <div hidden={!showImport}><LancamentoBookImport onManualUpload={openMedia} onBusy={setImportBusy} onReady={value=>{setDraft(value);setVersion(v=>v+1);}} onMedia={media=>setDraft(current=>({...current,...media}))}/></div>
      {importBusy && <p role="status" className="cms-alert">Aguarde o processamento e aplique a seleção de imagens antes de salvar.</p>}
    </div> : undefined} importBusy={importBusy} importVersion={version}/>
  </div>;
}

function LancamentoBookImport({ onReady, onMedia, onBusy, onManualUpload }: { onManualUpload:()=>void; onReady: (draft: LancamentoFormData) => void; onMedia: (media: BookMedia) => void; onBusy: (busy: boolean) => void }) {
  const pdf = useRef<PDFDocumentProxy | null>(null);
  const reviewsCache=useRef(new Map<number,ImageReview>());
  const [reviewPending,setReviewPending]=useState(false);
  const [draft, setDraft] = useState<BookDraft | null>(null);
  const [candidates, setCandidates] = useState<Candidate[]>([]);
  const [cover, setCover] = useState<number | null>(null);
  const [busy,setBusy]=useState(false);
  const [message,setMessage]=useState("");
  const [error,setError]=useState("");
  const [mediaDirty,setMediaDirty]=useState(false);
  const feedback = useRef<HTMLDivElement>(null);
  useEffect(()=>{onBusy(busy || mediaDirty);},[busy,mediaDirty,onBusy]);
  useEffect(()=>()=>{ void pdf.current?.destroy(); },[]);

  async function renderPhoto(item:Candidate,width:number) {
    const page=await pdf.current!.getPage(item.sourcePage);
    const pdfjs=await import('pdfjs-dist');
    try {
      const photos=await embeddedBookImages(page,pdfjs.OPS);
      const photo=photos[item.imageIndex];
      if(!photo)throw new Error('Imagem não encontrada no PDF. Importe o book novamente.');
      return bookPhotoCanvas(photo,width);
    } finally {page.cleanup();}
  }
  async function readBook(file?: File) {
    if(!file)return;
    setError("");setBusy(true);setDraft(null);setCandidates([]);setCover(null);setMediaDirty(false);reviewsCache.current.clear();setReviewPending(false);
    try {
      if(file.size>100*1024*1024)throw new Error("Use um PDF de até 100 MB.");
      const bytes=new Uint8Array(await file.arrayBuffer());
      if(new TextDecoder().decode(bytes.slice(0,5))!=="%PDF-")throw new Error("Selecione um PDF válido.");
      const pdfjs=await import("pdfjs-dist");
      pdfjs.GlobalWorkerOptions.workerSrc=new URL("pdfjs-dist/build/pdf.worker.min.mjs",import.meta.url).toString();
      await pdf.current?.destroy();
      pdf.current=await pdfjs.getDocument({data:bytes,wasmUrl:"/pdfjs/wasm/"}).promise;
      if(pdf.current.numPages>120)throw new Error("Use um book de até 120 páginas.");
      let text=""; const pages:Candidate[]=[];
      for(let n=1;n<=pdf.current.numPages;n++) {
        setMessage(`Lendo página ${n} de ${pdf.current.numPages}…`);
        const page=await pdf.current.getPage(n);
        const content=await page.getTextContent();
        const pageText=content.items.map(item=>"str" in item ? item.str+(item.hasEOL?"\n":" "):"").join("");
        text+=`\nPÁGINA ${n}\n`+pageText;
        if(text.length>140000)throw new Error("Texto muito extenso. Utilize um book resumido.");
        const photos=await embeddedBookImages(page,pdfjs.OPS);
        for(const [imageIndex,photo] of photos.entries()) {
          const canvas=bookPhotoCanvas(photo,500);
          pages.push({page:pages.length+1,sourcePage:n,imageIndex,text:pageText.slice(0,3800),thumbnail:canvas.toDataURL('image/jpeg',.65),selected:false,label:''});
          canvas.width=0;canvas.height=0;
        }
        page.cleanup();
      }
      setCandidates(pages);
      setMessage("Organizando as informações do empreendimento…");
      const response=await fetch("/api/admin/lancamentos/book",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({text}),signal:AbortSignal.timeout(60000)});
      const result=await response.json();if(!response.ok)throw new Error(result.error || "Falha na extração.");
      const extracted=result.draft as BookDraft;
      setDraft(extracted);
      onReady({...extracted,bookNome:file.name,ativo:false,capa:null,galeria:[]});
      await analyzeImages(extracted,pages);

    }catch(e){setError(e instanceof Error?e.message:"Não foi possível ler este PDF.");setMessage("");}
    finally{setBusy(false);}
  }
  async function analyzeImages(source:BookDraft, pages:Candidate[], retry=false) {
    setBusy(true);setError("");
    const alreadyReviewed=new Set(reviewsCache.current.keys());
    try {
      const result=await reviewPendingBookPages(pages,reviewsCache.current,async batch=>{
        const response=await fetch("/api/admin/lancamentos/book-images",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({pages:batch.map(({sourcePage,text,thumbnail},index)=>({page:index+1,text:`Fotografia isolada da página ${sourcePage}. O texto abaixo pertence à página original e pode descrever outras imagens; na dúvida deixe o ambiente vazio.\n${text}`,thumbnail}))}),signal:AbortSignal.timeout(60000)});
        const review=await response.json().catch(()=>null);
        if(!response.ok)throw new Error(review?.error || `A análise das imagens foi interrompida (HTTP ${response.status}).`);
        if(!Array.isArray(review?.images))throw new Error("A análise retornou uma resposta incompleta.");
        return (review.images as ImageReview[]).filter(item=>Number.isInteger(item.page)&&item.page>=1&&item.page<=batch.length).map(item=>({...item,page:batch[item.page-1].page}));
      },(completed,total)=>setMessage(`Analisando imagens: ${completed} de ${total} imagens concluídas…`),retry?4:8);
      const suggestion=suggestBookImages(pages,Array.from(reviewsCache.current.values()));
      let selectedCount=retry?pages.filter(item=>alreadyReviewed.has(item.page)&&item.selected).length:0;
      const next=suggestion.candidates.map(item=>{
        const original=pages.find(page=>page.page===item.page)!;
        if(retry&&alreadyReviewed.has(item.page))return {...item,selected:original.selected,label:original.label};
        return {...item,selected:item.selected&&selectedCount++<20};
      });
      const nextCover=retry&&next.some(item=>item.page===cover&&item.selected)?cover:(next.find(item=>item.selected&&item.facade)??next.find(item=>item.selected))?.page??null;
      setCandidates(next);setCover(nextCover);setReviewPending(!result.complete);setMediaDirty(true);
      if(!result.complete){
        setError(result.error);
        setMessage(`${reviewsCache.current.size} de ${pages.length} imagens analisadas. As sugestões concluídas foram preservadas. Retome a análise ou selecione as fotos manualmente e aplique a seleção.`);
        return;
      }
      await prepare(source,next,nextCover);
    }catch(error){setReviewPending(true);setError(error instanceof Error?error.message:"A análise foi interrompida. Tente continuar ou selecione as imagens manualmente.");}
    finally{setBusy(false);}
  }
  async function prepare(source=draft, images=candidates, coverPage=cover) {
    if(!source){setError("As informações do PDF ainda não estão disponíveis. Aguarde a análise ou preencha o cadastro manualmente.");return;}
    const selected=images.filter(c=>c.selected);
    if(selected.length>20){setError("Selecione até 20 imagens.");return;}
    if(selected.length && !selected.some(c=>c.page===coverPage)){setError("Escolha a capa entre as imagens selecionadas.");return;}
    setBusy(true);setError("");
    try {
      const gallery=[];
      for(const [index,item] of selected.entries()) {
        setMessage(`Preparando imagem ${index+1} de ${selected.length}…`);
        let url=item.uploaded;
        if(!url){
          const canvas=await renderPhoto(item,1800);
          const blob=await new Promise<Blob>((resolve,reject)=>canvas.toBlob(b=>b?resolve(b):reject(new Error("Falha ao converter imagem.")),"image/jpeg",.85));
          canvas.width=0;canvas.height=0;
          const response=await fetch("/api/admin/lancamentos/image",{method:"POST",headers:{"Content-Type":"image/jpeg"},body:blob,signal:AbortSignal.timeout(45000)});
          const result=await response.json();if(!response.ok)throw new Error(result.error || "Não foi possível enviar a imagem.");
          url=result.url as string;
          setCandidates(current=>current.map(c=>c.page===item.page?{...c,uploaded:url}:c));
        }
        gallery.push({url,alt:`${item.label.trim() || `Imagem do empreendimento (página ${item.sourcePage})`} — ${[source.nome,source.bairroNome,source.cidade].filter(Boolean).join(", ")}. Imagem ilustrativa.`,position:"center center",page:item.page});
      }
      onMedia({capa:gallery.find(i=>i.page===coverPage) ?? null,galeria:gallery});
      setMediaDirty(false);
      setMessage(selected.length
        ? `${selected.length} imagens aplicadas à capa e à galeria. O formulário abaixo está liberado para revisão e salvamento.`
        : "Nenhuma imagem selecionada. O formulário abaixo está liberado; selecione fotos marcando ‘Usar imagem’ ou adicione uma capa manualmente antes de publicar.");
    }catch(e){setError(e instanceof Error?e.message:"Falha ao preparar rascunho.");}finally{setBusy(false);}
  }
  return <section className="mb-8 space-y-4 border border-navy/15 bg-offwhite p-4">
    <h3 className="text-lg font-light">Criar LP a partir do book</h3>
    <p className="text-sm">Selecione o PDF para preencher os dados, extrair fotografias individuais de páginas com ou sem margens e textos e identificar os ambientes descritos. Texto e miniaturas são enviados para análise; as fotos selecionadas são preparadas automaticamente. Revise, edite e aprove antes de publicar.</p>
    <label className="block text-sm">Book do empreendimento (PDF, até 100 MB)
      <input type="file" accept="application/pdf,.pdf" disabled={busy} className="mt-2 block w-full text-sm" onChange={e=>void readBook(e.target.files?.[0])}/>
    </label>
    <p role="status" className="text-sm">{message}</p>{error&&<p role="alert" className="text-sm text-terra">{error}</p>}
    {draft&&<>
      {reviewPending&&<button type="button" className="cms-button" disabled={busy} onClick={()=>void analyzeImages(draft,candidates,true)}>{busy?"Analisando imagens…":"Retomar análise das imagens pendentes"}</button>}
      <p className="font-medium">{draft.nome || "Nome pendente"} · {draft.metragens || "Metragens pendentes"}</p>
      {draft.pendencias.length>0&&<ul className="list-disc space-y-1 pl-5 text-sm">{draft.pendencias.map((p,i)=><li key={i}>{p}</li>)}</ul>}
      <div className="grid grid-cols-2 gap-3">{candidates.map(item=><div key={item.page} className="border border-navy/15 p-2">
        <img src={item.thumbnail} alt={`Imagem ${item.imageIndex+1} da página ${item.sourcePage}`} className="aspect-[2/1] w-full object-contain"/>
        <label className="mt-2 block text-sm"><input type="checkbox" checked={item.selected} disabled={busy} onChange={e=>{ const next=candidates.map(c=>c.page===item.page?{...c,selected:e.target.checked}:c); setCandidates(next); if(!next.some(c=>c.selected&&c.page===cover))setCover(next.find(c=>c.selected)?.page ?? null);setMediaDirty(true); }}/> Usar imagem {item.imageIndex+1} · página {item.sourcePage}</label>
        {item.selected&&<><label className="block text-sm"><input type="radio" name="book-cover" checked={cover===item.page} disabled={busy} onChange={()=>{setCover(item.page);setMediaDirty(true);}}/> Capa</label><label className="block text-sm">Ambiente<input className="mt-1 w-full border border-navy/20 bg-offwhite p-2" value={item.label} disabled={busy} placeholder="Sem legenda no PDF — descrição opcional" onChange={e=>{setCandidates(current=>current.map(c=>c.page===item.page?{...c,label:e.target.value}:c));setMediaDirty(true);}}/></label></>}
      </div>)}</div>
      {!candidates.length&&<div className="cms-panel space-y-3"><p className="text-sm">Nenhuma fotografia com resolução suficiente foi identificada neste PDF. Você pode enviar a capa e as fotos do empreendimento diretamente do computador.</p><button type="button" className="cms-button cms-button-primary" disabled={busy} onClick={onManualUpload}>Enviar imagens do computador</button><p className="text-sm cms-muted">Abre a aba Galeria e mídia. Seus textos preenchidos serão mantidos.</p></div>}
      <p className="text-sm">Até 20 fotos são sugeridas. Páginas sem legenda ficam com o ambiente em branco; você pode completar a descrição. Confira a capa e desmarque imagens que não queira usar.</p>
      {mediaDirty&&<p role="status" className="text-sm text-terra">Aplique as alterações de imagens para liberar o formulário. Seus textos editados serão preservados.</p>}
      <div ref={feedback} className="space-y-3 border-t border-navy/15 pt-4">
        <p className="text-sm font-medium">{candidates.filter(item=>item.selected).length} de até 20 imagens selecionadas</p>
        <button type="button" disabled={busy} aria-busy={busy} onClick={()=>{
          feedback.current?.scrollIntoView({block:"nearest",behavior:"instant"});
          void prepare();
        }} className="bg-terra px-5 py-3 text-sm text-white disabled:opacity-50">{busy ? "Preparando imagens…" : "Aplicar seleção de imagens"}</button>
        {message && <p role="status" className="border border-navy/15 bg-white p-3 text-sm">{message}</p>}
        {error && <p role="alert" className="border border-terra/30 bg-terra/5 p-3 text-sm text-terra">{error}</p>}
      </div>
    </>}
  </section>;
}
