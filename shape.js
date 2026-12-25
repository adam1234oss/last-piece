'use strict';
const clamp=(n,lo,hi)=>Math.min(hi,Math.max(lo,n));
function readImage(c){return c.getContext('2d',{willReadFrequently:true}).getImageData(0,0,c.width,c.height)}
function maskAt({width:w,height:h,data},x,y,threshold){
  const n=w*h, seen=new Uint8Array(n), queue=new Int32Array(n), bit=new Uint8Array(n);
  const sx=Math.floor(x),sy=Math.floor(y);
  if(sx<0||sx>=w||sy<0||sy>=h)return bit;
  let R=0,G=0,B=0,s=0,head=0,tail=0;
  for(let row=Math.max(0,sy-2);row<=Math.min(h-1,sy+2);row++){
    for(let col=Math.max(0,sx-2);col<=Math.min(w-1,sx+2);col++){
      const p=(row*w+col)*4;
      R+=data[p];G+=data[p+1];B+=data[p+2];s++;
    }
  }
  R/=s;G/=s;B/=s;
  function consider(p){
    if(seen[p])return;
    seen[p]=1; const i=p*4;
    if((data[i]-R)**2+(data[i+1]-G)**2+(data[i+2]-B)**2<=threshold*threshold*3){
      bit[p]=1;queue[tail++]=p;
    }
  }
  consider(sy*w+sx);
  while(head<tail){
    const j=queue[head++],k=j%w;
    if(k>0)consider(j-1); if(k<w-1)consider(j+1);
    if(j>=w)consider(j-w); if(j<n-w)consider(j+w);
  }
  return bit;
}
// Local box filters close specks and let the user compensate for a shadow around the gap.
function neighborhood(bits,w,h,r,rule){
  if(!r)return bits;
  const dest=new Uint8Array(bits.length),cols=new Uint16Array(w);
  for(let y=-r;y<h;y++){
    let sum=0,add=(y+r)*w,sub=(y-r-1)*w;
    for(let x=0;x<w;x++){
      if(y+r<h)cols[x]+=bits[add+x];
      if(sub>=0)cols[x]-=bits[sub+x];
    }
    if(y<0)continue;
    for(let x=-r;x<w;x++){
      if(x+r<w)sum+=cols[x+r];
      if(x>r)sum-=cols[x-r-1];
      if(x>=0)dest[y*w+x]=+(sum>=rule);
    }
  }
  return dest;
}
function traceMask(picture,seed,tolerance,offset){
  const w=picture.width,h=picture.height,r=Math.abs(offset);
  let bits=maskAt(picture,seed.x,seed.y,tolerance);
  bits=neighborhood(bits,w,h,1,5);
  if(r)bits=neighborhood(bits,w,h,r,offset>0?1:(2*r+1)**2);
  return neighborhood(bits,w,h,1,5);
}
function strokeMask(bits,w,h,a,b,r,fill){
  const steps=Math.ceil(Math.hypot(b.x-a.x,b.y-a.y)/Math.max(1,r*.5))+1;
  for(let i=0;i<=steps;i++){
    const cx=a.x+(b.x-a.x)*i/steps,cy=a.y+(b.y-a.y)*i/steps;
    for(let y=Math.max(0,Math.ceil(cy-r));y<=Math.min(h-1,cy+r);y++){
      const dx=Math.sqrt(Math.max(0,r*r-(cy-y)**2)), x0=Math.max(0,Math.ceil(cx-dx)),x1=Math.min(w,Math.floor(cx+dx)+1);
      if(x1>x0)bits.fill(fill,y*w+x0,y*w+x1);
    }
  }
}
// Keep sub-pixel tolerance while removing redundant vertices on digitized edges.
function simplify(pts,eps=.85){
  const last=pts.length-1,take=new Uint8Array(last+1),todo=[[0,last]];
  take[0]=take[last]=1;
  while(todo.length){
    const [s,t]=todo.pop(),[x,y]=pts[s],dx=pts[t][0]-x,dy=pts[t][1]-y,denom=dx*dx+dy*dy;
    let largest=eps*eps,index=-1;
    for(let i=s+1;i<t;i++){
      const a=pts[i][0]-x,b=pts[i][1]-y,k=denom?clamp((a*dx+b*dy)/denom,0,1):0;
      const d=(a-k*dx)**2+(b-k*dy)**2;
      if(d>largest){largest=d;index=i}
    }
    if(index>0){take[index]=1;todo.push([s,index],[index,t])}
  }
  return pts.filter((p,i)=>take[i]);
}
function smooth(pts){
  // Round short pixel stair-steps, preserving long, straight sides of the cut.
  const result=[];
  for(let i=0;i<pts.length-1;i++){
    const [x,y]=pts[i],[u,v]=pts[i+1];
    const t=Math.min(.23,1.75/Math.hypot(x-u,y-v));
    result.push([x+(u-x)*t,y+(v-y)*t],[u+(x-u)*t,v+(y-v)*t]);
  }
  if(result.length)result.push(result[0]);
  return result;
}
function geometry(bits,w,h){
  if(!bits)return null;
  let l=w,r=0,t=h,b=0,total=0;
  for(let j=0;j<bits.length;j++)if(bits[j]){
    const x=j%w,y=(j/w)|0;l=Math.min(l,x);r=Math.max(r,x+1);t=Math.min(t,y);b=Math.max(b,y+1);total++;
  }
  if(total<16)return null;
  const edges=new Map(),stride=w+1;
  function edge(a,b){if(!edges.has(a))edges.set(a,[]);edges.get(a).push(b)}
  for(let y=t;y<b;y++)for(let x=l;x<r;x++){
    const i=y*w+x,j=y*stride+x;
    if(!bits[i])continue;
    if(!bits[i-w])edge(j,j+1);
    if(x===w-1||!bits[i+1])edge(j+1,j+stride+1);
    if(!bits[i+w])edge(j+stride+1,j+stride);
    if(!x||!bits[i-1])edge(j+stride,j);
    if(edges.size>110000)return null;
  }
  const paths=[],path=new Path2D();
  // Walking through the keys once avoids rescanning removed edges for speckled pictures.
  for(const start of edges.keys())while(edges.has(start)){
    const pts=[];let v=start;
    do{
      pts.push([v%stride,(v/stride)|0]);const list=edges.get(v);
      if(!list)break;
      const next=list.pop();if(!list.length)edges.delete(v);v=next;
    }while(v!==start);
    if(pts.length<8)continue;
    pts.push(pts[0]); const poly=smooth(simplify(pts,1.15));
    if(poly.length<4)continue;
    path.moveTo(...poly[0]);for(let i=1;i<poly.length;i++)path.lineTo(...poly[i]);path.closePath();paths.push(poly);
  }
  if(!paths.length)return null;
  return {x:l,y:t,w:r-l,h:b-t,cx:(l+r)/2,cy:(t+b)/2,paths,path,total,edge:l===0||t===0||r===w||b===h};
}
