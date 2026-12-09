import {inspectionRows,activeCell,solve} from '../counter.js';
export function fixture({cols=50,rows=50,target=2500,partial=false,side='left',px=7,py=7,tilt=0,perspective=0,gap=.18,width=900,height=900,holes=35,reflection=false,glare=false,muted=false}={}){
 const used=inspectionRows(cols,rows,target,partial),rw=cols*px,rh=used*py,x0=(width-rw)/2,y0=(height-rh)/2;
 const corners=[{x:x0+perspective,y:y0},{x:x0+rw,y:y0+tilt},{x:x0+rw-perspective,y:y0+rh},{x:x0,y:y0+rh-tilt}];
 const matrix=[],values=[];for(let i=0;i<4;i++){const {x,y}=corners[i],[u,v]=[[0,0],[1,0],[1,1],[0,1]][i];matrix.push([x,y,1,0,0,0,-x*u,-y*u]);values.push(u);matrix.push([0,0,0,x,y,1,-x*v,-y*v]);values.push(v);}const h=solve(matrix,values),data=new Uint8ClampedArray(width*height*4),empty=new Set();
 // A contiguous vacancy run and scattered vacancies, never force the output count.
 let attempts=0;while(empty.size<holes&&attempts<cols*used*2){const n=attempts<Math.min(holes,12)?cols*3+8+attempts:(attempts*113+cols*7)%(cols*used),r=Math.floor(n/cols),c=n%cols;attempts++;if(activeCell(r,c,cols,used,target,side))empty.add(n);}
 for(let y=0;y<height;y++)for(let x=0;x<width;x++){
  const n=(y*width+x)*4;data[n]=78;data[n+1]=muted?120:145;data[n+2]=205;data[n+3]=255;if(reflection&&x<width*.24){data[n]=245;data[n+1]=247;data[n+2]=249;}
  const d=h[6]*x+h[7]*y+1,u=(h[0]*x+h[1]*y+h[2])/d,v=(h[3]*x+h[4]*y+h[5])/d;if(u<0||v<0||u>=1||v>=1)continue;
  const gx=u*cols,gy=v*used,c=Math.floor(gx),r=Math.floor(gy),fx=gx-c,fy=gy-r;
  if(activeCell(r,c,cols,used,target,side)&&!empty.has(r*cols+c)&&fx>gap/2&&fx<1-gap/2&&fy>gap/2&&fy<1-gap/2){const light=.86+.15*u+.08*v;data[n]=(muted?130:108)*light;data[n+1]=(muted?145:164)*light;data[n+2]=(muted?135:92)*light;if(glare&&r===20&&c>=10&&c<=15){data[n]=data[n+1]=data[n+2]=253;}}
 }
 return {image:{width,height,data},corners,empty,options:{cols,rows,target,partial,side},used};
}
