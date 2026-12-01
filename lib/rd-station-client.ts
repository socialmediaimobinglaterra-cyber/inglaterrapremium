// Browser-safe helpers: no credentials, tracking IDs, cookies or persistent storage.
export const preferencePages = {
  compra: "https://marketing.imobiliariainglaterra.com.br/atualizacao-de-preferencias-compra",
  locacao: "https://marketing.imobiliariainglaterra.com.br/atualizacao-de-preferencias-locacao",
  investidor: "https://marketing.imobiliariainglaterra.com.br/atualizar-preferencias-investidor",
  proprietario: "https://marketing.imobiliariainglaterra.com.br/atualizar-preferencias-proprietario",
} as const;
export const utmKeys = ["utm_source", "utm_medium", "utm_campaign", "utm_term", "utm_content"] as const;
let entryAttribution: Record<string, string> = {};
export function currentAttribution(search: string) {
  const params = new URLSearchParams(search);
  return Object.fromEntries(utmKeys.flatMap(key => params.get(key) ? [[key, params.get(key)!.slice(0, 500)]] : []));
}
export function captureEntryAttribution(search: string, referrer: string) {
  entryAttribution = currentAttribution(search);
  try { if (referrer) entryAttribution.referrer = new URL(referrer).origin; } catch { /* invalid referrer */ }
}
export function conversionAttribution(search: string) {
  return { ...entryAttribution, ...currentAttribution(search) };
}
export function premiumPreferenceUrl(href: string, attribution: Record<string, string> = {}) {
  const url = new URL(href);
  if (url.username || url.password || !Object.values(preferencePages).some(page => new URL(page).origin === url.origin && new URL(page).pathname === url.pathname)) {
    throw new Error("Landing page não homologada.");
  }
  // Preserve all destination parameters (including repeated ones). Fill only missing UTMs.
  for (const key of utmKeys) if (!url.searchParams.has(key) && attribution[key]) url.searchParams.set(key, attribution[key]);
  url.searchParams.set("origem_marca", "Premium");
  return url.toString();
}
