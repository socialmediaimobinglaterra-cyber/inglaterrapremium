import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { getCurrentAdminUser } from "@/lib/admin/auth";
import { Users, Activity } from "lucide-react";
export default async function Settings(){
  const user=await getCurrentAdminUser();if(!user)redirect("/admin/login");if(user.role!=="admin")notFound();
  return <><h1 className="cms-title">Configurações</h1><p className="cms-muted mb-8">Acessos administrativos e informações de conexão.</p><div className="cms-grid"><Link href="/admin/usuarios" className="cms-panel cms-shortcut"><Users size={28}/><div><h2>Usuários e permissões</h2><p>Convites e papéis do painel.</p></div></Link><Link href="/admin/configuracoes/diagnostico" className="cms-panel cms-shortcut"><Activity size={28}/><div><h2>Diagnóstico de conexão</h2><p>Consulta somente leitura ao PostgreSQL.</p></div></Link></div></>;
}
