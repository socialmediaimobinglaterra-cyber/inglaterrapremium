import { createHmac, randomUUID } from "node:crypto";
import { getPool } from "./db";
import { rdEventEnabled, rdEventIdentifier, rdEvents } from "./rd-policy";
import { rdFields } from "./rd-station-contract";

type State = "sent" | "uncertain" | "rejected" | "disabled";

export function prepareRdPayload(value: unknown) {
  const event = rdEventIdentifier(value);
  const source = (value as { payload?: Record<string, unknown> })?.payload;
  if (!source || typeof source.email !== "string" || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(source.email.trim())) throw new Error("Invalid RD payload");
  const payload: Record<string, unknown> = { ...source, email: source.email.trim().toLowerCase(), cf_marca_de_origem: "Premium" };
  for (const [key, val] of Object.entries(payload)) {
    if (val === "" || val == null || (typeof val === "string" && !val.trim())) { delete payload[key]; continue; }
    if (key.startsWith("cf_") && key !== "cf_marca_de_origem") {
      const field = Object.hasOwn(rdFields, key) ? rdFields[key] : undefined;
      if (!field || typeof val !== "string" || (field.options && !field.options.includes(val))) throw new Error("Invalid RD field");
    }
  }
  // Service consent is never promoted to marketing permission.
  if (event !== rdEvents.newsletter && event !== rdEvents.savedSearch) delete payload.legal_bases;
  return { event_type: "CONVERSION", event_family: "CDP", payload };
}

// The only RD HTTP transport. Existing ledgers remain first-line suppression during
// transition; this durable reservation is shared by every RD sender in this release.
export async function deliverRdPayload(value: unknown, fetcher: typeof fetch = fetch): Promise<State> {
  const event = rdEventIdentifier(value);
  if (!rdEventEnabled(event)) return "disabled";
  let client;
  let transaction = false;
  const id = randomUUID();
  try {
    const body = prepareRdPayload(value);
    const p = body.payload;
    // Attribution changes do not create another conversion for the same action.
    const identity = event === rdEvents.newsletter ? [event, p.email] :
      [event, p.email, p.mobile_phone ?? "", p.cf_codigo_do_imovel_de_interesse ?? p.cf_url_imovel ?? "",
        p.cf_mensagem_do_interessado ?? "", Array.isArray(p.tags) ? [...p.tags].sort() : []];
    const fingerprint = createHmac("sha256", process.env.RD_STATION_API_KEY!).update(JSON.stringify(identity)).digest("hex");
    client = await getPool().connect();
    await client.query("BEGIN"); transaction = true;
    await client.query("SET LOCAL statement_timeout = '3000'");
    await client.query("SELECT pg_advisory_xact_lock(hashtextextended($1, 0))", [fingerprint]);
    const { rows } = await client.query("SELECT status FROM public.rd_station_conversions WHERE fingerprint = $1 AND created_at > now() - interval '10 minutes' ORDER BY created_at DESC LIMIT 1", [fingerprint]);
    if (rows.length) {
      await client.query("COMMIT"); transaction = false;
      return rows[0].status === "sent" ? "sent" : "uncertain";
    }
    const attribution = Object.fromEntries(["traffic_source", "traffic_medium", "traffic_campaign"].filter(key => typeof p[key] === "string").map(key => [key, p[key]]));
    await client.query("INSERT INTO public.rd_station_conversions (action_id, fingerprint, event_identifier, status, consent_version, attribution) VALUES ($1,$2,$3,'pending',$4,$5::jsonb)",
      [id, fingerprint, event, event === rdEvents.newsletter ? "newsletter-v1" : event === rdEvents.savedSearch ? "salva-busca-v1" : "contato-imovel-v2", JSON.stringify(attribution)]);
    await client.query("COMMIT"); transaction = false;
    client.release(); client = undefined;
    let state: State = "uncertain";
    try {
      const url = new URL("https://api.rd.services/platform/conversions");
      url.searchParams.set("api_key", process.env.RD_STATION_API_KEY!);
      const response = await fetcher(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body),
        signal: AbortSignal.timeout(4000), redirect: "error", cache: "no-store" });
      if (response.ok) {
        const result = await response.json() as { event_uuid?: unknown };
        if (typeof result?.event_uuid === "string" && result.event_uuid) state = "sent";
      } else if (response.status >= 400 && response.status < 500) state = "rejected";
    } catch { /* Ambiguous delivery must never trigger an automatic retry. */ }
    await getPool().query("UPDATE public.rd_station_conversions SET status=$2, updated_at=now() WHERE action_id=$1", [id, state]);
    return state;
  } catch { return "uncertain"; }
  finally {
    if (client) {
      let broken = false;
      if (transaction) { try { await client.query("ROLLBACK"); } catch { broken = true; } }
      client.release(broken);
    }
  }
}
