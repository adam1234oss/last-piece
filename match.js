'use strict';
// Search a ring around the gap in a pyramid of the lid photo. Only the pixels outside
// the missing region can vote. No sample-specific positions or image metadata are used.
function thumbnail(src,maxSide){
  const k=Math.min(1,maxSide/Math.max(src.width,src.height)), c=makeCanvas(src.width*k,src.height*k),g=c.getContext('2d');
  g.imageSmoothingQuality='high';g.drawImage(src,0,0,c.width,c.height);return {k,img:readImage(c)};
}
function findPicture(photo,lid,bits,gap){
  const D=Math.max(gap.w,gap.h);
  const makePoints=(k,n,target)=>{
    const {img,k:actual}=thumbnail(photo,Math.max(photo.width,photo.height)*k),rows=[];
    const guard=neighborhood(bits,photo.width,photo.height,Math.max(2,Math.round(.035*D)),1);
    for(let i=0;i<n;i++)for(let j=0;j<n;j++){
      const u=((i+.5)/n-.5)*2.42,v=((j+.5)/n-.5)*2.42;
      const x=gap.cx+u*D,y=gap.cy+v*D;
      if(x<0||x>=photo.width||y<0||y>=photo.height||guard[Math.floor(y)*photo.width+Math.floor(x)])continue;
      const idx=4*(Math.floor(y*actual)*img.width+Math.floor(x*actual));
      if(idx<0||idx>=img.data.length)continue;
      rows.push([u,v,img.data[idx],img.data[idx+1],img.data[idx+2]]);
    }
    const points=[];
    for(let i=0;i<Math.min(target,rows.length);i++)points.push(...rows[Math.floor(i*rows.length/Math.min(target,rows.length))]);
    return points;
  };
  function scorer(target,pts){
    const {width:w,height:h,data}=target.img;
    return (x,y,z,angle)=>{
      const c=z*Math.cos(angle),s=z*Math.sin(angle);
      let e=0,inside=0;
      for(let i=0;i<pts.length;i+=5){
        const a=Math.floor(x+pts[i]*c-pts[i+1]*s),b=Math.floor(y+pts[i]*s+pts[i+1]*c);
        if(a<0||a>=w||b<0||b>=h){e+=72;continue}
        const p=(b*w+a)*4;
        e+=Math.min(105,(Math.abs(data[p]-pts[i+2])+Math.abs(data[p+1]-pts[i+3])+Math.abs(data[p+2]-pts[i+4]))/3);
        inside++;
      }
      return inside<pts.length*.095?500:e*5/pts.length;
    };
  }
  const small=thumbnail(lid,220),coarse=makePoints(20/D,12,58);
  if(coarse.length<60)return null;
  const test=scorer(small,coarse),{width:w,height:h}=small.img;
  const candidates=[];
  for(let z=Math.max(5,Math.max(w,h)/52);z<Math.max(w,h)*.93;z*=1.176){
    const step=Math.max(1,z*.121);
    for(let turn=-2;turn<=2;turn++){
      const a=turn*.158,round=[];
      let cap=1e8;
      for(let y=z*.28;y<h-z*.28;y+=step)for(let x=z*.28;x<w-z*.28;x+=step){
        const e=test(x,y,z,a);
        if(e>=cap)continue;
        const p={x,y,z,a,e};
        round.push(p);round.sort((a,b)=>a.e-b.e);if(round.length>5)round.pop();
        if(round.length===5)cap=round[4].e;
      }
      candidates.push(...round);
    }
  }
  if(!candidates.length)return null;
  let pool=candidates.sort((p,q)=>p.e-q.e).slice(0,64),prev=small.k;
  for(const [side,n,count,keep,stepsize] of [[650,22,228,10,.069],[2200,40,850,1,.021]]){
    const layer=thumbnail(lid,side),score=scorer(layer,makePoints((side===650?70:220)/D,n,count));
    for(const p of pool){
      p.x*=layer.k/prev;p.y*=layer.k/prev;p.z*=layer.k/prev;
      p.e=score(p.x,p.y,p.z,p.a);
      const trial=(x,y,z,a)=>{
        const e=score(x,y,z,a);
        if(e<p.e)Object.assign(p,{x,y,z,a,e});
      };
      for(let d=stepsize;d>.00052;d*=.54){
        for(let pass=0;pass<3;pass++){
          const {x,y,z,a,e}=p,delta=z*d;
          for(const dir of [-1,1]){
            trial(x+dir*delta,y,z,a);trial(x,y+dir*delta,z,a);
            trial(x,y,z+dir*delta,a);trial(x,y,z,a+dir*d);
          }
          if(p.e===e)break;
        }
      }
    }
    pool=pool.sort((p,q)=>p.e-q.e).slice(0,keep);prev=layer.k;
  }
  const best=pool[0];
  return {x:best.x/prev,y:best.y/prev,scale:D*prev/best.z,angle:-best.a,error:best.e};
}
function pictureMatrix(gap,match){
  return new DOMMatrix().translate(gap.cx,gap.cy).rotate(match.angle*180/Math.PI)
    .scale(match.scale).translate(-match.x,-match.y);
}
function drawPicture(ctx,lid,gap,match){
  ctx.save();const m=pictureMatrix(gap,match);ctx.transform(m.a,m.b,m.c,m.d,m.e,m.f);
  ctx.drawImage(lid,0,0);ctx.restore();
}
