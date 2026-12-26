// Autumn Crossing is the intact lid. These cuts exist only on the demonstration board.
function makeCanvas(w,h) {
  const c=document.createElement('canvas'); c.width=Math.round(w); c.height=Math.round(h); return c;
}
function boardFrom(image){
  const W=1536,H=1024,N=7,M=5,w=W/N,h=H/M;
  let seed=291374;
  const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  const all=new Path2D(), gap=new Path2D(), across=[],down=[];
  function cut(x,y,dx,dy,sign){
    const t=.43+rand()*.14, k=.90+rand()*.17;
    const p=(u,v)=>[x+dx*u-dy*sign*v*k,y+dy*u+dx*sign*v*k];
    const a=p(0,0), b=p(1,0);
    const lines=[[p(.17,.023),p(t-.04,-.055),p(t-.091,.043)],
      [p(t-.222,.302),p(t+.223,.30),p(t+.089,.04)],
      [p(t+.034,-.06),p(.87,.019),b]];
    all.moveTo(...a); for(const line of lines) all.bezierCurveTo(...line.flat());
    return (path,reverse=false)=>{
      if(!reverse) for(const line of lines) path.bezierCurveTo(...line.flat());
      else for(let i=lines.length-1;i>=0;i--)path.bezierCurveTo(...lines[i][1],...lines[i][0],...(i?lines[i-1][2]:a));
    }
  }
  for(let j=1;j<M;j++) for(let i=0;i<N;i++){
    const trace=cut(i*w,j*h,w,0,i===3 && (j===2||j===3)?-1:rand()>.5?1:-1);
    across[j*N+i]=trace;
  }
  for(let i=1;i<N;i++) for(let j=0;j<M;j++){
    const trace=cut(i*w,j*h,0,h,j===2&&(i===3||i===4)?-1:rand()>.5?1:-1);
    down[i*M+j]=trace;
  }
  // Both pieces sharing an edge traverse exactly the same cubic curves.
  const tiles=[];
  for(let j=0;j<M;j++)for(let i=0;i<N;i++){
    const path=i===3&&j===2?gap:new Path2D();
    path.moveTo(i*w,j*h);
    if(j)across[j*N+i](path);else path.lineTo((i+1)*w,j*h);
    if(i<N-1)down[(i+1)*M+j](path);else path.lineTo(W,(j+1)*h);
    if(j<M-1)across[(j+1)*N+i](path,true);else path.lineTo(i*w,H);
    if(i)down[i*M+j](path,true);else path.lineTo(0,j*h);
    path.closePath();
    tiles.push({path,x:(i+.5)*w,y:(j+.5)*h,delay:Math.hypot(i-3,j-2)*.19+(i-3)*.021});
  }
  const puzzle=makeCanvas(W,H),g=puzzle.getContext('2d');
  g.drawImage(image,0,0,W,H);
  function line(path,dx,dy,width,color){
    g.save();g.translate(dx,dy);g.lineWidth=width;g.strokeStyle=color;g.stroke(path);g.restore();
  }
  line(all,1.7,2.3,4,'rgba(255,252,228,.63)');
  line(all,-1,-1,5,'rgba(20,10,3,.22)');
  line(all,0,0,2.9,'rgba(20,13,9,.78)');
  const piece=makeCanvas(W,H),gc=piece.getContext('2d');
  gc.clip(gap);gc.drawImage(puzzle,0,0);
  gc.strokeStyle='#fff3';gc.lineWidth=6;gc.stroke(gap);
  g.save();g.globalCompositeOperation='destination-out';g.fill(gap);g.restore();
  const photo=makeCanvas(W,H),ctx=photo.getContext('2d');
  ctx.fillStyle='#fff9ea';ctx.fillRect(0,0,W,H);
  ctx.shadowColor='#23170670';ctx.shadowOffsetY=5;ctx.shadowBlur=10;ctx.drawImage(puzzle,0,0);ctx.shadowColor='transparent';
  const lid=makeCanvas(1410,940), a=lid.getContext('2d');
  a.translate(695,488);a.rotate(-.067);a.scale(.873,.873);
  a.fillStyle='#e9dbc0';a.fillRect(-1100,-850,2200,1700);a.drawImage(image,-W/2,-H/2,W,H);
  return {photo,lid,piece,puzzle,gap,tiles};
}
