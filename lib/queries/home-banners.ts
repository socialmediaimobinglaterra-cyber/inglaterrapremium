import { unstable_cache } from "next/cache";
import { listBanners } from "@/lib/admin/banners";
import { getPublishedLaunchLps } from "@/lib/admin/lancamento-lps";
import { launchBanner } from "@/lib/launch-banner";
import type { HomeBanner } from "@/lib/home-banners";

const readBanners = unstable_cache(() => listBanners(true), ["admin-home-banners-v1"], {
  revalidate: 60, tags: ["home-banners"],
});

async function getManualBanners() {
  try { return await readBanners(); }
  catch (error) {
    // An optional banner must not take the public Home offline before setup.
    console.error("home_banners_unavailable", { code: (error as { code?: string }).code ?? "configuration" });
    return [];
  }
}

export async function getLaunchBanners(): Promise<HomeBanner[]> {
  return (await getPublishedLaunchLps()).map(launchBanner).filter((banner): banner is HomeBanner => banner !== null);
}

export async function getHomeBanners(): Promise<HomeBanner[]> {
  const [manual, launches] = await Promise.all([getManualBanners(), getLaunchBanners()]);
  return [...manual, ...launches];
}
