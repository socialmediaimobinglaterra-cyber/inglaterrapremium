import { productionEffectsAllowed } from "@/lib/runtime-policy";
import { redirect } from "next/navigation";
import { getCurrentAdminUser } from "@/lib/admin/auth";
import { ensureLaunchLpSchema } from "@/lib/admin/lancamento-lps";
import { getLancamentosData } from "@/lib/admin/launch-editor-data";
import { LaunchList } from "@/components/admin/LaunchList";
export const dynamic = "force-dynamic";
export default async function Launches({searchParams}:{searchParams:Promise<{editar?:string;ok?:string}>}) {
  if (!await getCurrentAdminUser()) redirect("/admin/login");
  const params=await searchParams;
  if(params.editar) redirect(`/admin/lancamentos/${encodeURIComponent(params.editar)}/editar`);
  if(productionEffectsAllowed()) await ensureLaunchLpSchema();
  const {lancamentos}=await getLancamentosData();
  return <><div className="cms-page-head"><div><h1 className="cms-title">Lançamentos</h1><p className="cms-muted">Gerencie suas landing pages e a presença dos empreendimentos no site.</p></div></div>
    {params.ok && <p role="status" className="cms-feedback">{params.ok === "publicado" ? "LP publicada. Menu, card e banner acompanham a publicação." : params.ok === "excluido" ? "Lançamento retirado do ar." : "Lançamento salvo. Confira o status no card."}</p>}
    <LaunchList launches={lancamentos.map(l=>({id:l.id,nome:l.nome,slug:l.slug,ativo:l.ativo,bairro:l.bairroNome,cidade:l.cidade,status:l.status,image:l.capa?.url ?? null}))}/></>;
}
