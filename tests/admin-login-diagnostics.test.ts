import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";
import * as crypto from "node:crypto";
import ts from "typescript";

function harness(options: { stage?: string; status?: number; dbCode?: string; registered?: boolean } = {}) {
  const logs: unknown[][] = [];
  let deliveries = 0;
  const secretError = Object.assign(new Error("private connection string and recipient"), { code: options.dbCode });
  const mod = { exports: {} as any };
  const dependencies: Record<string, unknown> = {
    "server-only": {}, "node:crypto": crypto,
    "@/lib/runtime-policy": {
      requireProductionEffect() { if (options.stage === "environment") throw secretError; },
      adminSessionSecret: () => options.stage === "session_configuration" ? null : "synthetic",
    },
    "@/lib/admin/auth": {
      normalizeAdminEmail: (value: string) => value.toLowerCase(),
      getAdminUserByEmail: async () => {
        if (options.stage === "user_lookup") throw secretError;
        return options.registered === false ? null : { id: "synthetic" };
      },
    },
    "@/lib/db": { getPool: () => ({ query: async () => {
      if (options.stage === "code_storage") throw secretError;
      return { rows: [] };
    } }) },
  };
  vm.runInNewContext(ts.transpileModule(readFileSync("lib/admin/login-codes.ts", "utf8"), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  }).outputText, {
    module: mod, exports: mod.exports, Buffer,
    require: (name: string) => { if (!(name in dependencies)) throw new Error(name); return dependencies[name]; },
    process: { env: { RESEND_API_KEY: options.stage === "email_configuration" ? "" : "synthetic-secret" } },
    console: { error: (...args: unknown[]) => logs.push(args) },
    fetch: async () => {
      deliveries++;
      if (options.stage === "email_delivery") throw secretError;
      return { ok: !options.status, status: options.status ?? 200, text: () => { throw new Error("Must not read provider body"); } };
    },
  });
  return { request: () => mod.exports.requestLoginCode("private@example.invalid"), logs, deliveries: () => deliveries };
}

test("login diagnostics identify each failed stage without logging private data", async () => {
  for (const stage of ["environment", "session_configuration", "user_lookup", "code_storage", "email_configuration", "email_delivery"]) {
    const h = harness({ stage, dbCode: "42P01" });
    await assert.rejects(h.request());
    assert.equal(h.logs.length, 1);
    assert.equal((h.logs[0][1] as any).stage, stage);
    assert(!JSON.stringify(h.logs).match(/private|synthetic|example/));
    if (stage !== "email_delivery") assert.equal(h.deliveries(), 0);
  }
});
test("provider rejection records only status; arbitrary error codes are excluded", async () => {
  const h = harness({ status: 403 });
  await assert.rejects(h.request());
  assert.equal((h.logs[0][1] as any).providerStatus, 403);
  const unknown = harness({ stage: "user_lookup", dbCode: "private database URL" });
  await assert.rejects(unknown.request());
  assert.equal((unknown.logs[0][1] as any).code, "unclassified");
});
test("successful requests and unknown users preserve existing behavior without diagnostic logs", async () => {
  for (const registered of [true, false]) {
    const h = harness({ registered });
    assert.equal((await h.request()).sent, registered);
    assert.equal(h.deliveries(), registered ? 1 : 0);
    assert.equal(h.logs.length, 0);
  }
});
