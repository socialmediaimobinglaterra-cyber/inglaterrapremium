// Isolated browser validation: vendor scripts are intercepted, no analytics is sent.
const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');
const assert = require('node:assert/strict');
const { build } = require('esbuild');
const { chromium } = require('@playwright/test');
const root = path.resolve(__dirname, '..');
const out = path.join(root, 'tmp', 'ga4-test');
fs.mkdirSync(out, { recursive: true });
(async () => {
  await build({ stdin: { contents: `import React from 'react'; import {createRoot} from 'react-dom/client'; import {GoogleAnalytics,CookiePreferences} from './components/analytics/GoogleAnalytics'; import {trackGoogleEvent} from './lib/google-analytics-client'; window.testEvent=trackGoogleEvent; createRoot(document.getElementById('root')).render(<React.StrictMode><CookiePreferences/><GoogleAnalytics measurementId="G-TEST123" hostname="127.0.0.1"/></React.StrictMode>);`, resolveDir: root, loader: 'tsx' }, bundle: true, jsx: 'automatic', outfile: path.join(out, 'app.js'), plugins: [{ name: 'navigation', setup(b) { b.onResolve({filter: /^next\/navigation$/}, () => ({path:'navigation', namespace:'mock'})); b.onLoad({filter:/.*/,namespace:'mock'}, () => ({resolveDir:root,loader:'js',contents:`import {useSyncExternalStore} from 'react'; export function usePathname(){return useSyncExternalStore(cb=>{window.addEventListener('popstate',cb);return ()=>window.removeEventListener('popstate',cb)},()=>location.pathname)}`})); } }] });
  const server = http.createServer((req,res) => { res.setHeader('Content-Type', req.url === '/app.js' ? 'application/javascript' : 'text/html'); res.end(req.url === '/app.js' ? fs.readFileSync(path.join(out,'app.js')) : '<html><body><main data-analytics-property="CA123" data-analytics-neighborhood="Gleba Palhano" data-analytics-type="Casa"></main><a href="https://wa.me/5543999999999?text=private">Contato</a><div id="root"></div><script src="/app.js"></script></body></html>'); });
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  let browser;
  try {
    const executable = ['C:/Program Files/Google/Chrome/Application/chrome.exe','C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'].find(fs.existsSync);
    browser = await chromium.launch({headless:true, executablePath:executable});
    const page = await browser.newPage();
    const vendors = [];
    await page.route('**/*', route => { const url = route.request().url(); if (url.startsWith('http://127.0.0.1:')) return route.continue(); vendors.push(url); return route.fulfill({body:'',contentType:'application/javascript'}); });
    const origin = `http://127.0.0.1:${server.address().port}`;
    await page.goto(origin + '/imoveis/casa?q=secret%40email.com');
    await page.getByRole('button',{name:'Recusar cookies'}).click();
    assert.equal(vendors.length,0);
    await page.reload();
    await page.getByRole('button',{name:'Preferências de cookies'}).click();
    await page.getByRole('button',{name:'Aceitar cookies'}).click();
    await page.waitForFunction(()=>window.dataLayer?.some(args=>args[1]==='page_view'));
    await page.waitForFunction(()=>document.querySelectorAll('script[src*="googletagmanager"]').length===1);
    const events = () => page.evaluate(()=>window.dataLayer.filter(args=>args[0]==='event').map(args=>Array.from(args)));
    assert.equal((await events()).filter(e=>e[1]==='page_view').length,1);
    assert.equal((await events()).filter(e=>e[1]==='view_property').length,1);
    assert(!(JSON.stringify(await events())).includes('secret'));
    await page.evaluate(()=>{window.testEvent('generate_lead',{journey:'compra'},'one');window.testEvent('generate_lead',{journey:'compra'},'one')});
    assert.equal((await events()).filter(e=>e[1]==='generate_lead').length,1);
    await page.evaluate(()=>{history.pushState({},'', '/imoveis/segunda');window.dispatchEvent(new PopStateEvent('popstate'));});
    await page.waitForFunction(()=>window.dataLayer.filter(args=>args[1]==='page_view').length===2);
    await page.getByRole('button',{name:'Preferências de cookies'}).click();
    await Promise.all([page.waitForNavigation(),page.getByRole('button',{name:'Recusar cookies'}).click()]);
    assert.equal(await page.evaluate(()=>window.dataLayer?.length ?? 0),0);
    console.log('PASS: denial, persistent consent, one tag/pageview under StrictMode, property views, sanitized URLs, deduplication, SPA navigation and revocation. Vendor traffic intercepted.');
  } finally { await browser?.close(); await new Promise(resolve=>server.close(resolve)); }
})().catch(error=>{console.error(error);process.exitCode=1;});
