import {test} from "node:test";
import assert from "node:assert/strict";
import vm from "node:vm";
import {readFileSync} from "node:fs";
import ts from "typescript";
import {imageReviewSchema,normalizeImageReviews} from "../lib/book-image-review";

function harness({status=200,finish="stop",images=[{page:1,photo:true,label:"",facade:false}],quota=0,timeout=false,authenticated=true,production=true}:any={}){
 const logs:unknown[]=[];let calls=0;const module={exports:{} as any};
 const dependencies:any={"node:crypto":{randomUUID:()=>"diagnostic-test"},"next/server":{NextResponse:Response},"@/lib/admin/auth":{getCurrentAdminUser:async()=>authenticated?{role:"admin"}:null},"@/lib/runtime-policy":{productionEffectsAllowed:()=>production},"@/lib/ai-search-support":{consumeAiQuota:async()=>quota},"@/lib/book-image-review":{imageReviewSchema,normalizeImageReviews}};
 vm.runInNewContext(ts.transpileModule(readFileSync("app/api/admin/lancamentos/book-images/route.ts","utf8"),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText,{module,exports:module.exports,require:(name:string)=>dependencies[name],Request,Response,Buffer,AbortSignal,Error,URL,process:{env:{OPENAI_API_KEY:"private-secret"}},console:{error:(...v:unknown[])=>logs.push(v),warn:(...v:unknown[])=>logs.push(v)},fetch:async()=>{calls++;if(timeout){const error=new Error("private provider body");error.name="TimeoutError";throw error;}return {ok:status===200,status,json:async()=>({choices:[{finish_reason:finish,message:{content:JSON.stringify({images})}}]})};}});
 return {logs,calls:()=>calls,run:()=>module.exports.POST(new Request("https://example.invalid/api/admin/lancamentos/book-images",{method:"POST",headers:{origin:"https://example.invalid"},body:JSON.stringify({pages:[1,2].map(page=>({page,text:"private book text",thumbnail:"data:image/jpeg;base64,YQ=="}))})}))};
}
test("image analysis preserves valid pages from partial provider responses",async()=>{
 const h=harness();const response=await h.run();assert.equal(response.status,200);const result=await response.json();assert.equal(result.images.length,1);assert.deepEqual(result.pendingPages,[2]);assert(!JSON.stringify(h.logs).includes("private"));
});
test("provider errors, timeouts and truncated responses have distinct safe diagnostics",async()=>{
 for(const [options,status,code] of [[{status:429},429,"provider_rejected"],[{timeout:true},504,"timeout"],[{finish:"length"},502,"truncated"],[{images:[]},502,"invalid_review"]] as const){const h=harness(options);const response=await h.run();assert.equal(response.status,status);const body=await response.json();assert.equal(body.code,code);assert.equal(body.diagnosticId,"diagnostic-test");assert(!JSON.stringify([body,h.logs]).includes("private"));}
});
test("quota, session and preview protections prevent provider calls",async()=>{
 for(const [options,status] of [[{quota:60},429],[{authenticated:false},401],[{production:false},503]] as const){const h=harness(options);assert.equal((await h.run()).status,status);assert.equal(h.calls(),0);}
});

