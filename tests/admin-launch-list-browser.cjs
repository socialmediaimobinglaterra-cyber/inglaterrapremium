// Isolated UI checks: server actions are substituted at bundle time; all remote
// traffic is blocked. This harness is never an application route or deployment.
const fs=require('node:fs');const path=require('node:path');const http=require('node:http');
const assert=require('node:assert/strict');const {spawnSync}=require('node:child_process');
const {build}=require('esbuild');const {chromium}=require('@playwright/test');
const root=path.resolve(__dirname,'..');const out=path.join(root,'tmp','cms-launch-list-review');
fs.mkdirSync(out,{recursive:true});
const entry=`import React from 'react';import {createRoot} from 'react-dom/client';
import {LaunchList} from '${path.join(root,'components/admin/LaunchList.tsx').replaceAll('\\','/')}';
const launches=Array.from({length:25},(_,i)=>({id:String(i+1),nome:i===0?'The View':'Registro de teste '+(i+1),slug:'test-'+i,ativo:i%2===0,bairro:null,cidade:'',status:null,image:null}));
createRoot(document.getElementById('root')).render(<div className="admin-cms"><div className="cms-workspace"><LaunchList launches={launches}/></div></div>);`;
(async()=>{
 await build({stdin:{contents:entry,resolveDir:root,loader:'tsx'},bundle:true,jsx:'automatic',platform:'browser',outfile:path.join(out,'app.js'),plugins:[{name:'isolated-services',setup(b){
  b.onResolve({filter:/^@\/app\/admin\/.*actions$|^next\/navigation$|^next\/link$|^next\/image$/},args=>({path:args.path,namespace:'mock'}));
  b.onLoad({filter:/.*/,namespace:'mock'},args=>({loader:'jsx',resolveDir:root,contents:args.path==='next/navigation'?`export function usePathname(){return '/admin/lancamentos/novo'};export function useRouter(){return {refresh(){}}}`:args.path==='next/link'?`import React from 'react';export default function Link(p){return <a {...p}/>}`:args.path==='next/image'?`import React from 'react';export default function Image({fill,priority,quality,sizes,...p}){return <img {...p} style={{position:'absolute',inset:0,width:'100%',height:'100%'}}/>}`:`export async function deleteLancamentoAction(){};export async function publishSavedLancamentoAction(){return {}};export async function logoutAction(){};export async function saveLancamentoAction(previous,data){window.__submissions??=[];window.__submissions.push([...data.entries()].map(([key,value])=>[key,value instanceof File?{name:value.name,size:value.size}:value]));return {error:'Confira os dados antes de publicar.'}}` }));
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
  await page.goto(`http://127.0.0.1:${server.address().port}/`);
  const more=page.getByRole('button',{name:'Mais ações de The View',exact:true});
  await more.click();const menu=page.getByRole('menu');await menu.waitFor();
  assert.equal(await menu.evaluate(el=>el.getBoundingClientRect().width),212);
  assert.equal(await menu.getByRole('menuitem').count(),2);
  assert.equal(await menu.getByRole('menuitem').first().evaluate(el=>getComputedStyle(el).borderWidth),'0px');
  await page.screenshot({path:path.join(out,'dropdown-desktop.png'),fullPage:false});
  await page.keyboard.press('ArrowDown');assert.equal(await page.evaluate(()=>document.activeElement.textContent),'Retirar do ar');
  await page.keyboard.press('Escape');assert.equal(await menu.count(),0);assert(await more.evaluate(el=>el===document.activeElement));
  await more.click();await page.getByRole('menuitem',{name:'Retirar do ar'}).click();assert.equal(await menu.count(),0);await page.getByRole('dialog',{name:'Retirar do ar',exact:true}).waitFor();await page.getByRole('button',{name:'Cancelar',exact:true}).click();
  await more.click();await page.getByLabel('Buscar empreendimento').click();assert.equal(await menu.count(),0);
  const cards=page.locator('.cms-launch-card');await cards.first().waitFor();
  assert.equal(await cards.count(),12);
  const columns=await page.locator('.cms-launch-grid').evaluate(el=>getComputedStyle(el).gridTemplateColumns.split(' ').length);assert.equal(columns,4);
  await page.getByRole('button',{name:'Página 3',exact:true}).click();assert.equal(await cards.count(),1);
  const sizes=await page.locator('.cms-launch-grid').evaluate(el=>({container:el.getBoundingClientRect().width,card:el.firstElementChild.getBoundingClientRect().width,left:el.firstElementChild.getBoundingClientRect().left-el.getBoundingClientRect().left}));assert(sizes.card<sizes.container*.27);assert.equal(sizes.left,0);
  await page.getByRole('button',{name:'Linhas',exact:true}).click();assert.equal(await cards.count(),1);assert(await page.locator('.cms-launch-rows').count());
  await page.getByRole('button',{name:'Anterior',exact:true}).click();assert.equal(await cards.count(),12);
  await page.getByLabel('Filtrar por publicação').selectOption('draft');assert.equal(await cards.count(),12);assert.equal(await page.locator('[aria-current="page"]').textContent(),'1');
  await page.getByLabel('Buscar empreendimento').fill('The View');assert.equal(await cards.count(),0);
  await page.getByLabel('Filtrar por publicação').selectOption('all');assert.equal(await cards.count(),1);
  await page.getByRole('button',{name:'Cards',exact:true}).click();
  await page.screenshot({path:path.join(out,'single-card.png'),fullPage:true});
  await page.setViewportSize({width:390,height:844});assert(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth));
  await page.getByRole('button',{name:'Linhas',exact:true}).click();assert(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth));
  await page.getByRole('button',{name:'Mais ações de The View',exact:true}).click();await page.getByRole('menu').waitFor();
  const bounds=await page.getByRole('menu').boundingBox();assert(bounds.x>=8);assert(bounds.x+bounds.width<=390-8);assert(bounds.y>=8);assert(bounds.y+bounds.height<=844-8);
  await page.screenshot({path:path.join(out,'dropdown-mobile.png'),fullPage:false});await page.keyboard.press('Escape');
  assert.deepEqual(errors,[]);console.log('PASS: four columns, lone-card width/alignment, 12 items per page, cards/rows, filters reset page, mobile overflow.');
 } finally {await browser?.close();server.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});


