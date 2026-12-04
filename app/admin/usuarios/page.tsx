import { notFound, redirect } from "next/navigation";
import { getCurrentAdminUser, listAdminUsers } from "@/lib/admin/auth";
import { UserManager } from "@/components/admin/UserManager";
export const dynamic="force-dynamic";
export default async function Users({searchParams}:{searchParams:Promise<{ok?:string;erro?:string}>}){
 const user=await getCurrentAdminUser();if(!user)redirect("/admin/login");if(user.role!=="admin")notFound();
 const [users,params]=await Promise.all([listAdminUsers(),searchParams]);
 return <><h1 className="cms-title">Usuários e permissões</h1><p className="cms-muted mb-8">Gerencie os acessos ao painel administrativo.</p>{params.ok&&<p role="status" className="cms-feedback">Acesso atualizado. O usuário pode entrar com código por e-mail.</p>}{params.erro&&<p role="alert" className="cms-alert mb-6">Confira o e-mail e o papel selecionado.</p>}<UserManager users={users.map(u=>({...u,createdAt:new Date(u.createdAt).toLocaleDateString("pt-BR")}))}/></>;
}
