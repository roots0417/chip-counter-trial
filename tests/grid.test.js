import test from 'node:test';
import assert from 'node:assert/strict';
import {findSheet,refinePartialGrid,analyze,summarize,inspectionRows,activeCell,projector,solve} from '../counter.js';
import {fixture} from './fixtures.js';
test('2201 partial slots include only one top-left slot plus 44 full bottom rows',()=>{let n=0;for(let r=0;r<45;r++)for(let c=0;c<50;c++){const a=activeCell(r,c,50,45,2201,'left');if(r===0)assert.equal(a,c===0);n+=a;}assert.equal(n,2201);});
for(const cfg of [
 {name:'small square 50x50',px:5,py:5},
 {name:'large square 57x57',cols:57,rows:57,target:3249,px:10,py:10},
 {name:'rectangular pitch 51x60',cols:51,rows:60,target:3060,px:5,py:9,gap:.3},
 {name:'partial left singleton',target:2201,partial:true,px:7,py:8},
 {name:'partial right singleton',target:2201,partial:true,side:'right',px:8,py:6},
 {name:'partial tilted perspective',target:2201,partial:true,px:7,py:9,tilt:13,perspective:10},
 {name:'different pitch and camera scale',cols:32,rows:28,target:896,px:12,py:17,tilt:10,perspective:12},
 {name:'wider seams',target:2201,partial:true,px:6,py:7,gap:.3}
])test(cfg.name,()=>{const f=fixture(cfg),initial=findSheet(f.image,f.options),found=refinePartialGrid(f.image,initial,f.options),cells=analyze(f.image,found,f.options),s=summarize(cells);console.log(cfg.name,{grid:found.gridFit,summary:s,initial,found:[...found]});assert.equal(s.target,f.options.target);assert.equal(s.empty,f.empty.size);assert.equal(s.unsure,0);assert.equal(s.chips,f.options.target-f.empty.size);assert.equal(found.gridFit?.method,'chip-centers');const actual=projector(f.corners),fit=projector(found);let max=0;for(let r=1;r<f.used;r+=3)for(let c=0;c<f.options.cols;c+=3){const a=actual((c+.5)/f.options.cols,(r+.5)/f.used),b=fit((c+.5)/f.options.cols,(r+.5)/f.used);max=Math.max(max,Math.hypot((a.x-b.x)/cfg.px,(a.y-b.y)/cfg.py));}assert.ok(max<.3,'center alignment error '+max);});
test('refits pitch and phase when outline is off by most of a row',()=>{const f=fixture({target:2201,partial:true,px:8,py:8,tilt:8,perspective:6}),bad=f.corners.map((p,i)=>({x:p.x+(i===0||i===3?-1:2),y:p.y+(i<2?5:-2)})),found=refinePartialGrid(f.image,bad,f.options),s=summarize(analyze(f.image,found,f.options));console.log('displaced',{grid:found.gridFit,summary:s});assert.equal(s.empty,35);assert.equal(s.unsure,0);});

test('subpixel seams do not fabricate observed chip centers',()=>{const f=fixture({cols:51,rows:60,target:3060,px:5,py:9,gap:.18}),initial=findSheet(f.image,f.options),found=refinePartialGrid(f.image,initial,f.options),s=summarize(analyze(f.image,found,f.options));assert.equal(found.gridFit?.method,undefined);assert.equal(s.empty,35);assert.equal(s.unsure,0);});

for(const partial of [false,true])test(`outer reflection does not become sheet or color reference (partial=${partial})`,()=>{const f=fixture({target:partial?2201:2500,partial,px:7,py:8,reflection:true}),initial=findSheet(f.image,f.options),found=refinePartialGrid(f.image,initial,f.options),s=summarize(analyze(f.image,found,f.options));console.log('reflection',{partial,summary:s,grid:found.gridFit});assert.equal(s.target,f.options.target);assert.equal(s.empty,35);assert.equal(s.unsure,0);assert.equal(found.gridFit?.method,'chip-centers');});
test('clipped highlights inside cells remain uncertain instead of invented vacancies',()=>{const f=fixture({px:8,py:8,glare:true}),found=refinePartialGrid(f.image,findSheet(f.image,f.options),f.options),s=summarize(analyze(f.image,found,f.options));assert.equal(s.empty,35);assert.ok(s.unsure>=4);});

for(const partial of [false,true])test(`muted chips plus outer glare must not lock onto reflection (partial=${partial})`,()=>{const f=fixture({target:partial?2201:2500,partial,muted:true,reflection:true,px:7,py:8}),initial=findSheet(f.image,f.options),found=refinePartialGrid(f.image,initial,f.options),s=summarize(analyze(f.image,found,f.options));console.log('muted reflection',{summary:s,initial,grid:found.gridFit});assert.equal(s.empty,35);assert.equal(s.unsure,0);assert.equal(found.gridFit?.method,'chip-centers');});
