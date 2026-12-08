"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { CONSENT_KEY, CONSENT_CHANGED, analyticsHostnameMatches, publicAnalyticsPath, readAnalyticsConsent, safeAnalyticsLocation, setAnalyticsActive, trackGoogleEvent, type AnalyticsConsent } from "@/lib/google-analytics-client";

export function GoogleAnalytics({ measurementId, hostname }: { measurementId: string; hostname: string }) {
  const pathname = usePathname();
  const [consent, setConsent] = useState<AnalyticsConsent | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [open, setOpen] = useState(false);
  const initialized = useRef(false);
  const previousPage = useRef("");
  const eligible = publicAnalyticsPath(pathname);

  useEffect(() => {
    const stored = readAnalyticsConsent();
    setConsent(stored);
    setLoaded(true);
    const show = () => setOpen(true);
    const sync = (event: StorageEvent) => {
      if (event.key === CONSENT_KEY) window.location.reload();
    };
    window.addEventListener("premium:cookie-settings", show);
    window.addEventListener("storage", sync);
    return () => { window.removeEventListener("premium:cookie-settings", show); window.removeEventListener("storage", sync); };
  }, []);

  useEffect(() => {
    const enabled = eligible && consent === "granted" && analyticsHostnameMatches(window.location.hostname, hostname);
    setAnalyticsActive(enabled);
    if (!enabled) return;
    if (!initialized.current) {
      window.dataLayer = window.dataLayer || [];
      window.gtag = function () { window.dataLayer!.push(arguments); };
      window.gtag("consent", "default", { analytics_storage: "denied", ad_storage: "denied", ad_user_data: "denied", ad_personalization: "denied" });
      window.gtag("consent", "update", { analytics_storage: "granted" });
      window.gtag("js", new Date());
      window.gtag("config", measurementId, { send_page_view: false, allow_google_signals: false, allow_ad_personalization_signals: false, page_location: safeAnalyticsLocation(window.location.href), page_referrer: "", page_title: "Inglaterra Premium" });
      const script = document.createElement("script");
      script.async = true;
      script.src = `https://www.googletagmanager.com/gtag/js?id=${measurementId}`;
      document.head.appendChild(script);
      // Existing Clarity project, now subject to the same analytics preference.
      const clarity: NonNullable<Window["clarity"]> = (...args) => { (clarity.q ??= []).push(args); };
      window.clarity = clarity;
      clarity("consentv2", { analytics_Storage: "granted", ad_Storage: "denied" });
      const clarityScript = document.createElement("script");
      clarityScript.async = true;
      clarityScript.src = "https://www.clarity.ms/tag/zfmbqfxb0z";
      document.head.appendChild(clarityScript);
      initialized.current = true;
    }
    const location = safeAnalyticsLocation(window.location.href);
    if (previousPage.current !== location) {
      let referrer = previousPage.current;
      if (!referrer) { try { referrer = document.referrer ? new URL(document.referrer).origin : ""; } catch { /* no referrer */ } }
      window.gtag?.("set", { page_location: location, page_referrer: referrer, page_title: "Inglaterra Premium" });
      window.gtag?.("event", "page_view", { page_location: location, page_referrer: referrer, page_title: "Inglaterra Premium" });
      previousPage.current = location;
      const property = document.querySelector<HTMLElement>("[data-analytics-property]");
      if (property) trackGoogleEvent("view_property", { property_id: property.dataset.analyticsProperty, neighborhood: property.dataset.analyticsNeighborhood, property_type: property.dataset.analyticsType });
    }
    return () => setAnalyticsActive(false);
  }, [consent, eligible, hostname, measurementId, pathname]);

  useEffect(() => {
    const click = (event: MouseEvent) => {
      const link = event.target instanceof Element ? event.target.closest("a") : null;
      if (!link) return;
      const url = new URL(link.href, window.location.href);
      const property = document.querySelector<HTMLElement>("[data-analytics-property]");
      const params = { property_id: property?.dataset.analyticsProperty };
      if (url.hostname === "wa.me" || url.hostname === "api.whatsapp.com") trackGoogleEvent("click_whatsapp", params);
      else if (url.protocol === "tel:") trackGoogleEvent("click_phone", params);
    };
    document.addEventListener("click", click);
    return () => document.removeEventListener("click", click);
  }, []);

  function choose(value: AnalyticsConsent) {
    try { localStorage.setItem(CONSENT_KEY, value); } catch { /* preference remains valid for this page */ }
    setConsent(value);
    setOpen(false);
    window.dispatchEvent(new Event(CONSENT_CHANGED));
    if (value === "denied" && initialized.current) {
      setAnalyticsActive(false);
      window.gtag?.("consent", "update", { analytics_storage: "denied" });
      window.clarity?.("consentv2", { analytics_Storage: "denied", ad_Storage: "denied" });
      for (const cookie of document.cookie.split(";")) {
        const name = cookie.split("=")[0].trim();
        if (!/^(_ga($|_)|_clck$|_clsk$)/.test(name)) continue;
        const parts = window.location.hostname.split(".");
        document.cookie = `${name}=; Max-Age=0; path=/`;
        for (let i = 0; i < parts.length - 1; i++) document.cookie = `${name}=; Max-Age=0; path=/; domain=.${parts.slice(i).join(".")}`;
      }
      window.location.reload();
    }
  }

  if (!loaded || !eligible || (consent !== null && !open)) return null;
  return <section aria-label="Preferências de medição" className="fixed inset-x-4 bottom-4 z-[100] mx-auto max-w-3xl border border-navy/20 bg-offwhite p-5 text-navy shadow-lg md:p-6">
    <p className="text-lg font-light">Sua privacidade</p>
    <p className="mt-2 text-sm leading-relaxed">Com sua permissão, usamos Google Analytics e Microsoft Clarity para entender a navegação e melhorar o site. Você pode recusar ou alterar sua escolha em “Preferências de cookies” no rodapé. Isso não impede buscas ou contatos. <a href="/politica-de-privacidade" className="underline">Política de Privacidade</a>.</p>
    <div className="mt-4 flex flex-wrap gap-3">
      <button type="button" className="border border-navy px-5 py-3 text-sm" onClick={() => choose("denied")}>Recusar medição</button>
      <button type="button" className="border border-navy bg-navy px-5 py-3 text-sm text-white" onClick={() => choose("granted")}>Aceitar medição</button>
    </div>
  </section>;
}

export function CookiePreferences() {
  return <button type="button" className="text-[11px] underline" onClick={() => window.dispatchEvent(new Event("premium:cookie-settings"))}>Preferências de cookies</button>;
}
