import Link from "next/link";
import { redirect } from "next/navigation";
import { Building2, Plus, Images, Layers, Users, ArrowUpRight } from "lucide-react";
import { getCurrentAdminUser } from "@/lib/admin/auth";
import { getPool } from "@/lib/db";
import { listBanners } from "@/lib/admin/banners";
import { getAdminLaunchBanners } from "@/lib/admin/launch-banners";
export const dynamic="force-dynamic";
export default async function Dashboard() {
  const user=await getCurrentAdminUser();if(!user)redirect("/admin/login");
  const results=await Promise.allSettled([
    getPool().query("select count(*) filter(where ativo) as published, count(*) filter(where not ativo) as drafts from lancamento_lps"),
    listBanners(true),getAdminLaunchBanners()
  ]);
  const [l,b,a]=results;
  const metrics=[
    ["LPs publicadas",l.status==="fulfilled"?l.value.rows[0].published:null],
    ["LPs em rascunho",l.status==="fulfilled"?l.value.rows[0].drafts:null],
    ["Banners manuais ativos",b.status==="fulfilled"?b.value.length:null],
    ["Banners automáticos",a.status==="fulfilled"?a.value.length:null],
  ];
  const links=[
    {href:"/admin/lancamentos",title:"Gerenciar lançamentos",text:"Edite, revise e publique suas landing pages.",icon:Building2},
    {href:"/admin/lancamentos/novo",title:"Criar landing page",text:"Comece com um book ou preencha manualmente.",icon:Plus},
    {href:"/admin/banners",title:"Gerenciar banners",text:"Organize os destaques da página inicial.",icon:Images},
    {href:"/admin/conteudo",title:"Conteúdo e Sanity Studio",text:"Acesse os conteúdos gerenciados externamente.",icon:Layers},
    ...(user.role==="admin"?[{href:"/admin/usuarios",title:"Gerenciar usuários",text:"Consulte os acessos, convites e papéis.",icon:Users}]:[])
  ];
  return <><div className="cms-page-head"><div><h1 className="cms-title">Visão geral</h1><p className="cms-muted">Sua central de gerenciamento de conteúdo.</p></div><Link href="/" target="_blank" className="cms-button">Abrir site <ArrowUpRight size={18}/></Link></div>
    <div className="cms-metrics">{metrics.map(([label,value])=><div className="cms-panel cms-metric" key={label}><p className="cms-muted">{label}</p><strong>{value??"—"}</strong>{value===null&&<p className="text-sm cms-muted">Consulta indisponível</p>}</div>)}</div>
    <h2 className="text-xl font-medium mb-4">Acesso rápido</h2><div className="cms-grid">{links.map(({href,title,text,icon:Icon})=><Link className="cms-panel cms-shortcut" href={href} key={href}><Icon size={28}/><div><h2>{title}</h2><p>{text}</p></div></Link>)}</div></>;
}
