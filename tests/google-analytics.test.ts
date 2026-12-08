import { test } from "node:test";
import assert from "node:assert/strict";
import { googleAnalyticsConfig } from "../lib/google-analytics-config";
import { analyticsHostnameMatches, publicAnalyticsPath, safeAnalyticsLocation, setAnalyticsActive, trackGoogleEvent } from "../lib/google-analytics-client";

test("the official www redirect is accepted, unrelated and preview hosts are excluded", () => {
  assert.equal(analyticsHostnameMatches("inglaterrapremium.com", "www.inglaterrapremium.com"), true);
  assert.equal(analyticsHostnameMatches("www.inglaterrapremium.com", "www.inglaterrapremium.com"), true);
  assert.equal(analyticsHostnameMatches("admin.inglaterrapremium.com", "www.inglaterrapremium.com"), false);
  assert.equal(analyticsHostnameMatches("inglaterrapremium.vercel.app", "www.inglaterrapremium.com"), false);
  assert.equal(analyticsHostnameMatches("evil-inglaterrapremium.com", "www.inglaterrapremium.com"), false);
});

test("GA requires production, explicit activation, valid measurement ID and exact hostname", () => {
  const env = { VERCEL_ENV: "production", GOOGLE_ANALYTICS_ENABLED: "true", GOOGLE_ANALYTICS_ID: "G-TEST123", GOOGLE_ANALYTICS_HOSTNAME: "premium.example.com" };
  assert.deepEqual(googleAnalyticsConfig(env), { measurementId: "G-TEST123", hostname: "premium.example.com" });
  for (const change of [{ VERCEL_ENV: "preview" }, { GOOGLE_ANALYTICS_ENABLED: "false" }, { GOOGLE_ANALYTICS_ID: "GTM-123" }, { GOOGLE_ANALYTICS_HOSTNAME: "https://premium.example.com" }, { VERCEL_TARGET_ENV: "preview" }]) {
    assert.equal(googleAnalyticsConfig({ ...env, ...change }), null);
  }
  assert.equal(googleAnalyticsConfig({}), null);
});

test("URLs omit raw searches, personal data, fragments and unsafe campaign values", () => {
  assert.equal(safeAnalyticsLocation("https://premium.example.com/imoveis?q=meu@email.com&phone=43999999999&utm_source=instagram&utm_campaign=londrina_2026#contato"), "https://premium.example.com/imoveis?utm_source=instagram&utm_campaign=londrina_2026");
  assert.equal(safeAnalyticsLocation("https://premium.example.com/?utm_source=meu%40email.com&utm_content=43999999999"), "https://premium.example.com/");
});

test("protected routes, missing consent and duplicate conversions do not send events", () => {
  const sent: unknown[][] = [];
  const original = Object.getOwnPropertyDescriptor(globalThis, "window");
  const fake = { location: { pathname: "/imoveis/casa" }, gtag: (...args: unknown[]) => sent.push(args) };
  Object.defineProperty(globalThis, "window", { value: fake, configurable: true });
  try {
    setAnalyticsActive(false);
    trackGoogleEvent("generate_lead", {}, "conversion-1");
    assert.equal(sent.length, 0);
    setAnalyticsActive(true);
    trackGoogleEvent("generate_lead", { journey: "compra", email: "secret@example.com", message: "private", source: "imovel" }, "conversion-1");
    trackGoogleEvent("generate_lead", {}, "conversion-1");
    assert.deepEqual(sent, [["event", "generate_lead", { journey: "compra", source: "imovel" }]]);
    for (const path of ["/admin", "/admin/login", "/preview/crm", "/api/test"]) {
      assert.equal(publicAnalyticsPath(path), false);
      fake.location.pathname = path;
      trackGoogleEvent("click_phone");
    }
    assert.equal(sent.length, 1);
    fake.location.pathname = "/";
    fake.gtag = () => { throw new Error("blocked"); };
    assert.doesNotThrow(() => trackGoogleEvent("generate_lead"));
  } finally {
    setAnalyticsActive(false);
    if (original) Object.defineProperty(globalThis, "window", original);
    else Reflect.deleteProperty(globalThis, "window");
  }
});
