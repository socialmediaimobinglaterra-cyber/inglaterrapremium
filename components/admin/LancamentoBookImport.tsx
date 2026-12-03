"use client";

import { useEffect, useRef, useState } from "react";
import type { PDFDocumentProxy } from "pdfjs-dist";
import { hasFullPageImage } from "@/lib/pdf-page-images";
import type { BookDraft } from "@/lib/lancamento-content";
import { LancamentoForm, type LancamentoFormData } from "./LancamentoForm";

type Candidate = { page: number; thumbnail: string; selected: boolean; label: string; uploaded?: string };
export function LancamentoBookEditor({ lancamento }: { lancamento?: LancamentoFormData | null }) {
  const [draft, setDraft] = useState<LancamentoFormData | null>(lancamento ?? null);
  const [version, setVersion] = useState(0);
  return <>
    {!lancamento?.id && <LancamentoBookImport onReady={value => { setDraft(value); setVersion(v=>v+1); }} />}
    <LancamentoForm key={`${lancamento?.id ?? "new"}-${version}`} lancamento={draft} />
  </>;
}

function LancamentoBookImport({ onReady }: { onReady: (draft: LancamentoFormData) => void }) {
  const pdf = useRef<PDFDocumentProxy | null>(null);
  const [draft, setDraft] = useState<BookDraft | null>(null);
  const [candidates, setCandidates] = useState<Candidate[]>([]);
  const [cover, setCover] = useState<number | null>(null);
  const [bookName,setBookName]=useState("");
  const [busy,setBusy]=useState(false);
  const [message,setMessage]=useState("");
  const [error,setError]=useState("");
  useEffect(()=>()=>{ void pdf.current?.destroy(); },[]);

  async function render(pageNumber: number, width: number) {
    const page = await pdf.current!.getPage(pageNumber);
    const base = page.getViewport({scale:1});
    const viewport = page.getViewport({scale:Math.min(width/base.width,1600/base.height)});
    const canvas=document.createElement("canvas"); canvas.width=Math.ceil(viewport.width);canvas.height=Math.ceil(viewport.height);
    await page.render({canvas,canvasContext:canvas.getContext("2d")!,viewport}).promise;
    return canvas;
  }
  async function readBook(file?: File) {
    if(!file)return;
    setError("");setBusy(true);setDraft(null);setCandidates([]);setCover(null);setBookName(file.name);
    try {
      if(file.size>100*1024*1024)throw new Error("Use um PDF de até 100 MB.");
      const bytes=new Uint8Array(await file.arrayBuffer());
      if(new TextDecoder().decode(bytes.slice(0,5))!=="%PDF-")throw new Error("Selecione um PDF válido.");
      const pdfjs=await import("pdfjs-dist");
      pdfjs.GlobalWorkerOptions.workerSrc=new URL("pdfjs-dist/build/pdf.worker.min.mjs",import.meta.url).toString();
      await pdf.current?.destroy();
      pdf.current=await pdfjs.getDocument({data:bytes}).promise;
      if(pdf.current.numPages>120)throw new Error("Use um book de até 120 páginas.");
      let text=""; const pages:Candidate[]=[];
      for(let n=1;n<=pdf.current.numPages;n++) {
        setMessage(`Lendo página ${n} de ${pdf.current.numPages}…`);
        const page=await pdf.current.getPage(n);
        const content=await page.getTextContent();
        text+=`\nPÁGINA ${n}\n`+content.items.map(item=>"str" in item ? item.str+(item.hasEOL?"\n":" "):"").join("");
        if(text.length>140000)throw new Error("Texto muito extenso. Utilize um book resumido.");
        const ops=await page.getOperatorList();
        if(hasFullPageImage(ops,pdfjs.OPS,page.view)) {
          const canvas=await render(n,500);
          pages.push({page:n,thumbnail:canvas.toDataURL("image/jpeg",.65),selected:false,label:""});
          canvas.width=0;canvas.height=0;
        }
        page.cleanup();
      }
      setCandidates(pages);
      setMessage("Organizando as informações do empreendimento…");
      const response=await fetch("/api/admin/lancamentos/book",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({text}),signal:AbortSignal.timeout(60000)});
      const result=await response.json();if(!response.ok)throw new Error(result.error || "Falha na extração.");
      setDraft(result.draft);setMessage("Confira os dados e selecione somente fotos ou perspectivas de página inteira. Plantas, mapas e montagens devem ficar de fora.");
    }catch(e){setError(e instanceof Error?e.message:"Não foi possível ler este PDF.");setMessage("");}
    finally{setBusy(false);}
  }
  async function prepare() {
    if(!draft)return;
    const selected=candidates.filter(c=>c.selected);
    if(selected.length>20){setError("Selecione até 20 imagens.");return;}
    if(selected.length && !selected.some(c=>c.page===cover)){setError("Escolha a capa entre as imagens selecionadas.");return;}
    if(selected.some(c=>!c.label.trim())){setError("Identifique o ambiente de cada imagem selecionada.");return;}
    setBusy(true);setError("");
    try {
      const gallery=[];
      for(const [index,item] of selected.entries()) {
        setMessage(`Preparando imagem ${index+1} de ${selected.length}…`);
        let url=item.uploaded;
        if(!url){
          const canvas=await render(item.page,1800);
          const blob=await new Promise<Blob>((resolve,reject)=>canvas.toBlob(b=>b?resolve(b):reject(new Error("Falha ao converter imagem.")),"image/jpeg",.85));
          canvas.width=0;canvas.height=0;
          const response=await fetch("/api/admin/lancamentos/image",{method:"POST",headers:{"Content-Type":"image/jpeg"},body:blob,signal:AbortSignal.timeout(45000)});
          const result=await response.json();if(!response.ok)throw new Error(result.error || "Não foi possível enviar a imagem.");
          url=result.url as string;
          setCandidates(current=>current.map(c=>c.page===item.page?{...c,uploaded:url}:c));
        }
        gallery.push({url,alt:`${item.label.trim()} — ${draft.nome}, ${draft.bairroNome}, ${draft.cidade}. Imagem ilustrativa.`,position:"center center",page:item.page});
      }
      onReady({...draft,bookNome:bookName,ativo:false,capa:gallery.find(i=>i.page===cover) ?? null,galeria:gallery});
      setMessage("Rascunho preenchido abaixo. Revise os campos e salve. A publicação depende da confirmação de revisão.");
    }catch(e){setError(e instanceof Error?e.message:"Falha ao preparar rascunho.");}finally{setBusy(false);}
  }
  return <section className="mb-8 space-y-4 border border-navy/15 bg-offwhite p-4">
    <h3 className="text-lg font-light">Criar LP a partir do book</h3>
    <p className="text-sm">Selecione o PDF. O texto é enviado à extração automática; você escolhe as imagens e revisa o rascunho antes de publicar. O PDF original permanece no seu computador.</p>
    <label className="block text-sm">Book do empreendimento (PDF, até 100 MB)
      <input type="file" accept="application/pdf,.pdf" disabled={busy} className="mt-2 block w-full text-sm" onChange={e=>void readBook(e.target.files?.[0])}/>
    </label>
    <p role="status" className="text-sm">{message}</p>{error&&<p role="alert" className="text-sm text-terra">{error}</p>}
    {draft&&<>
      <p className="font-medium">{draft.nome || "Nome pendente"} · {draft.metragens || "Metragens pendentes"}</p>
      {draft.pendencias.length>0&&<ul className="list-disc space-y-1 pl-5 text-sm">{draft.pendencias.map((p,i)=><li key={i}>{p}</li>)}</ul>}
      <div className="grid grid-cols-2 gap-3">{candidates.map(item=><div key={item.page} className="border border-navy/15 p-2">
        <img src={item.thumbnail} alt={`Página ${item.page} do book`} className="aspect-[2/1] w-full object-contain"/>
        <label className="mt-2 block text-sm"><input type="checkbox" checked={item.selected} disabled={busy} onChange={e=>setCandidates(current=>current.map(c=>c.page===item.page?{...c,selected:e.target.checked}:c))}/> Usar página {item.page}</label>
        {item.selected&&<><label className="block text-sm"><input type="radio" name="book-cover" checked={cover===item.page} disabled={busy} onChange={()=>setCover(item.page)}/> Capa</label><label className="block text-sm">Ambiente<input className="mt-1 w-full border border-navy/20 bg-offwhite p-2" value={item.label} disabled={busy} placeholder="Ex.: Fachada" onChange={e=>setCandidates(current=>current.map(c=>c.page===item.page?{...c,label:e.target.value}:c))}/></label></>}
      </div>)}</div>
      {!candidates.length&&<p className="text-sm">Nenhuma imagem de página inteira identificada. Você pode preencher o rascunho e adicionar fotos manualmente.</p>}
      <button type="button" disabled={busy} onClick={()=>void prepare()} className="bg-terra px-5 py-3 text-sm text-white disabled:opacity-50">Preencher rascunho para revisão</button>
    </>}
  </section>;
}
