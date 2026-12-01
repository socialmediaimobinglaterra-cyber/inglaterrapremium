import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import ts from "typescript";
import vm from "node:vm";
import * as contact from "../lib/property-contact";

test("property form opens WhatsApp before RD and supports phone-only without invented email", async () => {
  for (const email of ["", "synthetic@example.invalid"]) {
    const sequence: string[] = [];
    const values = new Map(Object.entries({ name: "Synthetic", phone: "43999990000", message: "Test", consent: "on", foco: "locacao", email }));
    const mod = { exports: {} as any };
    vm.runInNewContext(ts.transpileModule(readFileSync("components/imoveis/PropertyContactForm.tsx", "utf8"), {
      compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX },
    }).outputText, {
      module: mod, exports: mod.exports,
      FormData: class { get(key: string) { return values.get(key) ?? null; } },
      window: { open() { sequence.push("whatsapp"); } },
      fetch: async (_url: string, init: RequestInit) => {
        assert.deepEqual(sequence, ["whatsapp"]); sequence.push("rd");
        assert.equal(JSON.parse(String(init.body)).foco, "locacao");
        throw new Error("RD offline");
      },
      require(name: string) {
        if (name === "react") return { useRef: (current: unknown) => ({ current }), useState: (current: unknown) => [current, () => {}] };
        if (name === "react/jsx-runtime") return { jsx: (type: unknown, props: unknown) => ({ type, props }), jsxs: (type: unknown, props: unknown) => ({ type, props }) };
        if (name === "@/lib/property-contact") return contact;
        if (name === "@/lib/property-inquiry") return { INQUIRY_CONSENT: "Atendimento. Política." };
        if (name === "@/lib/privacy-policy") return { PRIVACY_POLICY_PATH: "/politica", PRIVACY_POLICY_TITLE: "Política" };
        if (name === "@/lib/lead-attribution") return { getVisitAttribution: () => ({}) };
        if (name.endsWith("PreferenceLinks")) return { PreferenceLinks() {} };
        if (name.endsWith("PropertyContactButton")) return { PropertyContactButton() {}, recordPropertyContactClick() {} };
        throw new Error(name);
      },
    });
    const form = mod.exports.PropertyContactForm({ imovelId: "test", slug: "ap1", foco: "venda", whatsappHref: "https://wa.me/5543999990000", context: "Ref" });
    await form.props.onSubmit({ preventDefault() {}, currentTarget: {} });
    assert.deepEqual(sequence, email ? ["whatsapp", "rd"] : ["whatsapp"]);
  }
});
