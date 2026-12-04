"use client";
import { useRef, useState } from "react";
import Link from "next/link";
import { Plus, FileUp, Pencil, Search, MoreHorizontal, LayoutGrid, List, ChevronLeft, ChevronRight, ShieldCheck, EyeOff } from "lucide-react";
import { PublishLaunchButton } from "./PublishLaunchButton";
import { DropdownMenu } from "./DropdownMenu";
import { ConfirmAction } from "./ConfirmAction";
import { deleteLancamentoAction } from "@/app/admin/lancamentos/actions";
type Launch = { id:string; nome:string; slug:string; ativo:boolean; bairro:string|null; cidade:string; status:string|null; image:string|null };
export function LaunchList({launches}:{launches:Launch[]}) {
  const [search,setSearch]=useState(""); const [status,setStatus]=useState("all");const dialog=useRef<HTMLDialogElement>(null);
  const [view,setView]=useState<"cards"|"rows">("cards");
  const [page,setPage]=useState(1);
  const results=useRef<HTMLDivElement>(null);
  const pageSize=12;
  const normalize=(v:string)=>v.normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase();
  const visible=launches.filter(l=>normalize(l.nome).includes(normalize(search))&&(status==="all"||l.ativo===(status==="published")));
  const totalPages=Math.max(1,Math.ceil(visible.length/pageSize));
  const currentPage=Math.min(page,totalPages);
  const start=(currentPage-1)*pageSize;
  const pageItems=visible.slice(start,start+pageSize);
  const pageNumbers=Array.from({length:totalPages},(_,i)=>i+1).filter(n=>n===1||n===totalPages||Math.abs(n-currentPage)<=1);
  function goToPage(next:number){setPage(next);results.current?.scrollIntoView({block:"start"});}
  return <><div className="cms-toolbar"><label className="sr-only" htmlFor="launch-search">Buscar empreendimento</label><input id="launch-search" type="search" value={search} onChange={e=>{setSearch(e.target.value);setPage(1);}} placeholder="Buscar empreendimento…"/><select aria-label="Filtrar por publicação" value={status} onChange={e=>{setStatus(e.target.value);setPage(1);}}><option value="all">Todos os status</option><option value="published">Publicados</option><option value="draft">Rascunhos</option></select><button className="cms-button cms-button-primary" onClick={()=>dialog.current?.showModal()}><Plus size={18}/> Novo lançamento</button></div>
    <div className="cms-list-options"><p role="status" className="cms-muted text-sm">{visible.length ? `${start+1}–${Math.min(start+pageSize,visible.length)} de ${visible.length} lançamentos` : "0 lançamentos"} · Até 12 por página</p><div className="cms-actions" role="group" aria-label="Visualização dos lançamentos"><button type="button" className="cms-button" aria-pressed={view==="cards"} onClick={()=>setView("cards")}><LayoutGrid size={18}/> Cards</button><button type="button" className="cms-button" aria-pressed={view==="rows"} onClick={()=>setView("rows")}><List size={18}/> Linhas</button></div></div>
    <div ref={results} aria-label="Lançamentos encontrados" className={`cms-launch-results ${view==="cards"?"cms-launch-grid":"cms-launch-rows"}`}>{pageItems.map(l=><article className="cms-panel cms-launch-card" key={l.id}>{l.image?<img src={l.image} alt={`Capa de ${l.nome}`} className="cms-launch-image" loading="lazy"/>:<div className="cms-launch-image flex items-center justify-center cms-muted">Capa pendente</div>}<div className="cms-launch-body"><div className="cms-launch-info"><span className={`cms-badge ${l.ativo?"cms-badge-live":""}`}>{l.ativo?"Publicado":"Rascunho"}</span><h2>{l.nome}</h2><p className="cms-muted">{[l.bairro,l.cidade].filter(Boolean).join(" · ")}</p>{l.status&&<p className="cms-muted text-sm mt-1">{l.status}</p>}</div><div className="cms-actions"><Link className="cms-button cms-button-primary" href={`/admin/lancamentos/${l.id}/editar`}><Pencil size={16}/> Editar LP</Link><Link className="cms-button" href={l.ativo?`/lancamentos/${l.slug}`:`/admin/lancamentos/${l.id}/preview`} target="_blank">{l.ativo?"Ver página":"Prévia"}</Link>{!l.ativo&&<PublishLaunchButton id={l.id}/>}<ConfirmAction action={deleteLancamentoAction} id={l.id} label="Retirar do ar" description="Esta ação mantém o cadastro como rascunho e retira a LP, sua navegação e seu banner automático do site." renderTrigger={open=><DropdownMenu label={`Mais ações de ${l.nome}`} trigger={<MoreHorizontal size={18}/>} items={[{label:"Prévia protegida",icon:ShieldCheck,href:`/admin/lancamentos/${l.id}/preview`,target:"_blank"},{label:"Retirar do ar",icon:EyeOff,danger:true,separator:true,onSelect:open}]}/>}/></div></div></article>)}</div>
    {!visible.length&&<div className="cms-panel cms-empty"><Search className="mx-auto mb-4"/><p>{launches.length?"Nenhum lançamento corresponde aos filtros.":"Nenhum lançamento cadastrado. Comece importando um book ou preenchendo os dados."}</p></div>}
    {visible.length>0&&<nav className="cms-pagination" aria-label="Paginação de lançamentos"><button type="button" className="cms-button" disabled={currentPage===1} onClick={()=>goToPage(currentPage-1)}><ChevronLeft size={16}/> Anterior</button><div className="cms-page-numbers">{pageNumbers.map((number,index)=><span className="contents" key={number}>{index>0&&number-pageNumbers[index-1]>1&&<span aria-hidden="true" className="cms-muted px-1">…</span>}<button type="button" className="cms-button" aria-label={`Página ${number}`} aria-current={number===currentPage?"page":undefined} onClick={()=>goToPage(number)}>{number}</button></span>)}</div><button type="button" className="cms-button" disabled={currentPage===totalPages} onClick={()=>goToPage(currentPage+1)}>Próxima <ChevronRight size={16}/></button></nav>}
    <dialog ref={dialog} className="cms-dialog" aria-label="Novo lançamento"><h2>Como deseja começar?</h2><p className="cms-muted">Os dados poderão ser revisados antes da publicação.</p><div className="grid gap-4 mt-6"><Link className="cms-button cms-button-primary" href="/admin/lancamentos/novo?modo=pdf"><FileUp size={20}/> Importar book em PDF</Link><Link className="cms-button" href="/admin/lancamentos/novo?modo=manual"><Pencil size={20}/> Preencher manualmente</Link></div><button className="cms-button mt-6" onClick={()=>dialog.current?.close()}>Cancelar</button></dialog>
  </>;
}
