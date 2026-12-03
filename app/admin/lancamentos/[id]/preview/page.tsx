import { notFound, redirect } from "next/navigation";
import { getCurrentAdminUser } from "@/lib/admin/auth";
import { getPool } from "@/lib/db";
import { mapLancamento } from "@/lib/queries/lancamento-lps";
import { LancamentoLanding } from "@/components/lancamentos/LancamentoLanding";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
export const dynamic="force-dynamic";
export const metadata={title:"Prévia de lançamento",robots:{index:false,follow:false}};
export default async function Preview({params}:{params:Promise<{id:string}>}) {
  if(!await getCurrentAdminUser())redirect("/admin/login");
  const {id}=await params;
  if(!/^[0-9a-f-]{36}$/i.test(id))notFound();
  const result=await getPool().query("select * from lancamento_lps where id = $1",[id]);
  if(!result.rows[0])notFound();
  return <><Header/><LancamentoLanding lancamento={mapLancamento(result.rows[0])} preview/><Footer/></>;
}
