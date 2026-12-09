import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {resolve} from 'node:path';
const root=resolve(process.env.CHIP_PUBLIC_DIR||fileURLToPath(new URL('../',import.meta.url)));
const allowed=new Set(['index.html','style.css','app.js','counter.js','grid.js','trace.js','records.js','pc-transfer.js','barcode.js','barcode-worker.js','vendor/zxing.min.js','vendor/ZXING-LICENSE.txt','app-bundle.js','android-export.js']);
createServer(async(req,res)=>{const name=new URL(req.url,'http://localhost').pathname.slice(1)||'index.html';if(!allowed.has(name)){res.writeHead(404);res.end();return;}try{const b=await readFile(resolve(root,name));res.writeHead(200,{'Content-Type':name.endsWith('.html')?'text/html; charset=utf-8':name.endsWith('.css')?'text/css':'text/javascript; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});res.end(b);}catch{res.writeHead(404);res.end();}}).listen(Number(process.env.PORT||8080),'127.0.0.1',()=>console.log('Local validation server ready'));
