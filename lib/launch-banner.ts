import type { HomeBanner } from "./home-banners";

// Derived from the published record: edits, unpublishing and deletion stay in sync.
export function launchBanner(row: Record<string, any>): HomeBanner | null {
  if (row.ativo !== true) return null;
  const raw = row.raw ?? {};
  const cover = Array.isArray(raw.capa) ? raw.capa[0] : raw.capa;
  const photo = cover?.url ? cover : raw.galeria?.find((item: { url?: string }) => item?.url);
  if (!photo?.url) return null;
  return {
    id: `launch:${row.id}`, image: photo.url, alt: photo.alt || row.nome,
    href: `/lancamentos/${encodeURIComponent(row.slug)}`, width: 1240, height: 555,
    launch: {
      name: row.nome, status: raw.status || null,
      location: [row.bairro_nome, row.cidade].filter(Boolean).join(" · "),
      areas: raw.metragens || null, position: photo.position || "center center",
    },
  };
}
