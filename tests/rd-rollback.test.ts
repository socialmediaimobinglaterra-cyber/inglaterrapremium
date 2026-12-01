import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import vm from "node:vm";
import ts from "typescript";

test("fallback patch applies to deployed commit, blocks RD and preserves Central", async () => {
  const original = execFileSync("git", ["show", "457b72664577d7078340601f4c34393be2c92ae3:lib/saved-search-delivery.ts"], { encoding: "utf8" }).split("\n");
  const patch = readFileSync("docs/rd-rollback-safe.patch", "utf8").split(/\r?\n/);
  const result: string[] = []; let cursor = 0; let active = false;
  for (const line of patch) {
    const hunk = /^@@ -(\d+)/.exec(line);
    if (hunk) { const start = Number(hunk[1]) - 1; result.push(...original.slice(cursor, start)); cursor = start; active = true; continue; }
    if (!active) continue;
    if (line.startsWith(" ") || line.startsWith("-")) { assert.equal(original[cursor++], line.slice(1)); }
    if (line.startsWith(" ") || line.startsWith("+")) result.push(line.slice(1));
  }
  result.push(...original.slice(cursor));
  const mod = { exports: {} as any };
  vm.runInNewContext(ts.transpileModule(result.join("\n"), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText, {
    module: mod, exports: mod.exports, AbortSignal,
    require(name: string) {
      if (name === "./runtime-policy") return { requireProductionEffect() {} };
      if (name === "./saved-search") return {};
      throw new Error(name);
    },
  });
  const secrets = { central: "synthetic", rd: "synthetic" };
  assert.equal(await mod.exports.sendLead("rd", {}, secrets, async () => assert.fail("Fallback may not send RD")), "uncertain");
  assert.equal(await mod.exports.sendLead("central", {}, secrets, async () => Response.json({ ok: true, result: "created", conversation_id: "synthetic" })), "sent");
});
