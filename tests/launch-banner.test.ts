import { test } from "node:test";
import assert from "node:assert/strict";
import { launchBanner } from "../lib/launch-banner";
import { readFileSync } from "node:fs";
import vm from "node:vm";
import ts from "typescript";

const row = { id: "lp-1", slug: "the-view", nome: "The View", ativo: true, bairro_nome: "Aurora", cidade: "Londrina", raw: { status: "Breve lançamento", metragens: "26 a 59 m²", capa: { url: "/api/blob-image?url=fixture", position: "right center" } } };
test("published launch banner preserves editorial content and links to its LP", () => {
  const banner = launchBanner(row)!;
  assert.equal(banner.href, "/lancamentos/the-view");
  assert.equal(banner.launch?.location, "Aurora · Londrina");
  assert.equal(banner.launch?.areas, "26 a 59 m²");
  assert.equal(banner.launch?.position, "right center");
  assert.equal(banner.width / banner.height, 1240 / 555);
  assert.equal(launchBanner({ ...row, nome: "Nome editado" })?.launch?.name, "Nome editado");
});
test("admin publications remain in shared navigation even when the legacy catalog fails", async () => {
  const m = { exports: {} as any };
  const modules: Record<string, unknown> = {
    "@/lib/admin/lancamento-lps": { getPublishedLaunchLps: async () => [row] },
    "./lancamento-lps": {}, "@/lib/lancamento-content": {},
    "@/lib/sanity": { sanity: { fetch: async () => { throw new Error("offline legacy"); } } },
  };
  vm.runInNewContext(ts.transpileModule(readFileSync("lib/queries/lancamentos.ts", "utf8"), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText, {
    module: m, exports: m.exports, console: { error() {} }, require: (name: string) => {
      if (!(name in modules)) throw new Error(name);
      return modules[name];
    },
  });
  const links = await m.exports.getHeaderLancamentos();
  assert.equal(links.length, 1);
  assert.equal(links[0].href, "/lancamentos/the-view");
  assert.equal(links[0].label, "The View");
});
test("drafts and launches without photos produce no banner; gallery is a fallback", () => {
  assert.equal(launchBanner({ ...row, ativo: false }), null);
  assert.equal(launchBanner({ ...row, raw: {} }), null);
  const banner = launchBanner({ ...row, raw: { galeria: [{ url: "/foto.jpg" }] } });
  assert.equal(banner?.image, "/foto.jpg");
  assert.equal(banner?.launch?.areas, null);
});
