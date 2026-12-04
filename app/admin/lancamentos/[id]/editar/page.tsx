import { notFound, redirect } from "next/navigation";
import { getCurrentAdminUser } from "@/lib/admin/auth";
import { getLancamentosData } from "@/lib/admin/launch-editor-data";
import { LancamentoBookEditor } from "@/components/admin/LancamentoBookImport";
export const dynamic="force-dynamic";
export default async function EditLaunch({params}:{params:Promise<{id:string}>}) {
  if(!await getCurrentAdminUser())redirect("/admin/login");
  const {id}=await params;if(!/^[0-9a-f-]{36}$/i.test(id))notFound();
  const {editar}=await getLancamentosData(id);if(!editar)notFound();
  return <div className="cms-editor"><h1 className="cms-title">{editar.nome}</h1><p className="cms-muted mb-6">Edite a landing page e revise as alterações antes de salvar.</p><LancamentoBookEditor lancamento={editar}/></div>;
}
