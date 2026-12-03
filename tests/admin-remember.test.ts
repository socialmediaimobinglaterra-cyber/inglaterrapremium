import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { webcrypto } from "node:crypto";
import vm from "node:vm";
import ts from "typescript";

function load(path: string, modules: Record<string, unknown>, extras = {}) {
  const mod = { exports: {} as any };
  vm.runInNewContext(ts.transpileModule(readFileSync(path, "utf8"), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText, {
    module: mod, exports: mod.exports, btoa, atob, TextEncoder, Uint8Array, crypto: webcrypto,
    process: { env: { NODE_ENV: "production" } },
    require: (name: string) => { if (name === "server-only") return {}; if (!(name in modules)) throw new Error(name); return modules[name]; }, ...extras,
  });
  return mod.exports;
}
test("remembered sessions persist seven days; unchecked sessions expire after eight hours without persistent cookie",async()=>{
  let now=1800000000000;
  const writes:any[]=[];const deletes:string[]=[];
  const session=load("lib/admin/session.ts",{
    "@/lib/runtime-policy":{adminSessionSecret:()=>"synthetic-test-secret"},
    "next/headers":{cookies:async()=>({set:(...args:unknown[])=>writes.push(args),delete:(name:string)=>deletes.push(name)})},
  },{Date:{now:()=>now}});
  const user={userId:"fixture",email:"test@example.invalid",role:"editor"};
  for(const remember of [false,true]){
    await session.setAdminSessionCookie(user,remember);
    const [,token,options]=writes.at(-1);
    const ttl=remember?7*24*3600:8*3600;
    assert.equal((await session.verifyAdminSessionToken(token)).exp,now/1000+ttl);
    assert.equal(options.maxAge,remember?ttl:undefined);
    assert.equal(options.httpOnly,true);assert.equal(options.secure,true);assert.equal(options.sameSite,"lax");
    now+=ttl*1000;
    assert.equal(await session.verifyAdminSessionToken(token),null);
    now=1800000000000;
  }
  await session.clearAdminSessionCookie();assert.equal(deletes[0],"inglaterra_admin_session");
});
test("remember choice survives code errors and can only create a session after valid OTP",async()=>{
  let valid=false;const writes:unknown[]=[];
  const actions=load("app/admin/login/actions.ts",{
    "next/navigation":{redirect:(url:string)=>{throw new Error(url);}},
    "@/lib/admin/login-codes":{requestLoginCode:async()=>{},verifyLoginCode:async()=>valid?{id:"fixture",email:"test@example.invalid",role:"editor"}:null},
    "@/lib/admin/session":{setAdminSessionCookie:async(_user:unknown,remember:boolean)=>writes.push(remember)},
  });
  const form=new FormData();form.set("email","test@example.invalid");form.set("code","123456");form.set("remember","on");
  await assert.rejects(actions.requestCodeAction(form),/remember=1&sent=1/);
  await assert.rejects(actions.verifyCodeAction(form),/remember=1&sent=1&erro=codigo/);
  assert.equal(writes.length,0);
  valid=true;await assert.rejects(actions.verifyCodeAction(form),/\/admin/);assert.equal(writes[0],true);
  form.delete("remember");await assert.rejects(actions.verifyCodeAction(form),/\/admin/);assert.equal(writes[1],false);
});
