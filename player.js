'use strict';
// The draggable piece and the small train on the track share a clock.
function mountRailway(scene,element){
  const find=sel=>element.querySelector(sel);
  const board=find('#board'),canvas=find('canvas'),g=canvas.getContext('2d');
  const scrub=find('#railTime'),play=find('#railPlay'),caption=find('#railText');
  const modes=[find('#byDay'),find('#byNight')],reduced=matchMedia('(prefers-reduced-motion: reduce)');
  let t=0,dark=false,running=!reduced.matches,held=null,last=0,frame=0,visible=false;
  let parked=false,transition=null,discardClick=false;
  function toggle(el,value){el.setAttribute('aria-pressed',String(value))}
  function title(el,value){el.title=value;el.setAttribute('aria-label',value)}
  const fit=()=>transition?transition.seat:t>=1.92&&t<9.65;
  let state='';
  function labels(){
    const inPlace=fit();
    const next=[inPlace,dark,running].join();
    if(next===state)return;
    state=next;
    toggle(board,inPlace);
    title(board,inPlace?'Lift the piece out':'Fit the piece to start the train');
    title(play,running?'Pause the crossing':'Play the crossing');
    play.classList.toggle('playing',running);
    modes.forEach((el,i)=>toggle(el,i===+dark));
    const message=inPlace?'Tap to lift the piece':'Drag or tap the piece';
    if(message!==caption.textContent)caption.textContent=message;
  }
  function paint(){
    g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,canvas.width,canvas.height);
    const k=canvas.width/1920;
    g.setTransform(k,0,0,k,192*k,192*k);
    const pos=held?.point||transition?.point;
    scene.draw(g,t,dark,pos);
    const handle=pos||scene.position(t);
    board.style.setProperty('--x',handle.x/15.36+'%');
    board.style.setProperty('--y',handle.y/10.24+'%');
    const at=Math.round(1000*t/scene.duration);
    if(+scrub.value!==at)scrub.value=at;
    scrub.parentNode.style.setProperty('--travel',at/1000);
    labels();
  }
  function size(){
    if(board.offsetWidth===0)return;
    const width=Math.min(1920,Math.round(board.offsetWidth*Math.min(2,devicePixelRatio)*1920/1536));
    if(canvas.width!==width){canvas.width=width;canvas.height=Math.round(width*1408/1920)}
    paint();
  }
  function schedule(){
    if(visible&&!document.hidden&&!held&&(running||transition)&&!frame)frame=requestAnimationFrame(tick);
  }
  function tick(now){
    frame=0;
    if(!visible||document.hidden||held||(!running&&!transition)){last=0;return}
    if(last&&now-last<1000/42){schedule();return}
    const dt=last?Math.min(.08,(now-last)/1000):0;last=now;
    if(transition){
      const a=transition;a.time+=dt;
      const p=Math.min(1,a.time/a.duration),e=p*p*(3-2*p);
      for(const key in a.from)a.point[key]=a.from[key]+(a.end[key]-a.from[key])*e;
      a.point.y-=a.arc*Math.sin(Math.PI*p);
      if(p>=1){
        transition=null;t=a.seat?1.92:0;running=a.seat&&!reduced.matches;
        if(a.seat&&reduced.matches)t=3.5;
      }
    }else if(running){
      t+=dt;
      if(t>=scene.duration){t-=scene.duration;dark=!dark}
    }
    paint();schedule();
  }
  function refresh(){last=0;paint();schedule()}
  function release(from,seat){
    const dest=scene.position(seat?1.92:0);
    const d=Math.hypot(from.x-dest.x,from.y-dest.y);
    parked=!seat;running=false;t=seat?1.55:0;
    transition=reduced.matches?null:{from,point:{...from},end:dest,seat,arc:Math.min(205,d*.26),duration:.18+Math.min(.58,d/1300),time:0};
    if(!transition)t=seat?3.5:0;
    refresh();
  }
  function timeAt(value,resume){
    transition=null;held=null;board.classList.remove('held');parked=false;t=value;running=resume;refresh();
  }
  function changeMode(n){
    const again=dark===n;
    dark=n;
    if(reduced.matches)timeAt(3.5,false);
    else if(again||parked)timeAt(0,true);
    else timeAt(.52,true);
  }
  modes[0].onclick=()=>changeMode(false);modes[1].onclick=()=>changeMode(true);
  play.onclick=()=>{
    if(transition)timeAt(transition.seat?1.92:0,true);
    else timeAt(t>=scene.duration?0:t,!running);
  };
  scrub.oninput=()=>timeAt(+scrub.value*scene.duration/1000,false);
  // Account for the rotation of the print around its centre and for CSS pixel density.
  function point(e){
    const b=board.getBoundingClientRect(),dx=e.clientX-b.left-b.width/2,dy=e.clientY-b.top-b.height/2;
    const matrix=getComputedStyle(board).transform,angle=matrix==='none'?0:-Math.atan2(new DOMMatrix(matrix).b,new DOMMatrix(matrix).a);
    const k=1536/board.offsetWidth;
    return {x:768+(dx*Math.cos(angle)-dy*Math.sin(angle))*k,y:512+(dy*Math.cos(angle)+dx*Math.sin(angle))*k};
  }
  board.onpointerdown=e=>{
    discardClick=false;
    if(!e.isPrimary||e.button!==0||held)return;
    const p=point(e),pos=transition?.point||scene.position(t);
    if(Math.abs(p.x-pos.x)>206||Math.abs(p.y-pos.y)>205)return;
    held={id:e.pointerId,p,clientX:e.clientX,clientY:e.clientY,point:{...pos},pos:{...pos},moved:false};
    board.setPointerCapture(e.pointerId);board.classList.add('held');
  };
  board.onpointermove=e=>{
    if(!held||held.id!==e.pointerId)return;
    // Allow the same finger drift on a phone and a large print. Test the
    // gesture in screen pixels before moving the piece in artwork coordinates.
    const threshold=e.pointerType==='touch'?8:5;
    if(!held.moved&&Math.hypot(e.clientX-held.clientX,e.clientY-held.clientY)<threshold)return;
    held.moved=true;
    const p=point(e),dx=p.x-held.p.x,dy=p.y-held.p.y;
    const x=Math.max(65,Math.min(1470,held.pos.x+dx)),y=Math.max(70,Math.min(973,held.pos.y+dy));
    const a=Math.min(1,Math.hypot(x-790,y-490)/250);
    held.point={x,y,lift:.22+.78*a,r:.18*a,k:1+.14*a};
    paint();
  };
  function drop(e,cancel){
    if(!held||e.pointerId!==held.id)return;
    const item=held;held=null;board.classList.remove('held');
    if(cancel||!item.moved){refresh();return}
    discardClick=true;
    const p=item.point;release(p,Math.hypot(p.x-790,p.y-490)<165);
  }
  board.onpointerup=e=>drop(e,false);board.onpointercancel=board.onlostpointercapture=e=>drop(e,true);
  board.onclick=e=>{
    if(discardClick&&e.detail){discardClick=false;return}
    release(transition?.point||scene.position(t),!fit());
  };
  reduced.onchange=()=>timeAt(0,!reduced.matches);
  new ResizeObserver(size).observe(board);
  new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;last=0;schedule()}).observe(board);
  document.addEventListener('visibilitychange',()=>{last=0;schedule()});
  board.disabled=false;size();
}
