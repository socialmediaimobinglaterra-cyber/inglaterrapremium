import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentAdminUser } from "@/lib/admin/auth";
import { ensureBannerSchema, listBanners } from "@/lib/admin/banners";
import { BannerManager } from "@/components/admin/BannerManager";
import { getLaunchBanners } from "@/lib/queries/home-banners";

export const dynamic = "force-dynamic";
export const metadata = { title: "Banners da Home | Admin", robots: { index: false, follow: false } };

export default async function BannersPage() {
  const user = await getCurrentAdminUser();
  if (!user || !["admin", "editor"].includes(user.role)) redirect("/admin/login");
  try {
    await ensureBannerSchema();
    const banners = await listBanners();
    const launches = await getLaunchBanners();
    return <main className="site-container min-h-screen py-24 text-navy">
      <Link className="text-sm text-terra underline" href="/admin">Voltar ao painel</Link>
      <h1 className="mb-8 mt-4 text-3xl font-light">Banners da Home</h1>
      <BannerManager banners={banners} />
      <section className="mt-10 border-t border-navy/15 pt-6">
        <h2 className="text-2xl font-light">Banners automáticos de lançamentos</h2>
        <p className="mt-2 text-sm">A publicação de uma LP adiciona seu banner à home. Para editar a imagem e os textos ou retirar o banner, altere o lançamento correspondente.</p>
        {launches.map(banner => <div key={banner.id} className="mt-4 flex items-center gap-4 border border-navy/15 p-4">
          <img src={banner.image} alt={banner.alt} className="h-20 w-36 object-cover" style={{ objectPosition: banner.launch?.position }} />
          <Link className="text-terra underline" href={`/admin/lancamentos?editar=${encodeURIComponent(banner.id.slice(7))}`}>{banner.launch?.name} — editar lançamento</Link>
        </div>)}
        {!launches.length && <p className="mt-4 text-sm">Nenhum lançamento publicado com imagem.</p>}
      </section>
    </main>;
  } catch {
    return <main className="site-container min-h-screen py-24"><Link href="/admin">Voltar ao painel</Link><p role="alert" className="mt-6">Não foi possível carregar os banners. Verifique a conexão e a permissão de criação de tabelas no banco.</p></main>;
  }
}
