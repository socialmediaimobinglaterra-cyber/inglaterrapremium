// Read-only browser integration test. Usage: node tests/pdf-book-photos-browser.cjs path/to/book.pdf
const fs=require('node:fs');const path=require('node:path');const http=require('node:http');const assert=require('node:assert/strict');const {build}=require('esbuild');const {chromium}=require('@playwright/test');
const root=path.resolve(__dirname,'..');const input=path.resolve(process.argv[2]);const out=path.join(root,'tmp','pdf-photo-review');fs.mkdirSync(out,{recursive:true});
(async()=>{
await build({stdin:{contents:`import {embeddedBookImages,bookPhotoCanvas} from '@/lib/pdf-book-photos';
import * as pdfjs from '/pdfjs/build/pdf.mjs';
pdfjs.GlobalWorkerOptions.workerSrc='/pdfjs/build/pdf.worker.mjs';
try {
 const doc=await pdfjs.getDocument({url:'/book.pdf',wasmUrl:'/pdfjs/wasm/'}).promise;
 const rows=[];let total=0;
 for(let n=1;n<=doc.numPages;n++) {
  const page=await doc.getPage(n);const photos=await embeddedBookImages(page,pdfjs.OPS);total+=photos.length;
  for(const [i,photo] of photos.entries()) {
   const canvas=bookPhotoCanvas(photo,500);const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/jpeg',.85));
   if(!blob?.size)throw new Error('Empty image');
   if(n===3){const img=document.createElement('img');img.src=canvas.toDataURL('image/jpeg');img.alt='Página '+n+' imagem '+(i+1);document.body.append(img);}
   canvas.width=canvas.height=0;
  }
  rows.push({page:n,images:photos.length});page.cleanup();
 }
 // Reopen after cleanup, as applying a selection does.
 const page=await doc.getPage(3);const photos=await embeddedBookImages(page,pdfjs.OPS);
 const canvas=bookPhotoCanvas(photos.at(-1),1800);const jpeg=await new Promise(resolve=>canvas.toBlob(resolve,'image/jpeg',.85));
 window.result={pages:doc.numPages,total,rows,uploadBytes:jpeg.size,width:canvas.width,height:canvas.height};
 await doc.destroy();
} catch(error){window.failure=String(error);}`,resolveDir:root,loader:'tsx'},bundle:true,format:'esm',external:['/pdfjs/*'],outfile:path.join(out,'app.js')});
const server=http.createServer((req,res)=>{let file;const url=new URL(req.url,'http://localhost').pathname;if(url==='/book.pdf')file=input;else if(url.startsWith('/pdfjs/'))file=path.join(root,'node_modules/pdfjs-dist',url.slice(7));else if(url==='/app.js')file=path.join(out,'app.js');else {res.setHeader('Content-Type','text/html');return res.end('<html><body><script type="module" src="/app.js"></script></body></html>')}
res.setHeader('Content-Type',file.endsWith('.wasm')?'application/wasm':/\.m?js$/.test(file)?'text/javascript':'application/pdf');fs.createReadStream(file).on('error',()=>{res.statusCode=404;res.end()}).pipe(res);});
await new Promise(r=>server.listen(0,'127.0.0.1',r));let browser;
try {browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});const page=await browser.newPage();const base='http://127.0.0.1:'+server.address().port;await page.route('**/*',r=>r.request().url().startsWith(base)?r.continue():r.abort());const errors=[];page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(/Unable to decode|OpenJPEG failed|instantiateWasm/.test(m.text()))errors.push(m.text())});await page.goto(base);await page.waitForFunction(()=>window.result||window.failure,{},{timeout:120000});const result=await page.evaluate(()=>({result:window.result,failure:window.failure}));assert(!result.failure,result.failure);assert.deepEqual(errors,[]);assert(result.result.total>0);assert(result.result.uploadBytes<3*1024*1024);await page.screenshot({path:path.join(out,'page-3-extracted.png')});console.log(JSON.stringify(result.result));}finally{await browser?.close();server.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
