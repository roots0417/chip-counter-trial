const {chromium}=require('/workspace/.chip-tools/node_modules/playwright');
const fs=require('fs'),assert=require('node:assert/strict');
(async()=>{const b=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox','--use-fake-ui-for-media-stream','--use-fake-device-for-media-stream','--use-file-for-fake-video-capture=/workspace/chip-grid-validation/camera.y4m']});
for(const apk of [false,true])for(const name of ['full','partial','reflection','partial-reflection','clipped']){
 const p=await b.newPage({viewport:{width:1280,height:714}}),errors=[];p.on('pageerror',e=>errors.push(e.message));await p.goto(`http://127.0.0.1:${apk?8081:8080}`);if(apk)await p.waitForFunction(()=>window.__chipCounterReady);await p.waitForFunction(()=>document.getElementById('traceStatus').textContent.includes('브라우저'));
 await p.locator('#model').fill('합성 검증 '+name);await p.locator('#sheetCode').fill('SYNTHETIC-'+name);await p.locator('#sheetCode').dispatchEvent('change');
 if(name.startsWith('partial')){await p.locator('#partial').check();await p.locator('#target').fill('2201');await p.locator('#target').dispatchEvent('change');}
 await p.locator('#file').setInputFiles('/workspace/chip-grid-validation/'+name+'.png');await p.waitForFunction(()=>document.getElementById('emptyCount').textContent==='35',null,{timeout:15000});
 assert.equal(await p.locator('#targetCount').textContent(),name.startsWith('partial')?'2,201':'2,500');
 if(name==='clipped'){assert.ok(Number(await p.locator('#unsureCount').textContent())>=4);assert.ok(await p.locator('#saveMeasurement').isDisabled());}else{assert.equal(await p.locator('#unsureCount').textContent(),'0');await p.waitForFunction(()=>!document.getElementById('saveMeasurement').disabled);}
 if(name==='full'){
  await p.locator('#reviewOpen').click();await p.waitForFunction(()=>document.getElementById('reviewDialog').open);assert.ok(await p.locator('#nudgeLeft').isVisible());
  const a=await p.locator('#canvas').boundingBox(),meta=JSON.parse(fs.readFileSync('/workspace/chip-grid-validation/full.json'));const x=meta.corners[0].x+8.5*7,y=meta.corners[0].y+3.5*7;
  await p.locator('#edit').selectOption('occupied');await p.mouse.click(a.x+x/meta.width*a.width,a.y+y/meta.height*a.height);await p.waitForFunction(()=>document.getElementById('emptyCount').textContent==='34');await p.locator('#reviewClose').click();
  await p.locator('#saveMeasurement').click();await p.waitForFunction(()=>document.getElementById('recordCount').textContent==='1');await p.locator('#showRecords').click();await p.waitForFunction(()=>document.getElementById('recordsDialog').open);assert.match(await p.locator('#recordsBody').textContent(),/SYNTHETIC-full/);assert.match(await p.locator('#recordsBody').textContent(),/2466/);await p.locator('#closeRecords').click();
  await p.locator('#camera').click();await p.waitForFunction(()=>!document.getElementById('capture').disabled);await p.locator('#capture').click();await p.waitForFunction(()=>document.getElementById('emptyCount').textContent==='35');assert.ok(await p.locator('#viewer').isVisible());assert.ok(await p.locator('#cameraFrame').isVisible());
  if(apk){const layout=await p.evaluate(()=>{const c=document.getElementById('capture').getBoundingClientRect(),s=document.getElementById('saveMeasurement').getBoundingClientRect();return {page:document.documentElement.scrollHeight,h:innerHeight,captureBottom:c.bottom,saveBottom:s.bottom}});assert.ok(layout.page<=layout.h+1);assert.ok(layout.captureBottom<=layout.h&&layout.saveBottom<=layout.h);}
 }
 if(name==='partial-reflection')await p.screenshot({path:`/workspace/chip-grid-validation/${apk?'apk':'web'}-partial-reflection.png`});
 assert.deepEqual(errors,[]);console.log('PASS',apk?'APK assets':'web',name);await p.close();
}
await b.close();})().catch(e=>{console.error(e);process.exit(1)});
