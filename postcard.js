'use strict';
// The same small player runs in the editor and inside the downloaded postcard.
// A personal card carries the rendered view and the cutout, never the lid.
// A small woodblock postage stamp with punched perforations and an ink postmark.
const stampHoles=(()=>{
  let d='M0 0H92V108H0Z';
  const hole=(cx,cy)=>`M${(cx-2.8).toFixed(2)} ${cy}a2.8 2.8 0 1 0 5.6 0a2.8 2.8 0 1 0 -5.6 0Z`;
  for(let x=4.5;x<92;x+=8.7)d+=hole(x,0)+hole(x,108);
  for(let y=4.5;y<108;y+=8.7)d+=hole(0,y)+hole(92,y);
  return d;
})();
const stampSVG=`<svg viewBox="0 0 92 108" aria-hidden="true">
  <path d="${stampHoles}" fill="#fbf5e6" fill-rule="evenodd" stroke="#e2d6bc" stroke-width=".5"/>
  <rect x="8" y="8" width="76" height="92" rx="1.5" fill="#f6ecd8" stroke="#bf4a2e" stroke-width="1.3"/>
  <path d="M13 13h66v62H13z" fill="#a7cfc9"/>
  <circle cx="63" cy="28" r="8" fill="#e88a2e"/>
  <path d="M13 63 34 35l17 21 14-16 14 23z" fill="#2c6268"/>
  <path d="m34 35-6 9 5-2 3 3 4-4z" fill="#fffaf0"/>
  <path d="M13 61h66v14H13z" fill="#b86b46"/>
  <path d="M19 75v-3.5a6 6 0 0 1 12 0V75zm22 0v-3.5a6 6 0 0 1 12 0V75zm22 0v-3.5a6 6 0 0 1 12 0V75z" fill="#6f9f9c"/>
  <rect x="19" y="52" width="45" height="9" rx="1.5" fill="#dc4322"/>
  <rect x="16" y="49.5" width="50" height="3.2" rx="1" fill="#173e3b"/>
  <path d="M56 49v-6h5v6z" fill="#173e3b"/><circle cx="64" cy="41" r="3" fill="#fffaf0" opacity=".8"/><circle cx="70" cy="38" r="2.2" fill="#fffaf0" opacity=".65"/>
  <g fill="#ffe59c"><rect x="22" y="54" width="6" height="4.5" rx=".8"/><rect x="31" y="54" width="6" height="4.5" rx=".8"/><rect x="40" y="54" width="6" height="4.5" rx=".8"/><rect x="49" y="54" width="6" height="4.5" rx=".8"/></g>
  <g fill="#173e3b"><circle cx="25" cy="61.5" r="2.3"/><circle cx="37" cy="61.5" r="2.3"/><circle cx="49" cy="61.5" r="2.3"/><circle cx="59" cy="61.5" r="2.3"/></g>
  <text x="46" y="88.5" text-anchor="middle" font-family="Georgia,serif" font-weight="700" font-size="8.2" letter-spacing=".8" fill="#a33820">LAST PIECE</text>
  <g transform="translate(26 25) rotate(-13)" opacity=".33" fill="none" stroke="#1e3d3b" stroke-width="1.35">
    <circle r="18.5"/><circle r="14" stroke-width=".9"/>
    <path d="M12 -6q5 -3 10 0t10 0 10 0 10 0M12 0q5 -3 10 0t10 0 10 0 10 0M12 6q5 -3 10 0t10 0 10 0 10 0" stroke-width="1.5"/>
  </g>
</svg>`;
const cardFace=`
<style>
.letter{box-sizing:border-box;padding:7px;border-radius:7px;background:repeating-linear-gradient(122deg,#cd452a 0 14px,#fff8e6 14px 26px,#20464b 26px 40px,#fff8e6 40px 52px);box-shadow:0 2px 1px #875a362e,0 6px 23px #593c2417;container-type:inline-size}
.letter article{background:#fffaf0;padding:3.4% 4.6% 4%;text-align:center;color:#162f2f;position:relative;overflow:hidden}
.letter .top{display:flex;align-items:flex-start;gap:4%;margin-bottom:3.2%}
.letter .mast{flex:1;min-width:0;padding-top:.6%}
.letter .mail{display:flex;align-items:center;gap:12px;text-align:left;font:700 clamp(9px,1.85cqw,13px) system-ui;letter-spacing:.2em;text-transform:uppercase;color:#ae3922}
.letter .mail:after{content:'';flex:1;border-top:1px dashed #b8b29b}
.letter .greeting{font:700 clamp(17px,4.85cqw,36px)/1.14 Georgia,serif;letter-spacing:-.04em;margin:5.5% 0 0;text-align:left;overflow-wrap:anywhere}
.letter .postage{flex:none;width:clamp(54px,13.8cqw,88px);transform:rotate(3.5deg);margin-top:-.5%;filter:drop-shadow(0 1.5px 1.5px rgba(72,45,18,.2))}
.letter .postage svg{display:block;width:100%;height:auto;overflow:visible}
.letter button{display:block;position:relative;box-sizing:border-box;width:100%;margin:0;background:#e5dcca;border:0;padding:0;box-shadow:0 2px 3px #543d2140;cursor:pointer;touch-action:manipulation}
.letter button:focus-visible{outline:3px solid #11736a;outline-offset:3px}
.letter canvas{display:block;width:100%;height:auto;aspect-ratio:1.5}
.letter .signed{font:600 clamp(13px,3.2cqw,22px)/1.3 system-ui,sans-serif;color:#98351e;margin:4.2% 0 0;overflow-wrap:anywhere;white-space:pre-wrap}
.letter .revealed{font:italic 700 clamp(17px,4.65cqw,32px)/1.2 Georgia,serif;color:#173e3b;animation:unfold .56s cubic-bezier(.16,.9,.36,1)}
.letter .from{font:italic 650 clamp(12px,2.8cqw,19px)/1.3 Georgia,serif;color:#2c5450;margin:1.6% 0 0;overflow-wrap:anywhere;white-space:pre-wrap}
.letter .from:empty{display:none}
.letter .from:not(:empty){animation:unfold .56s cubic-bezier(.16,.9,.36,1) .12s both}
@keyframes unfold{from{opacity:0;transform:translateY(8px) rotate(-2deg)}to{opacity:1;transform:none}}
@media(prefers-reduced-motion:reduce){.letter .revealed,.letter .from{animation:none}}
</style>
<div class="letter"><article>
  <div class="top">
    <div class="mast"><div class="mail">Last Piece</div><div class="greeting">I saved you the last piece.</div></div>
    <div class="postage">${stampSVG}</div>
  </div>
  <button disabled aria-label="Fit the last piece"><canvas width="1344" height="896"></canvas></button>
  <div class="signed" aria-live="polite">Tap the picture to open your note</div>
  <div class="from"></div>
</article></div>`;

function playPostcard(root,info,rail=null,board=null){
  const button=root.querySelector('.letter button'),canvas=button.querySelector('canvas');
  const message=root.querySelector('.signed'),greetingEl=root.querySelector('.greeting'),fromEl=root.querySelector('.from'),g=canvas.getContext('2d');
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  let done=false,opened=false,frame=0,start=0,from=null;
  const {x,y,w,h}=info;
  let picture,piece,scene=rail;
  const star=new Path2D('M0 -1 Q.12 -.06 .8 0 Q.12 .06 0 1 Q-.12 .06 -.8 0 Q-.12 -.06 0 -1Z');
  function glint(cx,cy,s,color){
    g.save();g.translate(cx,cy);g.scale(s,s);g.fillStyle=color;g.fill(star);g.restore();
  }
  function label(){
    const greet=info.greeting||'I saved you the last piece.';
    if(greetingEl.textContent!==greet)greetingEl.textContent=greet;
    const value=opened?info.note:'Tap the picture to open your note';
    if(value!==message.textContent)message.textContent=value;
    message.classList.toggle('revealed',opened);
    const signature=opened&&info.from?'— '+info.from:'';
    if(fromEl.textContent!==signature)fromEl.textContent=signature;
    button.setAttribute('aria-label',opened?'Play the postcard again':'Fit the last piece');
  }
  label();
  const unit=v=>Math.max(0,Math.min(v,1));
  function idle(t){
    const k=Math.min(1.25,282/Math.max(w,h));
    const margin=38+k*Math.max(w,h)*.62;
    return {x:x>680?margin:1344-margin,y:y>449?margin:896-margin+13*Math.sin(t*3),a:.24+.05*Math.cos(2*t),k};
  }
  function draw(time){
    const sec=(time-start)*.001;
    const u=from?(reduced.matches?1:unit(sec/.85)):0,e=u*u*(3-2*u);
    if(u===1&&!opened){opened=true;label()}
    const age=sec-.85;
    if(scene&&opened&&!reduced.matches&&age<6.35){
      g.save();g.scale(.875,.875);scene.draw(g,1.92+Math.max(0,age),info.gold);g.restore();
      if(age<5.88)return;
      g.globalAlpha=unit((age-5.88)/.47);
    }
    g.drawImage(picture,0,0,1344,896);g.globalAlpha=1;
    const origin=from||idle(sec);
    const cx=origin.x*(1-e)+x*e,cy=origin.y*(1-e)+y*e-115*Math.sin(Math.PI*e);
    const k=origin.k*(1-e)+e+.1*Math.sin(Math.PI*e);
    g.save();g.translate(cx,cy);g.rotate(origin.a*(1-e));g.scale(k,k);
    if(!opened){
      g.shadowColor='#2a1309af';g.shadowBlur=26*(1-e);g.shadowOffsetY=20*(1-e);
      g.drawImage(piece,-w*.5,-h*.5+6*(1-e),w,h);g.shadowColor='transparent';
    }
    if(!opened){
      g.shadowColor='#fff5d1';g.shadowBlur=3*(1-e);
      for(let j=0;j<4;j++){
        const a=j*Math.PI/2;g.shadowOffsetX=Math.cos(a)*4*(1-e);g.shadowOffsetY=Math.sin(a)*4*(1-e);
        g.drawImage(piece,-w*.5,-h*.5,w,h);
      }
    }
    g.drawImage(piece,-w*.5,-h*.5,w,h);g.restore();
    if(!from){
      for(let i=0;i<3;i++)glint(cx-k*w*.53+i*22,cy-k*h*.48-i*19,15+9*Math.sin(i*1.6+sec*4),'#fff9c0');
    }
    if(opened&&!reduced.matches&&age<2.7){
      for(let i=0;i<84;i++){
        const a=i*2.39996,v=200+i%11*73,t=age-(i%6)*.043;
        if(t<=0||t>2.3)continue;
        const px=x+Math.cos(a)*v*t,py=y+(Math.sin(a)*v-350)*t+500*t*t;
        const r=(9+i%5*3)*unit(t*10)*unit((2.3-t)*2);
        g.save();g.translate(px,py);g.rotate(a+3*t);
        const ink=['#ffd775','#fff3c6','#fc6033','#eaaa34'][i%4];
        if(i%3===0)glint(0,0,r,ink);
        else {g.fillStyle=ink;g.fillRect(-r*.34,-r*.5,r*.68*Math.cos(t*9+i),r)}
        g.restore();
      }
    }
  }
  function tick(time){
    if(done)return;
    if(!start)start=time;
    draw(time);
    if(!reduced.matches&&time-start<(from?(scene?7250:3550):4300))frame=requestAnimationFrame(tick);
  }
  function play(){
    if(button.disabled)return;
    cancelAnimationFrame(frame);
    const now=performance.now();
    from=idle(!from?Math.max(0,Math.min(4.3,(now-start)/1000)):0);
    start=now;opened=false;label();tick(now);
  }
  button.onclick=play;
  function image(src){const img=new Image();img.src=src;return img.decode().then(()=>img)}
  async function prepare(){
    const [source,cut]=await Promise.all([board?board.photo:image(info.picture),image(info.piece)]);
    if(done)return;
    piece=cut;picture=source;
    if(info.train&&!board){
      const sample=boardFrom(source);picture=sample.photo;scene=createRailway(source,sample);
    }
    button.disabled=false;tick(performance.now());
  }
  prepare().catch(()=>{if(!done)message.textContent='Could not load the picture. Reopen this file in a browser.'});
  return {play,update(note,greeting,fromName){
    if(typeof note==='string')info.note=note;
    if(typeof greeting==='string')info.greeting=greeting;
    if(typeof fromName==='string')info.from=fromName;
    label();
  },stop(){done=true;cancelAnimationFrame(frame)}};
}

function postcardData(photo,gap,patch,example,gold,note,greeting='',fromName=''){
  const data={gold,note,greeting,from:fromName,piece:patch.toDataURL(),train:example};
  let ox=0,oy=0,k=.875;
  if(example){
    data.picture=crossing;
  }else{
    const view=makeCanvas(1344,896),g=view.getContext('2d');
    // Keep the hole and its immediate surroundings. Only the displayed pixels
    // leave this function. Re-encoding the crop also omits camera metadata.
    const d=Math.max(gap.w,gap.h);
    k=Math.min(1344/Math.min(5.45*d,photo.width),896/Math.min(3.64*d,photo.height),478/d);
    const align=(length,center,room)=>length*k<=room?(room-length*k)/2:Math.max(room-length*k,Math.min(0,room/2-center*k));
    ox=align(photo.width,gap.cx,1344);oy=align(photo.height,gap.cy,896);
    g.fillStyle='#213e40';g.fillRect(0,0,1344,896);
    g.imageSmoothingQuality='high';g.drawImage(photo,ox,oy,photo.width*k,photo.height*k);
    data.picture=view.toDataURL('image/jpeg',.93);
  }
  return {...data,x:gap.cx*k+ox,y:gap.cy*k+oy,w:gap.w*k,h:gap.h*k};
}
function postcardFile(data){
  const code=data.train?[makeCanvas,boardFrom,foilImage,createRailway]:[];
  // Serialize data as data. No note text becomes markup in either version.
  const json=JSON.stringify(data).replace(/</g,'\\u003c').replace(/>/g,'\\u003e').replace(/&/g,'\\u0026');
  const doc=`<!doctype html><html lang="en"><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src data:; style-src 'unsafe-inline'; script-src 'unsafe-inline'">
<title>Last Piece · A puzzle for you</title>
<style>body{margin:0;background:#efe8d8}main{width:min(92%,680px);margin:clamp(18px,5%,55px) auto}p{color:#415b59;font:600 13px system-ui;text-align:center}</style>
<main>${cardFace}<p>Tap the picture again to replay.</p></main>
<script>'use strict';
${code.concat(playPostcard).join('\n')}
playPostcard(document,${json});
<\/script></html>`;
  return new Blob([doc],{type:'text/html;charset=utf-8'});
}
