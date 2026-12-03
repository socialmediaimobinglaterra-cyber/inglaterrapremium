import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";
import ts from "typescript";
import * as content from "../lib/lancamento-content";
import * as imageReview from "../lib/book-image-review";

function route(file:string, options:{auth?:boolean;production?:boolean;quota?:number;provider?:string}={}) {
  let calls=0;
  const module={exports:{} as any};
  const modules:Record<string,unknown>={
    "next/server":{NextResponse:{json:(value:unknown,init?:ResponseInit)=>Response.json(value,init)}},
    "@/lib/admin/auth":{getCurrentAdminUser:async()=>options.auth===false?null:{id:"editor"}},
    "@/lib/runtime-policy":{productionEffectsAllowed:()=>options.production!==false},
    "@/lib/ai-search-support":{consumeAiQuota:async()=>options.quota ?? 0},
    "@/lib/lancamento-content":content,
    "@/lib/book-image-review":imageReview,
    "@/lib/blob-access":{putProductionBlob:async()=>{calls++;return {url:"https://test.private.blob.vercel-storage.com/image.jpg"};}},
  };
  const code=ts.transpileModule(readFileSync(file,"utf8"),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText;
  vm.runInNewContext(code,{module,exports:module.exports,Buffer,Response,Request,URL,Uint8Array,AbortSignal,crypto,process:{env:{OPENAI_API_KEY:"synthetic"}},require:(name:string)=>modules[name]??(()=>{throw new Error(name);})(),fetch:async()=>{calls++;return Response.json({choices:[{finish_reason:"stop",message:{content:options.provider ?? JSON.stringify({nome:"The View",tipologias:[{nome:"Studio",metragem:"26 m²",quantidade:"209"}]})}}]});}});
  return {post:module.exports.POST,calls:()=>calls};
}
const request=(body:string|Uint8Array,origin="https://example.invalid")=>new Request("https://example.invalid/api/admin/lancamentos/book",{method:"POST",headers:{origin,"Content-Type":"application/json"},body:body as BodyInit});
test("book import denies unauthenticated, cross-origin, preview, quota and oversized requests before provider",async()=>{
  for(const [options,body,origin,status] of [
    [{auth:false},"{}","https://example.invalid",401],
    [{},"{}","https://evil.invalid",403],
    [{production:false},"{}","https://example.invalid",503],
    [{quota:30},JSON.stringify({text:"a".repeat(100)}),"https://example.invalid",429],
    [{},"a".repeat(180001),"https://example.invalid",413],
  ] as const){const r=route("app/api/admin/lancamentos/book/route.ts",options);assert.equal((await r.post(request(body,origin))).status,status);assert.equal(r.calls(),0);}
});

test("image review rejects unsafe inputs and validates response page identities",async()=>{
  const path="app/api/admin/lancamentos/book-images/route.ts";
  const page={page:1,text:"Fachada",thumbnail:"data:image/jpeg;base64,/9j/4A=="};
  for(const pages of [[{...page,thumbnail:"https://internal.invalid/image"}],Array(9).fill(page),[{...page,page:0}], [page,page]]){
    const r=route(path); assert.equal((await r.post(request(JSON.stringify({pages})))).status,400); assert.equal(r.calls(),0);
  }
  const denied=route(path,{auth:false});assert.equal((await denied.post(request(JSON.stringify({pages:[page]})))).status,401);assert.equal(denied.calls(),0);
  const r=route(path,{provider:JSON.stringify({images:[{page:1,photo:true,label:"Fachada",facade:true}]})});
  const response=await r.post(request(JSON.stringify({pages:[page]})));
  assert.equal(response.status,200);assert.equal((await response.json()).images[0].label,"Fachada");
  const mismatch=route(path,{provider:JSON.stringify({images:[{page:2,photo:true,label:"",facade:false}]})});
  assert.equal((await mismatch.post(request(JSON.stringify({pages:[page]})))).status,502);
});
test("provider output is normalized; incomplete or invalid JSON does not produce a draft",async()=>{
  const r=route("app/api/admin/lancamentos/book/route.ts");const response=await r.post(request(JSON.stringify({text:"Página 1: The View. ".repeat(10)})));
  const body=await response.json();assert.equal(response.status,200);assert.equal(body.draft.nome,"The View");assert.equal(body.draft.cidade,"");assert.equal(body.draft.tipologias[0].quantidade,"209");
  const invalid=route("app/api/admin/lancamentos/book/route.ts",{provider:"not JSON"});assert.equal((await invalid.post(request(JSON.stringify({text:"a".repeat(100)})))).status,502);
});
test("image endpoint validates signature and bounded size before Blob writes",async()=>{
  const path="app/api/admin/lancamentos/image/route.ts";
  for(const [data,status] of [[new Uint8Array([1,2,3]),415],[new Uint8Array(3*1024*1024+1),413]] as const){const r=route(path);assert.equal((await r.post(request(data))).status,status);assert.equal(r.calls(),0);}
  const r=route(path);assert.equal((await r.post(request(new Uint8Array([255,216,255,224])))).status,200);assert.equal(r.calls(),1);
});
