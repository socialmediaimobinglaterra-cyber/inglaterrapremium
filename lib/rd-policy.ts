import { productionEffectsAllowed } from "./runtime-policy";

export const rdEvents = {
  compra: "site-premium-interesse-compra",
  locacao: "site-premium-interesse-locacao",
  newsletter: "inglaterra-premium-newsletter",
  // Preserve the existing saved-search journey; never alias it to a second event.
  savedSearch: "inglaterra-premium-salva-busca",
  owner: "landing-page-de-captacao-de-proprietarios",
} as const;

export function rdEventIdentifier(value: unknown): string {
  if (!value || typeof value !== "object") return "";
  const body = value as { event_type?: unknown; event_family?: unknown; payload?: { conversion_identifier?: unknown } };
  return body.event_type === "CONVERSION" && body.event_family === "CDP" && typeof body.payload?.conversion_identifier === "string"
    ? body.payload.conversion_identifier : "";
}

// Single server-side activation policy for ALL RD paths, including legacy routes.
// BTS is deliberately absent; an environment allowlist cannot enable it.
export function rdEventEnabled(event: string, env: Record<string, string | undefined> = process.env): boolean {
  return productionEffectsAllowed(env) && env.RD_STATION_ENABLED === "true" && !!env.RD_STATION_API_KEY &&
    (Object.values(rdEvents) as string[]).includes(event) &&
    (env.RD_STATION_CONFIRMED_EVENTS ?? "").split(",").map(value => value.trim()).includes(event);
}
