// Isolated UI checks: server actions are substituted at bundle time; all remote
// traffic is blocked. This harness is never an application route or deployment.
const fs=require('node:fs');const path=require('node:path');const http=require('node:http');
const assert=require('node:assert/strict');const {spawnSync}=require('node:child_process');
const {build}=require('esbuild');const {chromium}=require('@playwright/test');
const root=path.resolve(__dirname,'..');const out=path.join(root,'tmp','cms-review');
fs.mkdirSync(out,{recursive:true});
const entry=`import React from 'react';import {createRoot} from 'react-dom/client';
import {AdminShell} from '${path.join(root,'components/admin/AdminShell.tsx').replaceAll('\\','/')}';
import {LancamentoForm} from '${path.join(root,'components/admin/LancamentoForm.tsx').replaceAll('\\','/')}';
createRoot(document.getElementById('root')).render(<AdminShell user={{email:'',role:'admin'}}><div className="cms-editor"><h1 className="cms-title">The View</h1><p className="cms-muted mb-6">Revisão local da interface · nenhuma gravação externa</p><LancamentoForm lancamento={{nome:'The View',cidade:'Londrina',estado:'PR',bairroNome:'Aurora',construtoraNome:'DAJ Empreendimentos',capa:{url:'/lancamentos/the-view-fachada.jpg'},ativo:false}}/></div></AdminShell>);`;
(async()=>{
 await build({stdin:{contents:entry,resolveDir:root,loader:'tsx'},bundle:true,jsx:'automatic',platform:'browser',outfile:path.join(out,'app.js'),plugins:[{name:'isolated-services',setup(b){
  b.onResolve({filter:/^@\/app\/admin\/.*actions$|^next\/navigation$|^next\/link$|^next\/image$/},args=>({path:args.path,namespace:'mock'}));
  b.onLoad({filter:/.*/,namespace:'mock'},args=>({loader:'jsx',resolveDir:root,contents:args.path==='next/navigation'?`export function usePathname(){return '/admin/lancamentos/novo'};export function useRouter(){return {refresh(){}}}`:args.path==='next/link'?`import React from 'react';export default function Link(p){return <a {...p}/>}`:args.path==='next/image'?`import React from 'react';export default function Image({fill,priority,quality,sizes,...p}){return <img {...p} style={{position:'absolute',inset:0,width:'100%',height:'100%'}}/>}`:`export async function logoutAction(){};export async function saveLancamentoAction(previous,data){window.__submissions??=[];window.__submissions.push([...data.entries()].map(([key,value])=>[key,value instanceof File?{name:value.name,size:value.size}:value]));return {error:'Confira os dados antes de publicar.'}}` }));
 }}]});
 const css=spawnSync(process.execPath,[require.resolve('tailwindcss/lib/cli.js'),'-i',path.join(root,'app/globals.css'),'-o',path.join(out,'styles.css')],{cwd:root,encoding:'utf8'});if(css.status)throw new Error(css.stderr);
 fs.copyFileSync(path.join(root,'app/admin/admin.css'),path.join(out,'admin.css'));
 const fonts=path.join(root,'.next/static/media');const font=fs.existsSync(fonts)?fs.readdirSync(fonts).find(f=>f.endsWith('.woff2')):null;
 if(font){fs.copyFileSync(path.join(fonts,font),path.join(out,'dm-sans.woff2'));fs.appendFileSync(path.join(out,'styles.css'),'@font-face{font-family:DM Sans;src:url(/dm-sans.woff2) format("woff2");font-weight:100 900}:root{--font-dm-sans:"DM Sans"}');}
 fs.writeFileSync(path.join(out,'index.html'),'<!doctype html><html lang="pt-BR"><head><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="/styles.css"><link rel="stylesheet" href="/admin.css"></head><body><div id="root"></div><script src="/app.js"></script></body></html>');
 const server=http.createServer((req,res)=>{const url=new URL(req.url,'http://localhost');const base=/^\/(images|lancamentos)\//.test(url.pathname)?path.join(root,'public'):out;const file=path.resolve(base,'.'+(url.pathname==='/'?'/index.html':url.pathname));if(!file.startsWith(base+path.sep)||!fs.existsSync(file)){res.writeHead(404);return res.end();}res.setHeader('Content-Type',file.endsWith('.js')?'text/javascript':file.endsWith('.css')?'text/css':file.endsWith('.jpg')?'image/jpeg':file.endsWith('.png')?'image/png':file.endsWith('.woff2')?'font/woff2':'text/html');fs.createReadStream(file).pipe(res);});
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 const executable=process.env.CMS_TEST_BROWSER || 'C:/Program Files/Google/Chrome/Application/chrome.exe';
 let browser;
 try{
  browser=await chromium.launch({executablePath:executable,headless:true});const page=await browser.newPage({viewport:{width:1440,height:1050}});
  await page.route('**/*',route=>route.request().url().startsWith(`http://127.0.0.1:${server.address().port}/`)?route.continue():route.abort());
  const errors=[];page.on('pageerror',error=>errors.push(error.message));
  await page.goto(`http://127.0.0.1:${server.address().port}/`);await page.getByRole('tab',{name:/Dados gerais/}).waitFor();
  const names=await page.locator('form[enctype]').evaluate(form=>Array.from(form.querySelectorAll('[name]')).map(e=>e.name));
  for(const field of ['nome','slug','bairro_nome','cidade','estado','status','construtora_nome','entrega','faixa','metragens','unidades','endereco','latitude','longitude','descricao','descricao2','diferenciais','subtitulo','tipologias','observacao_areas','areas_comuns','localizacao_texto','perguntas','book_nome','pendencias','kenlo_codigo','imovel_id','revisado','capa','capa_existente','galeria','galeria_existente','construtora_logo','construtora_logo_existente','hero_image_source','hero_alignment','hero_text_color','hero_overlay','hero_desktop_x','hero_desktop_y','hero_mobile_x','hero_mobile_y'])assert(names.includes(field),`Missing field ${field}`);
  await page.locator('[name=nome]').fill('The View');await page.locator('[name=endereco]').fill('Londrina');
  await page.getByRole('tab',{name:/Conteúdo/}).click();await page.locator('[name=descricao]').fill('The View em Aurora, Londrina.');
  await page.getByRole('button',{name:'Adicionar item'}).first().click();await page.locator('#editor-panel-2').getByLabel('Nome',{exact:true}).fill('Unidade');await page.getByLabel('Metragem',{exact:true}).fill('26 m²');
  await page.getByRole('tab',{name:/Hero/}).click();await page.locator('[name=hero_desktop_x]').fill('28');await page.getByRole('button',{name:'Mobile',exact:true}).click();await page.locator('[name=hero_mobile_x]').fill('74');
  assert.equal(await page.locator('[name=hero_desktop_x]').inputValue(),'28');
  await page.getByRole('button',{name:'Desktop',exact:true}).click();await page.evaluate(()=>window.scrollTo(0,0));await page.screenshot({path:path.join(out,'hero-desktop.png'),fullPage:true});
  await page.getByRole('tab',{name:/Galeria e mídia/}).click();await page.locator('[name=capa]').setInputFiles(path.join(root,'public/lancamentos/the-view-fachada.jpg'));
  await page.getByRole('tab',{name:/Dados gerais/}).click();assert.equal(await page.locator('[name=endereco]').inputValue(),'Londrina');
  await page.getByRole('button',{name:'Salvar rascunho',exact:true}).click();await page.waitForFunction(()=>window.__submissions?.length===1);
  await page.getByRole('button',{name:'Salvar rascunho',exact:true}).click();await page.waitForFunction(()=>window.__submissions?.length===2);
  const submissions=await page.evaluate(()=>window.__submissions);for(const submitted of submissions){const fields=Object.fromEntries(submitted);assert.equal(fields.capa.name,'the-view-fachada.jpg');assert.equal(fields.endereco,'Londrina');assert.equal(fields.hero_desktop_x,'28');assert.equal(fields.hero_mobile_x,'74');assert.equal(fields.descricao,'The View em Aurora, Londrina.');assert.match(fields.tipologias,/26 m²/);}
  await page.getByRole('button',{name:'Visualizar prévia',exact:true}).click();await page.getByRole('dialog',{name:'Prévia local da landing page'}).waitFor();await page.getByRole('button',{name:'Fechar prévia',exact:true}).click();await page.getByRole('link',{name:'Voltar para lançamentos'}).click();await page.getByRole('dialog',{name:'Alterações não salvas'}).waitFor();await page.getByRole('button',{name:'Continuar editando'}).click();
  await page.setViewportSize({width:390,height:844});await page.getByRole('tab',{name:/Hero/}).click();await page.getByRole('button',{name:'Mobile',exact:true}).click();await page.evaluate(()=>window.scrollTo(0,0));await page.screenshot({path:path.join(out,'hero-mobile.png'),fullPage:true});assert(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth),'Mobile horizontal overflow');
  assert.deepEqual(errors,[]);console.log('PASS: field inventory, tabs, draft retry files, independent hero settings, unsaved navigation, mobile overflow.');console.log('Screenshots:',out);
 } finally {await browser?.close();server.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});


