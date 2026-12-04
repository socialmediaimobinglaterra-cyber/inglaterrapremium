import { notFound, redirect } from "next/navigation";
import { getCurrentAdminUser } from "@/lib/admin/auth";
import { DiagnosticPanel } from "@/components/admin/DiagnosticPanel";
export default async function Diagnostic(){const user=await getCurrentAdminUser();if(!user)redirect("/admin/login");if(user.role!=="admin")notFound();return <><h1 className="cms-title">Diagnóstico de conexão</h1><p className="cms-muted mb-8">Consulta somente leitura. Nenhuma configuração será alterada.</p><DiagnosticPanel/></>;}
