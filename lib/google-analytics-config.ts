import { productionEffectsAllowed } from "./runtime-policy";

export function googleAnalyticsConfig(env: Record<string, string | undefined> = process.env) {
  if (!productionEffectsAllowed(env) || env.GOOGLE_ANALYTICS_ENABLED !== "true") return null;
  const measurementId = env.GOOGLE_ANALYTICS_ID?.trim();
  const hostname = env.GOOGLE_ANALYTICS_HOSTNAME?.trim().toLowerCase();
  if (!measurementId || !/^G-[A-Z0-9]+$/.test(measurementId) || !hostname || !/^[a-z0-9]+(?:[.-][a-z0-9]+)+$/.test(hostname)) return null;
  return { measurementId, hostname };
}
