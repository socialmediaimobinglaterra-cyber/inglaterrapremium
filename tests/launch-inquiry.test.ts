import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";
import ts from "typescript";
import * as inquiry from "../lib/launch-inquiry";
import { prepareRdPayload } from "../lib/rd-delivery";
import { launchHeroImage, normalizeHeroSettings } from "../lib/lancamento-hero";

const input={name:"Cliente teste",phone:"43999990000",email:"teste@example.invalid",slug:"the-view",cta:"hero",consent:true,attribution:{traffic_source:"google",traffic_medium:"cpc",traffic_campaign:"the-view"}};
const launch={id:"launch-id",nome:"The View",slug:"the-view",cidade:"Londrina",bairro:"Aurora"};
test("launch conversion includes verified LP identity, CTA, campaign and required contact fields",()=>{
  const lead=inquiry.parseLaunchInquiry({...input,nome:"Injected name",url:"https://evil.invalid"});
  const payload=prepareRdPayload(inquiry.launchInquiryPayload(lead,launch)).payload;
  assert.equal(payload.cf_empreendimento_de_interesse,"The View");
  assert.match(String(payload.cf_url_imovel),/\/lancamentos\/the-view$/);
  assert.equal(payload.traffic_campaign,"the-view");
  assert.equal(payload.mobile_phone,"+5543999990000");
  assert.equal(payload.conversion_identifier,"site-premium-interesse-compra");
  assert((payload.tags as string[]).includes("cta:hero"));
  assert((payload.tags as string[]).includes("converteu-lp-lancamentos"));
  for(const patch of [{email:""},{phone:"123"},{consent:false},{slug:"../draft"}])assert.throws(()=>inquiry.parseLaunchInquiry({...input,...patch}));
  const url=new URL(inquiry.launchWhatsappUrl(launch.nome,launch.slug));
  assert.equal(url.origin+url.pathname,"https://wa.me/5543967271660");
  assert.match(url.searchParams.get("text")!,/The View/);
});
function route(options:{production?:boolean;enabled?:boolean;exists?:boolean;status?:number}={}) {
  let deliveries=0;
  const m={exports:{} as any};
  const modules:Record<string,unknown>={
    "next/server":{NextResponse:{json:Response.json}},
    "@/lib/runtime-policy":{productionEffectsAllowed:()=>options.production!==false},
    "@/lib/rd-policy":{rdEvents:{compra:"site-premium-interesse-compra"},rdEventEnabled:()=>options.enabled!==false},
    "@/lib/rd-contact-store":{deliverRdContact:async()=>{deliveries++;return {status:options.status??200,message:"fixture"};}},
    "@/lib/property-inquiry":{INQUIRY_CONSENT:"fixture"},
    "@/lib/launch-inquiry":inquiry,
    "@/lib/queries/lancamentos":{getLancamentoBySlug:async()=>options.exists===false?null:launch},
  };
  vm.runInNewContext(ts.transpileModule(readFileSync("app/api/lancamentos/contato/route.ts","utf8"),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText,{
    module:m,exports:m.exports,Buffer,URL,console:{error(){}},process:{env:{DATABASE_URL:"fixture",RD_STATION_API_KEY:"fixture"}},require:(n:string)=>{if(!(n in modules))throw new Error(n);return modules[n];},
  });
  return {post:(body=JSON.stringify(input),origin="https://example.invalid")=>m.exports.POST(new Request("https://example.invalid/api/lancamentos/contato",{method:"POST",headers:{origin,"content-type":"application/json"},body})),deliveries:()=>deliveries};
}
test("only confirmed RD delivery returns a WhatsApp redirect",async()=>{
  for(const status of [200,202,409,429,502]){
    const r=route({status});const response=await r.post();const body=await response.json();
    assert.equal(response.status,status);assert.equal(body.ok,status===200);assert.equal(Boolean(body.whatsapp),status===200);
  }
});
test("preview, disabled integration, forged origin, oversized body and unpublished LP cannot send",async()=>{
  for(const [options,body,origin,status] of [
    [{production:false},JSON.stringify(input),"https://example.invalid",503],
    [{enabled:false},JSON.stringify(input),"https://example.invalid",503],
    [{exists:false},JSON.stringify(input),"https://example.invalid",404],
    [{},JSON.stringify(input),"https://evil.invalid",403],
    [{},"x".repeat(12289),"https://example.invalid",413],
  ] as const){const r=route(options);assert.equal((await r.post(body,origin)).status,status);assert.equal(r.deliveries(),0);}
});
test("clean official hero applies only to The View Londrina and allows an editor override",()=>{
  const value={...launch,image:"original-cover",hero:normalizeHeroSettings({})};
  assert.equal(launchHeroImage(value),"/lancamentos/the-view-fachada.jpg");
  assert.equal(launchHeroImage({...value,nome:"Another development"}),"original-cover");
  assert.equal(launchHeroImage({...value,hero:normalizeHeroSettings({imageSource:"cover"})}),"original-cover");
});
