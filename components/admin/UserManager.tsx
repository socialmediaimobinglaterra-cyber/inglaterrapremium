"use client";
import { useState } from "react";
import { useFormStatus } from "react-dom";
import { UserPlus, Pencil } from "lucide-react";
import { inviteUserAction } from "@/app/admin/usuarios/actions";
type User={id:string;email:string;role:string;invitedByEmail:string|null;createdAt:string};
function Save({editing}:{editing:boolean}){const {pending}=useFormStatus();return <button className="cms-button cms-button-primary" disabled={pending}>{pending?"Salvando…":editing?"Salvar papel":"Convidar usuário"}</button>;}
export function UserManager({users}:{users:User[]}){
  const [editing,setEditing]=useState<User|null>(null);const [open,setOpen]=useState(false);const [search,setSearch]=useState("");
  return <><div className="cms-toolbar"><input type="search" aria-label="Buscar usuário por e-mail" placeholder="Buscar por e-mail…" value={search} onChange={e=>setSearch(e.target.value)}/><button className="cms-button cms-button-primary" onClick={()=>{setEditing(null);setOpen(true);}}><UserPlus size={18}/> Convidar usuário</button></div>
    {open&&<section className="cms-panel mb-6"><h2 className="text-xl mb-5">{editing?"Editar papel":"Convidar usuário"}</h2><form action={inviteUserAction} key={editing?.id??"new"} className="grid gap-5 md:grid-cols-2"><label>E-mail<input className="block w-full mt-2" type="email" name="email" required readOnly={!!editing} defaultValue={editing?.email}/></label><label>Papel<select name="role" className="block w-full mt-2" defaultValue={editing?.role??"editor"}><option value="editor">Editor</option><option value="admin">Administrador</option></select></label><p className="cms-muted text-sm md:col-span-2">Editores gerenciam lançamentos e banners. Administradores também gerenciam usuários e consultam o diagnóstico.</p><div className="cms-actions md:col-span-2"><Save editing={!!editing}/><button className="cms-button" type="button" onClick={()=>setOpen(false)}>Cancelar</button></div></form></section>}
    <div className="grid gap-3">{users.filter(u=>u.email.toLowerCase().includes(search.toLowerCase())).map(u=><article key={u.id} className="cms-panel flex flex-wrap items-center justify-between gap-4"><div className="min-w-0"><h2 className="font-medium break-all">{u.email}</h2><p className="cms-muted text-sm mt-1">Cadastrado em {u.createdAt}{u.invitedByEmail?` · Convidado por ${u.invitedByEmail}`:" · Cadastro inicial"}</p></div><div className="cms-actions"><span className="cms-badge">{u.role==="admin"?"Administrador":"Editor"}</span><button className="cms-button" onClick={()=>{setEditing(u);setOpen(true);window.scrollTo({top:0,behavior:"instant"});}}><Pencil size={16}/> Editar papel</button></div></article>)}</div>
    {!users.some(u=>u.email.toLowerCase().includes(search.toLowerCase()))&&<p className="cms-empty">Nenhum usuário encontrado.</p>}
  </>;
}
