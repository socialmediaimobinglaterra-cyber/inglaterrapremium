import "server-only";
import { getPool } from "@/lib/db";
import { productionEffectsAllowed, requireProductionEffect } from "@/lib/runtime-policy";

let ready: Promise<unknown> | undefined;
export function ensureLaunchLpSchema() {
  requireProductionEffect();
  if (!ready) ready = getPool().query(`create table if not exists lancamento_lps (
    id uuid primary key default gen_random_uuid(),
    kenlo_codigo text, nome text not null, slug text not null unique,
    bairro_nome text, cidade text, estado text, imovel_id uuid,
    raw jsonb not null default '{}'::jsonb, ativo boolean not null default false,
    last_seen_at timestamptz, created_at timestamptz not null default now(),
    updated_at timestamptz not null default now()
  )`).catch(error => { ready = undefined; throw error; });
  return ready;
}
export async function getPublishedLaunchLps(slug?: string): Promise<Array<Record<string, any>>> {
  if (!productionEffectsAllowed()) return [];
  try {
    const result = await getPool().query(`select * from lancamento_lps where ativo = true ${slug ? "and slug = $1" : ""} order by nome`,slug?[slug]:[]);
    return result.rows;
  } catch (error) {
    // Created on an authenticated admin visit, never by public reads.
    if ((error as {code?: string}).code !== "42P01") console.error("launch_lp_read_unavailable");
    return [];
  }
}
export async function isPublishedLaunchImage(blobUrl: string) {
  const path = `/api/blob-image?url=${encodeURIComponent(blobUrl)}`;
  try {
    const result = await getPool().query(`select 1 from lancamento_lps where ativo = true and (
      raw->'capa'->>'url' = $1 or raw->'construtoraLogo'->>'url' = $1 or
      exists(select 1 from jsonb_array_elements(case when jsonb_typeof(raw->'galeria')='array' then raw->'galeria' else '[]'::jsonb end) item where item->>'url'=$1)
    ) limit 1`,[path]);
    return result.rows.length > 0;
  } catch { return false; }
}
