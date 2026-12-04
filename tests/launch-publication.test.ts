import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";
import ts from "typescript";

function action(options: { published?: boolean; authenticated?: boolean } = {}) {
  const saved: unknown[][] = [];
  const m = { exports: {} as any };
  const modules: Record<string, unknown> = {
    "@/lib/blob-access": {},
    "next/cache": { revalidatePath() {}, revalidateTag() {} },
    "next/navigation": { redirect: (url: string) => { throw new Error(`redirect:${url}`); } },
    "@/lib/admin/auth": { getCurrentAdminUser: async () => options.authenticated === false ? null : ({ id: "editor" }) },
    "@/lib/db": { getPool: () => ({ query: async (_sql: string, values: unknown[]) => { saved.push(values); return { rows: options.published ? [{ id: "saved-id" }] : [] }; } }) },
    "@/lib/lancamento-content": { parseEditorialForm: () => ({}) },
    "@/lib/admin/lancamento-lps": { ensureLaunchLpSchema: async () => {} },
    "@/lib/runtime-policy": { requireProductionEffect() {} },
  };
  vm.runInNewContext(ts.transpileModule(readFileSync("app/admin/lancamentos/actions.ts", "utf8"), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText, {
    module: m, exports: m.exports, File, process: { env: {} }, console,
    require: (name: string) => { if (!(name in modules)) throw new Error(name); return modules[name]; },
  });
  return { save: m.exports.saveLancamentoAction, publish: m.exports.publishSavedLancamentoAction, saved };
}
function form(intent: string, reviewed = true) {
  const data = new FormData();
  for (const [key, value] of Object.entries({ nome: "The View", publication: intent, bairro_nome: "Aurora", descricao: "Descrição revisada", capa_existente: JSON.stringify([{ url: "/foto.jpg" }]) })) data.set(key, value);
  if (reviewed) data.set("revisado", "on");
  return data;
}
test("publish button writes active true, draft button writes false even with legacy checkbox", async () => {
  for (const intent of ["publish", "draft"]) {
    const a = action(); const data = form(intent); data.set("ativo", "on");
    await assert.rejects(a.save({}, data), /redirect:/);
    assert.equal(a.saved.length, 1);
    assert.equal(a.saved[0][8], intent === "publish");
  }
});
test("publication still requires editorial review; draft does not", async () => {
  const a = action();
  assert.match((await a.save({}, form("publish", false))).error, /revisão editorial/);
  assert.equal(a.saved.length, 0);
  await assert.rejects(a.save({}, form("draft", false)), /redirect:/);
  assert.equal(a.saved[0][8], false);
});
test("saved covers are accepted as either an object or a one-item array", async () => {
  for (const cover of [{ url: "/api/blob-image?url=fixture" }, [{ url: "/api/blob-image?url=fixture" }]]) {
    const a = action(); const data = form("publish");
    data.set("capa_existente", JSON.stringify(cover));
    await assert.rejects(a.save({}, data), /redirect:/);
    assert.equal(a.saved[0][8], true);
  }
});
test("card publishes only the saved id and reports unsuccessful or unauthenticated publication", async () => {
  const data = form("publish"); data.set("id", "saved-id"); data.set("nome", "Do not overwrite");
  const success = action({ published: true });
  await assert.rejects(success.publish({}, data), /ok=publicado/);
  assert.equal(success.saved[0].length, 1);
  assert.equal(success.saved[0][0], "saved-id");
  assert.match((await action().publish({}, data)).error, /não encontrado/);
  const denied = action({ authenticated: false });
  await assert.rejects(denied.publish({}, data), /admin\/login/);
  assert.equal(denied.saved.length, 0);
});
