import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";
import ts from "typescript";
import { normalizeBookDraft, normalizeLancamentoContent, parseEditorialForm } from "../lib/lancamento-content";
import { hasFullPageImage } from "../lib/pdf-page-images";
import { safeJsonLd } from "../lib/lancamento-seo";

test("draft has no invented geography, stock, prices or private-area label",()=>{
  const draft=normalizeBookDraft({nome:"The View",tipologias:[{nome:"Studio",metragem:"26 m²",quantidade:"209"}]});
  assert.equal(draft.cidade,"");assert.equal(draft.endereco,"");
  assert.deepEqual(draft.tipologias,[{nome:"Studio",metragem:"26 m²",quantidade:"209"}]);
  assert.equal("disponiveis" in draft,false);assert.equal("faixa" in draft,false);
});
test("editorial review round trips all new fields and rejects malformed rows",()=>{
  const form=new FormData();form.set("tipologias","Studio | 26 m² | 209\nApartamento | 51 m² |");
  form.set("perguntas","Onde fica? | Bairro Aurora.");form.set("areas_comuns","Academia\nCoworking");
  const result=parseEditorialForm(form);assert.equal(result.tipologias.length,2);assert.equal(result.tipologias[1].quantidade,"");assert.deepEqual(normalizeLancamentoContent(result),result);
  form.set("tipologias","Studio");assert.throws(()=>parseEditorialForm(form),/tipologia/);
});
test("JSON-LD cannot break out of the script tag",()=>{
  const value=safeJsonLd({name:"</script><script>alert(1)</script>"});
  assert.equal(value.includes("<"),false);assert.equal(JSON.parse(value).name,"</script><script>alert(1)</script>");
});
const codes={save:1,restore:2,transform:3,paintImageXObject:4,paintInlineImageXObject:5};
test("full-page geometry accepts full bleed, rejects columns and off-page images",()=>{
  const check=(m:number[])=>hasFullPageImage({fnArray:[3,4],argsArray:[m,[]]},codes,[0,0,100,50]);
  assert.equal(check([100,0,0,50,0,0]),true);
  assert.equal(check([50,0,0,50,0,0]),false);
  assert.equal(check([100,0,0,50,100,0]),false);
  assert.equal(hasFullPageImage({fnArray:[1,3,2,3,4],argsArray:[[],[.5,0,0,1,0,0],[],[100,0,0,50,0,0],[]]},codes,[0,0,100,50]),true);
});
function actions(authenticated=true){
  const writes:unknown[][]=[];const revalidated:unknown[]=[];
  const module={exports:{} as any};
  const code=ts.transpileModule(readFileSync("app/admin/lancamentos/actions.ts","utf8"),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText;
  const modules:Record<string,unknown>={
    "@/lib/blob-access":{putProductionBlob:()=>{throw new Error("Unexpected upload");}},
    "next/cache":{revalidatePath:(...args:unknown[])=>revalidated.push(args),revalidateTag:()=>{}},
    "@/lib/admin/lancamento-lps":{ensureLaunchLpSchema:async()=>{}},
    "@/lib/runtime-policy":{requireProductionEffect:()=>{}},
    "next/navigation":{redirect:(url:string)=>{throw new Error(`redirect:${url}`);}},
    "@/lib/admin/auth":{getCurrentAdminUser:async()=>authenticated?{id:"editor"}:null},
    "@/lib/db":{getPool:()=>({query:async(...args:unknown[])=>{writes.push(args);return {rows:[],rowCount:1};}})},
    "@/lib/lancamento-content":{parseEditorialForm},
  };
  vm.runInNewContext(code,{module,exports:module.exports,require:(name:string)=>{if(!(name in modules))throw new Error(name);return modules[name];},FormData,File,console,process:{env:{}}});
  return {api:module.exports,writes,revalidated};
}
test("save requires auth and review, allows draft, persists content and invalidates menu",async()=>{
  const form=new FormData();form.set("nome","The View");form.set("tipologias","Studio | 26 m² | 209");
  const denied=actions(false);await assert.rejects(()=>denied.api.saveLancamentoAction({},form),/admin\/login/);assert.equal(denied.writes.length,0);
  const a=actions();form.set("ativo","on");
  assert.match((await a.api.saveLancamentoAction({},form)).error,/revisão/);assert.equal(a.writes.length,0);
  form.delete("ativo");await assert.rejects(()=>a.api.saveLancamentoAction({},form),/redirect:/);
  const values=a.writes[0][1] as unknown[];assert.equal(values[8],false);assert.equal(JSON.parse(values[7] as string).tipologias[0].quantidade,"209");
  assert.ok(a.revalidated.some(args=>JSON.stringify(args)==='["/","layout"]'));
  form.set("ativo","on");form.set("revisado","on");form.set("bairro_nome","Aurora");form.set("descricao","Projeto DAJ.");
  assert.match((await a.api.saveLancamentoAction({},form)).error,/capa/);
  form.set("capa_existente",JSON.stringify([{url:"/images/the-view.jpg",alt:"Fachada"}]));
  await assert.rejects(()=>a.api.saveLancamentoAction({},form),/redirect:/);
  assert.equal((a.writes[1][1] as unknown[])[8],true);
});
