'use strict';
const $=id=>document.getElementById(id),all=sel=>[...document.querySelectorAll(sel)];
function show(id,value=true){$(id).hidden=!value}
const say=(id,value)=>{$(id).textContent=value};
const press=(el,value)=>el.setAttribute('aria-pressed',String(!!value));
const icon=name=>'<svg aria-hidden="true"><use href="#i-'+name+'"/></svg>';
const on=(id,fn)=>$(id).addEventListener('click',fn);
function note(id,text,warn=false){say(id,text);$(id).classList.toggle('warn',warn)}
let toastTimer;
function toast(text){
  say('toast',text);show('toast');clearTimeout(toastTimer);
  toastTimer=setTimeout(()=>show('toast',false),4200);
}
const sampleArt=new Image();let sample,railway;
sampleArt.onload=()=>{
  sample=boardFrom(sampleArt);
  document.querySelector('#lidExample canvas').getContext('2d').drawImage(sample.lid,0,0,540,360);
  railway=createRailway(sampleArt,sample);
  mountRailway(railway,document.querySelector('.display'));
};
sampleArt.src=crossing;
on('guide',()=>$('tips').showModal());
all('[data-close]').forEach(el=>el.onclick=()=>el.closest('dialog').close());

// One local session. Pixel data is kept only in memory.
const work=$('work'),ctx=work.getContext('2d');
const originalText=$('artMsg').textContent;
let step=0,photo,pixels,bits,gap,seed,usesSample,historyStack=[],brush='pick';
let lid,match,firstMatch,gold=false,overlay=false,reveal=false,pinMode=0,points=[],patch;
let pan=false,zoom=1,ox=0,oy=0,s=1,left=0,topY=0,cw,ch,ratio,printView='cut';
let drag=null,hover=null,cross=null,animation=null,clockStart=0,job=0,liveWorker;
const canMove=()=>step===2&&match&&!pinMode&&!gold;
function resetView(){zoom=1;ox=oy=0;pan=false;cross=hover=null;press($('pan'),false)}
function mainSource(){return pinMode===2?lid:photo}
function limitPan(){
  if(step===3){
    const mx=Math.max(0,(zoom-1)*cw*.45+50),my=Math.max(0,(zoom-1)*ch*.45+50);
    ox=clamp(ox,-mx,mx);oy=clamp(oy,-my,my);return;
  }
  const ref=mainSource();
  if(!ref)return;
  const base=Math.min((cw-26)/ref.width,(ch-10)/ref.height)*zoom;
  const dx=Math.max(0,(ref.width*base-cw)/2+14),dy=Math.max(0,(ref.height*base-ch)/2+8);
  ox=clamp(ox,-dx,dx);oy=clamp(oy,-dy,dy);
}
function zoomBy(d,x=cw/2,y=ch/2){
  if(step===3&&printView==='cut')return;
  const nz=clamp(zoom*d,1,9);
  ox=x-cw/2-(x-cw/2-ox)*nz/zoom;oy=y-ch/2-(y-ch/2-oy)*nz/zoom;
  zoom=nz;limitPan();paint();
}
function focusGap(){
  const D=Math.max(gap.w,gap.h),base=Math.min((cw-26)/photo.width,(ch-10)/photo.height);
  zoom=clamp(.59*Math.min(cw,ch)/D/base,1,5.5);
  ox=(photo.width*.5-gap.cx)*base*zoom;oy=(photo.height*.5-gap.cy)*base*zoom;
  limitPan();
}
function markPoint(p,label){
  const x=p.x*s+left,y=p.y*s+topY;
  ctx.save();ctx.fillStyle='#152f30';ctx.strokeStyle='white';ctx.lineWidth=1.8;
  ctx.beginPath();ctx.arc(x,y,4,0,Math.PI*2);ctx.fill();ctx.stroke();
  const py=y>33?y-21:y+21;
  ctx.beginPath();ctx.arc(x,py,12,0,Math.PI*2);ctx.fill();ctx.stroke();
  ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle='white';ctx.font='bold 14px DM, sans-serif';ctx.fillText(label,x,py);ctx.restore();
}
// The field may show a rounded conversion. Keep the physical width exact.
let widthMM=NaN;
function measure(){
  const h=widthMM*gap.h/gap.w;
  const good=Number.isFinite(h)&&widthMM>=3&&h>=3&&Math.max(widthMM,h)<=78;
  return {mm:widthMM,h,good};
}
function paintPrint(){
  if(!patch)return;
  if(printView==='sheet'){
    const {mm,good}=measure(),unit=Number($('unit').value),paper=$('paper').value;
    const [pw,ph]=paper==='A4'?[210,297]:[215.9,279.4];
    say('caption',paper+' sheet · live preview');say('stageTip','Sheet preview · zoom in to read labels');
    say('zoom',Math.round(zoom*100)+'%');
    $('in').disabled=zoom>=9;$('out').disabled=zoom<=1;$('pan').disabled=zoom<=1;
    work.style.cursor=pan?'grab':zoom>1?'grab':'default';
    if(!good){
      ctx.fillStyle='#4f605d';ctx.font='600 15px DM, sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';
      ctx.fillText('Enter the measured gap width to see your sheet.',cw/2,ch/2);return;
    }
    const k=Math.min((cw-48)/pw,(ch-40)/ph)*zoom;
    const x=cw/2-pw*k/2+ox,y=ch/2-ph*k/2+oy;
    ctx.save();ctx.shadowColor='#2d211238';ctx.shadowBlur=18;ctx.shadowOffsetY=8;
    ctx.fillStyle='#fff';ctx.fillRect(x,y,pw*k,ph*k);ctx.restore();
    drawSheetCanvas(ctx,patch,gap,mm,paper,unit,x,y,k);
    return;
  }
  if(printView==='inplace'){
    const k=Math.min((cw-44)/photo.width,(ch-44)/photo.height)*zoom;
    const x=(cw-photo.width*k)/2+ox,y=(ch-photo.height*k)/2+oy;
    say('caption',(usesSample?'Sample puzzle':'Puzzle photo')+(reveal?' · gap':' · piece in place'));
    say('stageTip','Compare the repair with Show gap');
    say('zoom',Math.round(zoom*100)+'%');
    $('in').disabled=zoom>=9;$('out').disabled=zoom<=1;$('pan').disabled=zoom<=1;
    work.style.cursor=pan?'grab':zoom>1?'grab':'default';
    ctx.save();ctx.shadowColor='#46281430';ctx.shadowOffsetY=4;ctx.shadowBlur=12;
    ctx.fillStyle='#fff9ea';ctx.fillRect(x,y,photo.width*k,photo.height*k);ctx.drawImage(photo,x,y,photo.width*k,photo.height*k);ctx.restore();
    if(!reveal){
      ctx.save();ctx.translate(x,y);ctx.scale(k,k);ctx.imageSmoothingQuality='high';
      ctx.drawImage(patch,gap.x,gap.y,gap.w,gap.h);
      ctx.lineWidth=1.1/k;ctx.strokeStyle='rgba(30,22,12,.42)';ctx.stroke(gap.path,'evenodd');
      ctx.restore();
    }
    return;
  }
  say('zoom','100%');$('in').disabled=$('out').disabled=$('pan').disabled=true;work.style.cursor='default';
  const k=Math.min((cw-84)/patch.width,(ch-75)/patch.height),w=k*patch.width,h=k*patch.height;
  const x=(cw-w)/2,y=(ch-h)/2+22,v=y-26;
  ctx.save();ctx.shadowColor='#30210e3b';ctx.shadowOffsetY=8*ratio;ctx.shadowBlur=13*ratio;
  ctx.drawImage(patch,x,y,w,h);ctx.restore();
  ctx.strokeStyle='#173c3a';ctx.lineWidth=1.4;ctx.beginPath();
  for(const [q,d] of [[x,1],[x+w,-1]]){
    ctx.moveTo(q,v-7);ctx.lineTo(q,v+12);
    ctx.moveTo(q+7*d,v-4);ctx.lineTo(q,v);ctx.lineTo(q+7*d,v+4);
  }
  ctx.moveTo(x,v);ctx.lineTo(x+w,v);ctx.stroke();
  ctx.setLineDash([3,4]);ctx.strokeStyle='#1437326e';
  for(let q of [x,x+w]){ctx.beginPath();ctx.moveTo(q,v+12);ctx.lineTo(q,y+h);ctx.stroke()}
  ctx.setLineDash([]);
  const {mm,good}=measure(),label=good?($('unit').value==='1'?Number(mm.toFixed(2))+' mm':Number((mm/25.4).toFixed(3))+' in'):'Gap width';
  ctx.font='bold 14px DM, sans-serif';const tw=ctx.measureText(label).width+19;ctx.fillStyle='#ebe9de';ctx.fillRect(cw/2-tw/2,v-13,tw,26);
  ctx.fillStyle='#112f30';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(label,cw/2,v);
}
function paint(now=performance.now()){
  if(!step||!photo||!cw||!ch)return;
  ctx.setTransform(ratio,0,0,ratio,0,0);ctx.clearRect(0,0,cw,ch);
  if(step===3){paintPrint();return}
  const src=mainSource();
  s=Math.min((cw-26)/src.width,(ch-10)/src.height)*zoom;
  left=(cw-src.width*s)/2+ox;topY=(ch-src.height*s)/2+oy;
  say('zoom',Math.round(zoom*100)+'%');$('in').disabled=zoom>=9;$('out').disabled=zoom<=1;
  $('pan').disabled=zoom<=1;
  if(zoom===1){pan=false;press($('pan'),false)}
  work.style.cursor=pan?'grab':canMove()?'move':step===2&& !pinMode?'default':'crosshair';
  ctx.save();ctx.translate(left,topY);ctx.scale(s,s);
  ctx.save();ctx.shadowColor='#46281430';ctx.shadowOffsetY=3*ratio;ctx.shadowBlur=6*ratio;
  ctx.drawImage(src,0,0);ctx.restore();
  if(gap&&!pinMode){
    if(step===1){
      ctx.fillStyle='rgba(49,205,166,.36)';ctx.fill(gap.path,'evenodd');
      ctx.strokeStyle='#083d38';ctx.lineWidth=3.3/s;ctx.stroke(gap.path);
      ctx.strokeStyle='#92ffdf';ctx.lineWidth=1.7/s;ctx.setLineDash([5/s,4/s]);ctx.stroke(gap.path);ctx.setLineDash([]);
    }else if(match&&!reveal){
      if(overlay&&!gold){
        ctx.save();ctx.beginPath();ctx.rect(0,0,photo.width,photo.height);ctx.clip();
        ctx.globalAlpha=.5;drawPicture(ctx,lid,gap,match);ctx.restore();
      }
      const t=animation===null?1:clamp((now-clockStart)/930,0,1),u=(1-t)**3;
      ctx.save();ctx.translate(gap.cx+gap.w*.78*u,gap.cy-gap.h*.49*u);
      ctx.rotate(.23*u);ctx.scale(1+u*.24,1+u*.24);ctx.translate(-gap.cx,-gap.cy);
      if(t<1){
        ctx.shadowBlur=(14*u+2)*ratio;ctx.shadowOffsetY=(14*u+1)*ratio;ctx.shadowColor='#24231a80';
        ctx.fillStyle='#fff8eb';ctx.fill(gap.path,'evenodd');ctx.shadowColor='transparent';
      }
      ctx.save();ctx.clip(gap.path,'evenodd');drawPicture(ctx,lid,gap,match);ctx.restore();
      ctx.lineWidth=1.5/s;ctx.strokeStyle='#2417148a';ctx.stroke(gap.path);ctx.restore();
    }
  }
  if(hover&&step===1&&brush!=='pick'&&!pan){
    ctx.beginPath();ctx.arc(hover.x,hover.y,+$('size').value/2,0,2*Math.PI);
    ctx.strokeStyle='#112f30';ctx.lineWidth=3/s;ctx.stroke();ctx.strokeStyle='#fff';ctx.lineWidth=1.5/s;ctx.stroke();
  }
  ctx.restore();
  if(pinMode){
    const base=pinMode===2?2:0;
    points.slice(base,base+2).forEach((p,i)=>markPoint(p,i?'B':'A'));
  }
  if(cross)markPoint(cross,'+');
}
function resize(){
  if(!step)return;
  const box=work.getBoundingClientRect();
  cw=Math.round(box.width);ch=Math.round(box.height);ratio=Math.min(window.devicePixelRatio||1,2.5);
  work.width=Math.round(cw*ratio);work.height=Math.round(ch*ratio);
  limitPan();paint();
}
new ResizeObserver(resize).observe($('surface'));
function stopMotion(){if(animation!==null)cancelAnimationFrame(animation);animation=null}
function playback(){
  stopMotion();before(false);toggleGhost(false);
  if(matchMedia('(prefers-reduced-motion:reduce)').matches){paint();return}
  clockStart=performance.now();
  function frame(t){
    if(t-clockStart>=930)animation=null;
    else animation=requestAnimationFrame(frame);
    paint(t);
  }
  animation=requestAnimationFrame(frame);
}
function before(value){
  reveal=value;$('before').innerHTML=icon('eye')+(value?'Show piece':'Show gap');paint();
}
function toggleGhost(value){overlay=value;press($('ghost'),value);paint()}
function setTool(tool){
  brush=tool;pan=false;press($('pan'),false);
  all('[data-brush]').forEach(b=>press(b,b.dataset.brush===tool));
  show('autoSettings',tool==='pick');show('brushSettings',tool!=='pick');
  say('stageTip',tool==='pick'?(gap?'Check the traced edge':'Tap inside the missing piece'):'Drag to '+(tool==='erase'?'erase':'paint')+' the selection');
  paint();
}
function shapeControls(){
  const manual=!!bits&&!seed;
  $('tol').disabled=$('edge').disabled=manual;show('manualMsg',manual);
  $('shapePanel').classList.toggle('traced',!!gap);
  $('clear').disabled=!bits;$('undo').disabled=historyStack.length===0;
  const valid=!!gap&&gap.w>=6&&gap.h>=6&&gap.total<photo.width*photo.height*.86;
  $('toArt').disabled=!valid;
  if(!bits)note('shapeNote','');
  else if(!valid)note('shapeNote','Try a different spot or adjust the tolerance. You can also draw the shape with Add.',true);
  else if(gap.edge)note('shapeNote','The outline meets the photo edge. Check for missing tabs or stray pixels.',true);
  else if(gap.paths.length>1)note('shapeNote','Check the extra outlines. Use Add or Erase to tidy the shape.',true);
  else note('shapeNote','Outline ready. Check the tabs before continuing.');
  for(const el of all('[data-step]'))el.disabled=+el.dataset.step===2?!valid:+el.dataset.step===3?!match||!valid||!coversGap(lid,gap,match):false;
}
function clearArt(){
  stopMotion();job++;if(liveWorker){liveWorker.terminate();liveWorker=null}
  match=firstMatch=lid=patch=null;gold=reveal=overlay=false;points=[];pinMode=0;
  show('busy',false);$('cover').disabled=$('gold').disabled=false;
}
function recheck(){
  gap=geometry(bits,photo.width,photo.height);clearArt();shapeControls();
  if(brush==='pick')say('stageTip',gap?'Check the traced edge':'Tap inside the missing piece');
  paint();
}
function remember(){
  historyStack.push({bits:bits?.slice(),seed,tol:$('tol').value,edge:$('edge').value});
  while(historyStack.length>Math.max(3,Math.min(14,Math.floor(20000000/(photo.width*photo.height)))))historyStack.shift();
}
function updateRange(){
  say('tolVal',$('tol').value);say('edgeVal',((+$('edge').value)>0?'+':'')+$('edge').value+' px');say('sizeVal',$('size').value+' px');
}
function retrace(){
  updateRange();if(!seed)return;
  bits=traceMask(pixels,seed,+$('tol').value,+$('edge').value);recheck();
}
on('undo',()=>{
  const last=historyStack.pop();if(!last)return;
  bits=last.bits;seed=last.seed;$('tol').value=last.tol;$('edge').value=last.edge;updateRange();recheck();
});
on('clear',()=>{remember();bits=seed=null;recheck();setTool('pick')});
let slideSaved=false;
for(const id of ['edge','tol']){
  $(id).oninput=()=>{
    if(seed&&!slideSaved){remember();historyStack.at(-1)[id]=$(id==='edge'?'edgeVal':'tolVal').textContent.replace(' px','');slideSaved=true}
    retrace();
  };
  $(id).onchange=()=>{slideSaved=false};
}
$('size').oninput=updateRange;
all('[data-brush]').forEach(el=>el.onclick=()=>setTool(el.dataset.brush));
function initPhoto(canvas,demo=false){
  $('cardNote').value=$('cardNote').defaultValue;$('cardGreeting').value=$('cardGreeting').defaultValue;$('cardFrom').value='';
  clearArt();photo=canvas;pixels=readImage(photo);usesSample=demo;
  gap=bits=seed=null;historyStack=[];$('edge').value=demo?2:1;$('tol').value=52;
  widthMM=demo?38:NaN;
  $('length').value=demo?widthMM:'';$('unit').value='1';
  $('cover').querySelector('span').textContent=demo?'Match sample box':'Choose box photo';
  show('landing',false);show('studio');show('exit');document.body.classList.add('editing');updateRange();go(1);
}
function go(n){
  if(!photo||n===2&&!gap||n===3&&(!gap||!match||!coversGap(lid,gap,match)))return;
  if(liveWorker||!$('busy').hidden)clearArt();
  else if(n!==step)job++; // Invalidate pending photo decodes without clearing a finished match.
  step=n;pinMode=0;drag=null;stopMotion();resetView();printView='cut';
  all('[data-pview]').forEach(b=>press(b,b.dataset.pview==='cut'));
  $('before').innerHTML=icon('eye')+'Show gap';
  show('shapePanel',n===1);show('artPanel',n===2);show('pinPanel',false);show('printPanel',n===3);
  show('printViews',n===3);show('zoomTools',n!==3);show('compare',n===2&&!!match);show('replay',n===2);show('stageTip',n!==3);work.style.cursor=n===3?'default':'crosshair';
  work.tabIndex=n===3?-1:0;
  for(const el of all('[data-step]')){if(+el.dataset.step===n)el.setAttribute('aria-current','step');else el.removeAttribute('aria-current')}
  say('caption',n===3?'Cut preview · enlarged':(usesSample?'Sample puzzle':'Puzzle photo'));
  shapeControls();
  if(n===1)setTool('pick');
  if(n===2)artControls();
  if(n===3){patch=makePatch(lid,gap,match);printControls()}
  resize();if(n===2&&match){focusGap();paint()}
  window.scrollTo(0,0);
}
all('[data-step]').forEach(el=>el.onclick=()=>go(+el.dataset.step));
on('toArt',()=>go(2));on('back1',()=>go(1));on('back2',()=>go(2));on('toPrint',()=>go(3));
on('demo',()=>{if(sample)initPhoto(sample.photo,true);else toast('The sample is still loading. Try again in a moment.')});
on('start',()=>$('photoFile').click());on('replace',()=>$('photoFile').click());
function askExit(){if(step&& !usesSample)$('confirm').showModal();else restart()}
on('home',askExit);on('exit',askExit);on('restart',restart);
function restart(){
  $('cardNote').value=$('cardNote').defaultValue;$('cardGreeting').value=$('cardGreeting').defaultValue;$('cardFrom').value='';
  printView='cut';show('printViews',false);show('dropVeil',false);
  $('confirm').close();clearArt();step=0;bits=gap=photo=pixels=seed=null;historyStack=[];
  $('thumb').getContext('2d').clearRect(0,0,120,82);
  ctx.clearRect(0,0,work.width,work.height);show('studio',false);show('exit',false);show('landing');document.body.classList.remove('editing');
  window.scrollTo(0,0);$('home').focus({preventScroll:true});
}
async function loadPhoto(file){
  if(!file)return;
  if(file.size>45*1024*1024)throw Error('Choose an image under 45 MB.');
  if(!file.type.startsWith('image/')||file.type.includes('svg'))throw Error('Choose a JPG, PNG, WebP or another supported photo.');
  const url=URL.createObjectURL(file);
  try{
    const img=new Image();img.src=url;await img.decode();
    if(Math.min(img.naturalWidth,img.naturalHeight)<50)throw Error('This photo is too small. Try a larger image.');
    const k=Math.min(1,2000/Math.max(img.naturalWidth,img.naturalHeight)),c=makeCanvas(img.naturalWidth*k,img.naturalHeight*k);
    const g=c.getContext('2d',{willReadFrequently:true});g.fillStyle='white';g.fillRect(0,0,c.width,c.height);
    g.imageSmoothingQuality='high';g.drawImage(img,0,0,c.width,c.height);return c;
  }catch(e){throw Error(e.name==='EncodingError'?'This browser could not read the image. Try a JPG or PNG.':e.message)}
  finally{URL.revokeObjectURL(url)}
}
for(const id of ['photoFile','lidFile'])$(id).onchange=async e=>{
  const file=e.target.files[0];e.target.value='';if(!file)return;
  const start=++job;
  try{
    const img=await loadPhoto(file);
    if(start!==job)return;
    if(id==='photoFile')initPhoto(img);
    else startMatch(img);
  }catch(err){if(start===job)toast(err.message)}
};
// Align the lid in a local worker where supported. File URLs need no server.
async function autoMatch(){
  const g={cx:gap.cx,cy:gap.cy,w:gap.w,h:gap.h};
  if(window.OffscreenCanvas&&window.Worker&&window.createImageBitmap){
    let url,worker;
    try{
      const code=['function makeCanvas(w,h){return new OffscreenCanvas(Math.round(w),Math.round(h))}',
        readImage,neighborhood,thumbnail,findPicture,
        'onmessage=({data})=>postMessage(findPicture(...data))'].join('\n');
      url=URL.createObjectURL(new Blob([code],{type:'text/javascript'}));
      worker=new Worker(url);liveWorker=worker;
      const ims=await Promise.all([createImageBitmap(photo),createImageBitmap(lid)]);
      return await new Promise((resolve,reject)=>{
        worker.onmessage=e=>resolve(e.data);worker.onerror=reject;worker.postMessage([...ims,bits,g],ims);
      });
    }catch(e){if(!lid||step!==2)return null}
    finally{if(worker)worker.terminate();if(worker===liveWorker)liveWorker=null;if(url)URL.revokeObjectURL(url)}
  }
  return findPicture(photo,lid,bits,g);
}
function artControls(){
  show('lidExample',usesSample);
  const ready=!!match;
  show('artChoose',!ready);show('artAdjust',ready);show('compare',ready);
  say('artTitle',!ready?'Match the art':gold?'A touch of gold':'Check the fit');
  say('artMsg',!ready?(usesSample?'The box shows the whole picture. Match it to the details around your gap.':originalText):gold?'The gold pattern follows your outline. Replay the fit or switch back to a box photo.':'Drag the picture to line it up. Use the overlay to compare details across the seam.');
  say('stageTip',!ready?'Choose your source':gold?'Gold paper':'Drag the art to adjust');
  if(!ready)return;
  show('adjust',!gold);const thumb=$('thumb').getContext('2d');
  thumb.drawImage(lid,0,0,120,82);
  say('sourceName',gold?'Gold paper':usesSample?'Sample box':'Box photo');
  $('mag').value=clamp(Math.log(match.scale/firstMatch.scale)*42,-165,165);
  $('rot').value=match.angle*180/Math.PI;
  press($('ghost'),overlay);
  $('before').innerHTML=icon('eye')+(reveal?'Show piece':'Show gap');
  checkFit();
}
function checkFit(){
  const covered=coversGap(lid,gap,match);
  $('toPrint').disabled=!covered;
  document.querySelector('[data-step="3"]').disabled=!covered;
  say('magVal',Math.round(match.scale/firstMatch.scale*100)+'%');
  say('rotVal',Number((match.angle*180/Math.PI).toFixed(1))+'°');
  if(!covered)note('artNote','Some edges lack artwork. Enlarge or move the picture to fill the entire shape.',true);
  else if(match.error>32)note('artNote','This match is uncertain. Check the seams or align two points.',true);
  else note('artNote','');
}
function setMatch(m){
  match={...m};firstMatch={...m};resetView();focusGap();artControls();playback();
}
async function startMatch(source){
  clearArt();const run=job;lid=source;gold=false;
  $('cover').disabled=$('gold').disabled=true;show('busy');
  try{
    const m=await autoMatch();if(run!==job)return;
    if(!m)throw Error('No match');
    setMatch(m);
  }catch(e){
    if(run!==job)return;
    setMatch({x:lid.width/2,y:lid.height/2,angle:0,scale:Math.max(gap.w/lid.width,gap.h/lid.height)*2,error:500});
  }finally{
    if(run===job){show('busy',false);$('cover').disabled=$('gold').disabled=false}
  }
}
on('cover',()=>usesSample?startMatch(sample.lid):$('lidFile').click());
on('gold',()=>{
  clearArt();gold=true;lid=foilImage();setMatch({x:450,y:450,angle:0,scale:Math.max(gap.w,gap.h)/870,error:0});
});
on('swap',()=>{clearArt();go(2)});
on('replay',playback);
on('before',()=>{stopMotion();before(!reveal)});
on('ghost',()=>{stopMotion();before(false);toggleGhost(!overlay)});
on('resetMatch',()=>setMatch(firstMatch));
function nudge(dx,dy){
  const c=Math.cos(match.angle),si=Math.sin(match.angle);
  match.x-=(c*dx+si*dy)/match.scale;match.y-=(-si*dx+c*dy)/match.scale;
  match.error=0;reveal=false;stopMotion();checkFit();paint();
}
for(const id of ['mag','rot'])$(id).oninput=()=>{
  if(!canMove())return;
  stopMotion();match.scale=firstMatch.scale*Math.exp(+$('mag').value/42);
  match.angle=+$('rot').value*Math.PI/180;match.error=0;before(false);checkFit();
};
function pinControls(){
  const offset=pinMode===1?0:2,n=points.length-offset;
  say('caption',pinMode===1?'Puzzle photo':'Box photo');
  say('pinHint',pinMode===1?'Tap two recognizable details on the puzzle, one on each side of the gap. Choose points far apart.':'Tap those same details on the box photo in the same order, A then B.');
  say('stageTip',n===2?'Check both points':'Place point '+(n?'B':'A'));
  say('pinNext',pinMode===1?'Mark the box photo':'Apply alignment');
  const dist=n===2?Math.hypot(points[offset].x-points[offset+1].x,points[offset].y-points[offset+1].y):0;
  $('pinNext').disabled=dist<10;$('pinUndo').disabled=!n;
  note('pinStatus',n===2&&dist<10?'Choose points farther apart.':n+' of 2 points marked',n===2&&dist<10);paint();
}
on('pins',()=>{
  stopMotion();resetView();points=[];pinMode=1;
  show('artPanel',false);show('pinPanel');show('compare',false);pinControls();window.scrollTo(0,0)
});
on('pinNext',()=>{
  if(pinMode===1){pinMode=2;resetView();pinControls();window.scrollTo(0,0);return}
  const [a,b,c,d]=points,dist=(a,b)=>Math.hypot(b.x-a.x,b.y-a.y);
  const theta=Math.atan2(b.y-a.y,b.x-a.x)-Math.atan2(d.y-c.y,d.x-c.x);
  const scale=dist(a,b)/dist(c,d),dx=(gap.cx-a.x)/scale,dy=(gap.cy-a.y)/scale;
  const m={x:c.x+dx*Math.cos(theta)+dy*Math.sin(theta),y:c.y+dy*Math.cos(theta)-dx*Math.sin(theta),
    scale,angle:Math.atan2(Math.sin(theta),Math.cos(theta)),error:0};
  go(2);setMatch(m);
});
on('pinUndo',()=>{if(points.length>(pinMode===1?0:2))points.pop();pinControls()});
on('cancelPins',()=>go(2));
function printControls(){
  const {mm,h,good}=measure(),unit=Number($('unit').value);
  $('pdf').disabled=!good;
  if(!$('length').value)note('printNote','Enter the measured width to size the PDF.');
  else if(!good){
    const range=unit===1?'between 3 and 78 mm':'about 0.12 to 3.07 in';
    note('printNote','Each side must be '+range+'. For a larger repair, save the PNG and size it separately.',true);
  }else note('printNote',(usesSample?'Sample size · ':'')+sizeLabel(mm,h,unit)+'  ·  Three sizes + outline');
  paint();
}
all('[data-pview]').forEach(el=>el.onclick=()=>{
  printView=el.dataset.pview;reveal=false;zoom=1;ox=oy=0;pan=false;press($('pan'),false);
  all('[data-pview]').forEach(b=>press(b,b.dataset.pview===printView));
  show('compare',printView==='inplace');show('replay',false);show('zoomTools',printView!=='cut');
  show('stageTip',printView!=='cut');
  $('before').innerHTML=icon('eye')+'Show gap';paint();
});
$('length').oninput=()=>{
  widthMM=$('length').valueAsNumber*Number($('unit').value);
  printControls();
};
$('unit').onchange=()=>{
  if(Number.isFinite(widthMM))$('length').value=Number((widthMM/Number($('unit').value)).toFixed(4));
  printControls();
};
$('paper').onchange=printControls;
on('pdf',()=>{
  const {mm,good}=measure();if(!good)return;
  const file=printSheet(patch,gap,mm,$('paper').value,Number($('unit').value));
  saveBlob(file,'Last-Piece-'+$('paper').value+'.pdf');
  toast('Print at actual size. Check the 50 mm bar first.');
});
on('png',()=>patch.toBlob(file=>{if(file)saveBlob(file,'Last-Piece.png');else toast('PNG export failed. Try the PDF instead.')}));

// All pointer coordinates are converted back to source pixels before editing.
function coord(e){
  const r=work.getBoundingClientRect();return {x:(e.clientX-r.left-left)/s,y:(e.clientY-r.top-topY)/s};
}
function inside(p){const src=mainSource();return p.x>=0&&p.y>=0&&p.x<src.width&&p.y<src.height}
function selectAt(p){
  if(pinMode){
    if(points.length===pinMode*2)points.pop();
    points.push(p);pinControls();return;
  }
  if(step!==1)return;
  remember();
  if(brush==='pick'){seed=p;retrace()}
  else{
    if(!bits)bits=new Uint8Array(photo.width*photo.height);
    seed=null;strokeMask(bits,photo.width,photo.height,p,p,+$('size').value/2,+(brush==='add'));recheck();
  }
}
work.addEventListener('pointerdown',e=>{
  if(!e.isPrimary||step===3&&printView==='cut'||e.button!==0)return;
  const p=coord(e);cross=null;
  const mode=step===3||pan||e.shiftKey?'pan':pinMode?'pin':step===1?brush:canMove()?'move':'none';
  if(mode==='none'||mode!=='pan'&&!inside(p))return;
  work.setPointerCapture(e.pointerId);
  drag={mode,x:e.clientX,y:e.clientY,p,idx:e.pointerId};
  if(mode==='move'){stopMotion();before(false)}
  else if(mode!=='pan')selectAt(p);
});
work.addEventListener('pointermove',e=>{
  const p=coord(e);hover=p;
  if(!drag){if(step===1&&brush!=='pick')paint();return}
  if(e.pointerId!==drag.idx)return;
  const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
  if(drag.mode==='pan'){ox+=dx;oy+=dy;limitPan();paint()}
  if(drag.mode==='move'&&canMove())nudge(dx/s,dy/s);
  if((drag.mode==='add'||drag.mode==='erase')&&inside(p)){
    strokeMask(bits,photo.width,photo.height,drag.p,p,+$('size').value/2,+(drag.mode==='add'));
    recheck();
  }
  if(drag.mode==='pin'&&inside(p)&&points.length){points[points.length-1]=p;pinControls()}
  drag.p=p;drag.x=e.clientX;drag.y=e.clientY;
});
function stopDrag(){drag=null;hover=null;paint()}
work.onlostpointercapture=stopDrag;work.onpointercancel=stopDrag;
work.onpointerleave=()=>{if(!drag){hover=null;paint()}};
on('in',()=>zoomBy(1.4));on('out',()=>zoomBy(1/1.4));
on('fit',()=>{resetView();paint()});on('pan',()=>{pan=!pan;press($('pan'),pan);paint()});
work.addEventListener('wheel',e=>{
  if(step===3&&printView==='cut'||!e.ctrlKey&&!e.metaKey)return;
  e.preventDefault();const b=work.getBoundingClientRect();zoomBy(Math.exp(-e.deltaY/150),e.clientX-b.left,e.clientY-b.top);
},{passive:false});
work.addEventListener('keydown',e=>{
  const key=e.key,arrows={ArrowUp:[0,-1],ArrowDown:[0,1],ArrowLeft:[-1,0],ArrowRight:[1,0]};
  if(key==='+'||key==='='){zoomBy(1.25);return}
  if(key==='-'){zoomBy(.8);return}
  if(!arrows[key]&&key!=='Enter'&&key!==' ')return;
  e.preventDefault();
  const [dx,dy]=arrows[key]||[0,0],k=e.shiftKey?10:1;
  if(canMove()){before(false);nudge(dx*k,dy*k);return}
  const src=mainSource();cross=cross||{x:src.width/2,y:src.height/2};
  cross={x:clamp(cross.x+dx*k,0,src.width-1),y:clamp(cross.y+dy*k,0,src.height-1)};
  if(!arrows[key])selectAt(cross);paint();
});


let card,cardData;
function writtenNote(){return $('cardNote').value.trim()||$('cardNote').defaultValue}
function writtenGreeting(){return $('cardGreeting').value.trim()||$('cardGreeting').defaultValue}
function writtenFrom(){return $('cardFrom').value.trim()}
function syncCard(){
  if(!cardData)return;
  cardData.note=writtenNote();cardData.greeting=writtenGreeting();cardData.from=writtenFrom();
  card?.update(cardData.note,cardData.greeting,cardData.from);
}
on('makeCard',()=>{
  if(step!==3||!patch)return;
  const example=usesSample&&Math.hypot(gap.cx-791.5,gap.cy-489.5)<7&&Math.abs(gap.w-275)<12&&Math.abs(gap.h-257)<12;
  cardData=postcardData(photo,gap,patch,example,gold,writtenNote(),writtenGreeting(),writtenFrom());
  $('cardPreview').innerHTML=cardFace;
  $('post').showModal();
  card=playPostcard($('cardPreview'),cardData,example?railway:null,example?sample:null);
});
$('cardNote').oninput=syncCard;$('cardGreeting').oninput=syncCard;$('cardFrom').oninput=syncCard;
on('playCard',()=>card?.play());
on('saveCard',()=>{
  if(!cardData)return;
  syncCard();
  saveBlob(postcardFile(cardData),'Last-Piece-Postcard.html');
});
$('post').onclose=()=>{card?.stop();card=cardData=null;$('cardPreview').replaceChildren()};

// Desktop convenience: drop or paste a picture without opening a file picker.
function receiveImageFile(file){
  if(!file)return;
  if(file.type==='image/svg+xml'){toast('Choose a JPG, PNG or WebP photo rather than an SVG.');return}
  const isBox=!!(photo&&step===2&&!pinMode),run=job;
  loadPhoto(file).then(img=>{
    if(run!==job)return;
    if(isBox)startMatch(img);
    else initPhoto(img);
    toast(isBox?'Box photo added. Check the match.':'Puzzle photo added. Tap inside the gap.');
  }).catch(err=>toast(err.message));
}
let dragDepth=0;
const carriesFiles=e=>[...(e.dataTransfer?.types||[])].includes('Files');
window.addEventListener('dragenter',e=>{
  if(!carriesFiles(e))return;
  e.preventDefault();dragDepth++;
  say('dropTitle',photo&&step===2&&!pinMode?'Drop your box photo':'Drop your puzzle photo');show('dropVeil');
});
window.addEventListener('dragover',e=>{
  if(!carriesFiles(e))return;
  e.preventDefault();if(e.dataTransfer)e.dataTransfer.dropEffect='copy';
});
window.addEventListener('dragleave',()=>{dragDepth=Math.max(0,dragDepth-1);if(!dragDepth)show('dropVeil',false)});
window.addEventListener('drop',e=>{
  e.preventDefault();dragDepth=0;show('dropVeil',false);
  receiveImageFile(e.dataTransfer?.files?.[0]);
});
document.addEventListener('paste',e=>{
  const t=e.target;
  if(t&&(t.tagName==='INPUT'||t.tagName==='TEXTAREA'||t.tagName==='SELECT'||t.isContentEditable))return;
  if(document.querySelector('dialog[open]'))return;
  const item=[...(e.clipboardData?.items||[])].find(i=>i.type.startsWith('image/'));
  if(!item)return;
  const file=item.getAsFile();if(!file)return;
  e.preventDefault();receiveImageFile(file);
});
