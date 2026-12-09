import {fixture} from '../tests/fixtures.js';
import {mkdirSync,writeFileSync} from 'node:fs';
const out='/workspace/chip-grid-validation';mkdirSync(out,{recursive:true});
for(const [name,opts] of [['full',{}],['partial',{partial:true,target:2201,px:7,py:8}],['reflection',{muted:true,reflection:true,px:7,py:8}],['partial-reflection',{muted:true,reflection:true,partial:true,target:2201,px:7,py:8}],['clipped',{glare:true,px:8,py:8}]]){const f=fixture(opts);writeFileSync(`${out}/${name}.rgba`,f.image.data);writeFileSync(`${out}/${name}.json`,JSON.stringify({width:f.image.width,height:f.image.height,options:f.options,corners:f.corners,holes:[...f.empty]}));}
