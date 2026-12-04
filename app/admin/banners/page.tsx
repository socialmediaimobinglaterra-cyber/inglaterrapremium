import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentAdminUser } from "@/lib/admin/auth";
import { ensureBannerSchema, listBanners } from "@/lib/admin/banners";
import { BannerManager } from "@/components/admin/BannerManager";
import { getAdminLaunchBanners } from "@/lib/admin/launch-banners";

export const dynamic = "force-dynamic";
export const metadata = { title: "Banners da Home | Admin", robots: { index: false, follow: false } };

export default async function BannersPage() {
  const user = await getCurrentAdminUser();
  if (!user || !["admin", "editor"].includes(user.role)) redirect("/admin/login");
  try {
    await ensureBannerSchema();
    const banners = await listBanners();
    const launches = await getAdminLaunchBanners();
    return <><div className="cms-page-head"><div><h1 className="cms-title">Banners</h1><p className="cms-muted">Organize os destaques da home e acompanhe os banners dos lançamentos.</p></div></div>
      <section className="cms-panel"><h2 className="text-xl font-medium mb-2">Banners manuais</h2><p className="cms-muted mb-6">A ordem numérica define a sequência de exibição.</p><BannerManager banners={banners}/></section>
      <section className="cms-panel mt-6"><div className="cms-page-head"><div><h2 className="text-xl font-medium">Banners automáticos de lançamentos</h2><p className="cms-muted mt-2">Imagens, textos e publicação são controlados pela landing page correspondente.</p></div><Link className="cms-button" href="/admin/lancamentos">Ver lançamentos</Link></div>
      <div className="grid gap-4">{launches.map(banner=><article key={banner.id} className="flex flex-wrap items-center gap-5 rounded-lg border border-[#e4e0da] p-4"><img src={banner.image} alt={banner.alt} className="w-44 aspect-[1240/555] rounded-lg object-cover" style={{objectPosition:banner.launch?.position}}/><div className="min-w-0 flex-1"><h3 className="font-medium mb-2">{banner.launch?.name}</h3><span className="cms-badge cms-badge-live">Automático · LP publicada</span></div><Link className="cms-button" href={`/admin/lancamentos/${encodeURIComponent(banner.id.slice(7))}/editar`}>Editar lançamento</Link></article>)}</div>
      {!launches.length&&<p className="cms-empty">Nenhum lançamento publicado com imagem.</p>}</section></>;

  } catch {
    return <main className="site-container min-h-screen py-24"><Link href="/admin">Voltar ao painel</Link><p role="alert" className="mt-6">Não foi possível carregar os banners. Verifique a conexão e a permissão de criação de tabelas no banco.</p></main>;
  }
}
