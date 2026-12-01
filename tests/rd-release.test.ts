import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import vm from "node:vm";
import ts from "typescript";
import type { Pool } from "pg";
import { rdEventEnabled, rdEventIdentifier, rdEvents } from "../lib/rd-policy";
import { rdFields } from "../lib/rd-station-contract";
import { databaseDiagnostic, diagnosticHandler } from "../lib/admin/database-diagnostic";

const env = { VERCEL_ENV: "production", RD_STATION_ENABLED: "true", RD_STATION_API_KEY: "synthetic-secret",
  RD_STATION_CONFIRMED_EVENTS: Object.values(rdEvents).join(",") };
const body = { event_type: "CONVERSION", event_family: "CDP", payload: { conversion_identifier: rdEvents.newsletter, email: "synthetic@example.invalid" } };

test("one activation policy excludes BTS, unknown events, Preview and development", () => {
  for (const event of Object.values(rdEvents)) assert.equal(rdEventEnabled(event, env), true);
  for (const config of [{}, { ...env, RD_STATION_ENABLED: "false" }, { ...env, RD_STATION_CONFIRMED_EVENTS: "" },
    { ...env, RD_STATION_API_KEY: "" }, { ...env, VERCEL_ENV: "preview" }, { ...env, VERCEL_ENV: "development" },
    { ...env, VERCEL_TARGET_ENV: "preview" }]) assert.equal(rdEventEnabled(rdEvents.newsletter, config), false);
  for (const event of ["Inglaterra Premium - [DV][FORMS][BTS]", "site-matriz-interesse-compra", "inglaterra-premium-contato-imovel"])
    assert.equal(rdEventEnabled(event, { ...env, RD_STATION_CONFIRMED_EVENTS: event }), false);
});

function transport(config = env, missingTable = false) {
  const records = new Map<string, { id: string; status: string }>();
  const queries: string[] = [];
  let held = false;
  const waiters: Array<() => void> = [];
  const unlock = () => { held = false; waiters.shift()?.(); };
  const query = async (sql: string, p: any[] = []): Promise<any> => {
    queries.push(sql);
    if (sql.startsWith("SELECT status")) {
      if (missingTable) throw new Error("synthetic private connection string");
      return { rows: records.has(p[0]) ? [records.get(p[0])] : [] };
    }
    if (sql.startsWith("INSERT INTO")) records.set(p[1], { id: p[0], status: "pending" });
    if (sql.startsWith("UPDATE")) for (const row of records.values()) if (row.id === p[0]) row.status = p[1];
    return { rows: [] };
  };
  const pool = { query, async connect() {
    let ownsLock = false;
    return { release() {}, async query(sql: string, p: any[]) {
      if (sql.includes("pg_advisory_xact_lock")) {
        if (held) await new Promise<void>(resolve => waiters.push(resolve));
        held = true; ownsLock = true;
      }
      const result = await query(sql, p);
      if ((sql === "COMMIT" || sql === "ROLLBACK") && ownsLock) { ownsLock = false; unlock(); }
      return result;
    } };
  } };
  const mod = { exports: {} as any };
  vm.runInNewContext(ts.transpileModule(readFileSync("lib/rd-delivery.ts", "utf8"), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText, {
    module: mod, exports: mod.exports, URL, AbortSignal, process: { env: config },
    fetch: () => assert.fail("No real fetch"), require(name: string) {
      if (name === "node:crypto") return require("node:crypto");
      if (name === "./db") return { getPool: () => pool };
      if (name === "./rd-policy") return { rdEvents, rdEventIdentifier, rdEventEnabled: (event: string) => rdEventEnabled(event, config) };
      if (name === "./rd-station-contract") return { rdFields };
      throw new Error(name);
    },
  });
  return { queries, records, send: mod.exports.deliverRdPayload as (payload: unknown, fetcher: typeof fetch) => Promise<string> };
}

test("disabled RD does not touch DB; unavailable schema never calls HTTP", async () => {
  const disabled = transport({ ...env, RD_STATION_ENABLED: "false" });
  assert.equal(await disabled.send(body, async () => assert.fail("HTTP")), "disabled");
  assert.equal(disabled.queries.length, 0);
  const broken = transport(env, true);
  assert.equal(await broken.send(body, async () => assert.fail("HTTP")), "uncertain");
  assert.equal(broken.queries.at(-1), "ROLLBACK");
});

test("concurrent RD reservations send once and attribution does not duplicate newsletter", async () => {
  const h = transport(); let sent = 0;
  const fetcher: typeof fetch = async (_url, init) => {
    sent++; assert.equal([...h.records.values()][0].status, "pending");
    assert.equal(h.queries.at(-1), "COMMIT");
    const payload = JSON.parse(String(init?.body)).payload;
    assert.equal(payload.cf_marca_de_origem, "Premium");
    return Response.json({ event_uuid: "synthetic" });
  };
  await Promise.all(Array.from({ length: 8 }, () => h.send(body, fetcher)));
  assert.equal(sent, 1);
  await h.send({ ...body, payload: { ...body.payload, traffic_source: "new-source" } }, fetcher);
  assert.equal(sent, 1);
});

test("ambiguous and rejected outcomes never automatically retry", async () => {
  for (const code of [200, 400, 429, 500, 0]) {
    const h = transport(); let sent = 0;
    const fetcher: typeof fetch = async () => { sent++; if (!code) throw new Error("secret"); return Response.json({}, { status: code }); };
    const result = await h.send(body, fetcher);
    assert.equal(result, code >= 400 && code < 500 ? "rejected" : "uncertain");
    await h.send(body, fetcher); assert.equal(sent, 1);
  }
});

test("payloads omit empties, validate fields and do not grant marketing for service", async () => {
  const h = transport();
  const service = { ...body, payload: { ...body.payload, conversion_identifier: rdEvents.compra,
    cf_codigo_do_imovel_de_interesse: "AP1", cf_titulo_do_imovel_de_interesse: "", legal_bases: [{ status: "granted" }] } };
  assert.equal(await h.send(service, async (_url, init) => {
    const p = JSON.parse(String(init?.body)).payload;
    assert.equal(p.legal_bases, undefined); assert.equal(p.cf_titulo_do_imovel_de_interesse, undefined);
    return Response.json({ event_uuid: "synthetic" });
  }), "sent");
  assert.equal(await h.send({ ...service, payload: { ...service.payload, cf_unapproved: "no" } }, async () => assert.fail("HTTP")), "uncertain");
});

test("diagnostic rejects anonymous/editors before inspection and redacts errors", async () => {
  for (const user of [null, { role: "editor" }]) {
    const res = await diagnosticHandler(async () => user, async () => assert.fail("Inspection unauthorized"))();
    assert.equal(res.status, 403); assert.equal(res.headers.get("Cache-Control"), "no-store");
  }
  const res = await diagnosticHandler(async () => ({ role: "admin" }), async () => { throw new Error("postgres://secret:password@host/db"); })();
  assert.equal(res.status, 503); assert(!JSON.stringify(await res.json()).includes("password"));
});

test("diagnostic uses read-only SQL, rolls back and excludes pool credentials", async () => {
  for (const fail of [false, true]) {
    const queries: string[] = []; let released = false;
    const pool = { options: { host: "ep-test-pooler.neon.tech", password: "SECRET", ssl: { rejectUnauthorized: true } },
      async connect() { return { async query(sql: string) { queries.push(sql); if (fail && sql.startsWith("SELECT")) throw new Error("SECRET"); return { rows: [] }; }, release() { released = true; } }; } } as unknown as Pool;
    if (fail) await assert.rejects(databaseDiagnostic(pool, {}));
    else { const result = await databaseDiagnostic(pool, { id: "test" }); assert.equal(result.connection.kind, "pooled"); assert(!JSON.stringify(result).includes("SECRET")); }
    assert.equal(queries[0], "BEGIN READ ONLY"); assert.equal(queries.at(-1), "ROLLBACK"); assert(released);
    assert(queries.every(sql => /^(BEGIN READ ONLY|SET LOCAL|SELECT|ROLLBACK)/.test(sql)));
  }
});

test("only one production RD HTTP transport exists, no runtime DDL or BTS sender", () => {
  const files = (dir: string): string[] => readdirSync(dir, { withFileTypes: true }).flatMap(e => e.isDirectory() ? files(`${dir}/${e.name}`) : /\.tsx?$/.test(e.name) ? [`${dir}/${e.name}`] : []);
  const senders = [...files("lib"), ...files("app")].filter(f => readFileSync(f, "utf8").includes("api.rd.services/platform/conversions"));
  assert.deepEqual(senders, ["lib/rd-delivery.ts"]);
  for (const f of ["lib/rd-contact-store.ts", "lib/saved-search-store.ts", "lib/rd-delivery.ts"])
    assert.doesNotMatch(readFileSync(f, "utf8"), /create table|pg_try_advisory_lock\(/i);
  assert.doesNotMatch(readFileSync("app/api/bts/contact/route.ts", "utf8"), /rd-policy|rd-delivery|rd-station/);
});

test("BTS stays Resend-only with RD enabled; origin/body failures cannot dispatch", async () => {
  const mod = { exports: {} as any }; let sent = 0;
  vm.runInNewContext(ts.transpileModule(readFileSync("app/api/bts/contact/route.ts", "utf8"), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText, {
    module: mod, exports: mod.exports, Buffer, Response, URL,
    process: { env: { ...env, RESEND_API_KEY: "mock-only" } },
    fetch: async (url: string) => { assert.equal(url, "https://api.resend.com/emails"); sent++; return Response.json({ id: "synthetic" }); },
    require(name: string) {
      if (name === "next/server") return { NextResponse: { json: Response.json } };
      if (name === "@/lib/runtime-policy") return { productionEffectsAllowed: () => true };
      if (name === "@/lib/site") return { organization: { email: "synthetic@example.invalid" } };
      throw new Error(name);
    },
  });
  const request = (origin = "https://example.invalid") => {
    const data = new FormData(); data.set("nome", "Synthetic"); data.set("perfil", "Empresa"); data.set("whatsapp", "43000000000");
    return new Request("https://example.invalid/api/bts/contact", { method: "POST", headers: { origin }, body: data });
  };
  assert.equal((await mod.exports.POST(request("https://other.invalid"))).status, 403);
  assert.equal(sent, 0);
  assert.equal((await mod.exports.POST(request())).status, 200);
  assert.equal(sent, 1);
});
