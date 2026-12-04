import "server-only";
import { getPool } from "@/lib/db";
import { launchBanner } from "@/lib/launch-banner";
import type { HomeBanner } from "@/lib/home-banners";

// Admin reads use the environment's already-restricted database connection.
// Reuse the public derivation without enabling any production effect in preview.
export async function getAdminLaunchBanners(): Promise<HomeBanner[]> {
  const {rows}=await getPool().query("select id, nome, slug, bairro_nome, cidade, raw, ativo from lancamento_lps where ativo = true order by nome");
  return rows.map(launchBanner).filter((banner):banner is HomeBanner=>banner!==null);
}
