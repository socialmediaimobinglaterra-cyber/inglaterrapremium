import { redirect } from "next/navigation";
import { getCurrentAdminUser } from "@/lib/admin/auth";
import { LancamentoBookEditor } from "@/components/admin/LancamentoBookImport";
export default async function NewLaunch({ searchParams }: { searchParams: Promise<{modo?:string}> }) {
  if(!await getCurrentAdminUser())redirect("/admin/login");
  const {modo}=await searchParams;
  return <div className="cms-editor"><h1 className="cms-title">Novo lançamento</h1><p className="cms-muted mb-6">Prepare o conteúdo, confira a composição e publique quando estiver pronto.</p><LancamentoBookEditor initialMode={modo === "pdf" ? "pdf" : "manual"}/></div>;
}
