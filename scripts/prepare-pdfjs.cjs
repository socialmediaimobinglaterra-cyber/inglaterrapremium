// Serve the decoder files from the installed PDF.js version on our own origin.
const fs=require('node:fs');const path=require('node:path');
const target=path.join(process.cwd(),'public','pdfjs','wasm');
fs.mkdirSync(target,{recursive:true});
fs.cpSync(path.join(path.dirname(require.resolve('pdfjs-dist/package.json')),'wasm'),target,{recursive:true});
