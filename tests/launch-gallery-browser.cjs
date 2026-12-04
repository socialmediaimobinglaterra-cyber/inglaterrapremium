// Isolated UI checks: server actions are substituted at bundle time; all remote
// traffic is blocked. This harness is never an application route or deployment.
const fs=require('node:fs');const path=require('node:path');const http=require('node:http');
const assert=require('node:assert/strict');const {spawnSync}=require('node:child_process');
const {build}=require('esbuild');const {chromium}=require('@playwright/test');
const root=path.resolve(__dirname,'..');const out=path.join(root,'tmp','launch-gallery-review');
fs.mkdirSync(out,{recursive:true});
const entry=`import React from 'react';import {createRoot} from 'react-dom/client';
import {LandingGallery} from '@/components/lancamentos/LandingGallery';
import {LancamentoHero} from '@/components/lancamentos/LancamentoHero';
import {HeaderClient} from '@/components/layout/HeaderClient';
import {normalizeHeroSettings} from '@/lib/lancamento-hero';
const images=Array.from({length:Number(new URLSearchParams(location.search).get('count') || 5)},(_,i)=>({url:'/lancamentos/the-view-fachada.jpg',alt:'THE VIEW – foto '+(i+1)}));
createRoot(document.getElementById('root')).render(<><HeaderClient condominios={[]} lancamentos={[]}/><div><main className="bg-offwhite pb-20"><LancamentoHero nome="The View" status="Lançamento" bairro="Aurora" cidade="Londrina" construtoraNome="DAJ" image="/lancamentos/the-view-fachada.jpg" alt="Fachada" settings={normalizeHeroSettings({})}/><section id="gallery" className="site-container py-12"><h2>Conheça os ambientes.</h2><LandingGallery images={images}/></section></main></div></>);`;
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
  const base=`http://127.0.0.1:${server.address().port}`;await page.goto(base);
  await page.locator('[aria-label="Apresentação do The View"]').waitFor();
  await page.waitForTimeout(200);
  const gap=await page.evaluate(()=>document.querySelector('[aria-label="Apresentação do The View"]').getBoundingClientRect().top-document.querySelector('nav').getBoundingClientRect().bottom);
  console.log('HEADER GAP',gap);
  const grid=page.locator('[aria-label="Fotografias do empreendimento"]');
  assert.equal(await grid.locator('button:visible').count(),4);
  assert.equal(await grid.evaluate(el=>getComputedStyle(el).gap),'8px');
  await page.getByRole('button',{name:'Ver todas as fotos'}).click();
  await page.getByRole('dialog').waitFor();assert(await page.getByRole('dialog').getByText('1 / 5',{exact:true}).count());
  await page.keyboard.press('ArrowLeft');assert(await page.getByRole('dialog').getByText('5 / 5',{exact:true}).count());
  assert.equal(await page.getByRole('dialog').locator('img').first().evaluate(el=>getComputedStyle(el).objectFit),'contain');
  await page.keyboard.press('Escape');assert.equal(await page.getByRole('dialog').count(),0);
  for(const count of [1,2,3,4]){await page.goto(base+'/?count='+count);await grid.waitFor();assert.equal(await grid.locator('button:visible').count(),count);}
  await page.setViewportSize({width:390,height:844});await page.goto(base);await grid.waitFor();assert.equal(await grid.locator('button:visible').count(),3);
  assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  await page.getByRole('button',{name:'Ver todas as fotos'}).click();
  const photo=page.getByRole('dialog').locator('img').first();
  await photo.evaluate(el=>{el.dispatchEvent(new TouchEvent('touchstart',{bubbles:true,touches:[new Touch({identifier:1,target:el,clientX:300})]}));el.dispatchEvent(new TouchEvent('touchend',{bubbles:true,changedTouches:[new Touch({identifier:1,target:el,clientX:100})]}));});
  assert(await page.getByRole('dialog').getByText('2 / 5',{exact:true}).count());
  assert.deepEqual(errors,[]);console.log('PASS: responsive mosaic counts, 8px gap, complete lightbox, keyboard and swipe.');
 } finally {await browser?.close();server.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});


