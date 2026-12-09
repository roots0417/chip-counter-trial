import {createRequire} from 'node:module';
import {readFileSync,writeFileSync,mkdirSync,copyFileSync} from 'node:fs';
import {resolve,join} from 'node:path';
const require=createRequire('/workspace/.chip-tools/package.json'),{build}=require('esbuild'),acorn=require('acorn');
const root=resolve(import.meta.dirname,'..'),old=join(root,'android-recovery/original/assets/www'),out=join(root,'android-recovery/build/assets/www');mkdirSync(out,{recursive:true});
const files=['index.html','style.css','app.js','counter.js','grid.js','trace.js','records.js','pc-transfer.js','barcode.js','barcode-worker.js','vendor/zxing.min.js','vendor/ZXING-LICENSE.txt'];
for(const name of files){const dest=join(out,name);mkdirSync(resolve(dest,'..'),{recursive:true});let s=readFileSync(join(root,name),'utf8');if(name==='app.js')s=s.replaceAll('min-width:900px','min-width:700px')+'\nwindow.addEventListener("chipCounterPause",stopCamera);\n';writeFileSync(dest,s);}
copyFileSync(join(old,'android-export.js'),join(out,'android-export.js'));
const oldBundle=readFileSync(join(old,'app-bundle.js'),'utf8'),marker='(() => {',banner=oldBundle.slice(0,oldBundle.indexOf(marker));if(!banner.includes('apkFixedLayout'))throw Error('APK compatibility banner not recovered');
await build({entryPoints:[join(out,'app.js')],outfile:join(out,'app-bundle.js'),bundle:true,format:'iife',platform:'browser',target:['chrome61','es2017'],banner:{js:banner},footer:{js:'window.__chipCounterReady=true;'}});
acorn.parse(readFileSync(join(out,'app-bundle.js'),'utf8'),{ecmaVersion:2017});
let html=readFileSync(join(out,'index.html'),'utf8').replace(/<script type="module" src="app.js\?v=\d+"><\/script>/,'<script defer src="app-bundle.js"></script>').replace('</head>','<script src="android-export.js"></script></head>').replace('블루 테이프 Sheet 계수 · v0.16','격자·반사 보정 시험 · v0.16').replace('Chip Counter · 시험 계수','Chip Counter Grid Test');writeFileSync(join(out,'index.html'),html);
// Retain recovered APK-specific compatibility and fixed-layout styles.
let oldCSS=readFileSync(join(old,'style.css'),'utf8'),start=oldCSS.indexOf('/* APK-only workstation:');if(start<0)throw Error('Original fixed viewport CSS missing');
let css=readFileSync(join(root,'style.css'),'utf8').replaceAll('dvh','vh').replaceAll('min-width:900px','min-width:700px').replaceAll('max-width:899px','max-width:699px').replaceAll('input:not([type=checkbox],[type=range])','input:not([type=checkbox]):not([type=range])');writeFileSync(join(out,'style.css'),css+'\n'+oldCSS.slice(start));
console.log('Rebuilt compatible APK assets with original native Excel/PC bridge and fixed layout');
