"use client";
import { useRef } from "react";
import { DropdownMenu } from "./DropdownMenu";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { LayoutDashboard, Building2, Images, Layers, Settings, ExternalLink, LogOut } from "lucide-react";
import { logoutAction } from "@/app/admin/actions";

export function AdminShell({ user, children, readOnly=false }: { user: { email: string; role: string } | null; children: React.ReactNode; readOnly?:boolean }) {
  const path = usePathname();
  const logout = useRef<HTMLFormElement>(null);
  if (path.endsWith("/preview")) return children;
  const links = [
    { href: "/admin", label: "Visão geral", icon: LayoutDashboard },
    { href: "/admin/lancamentos", label: "Lançamentos", icon: Building2 },
    { href: "/admin/banners", label: "Banners", icon: Images },
    { href: "/admin/conteudo", label: "Conteúdo", icon: Layers },
    ...(user?.role === "admin" ? [{ href: "/admin/configuracoes", label: "Configurações", icon: Settings }] : []),
  ];
  return <div className="admin-cms" onSubmitCapture={event=>{if(readOnly && !(event.target as HTMLFormElement).closest('.cms-user-menu'))event.preventDefault();}}>
    {user && <header className="cms-header">
      <Link href="/admin" aria-label="Inglaterra Premium — visão geral"><img src="/images/logo-navy.png" alt="Inglaterra Premium" width="158" height="48" className="cms-logo" /></Link>
      <nav aria-label="Navegação administrativa">{links.map(({ href, label, icon: Icon }) => {
        const active = href === "/admin" ? path === href : path.startsWith(href) || (href.endsWith("configuracoes") && path.startsWith("/admin/usuarios"));
        return <Link key={href} href={href} aria-current={active ? "page" : undefined}><Icon size={18} aria-hidden="true" />{label}</Link>;
      })}</nav>
      <div className="cms-user"><DropdownMenu label="Menu do usuário" title={user.email} className="cms-user-trigger" trigger={<>{user.email.split("@")[0]}<span className="cms-muted">{user.role === "admin" ? "Administrador" : "Editor"}</span></>} items={[{label:"Abrir site",icon:ExternalLink,href:"/",target:"_blank"},{label:"Sair",icon:LogOut,separator:true,onSelect:()=>logout.current?.requestSubmit()}]}/><form ref={logout} className="cms-user-menu" action={logoutAction} hidden/></div>
    </header>}
    <div className="cms-workspace">{readOnly&&<p className="cms-feedback" role="status">Ambiente de revisão: você pode conferir a interface e as prévias locais. Salvamento, publicação, convites e envios externos permanecem bloqueados.</p>}{children}</div>
  </div>;
}
