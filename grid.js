// Fit a projective lattice to observed chip centers, independently in both axes.
// No chip pitch in image pixels is assumed. User-entered counts determine the mask.
const stableMean=a=>{const m=median(a),v=a.filter(x=>Math.abs(x-m)<.25);return v.reduce((s,x)=>s+x,0)/v.length;};
const median=a=>{const b=a.slice().sort((x,y)=>x-y);return b[Math.floor(b.length/2)];};
function phase(values){let x=0,y=0;for(const v of values){x+=Math.cos(v*2*Math.PI);y+=Math.sin(v*2*Math.PI);}return {value:Math.atan2(y,x)/(2*Math.PI),coherence:Math.hypot(x,y)/values.length};}
function active(r,c,cols,rows,target,side){const b=rows-1-r,f=Math.floor(target/cols),n=target%cols;return r>=0&&r<rows&&c>=0&&c<cols&&(b<f||(b===f&&(side==='right'?c>=cols-n:c<n)));}
export function fitChipGrid(image,corners,options,helpers){
 const {projector,solve,validCorners}=helpers,cols=options.cols,rows=options.partial?Math.ceil(options.target/cols):options.rows,target=options.target,side=options.side||'left';
 if(cols<4||rows<4)return corners;
 const map=projector(corners),density=8,pad=2,w=(cols+pad*2)*density,h=(rows+pad*2)*density;
 if(w*h>3200000)return corners;
 const field=new Float32Array(w*h),samples=[];
 // Rectification is only a search coordinate system; final corners are refit in image space.
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  const p=map(((x+.5)/density-pad)/cols,((y+.5)/density-pad)/rows);
  const ix=Math.round(p.x),iy=Math.round(p.y);let v=-1;
  if(ix>=0&&iy>=0&&ix<image.width&&iy<image.height){const k=(iy*image.width+ix)*4,r=image.data[k],g=image.data[k+1],b=image.data[k+2];v=(g-b)/Math.max(1,r+g+b);}
  field[y*w+x]=v;if(x%3===0&&y%3===0&&v>-.99)samples.push(v);
 }
 samples.sort((a,b)=>a-b);if(!samples.length)return corners;
 const low=samples[Math.floor(samples.length*.1)],high=samples[Math.floor(samples.length*.85)];
 if(high-low<.018)return corners;
 const cutoff=low+(high-low)*.55,mask=new Uint8Array(field.length),queue=new Int32Array(field.length),points=[];
 for(let i=0;i<field.length;i++)mask[i]=field[i]>cutoff?1:0;
 for(let i=0;i<mask.length;i++){
  if(!mask[i])continue;let head=0,tail=1,weight=0,sx=0,sy=0,minX=w,minY=h,maxX=0,maxY=0;queue[0]=i;mask[i]=0;
  while(head<tail){const n=queue[head++],x=n%w,y=(n/w)|0,f=Math.max(.0001,field[n]-cutoff);weight+=f;sx+=(x+.5)*f;sy+=(y+.5)*f;minX=Math.min(minX,x);maxX=Math.max(maxX,x);minY=Math.min(minY,y);maxY=Math.max(maxY,y);
   for(let d=0;d<4;d++){const k=d===0?(x>0?n-1:-1):d===1?(x<w-1?n+1:-1):d===2?(y>0?n-w:-1):(y<h-1?n+w:-1);if(k>=0&&mask[k]){mask[k]=0;queue[tail++]=k;}}
  }
  const bw=maxX-minX+1,bh=maxY-minY+1;
  if(tail<density*density*.06||tail>density*density*1.75||bw<density*.2||bh<density*.2||bw>density*1.65||bh>density*1.65)continue;
  const x=sx/weight/density-pad,y=sy/weight/density-pad;
  if(x<-.8||x>cols+.8||y< -1.6||y>rows+.8)continue;
  points.push({x,y,area:tail});
 }
 if(points.length<Math.max(24,Math.min(cols*rows*.12,100)))return corners;
 const buckets=new Map();for(const p of points){const key=`${Math.floor(p.x)},${Math.floor(p.y)}`;if(!buckets.has(key))buckets.set(key,[]);buckets.get(key).push(p);}
 const horizontal=[],vertical=[];
 for(const p of points){let hp=null,vp=null;const ix=Math.floor(p.x),iy=Math.floor(p.y);
  for(let dy=-2;dy<=2;dy++)for(let dx=-2;dx<=2;dx++)for(const q of buckets.get(`${ix+dx},${iy+dy}`)||[]){const x=q.x-p.x,y=q.y-p.y;
   if(x>.55&&x<1.6&&Math.abs(y)<.4&&(!hp||x<hp[0]))hp=[x,y];
   if(y>.55&&y<1.6&&Math.abs(x)<.4&&(!vp||y<vp[1]))vp=[x,y];
  }
  if(hp)horizontal.push(hp);if(vp)vertical.push(vp);
 }
 if(horizontal.length<16||vertical.length<16)return corners;
 const bx=[stableMean(horizontal.map(p=>p[0])),stableMean(horizontal.map(p=>p[1]))],by=[stableMean(vertical.map(p=>p[0])),stableMean(vertical.map(p=>p[1]))],det=bx[0]*by[1]-bx[1]*by[0];
 if(det<.35)return corners;
 for(const p of points){p.tx=(p.x*by[1]-p.y*by[0])/det;p.ty=(p.y*bx[0]-p.x*bx[1])/det;}
 const px=phase(points.map(p=>p.tx)),py=phase(points.map(p=>p.ty));
 if(px.coherence<.3||py.coherence<.3){corners.gridFit={unreliable:true,reason:'반복 격자의 위치가 일치하지 않습니다.'};return corners;}
 for(const p of points){p.ix=Math.round(p.tx-px.value);p.iy=Math.round(p.ty-py.value);p.phaseError=Math.hypot(p.tx-px.value-p.ix,p.ty-py.value-p.iy);}
 const evidence=points.filter(p=>p.phaseError<.30),xBase=Math.round(.5-px.value),yBase=Math.round(.5-py.value);let best=null;
 // Anchor all rows, including a one-chip partial top row, against the dense bottom rows.
 for(let dy=-3;dy<=3;dy++)for(let dx=-3;dx<=3;dx++){
  const ox=xBase+dx,oy=yBase+dy;let score=0;
  for(const p of evidence){const r=p.iy-oy,c=p.ix-ox;score+=active(r,c,cols,rows,target,side)?1:-1.25;}
  score-=.04*(dx*dx+dy*dy);
  if(!best||score>best.score)best={score,ox,oy};
 }
 let assigned=evidence.filter(p=>active(p.iy-best.oy,p.ix-best.ox,cols,rows,target,side));
 if(assigned.length<24)return corners;
 for(const p of assigned){p.u=(p.ix-best.ox+.5)/cols;p.v=(p.iy-best.oy+.5)/rows;const q=map(p.x/cols,p.y/rows);p.px=q.x/image.width;p.py=q.y/image.height;}
 function fit(list){const a=Array.from({length:8},()=>new Array(8).fill(0)),b=new Array(8).fill(0);for(const p of list){const {u,v,px:x,py:y}=p;for(const [row,value] of [[[u,v,1,0,0,0,-u*x,-v*x],x],[[0,0,0,u,v,1,-u*y,-v*y],y]])for(let i=0;i<8;i++){b[i]+=row[i]*value;for(let j=0;j<8;j++)a[i][j]+=row[i]*row[j];}}
  const c=solve(a,b);return (u,v)=>{const d=c[6]*u+c[7]*v+1;return {x:(c[0]*u+c[1]*v+c[2])/d*image.width,y:(c[3]*u+c[4]*v+c[5])/d*image.height};};
 }
 let fitted;
 try{for(let pass=0;pass<3;pass++){fitted=fit(assigned);const errors=assigned.map(p=>{const q=fitted(p.u,p.v);return Math.hypot((q.x/image.width-p.px)*image.width,(q.y/image.height-p.py)*image.height);});const mid=median(errors),mad=median(errors.map(v=>Math.abs(v-mid))),limit=Math.max(1,mid+3*Math.max(.1,mad));const keep=assigned.filter((p,i)=>errors[i]<=limit);if(keep.length<24||keep.length===assigned.length)break;assigned=keep;}}catch{return corners;}
 const result=[fitted(0,0),fitted(1,0),fitted(1,1),fitted(0,1)];
 if(!validCorners(result,image.width,image.height))return corners;
 const occupiedColumns=new Set(assigned.map(p=>p.ix-best.ox)),occupiedRows=new Set(assigned.map(p=>p.iy-best.oy));
 if(occupiedColumns.size<Math.min(cols*.65,cols-1)||occupiedRows.size<Math.min(rows*.65,rows-1))return corners;
 const pitchX=(Math.hypot(result[1].x-result[0].x,result[1].y-result[0].y)+Math.hypot(result[2].x-result[3].x,result[2].y-result[3].y))/(2*cols),pitchY=(Math.hypot(result[3].x-result[0].x,result[3].y-result[0].y)+Math.hypot(result[2].x-result[1].x,result[2].y-result[1].y))/(2*rows);
 const rms=Math.sqrt(assigned.reduce((s,p)=>{const q=fitted(p.u,p.v);return s+((q.x-p.px*image.width)/pitchX)**2+((q.y-p.py*image.height)/pitchY)**2;},0)/assigned.length);
 if(rms>.22)return corners;
 result.gridFit={method:'chip-centers',inliers:assigned.length,pitchX,pitchY,rms,coherenceX:px.coherence,coherenceY:py.coherence};
 return result;
}
