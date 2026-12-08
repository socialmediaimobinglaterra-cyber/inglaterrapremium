// Browser-only measurement. Never import the database analytics module here.
export const CONSENT_KEY = "premium.analytics-consent.v1";
export const CONSENT_CHANGED = "premium:analytics-consent";
export type AnalyticsConsent = "granted" | "denied";
export type GoogleEvent = "property_search" | "search_no_results" | "ai_search_used" | "generate_lead" | "newsletter_subscribe" | "click_whatsapp" | "click_phone" | "view_property";
type Params = Record<string, string | number | boolean | undefined>;
declare global {
  interface Window {
    dataLayer?: unknown[];
    gtag?: (...args: unknown[]) => void;
    clarity?: ((...args: unknown[]) => void) & { q?: unknown[][] };
  }
}
let active = false;
const conversions = new Set<string>();

export function publicAnalyticsPath(path: string) {
  return !/^\/(admin|preview|api)(\/|$)/.test(path);
}

export function readAnalyticsConsent(): AnalyticsConsent | null {
  try {
    const value = localStorage.getItem(CONSENT_KEY);
    return value === "granted" || value === "denied" ? value : null;
  } catch { return null; }
}

export function setAnalyticsActive(value: boolean) { active = value; }

export function analyticsHostnameMatches(actual: string, configured: string) {
  return actual.toLowerCase().replace(/^www\./, "") === configured.toLowerCase().replace(/^www\./, "");
}

export function safeAnalyticsLocation(href: string) {
  const url = new URL(href);
  const clean = new URL(url.pathname, url.origin);
  for (const key of ["utm_source", "utm_medium", "utm_campaign", "utm_content", "utm_term"]) {
    const value = url.searchParams.get(key);
    if (value && /^[a-zA-Z0-9_-]{1,100}$/.test(value) && !/\d{8,}/.test(value)) clean.searchParams.set(key, value);
  }
  return clean.href;
}

export function trackGoogleEvent(name: GoogleEvent, params: Params = {}, conversionId?: string) {
  if (typeof window === "undefined" || !active || !publicAnalyticsPath(window.location.pathname)) return;
  if (conversionId && conversions.has(conversionId)) return;
  // Only contextual fields; never accept contact data, raw search text or link URLs.
  const allowed = new Set(["property_id", "property_type", "neighborhood", "business_type", "result_count", "journey", "source"]);
  const clean = Object.fromEntries(Object.entries(params).filter(([key, value]) => allowed.has(key) && value !== undefined));
  try {
    window.gtag?.("event", name, clean);
    if (conversionId) conversions.add(conversionId);
  } catch { /* Measurement must never interrupt commercial operations. */ }
}
