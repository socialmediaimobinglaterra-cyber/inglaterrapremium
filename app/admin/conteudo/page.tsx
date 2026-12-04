import { redirect } from "next/navigation";
import { getCurrentAdminUser } from "@/lib/admin/auth";
import { Building2, MapPin, Images, Layers } from "lucide-react";
export default async function Content() {
  if(!await getCurrentAdminUser())redirect("/admin/login");
  return <><h1 className="cms-title">Conteúdo</h1><p className="cms-muted mb-8">Os conteúdos abaixo são gerenciados pelo Sanity Studio.</p><div className="cms-grid">{[{name:"Imóveis",icon:Building2},{name:"Condomínios",icon:Layers},{name:"Bairros",icon:MapPin},{name:"Instagram",icon:Images}].map(({name,icon:Icon})=><article className="cms-panel" key={name}><Icon className="mb-4" color="#304560"/><h2 className="text-xl mb-3">{name}</h2><span className="cms-badge">Gerenciado no Sanity</span></article>)}</div><div className="cms-panel mt-6"><h2 className="text-lg mb-2">Acesso ao Sanity Studio</h2><p className="cms-muted">O endereço do Studio ainda precisa ser confirmado para disponibilizar o acesso direto. Continue utilizando seu acesso habitual ao Sanity.</p></div></>;
}
