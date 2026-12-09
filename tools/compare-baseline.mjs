import {readFileSync} from 'node:fs';
import {fixture} from '../tests/fixtures.js';
import * as fixed from '../counter.js';
const baseline=await import('data:text/javascript;base64,'+readFileSync('/workspace/chip-recovery-v015/counter.js').toString('base64'));
for(const partial of [false,true]){
 const f=fixture({target:partial?2201:2500,partial,reflection:true,muted:true,px:7,py:8});
 for(const [name,m]of [['v0.15',baseline],['grid-test-v0.16',fixed]]){const start=performance.now();let result;try{const outline=m.findSheet(f.image,f.options),grid=m.refinePartialGrid(f.image,outline,f.options);result=m.summarize(m.analyze(f.image,grid,f.options));}catch(e){result={error:e.message};}console.log(JSON.stringify({version:name,partial,syntheticVacancies:f.empty.size,ms:Math.round(performance.now()-start),result}));}
}
