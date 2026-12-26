'use strict';
// A little paper railway. Everything is timed from a supplied clock, so the
// same scene can be played, scrubbed, exported and filmed at any resolution.
function createRailway(art,board){
  const W=1536,H=1024,TAU=2*Math.PI;
  const {sin,cos,abs,pow}=Math;
  const clamp=x=>Math.min(1,Math.max(0,x)),ramp=(t,a,b)=>clamp((t-a)/(b-a));
  function smooth(t,a,b){const v=ramp(t,a,b);return v*v*(3-2*v)}
  let seed=61493;
  function random(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
  function dot(g,x,y,r,ink){
    g.beginPath();g.arc(x,y,r,0,TAU);g.fillStyle=ink;g.fill();
  }
  function path(g,d,fill,stroke,width=1){
    const p=typeof d==='string'?new Path2D(d):d;
    if(fill){g.fillStyle=fill;g.fill(p)}
    if(stroke){g.strokeStyle=stroke;g.lineWidth=width;g.stroke(p)}
  }
  function box(g,x,y,w,h,ink,r=0){
    g.fillStyle=ink;
    if(r){g.beginPath();g.roundRect(x,y,w,h,r);g.fill()}else g.fillRect(x,y,w,h);
  }
  function halo(g,x,y,r,c,alpha=1){
    const fade=g.createRadialGradient(x,y,0,x,y,r);
    fade.addColorStop(0,c);fade.addColorStop(1,c.slice(0,7)+'00');
    g.save();g.globalAlpha*=alpha;g.fillStyle=fade;g.fillRect(x-r,y-r,r*2,r*2);g.restore();
  }
  function texture(g,x,y,w,h,n,strength=1){
    g.save();for(let i=0;i<n;i++){
      g.globalAlpha=random()*.24*strength;
      box(g,x+random()*w,y+random()*h,1+random()*2.3,.8+random()*1.5,random()<.5?'#142335':'#fff7d7');
    }g.restore();
  }
  function terrain(g){
    // Draw the wooded ridge and track that are hidden behind the parked train.
    g.save();g.clip(new Path2D('M315 456L375 377L547 345L700 348L939 332L1000 378L1090 462L1080 481L320 487Z'));
    function hills(fn,base,colors){
      for(let x=300;x<1100;x+=2){
        const y=fn(x)+sin(.054*x)*3.5+sin(.118*x)*2.1+random()*6;
        box(g,x,y,3,500-y,base);
        for(let k=0;k<13;k++){
          const u=x+(random()-.5)*14,v=y+random()*53;
          const h=5+random()*10;
          g.fillStyle=colors[(random()*colors.length)|0];g.beginPath();g.moveTo(u-3,v);g.lineTo(u,v-h);g.lineTo(u+3,v);g.fill();
        }
      }
    }
    hills(x=>366+10*sin(x*.014)+4*cos(x*.032),'#506d7c',['#476d82','#456980','#628193','#456c81','#51798d']);
    hills(x=>404+16*sin(x*.013)+6*cos(x*.036),'#214963',['#18445e','#32596d','#416375','#315976']);
    hills(x=>429+16*sin(x*.019)+6*cos(x*.038),'#123749',['#15384a','#173950','#133444','#345565']);
    for(const [cx,cy,r] of [[401,424,55],[541,458,38],[786,448,54],[870,433,34],[995,466,48]]){
      for(let j=0;j<33;j++){
        const x=cx+(random()-.5)*r*2,y=cy+abs(cx-x)*.36+random()*27,R=7+random()*12;
        dot(g,x,y,R,'#8f4328');
        for(let i=0;i<56;i++)dot(g,x+(random()-.5)*R*2,y-R*random(),1.3+random()*3,
          ['#b84f2c','#e3662a','#f7a536','#b44a31','#e38334'][(random()*5)|0]);
      }
    }
    for(let x=325;x<1090;x+=19){
      const y=467-(x-360)*.009;
      box(g,x,y,2.5,18,'#26262a');box(g,x,y,1,16,'#fcd398');
    }
    for(const [dy,width,color] of [[0,4,'#4c4035'],[-1,1.7,'#ebc78c'],[9,2.5,'#24252b'],[15,5,'#313039'],[17,2,'#eed2a1']]){
      path(g,'M310 '+(468+dy)+' L1090 '+(460.5+dy),null,color,width);
    }
    texture(g,317,344,782,145,35000,1.05);g.restore();

    // Breaks in the sky are painted in the same short strokes as the woodblock.
    g.save();
    const clouds=new Path2D('M934 156Q982 133 996 103Q1004 90 1036 102L1081 117L1092 153L960 169Z');
    g.clip(clouds);
    const sky=g.createLinearGradient(965,110,1060,157);
    sky.addColorStop(0,'#3898aa');sky.addColorStop(1,'#47a4af');
    box(g,920,85,200,100,sky);texture(g,930,92,170,80,4800,.65);g.restore();
    for(let i=0;i<30;i++){
      const x=930+random()*120,y=160-(x-930)*.22+random()*6;
      path(g,'M'+x+' '+y+'l'+(15+random()*61)+' -10 -28 7Z',i%3?'#ffe1a99e':'#ffe0b36e');
    }
  }
  function nightPlate(day){
    const c=makeCanvas(W,H),g=c.getContext('2d');
    g.drawImage(day,0,0);
    const pixels=g.getImageData(0,0,W,H),d=pixels.data;
    // The paper keeps its original grain, under a moonlit palette.
    for(let y=0;y<H;y++)for(let x=0;x<W;x++){
      const i=(y*W+x)*4,r=d[i],v=d[i+1],b=d[i+2],l=(r*.29+v*.57+b*.14)/255;
      const warm=Math.max(0,r-b)/255,high=pow(l,3),blue=Math.max(0,b-r)/255;
      let R=6+high*67+warm*60,G=16+high*115+l*12+blue*11,B=34+high*138+l*22+blue*18;
      if(y<300&&x>960){
        const shade=1-.48*smooth(x,960,1120);
        R*=shade;G*=shade;B=B*shade+12;
      }
      if(y<220&&x>1160&&x<1332){
        const k=clamp((77.9-Math.hypot(x-1246,y-130))*1.4);
        R+=(247+(r-252)*.24-R)*k;G+=(234+(v-194)*.21-G)*k;B+=(183+(b-125)*.28-B)*k;
      }
      d[i]=R;d[i+1]=G;d[i+2]=B;
    }
    g.putImageData(pixels,0,0);
    halo(g,1246,130,209,'#fff4ca',.29);
    const houses=[[1200,672,6,11],[1268,671,1,9],[1302,668,3,10],[1197,708,5,10],
      [1258,708,1,9],[1043,655,2,9],[1080,651,5,9],[1112,737,3,10],[831,691,2,8],[881,694,4,9]];
    for(const [x,y,count,width] of houses){
      halo(g,x+count*width/2,y+4,30+count*6,'#ff9c31',.44);
      for(let j=0;j<count;j++){
        box(g,x+j*width,y,width-2,11,j%3===0?'#f99339':'#ffdb7c');
        box(g,x+width*(j+.5)-2,y,1,11,'#85462e');
      }
    }
    for(let i=0;i<8;i++){
      const x=232+i*149,y=491-(x-360)*.009;
      halo(g,x,y,36,'#ffaa3b',.54);dot(g,x,y,3.5,'#ffdf95');
    }
    for(let i=0;i<72;i++){
      const y=835+random()*102;
      box(g,1190+(y-870)*.6+random()*95,y,random()*36+3,random()*2+.7,'#ffca714f');
    }
    return c;
  }

  // Draw the two car bodies in separate local coordinate systems. The wheelsets,
  // couplers and headlight are driven by distance along the rail, not frame count.
  function coach(length,front,night){
    const c=makeCanvas((length+14)*2,214),g=c.getContext('2d'),w=length;
    g.scale(2,2);g.translate(6,4);
    const ink='#1e2326',red=night?'#b4341e':'#e13719',ivory=night?'#e5923b':'#ffe1a5';
    const body=g.createLinearGradient(0,0,0,84);
    for(const [n,col] of [[0,'#781d18'],[.2,red],[.59,red],[.86,night?'#942916':'#cc2811'],[1,'#401e1b']])body.addColorStop(n,col);
    box(g,7,76,w-14,13,ink,3);box(g,98,83,51,10,'#353737',2);box(g,153,82,28,11,ink,2);
    for(let x=18;x<w-25;x+=32)box(g,x,81,22,3,'#554638');
    for(let i=0;i<4;i++){
      const x=35+i*(w-77)/4;
      box(g,x,4,33,9,ink,2);box(g,x+1,4,28,1.5,'#c6a989');box(g,x+5,6,23,2,'#51525a');
    }
    box(g,2,9,w-5,68,ink,15);box(g,4,10,w-9,22,'#494a48',11);
    box(g,9,11,w-18,3,'#ecd2a2',1.5);
    box(g,1,15,w-2,64,body,9);box(g,1,34,w-2,42,red,2);
    box(g,2,23,w-4,33,ivory,1);
    box(g,3,18,w-7,1.5,'#ffb161');box(g,2,57,w-4,2,'#721e13');
    box(g,3,74,w-6,2,'#812615');box(g,10,71,w-25,.9,'#f38442');
    for(let i=0;i<8;i++){
      const bw=(w-63)/8,x=28+i*bw,y=28;
      box(g,x,y,bw-3,23,ink,2.9);
      const win=g.createLinearGradient(0,29,0,51);
      win.addColorStop(0,'#d8782a');win.addColorStop(.6,night?'#fff4a8':'#ffca69');win.addColorStop(1,'#f89430');
      box(g,x+1.6,y+1.7,bw-6,19,win,1.8);
      box(g,x+2,y+3,bw-8,1.5,'#fff7c7');
      if(i!==4){
        const u=x+8+random()*6,v=40+random()*5;
        dot(g,u,v,3.55,'#432a21');dot(g,u+2,v+.7,2.3,'#704833');
        path(g,'M'+(u-6)+' 49q0 -8 6 -7q5 0 6 7Z','#422e2a');
        if(i%3===0){dot(g,x+bw-9,44,2.7,ink);box(g,x+bw-13,46,8,3,ink,1)}
      }
      box(g,x+1,29,1,20,'#ffb65b');
      if(night)halo(g,x+bw/2,40,22,'#ffb52a',.24);
    }
    for(const x of [6,w-33]){
      box(g,x,21,18,55,ink,1);box(g,x+1.4,22,15.2,52,red);
      box(g,x+2,24,14,31,ivory);box(g,x+3,28,12,21,ink,1.4);
      box(g,x+4.5,29,9,16,'#f9be62');box(g,x+13,55,1,8,'#ffb97b');
    }
    if(front){
      box(g,w-13,25,12,27,ink,3);box(g,w-11,27,8,22,'#464648',1.4);
      box(g,w-9,28,5,10,'#fff6ca');dot(g,w-6,64,4,ink);dot(g,w-6,64,2.8,'#ffe191');
      dot(g,w-14,19,3.2,'#fff2b5');
      box(g,w-6,78,9,4,ink);
    }
    for(const x of [23,w-89]){
      box(g,x,82,63,9,ink,2);box(g,x+5,84,52,1.5,'#8a6c51');
    }
    for(let i=0;i<85;i++)box(g,random()*(w-5)+3,60+random()*12,1+random()*4,.8,'#ff8d465f');
    g.globalCompositeOperation='source-atop';texture(g,0,5,w,80,5800,.76);
    return c;
  }
  function train(g,cars,distance,t,night){
    const start=(373+distance+620)%2200-620;
    for(const bx of [start,start-2200,start+2200]){
      if(bx>W+10||bx< -615)continue;
      g.save();g.translate(bx,486-(bx-373)*.01);g.rotate(-.010);
      box(g,0,-1,584,3,'#140e0ba1');box(g,262,-64,30,51,'#191e24',4);
      for(let i=0;i<3;i++)box(g,272+i*4,-62,1.5,47,'#625749');
      for(const [idx,x,w] of [[0,0,274],[1,280,302]]){
        g.save();g.translate(x,0);
        const bounce=.65*Math.sin(t*14+idx*2);
        for(const cx of [37,68,w-75,w-44]){
          g.save();g.translate(cx,-9);g.rotate(distance/9);dot(g,0,0,10,'#171e22');
          dot(g,0,0,7.3,'#674f40');dot(g,0,0,6.2,'#20232a');
          for(let i=0;i<4;i++){box(g,-6,-.5,12,1,'#77634e');g.rotate(Math.PI/4)}
          dot(g,0,0,2.2,'#b0815b');g.restore();
        }
        g.drawImage(cars[idx],-6,-104+bounce,w+14,107);g.restore();
      }
      if(night){
        const grad=g.createLinearGradient(576,-29,835,-34);
        grad.addColorStop(0,'#fff5a898');grad.addColorStop(1,'#ffce6800');
        path(g,'M576 -37L841 -88V4L576 -34Z',grad);
        halo(g,576,-36,51,'#fffaca',.87);halo(g,566,-81,20,'#ffcf6b',.8);
        dot(g,576,-36,5,'#ffffe9');
      }
      g.restore();
    }
  }

  const day=makeCanvas(W,H),bg=day.getContext('2d');
  bg.drawImage(art,0,0,W,H);terrain(bg);
  const night=nightPlate(day);
  const carSets=[false,true].map(n=>[coach(274,false,n),coach(302,true,n)]);
  const banks=new Path2D('M0 238L100 339L138 428L169 415L183 454L179 469L195 483L198 501H0Z M1536 332L1449 384L1457 408L1416 398L1440 425L1380 427L1397 438L1356 438L1379 456L1325 448L1344 463L1303 478L1322 482L1290 504H1536Z');
  const glints=Array.from({length:126},()=>{
    const row=random(),y=789+227*row;
    const x=row<.22?699+random()*170:row<.57?770+random()*(y<852?230:450):1030+random()*(y<952?245:493);
    return {x,y,w:6+random()*42,phase:random()*TAU,v:.7+random()*1.5};
  });
  const stars=Array.from({length:106},()=>[228+random()*1225,random()*275,random()*TAU,random()*2.2+.7]);
  const flare=new Path2D('M0 -1Q.07 -.08 .75 0Q.07 .08 0 1Q-.07 .08 -.75 0Q-.07 -.08 0 -1Z');
  function shine(g,x,y,r,ink='#fff5c7'){
    g.save();g.translate(x,y);g.scale(r,r);path(g,flare,ink);g.restore();
  }
  function air(g,t,dark){
    if(dark){
      for(const [x,y,n,r] of stars){
        if((x<880&&y<110)||(x>1330&&y>80)||y>114+abs(x-480)*.34||Math.hypot(x-1246,y-130)<86)continue;
        const glow=.6+.4*sin(n+3*t);
        if(r<2.3)dot(g,x,y,r*glow,'#eef9f2');
        else shine(g,x,y,1.3+r*glow*3.3);
      }
      const a=ramp(t,4.4,5.3);
      if(a>0&&a<1){
        const x=1315-473*a,y=8+181*a;
        g.save();g.globalAlpha=sin(a*Math.PI);
        const tail=g.createLinearGradient(x,y,x+163,y-62);
        tail.addColorStop(0,'#ffefc4');tail.addColorStop(1,'#9bd0f500');
        path(g,'M'+x+' '+y+'l164 -65 -163 69Z',tail);
        shine(g,x,y,12);g.restore();
      }
    }
    for(let i=0;i<6;i++){
      const x=908+(t-2)*74+i*21,y=182-i*8-11*sin(t*1.75+i*.53)-(t-2)*8+23*cos(i*1.24);
      const flap=sin(t*8+i*1.18+.7*sin(t*2.8));
      g.save();g.translate(x,y);g.rotate(-.14+.08*sin(i+t*1.4));
      const k=i%3===0?1:.75;g.scale(k,k);
      const ink=dark?'#101936':'#19292b';
      path(g,'M-9 0Q4 -4 9 -1L14 1 7 1Q3 5 -6 3L-15 6Z',ink);
      for(const dir of [-1,1]){
        const elbow=-4-9*flap,tip=elbow+2-9*sin(t*8+i*1.18+.7*sin(t*2.8)-.75);
        g.beginPath();g.moveTo(-5,1);g.quadraticCurveTo(3*dir,elbow,dir*17-5,tip);
        g.quadraticCurveTo(dir*9,elbow+5,4,1);g.fillStyle=ink;g.fill();
      }g.restore();
    }
  }
  function water(g,t,dark){
    for(const {x,y,w,phase,v} of glints){
      const a=(t*v*.46+phase)%1,l=sin(a*Math.PI),u=x+65*(a-.5),top=y+4*sin(phase+t*4);
      g.fillStyle=dark?'#8cc8d8':'#fffbd5';
      g.globalAlpha=.12+.75*l*l;g.fillRect(u,top,w*l,1+l*1.9);
      if(w>40&&l>.7)shine(g,u,top,63*(l-.7),dark?'#fff5b2':'#fffff6');
    }
    g.globalAlpha=1;
  }
  const lanterns=Array.from({length:24},(_,i)=>[224+random()*1120,random(),.39+random()*.67,i]);
  function lights(g,t){
    for(const [sx,offset,k,i] of lanterns){
      const p=(offset+t*(k*.068+.027))%1;
      const y=815-p*942,x=sx+76*sin(t*.84+offset*TAU)+p*81;
      const a=smooth(p,0,.09)*(1-smooth(p,.8,1));
      g.save();g.globalAlpha=a;g.translate(x,y);
      g.rotate(.12*cos(i+t*1.55));g.scale(k,k);
      halo(g,0,0,69,'#ffab36',.65);
      const lamp=g.createLinearGradient(0,-25,0,19);
      lamp.addColorStop(0,'#ff772c');lamp.addColorStop(.52,'#ffb13c');lamp.addColorStop(.9,'#fff1a6');
      path(g,'M-15 -17Q-16 -24 0 -25Q16 -24 15 -17L10 17Q0 21 -10 17Z',lamp,'#ffb846',1.3);
      path(g,'M-7 -23L-5 16M7 -23L5 16M-13 -10H13M-12 4H12',null,'#9342136b',1.35);
      box(g,-10,16,20,3,'#aa5227',1.5);
      halo(g,0,11,12,'#fff8bc',.9);dot(g,0,12,2.8,'#fffcda');g.restore();
    }
  }
  const leafPath=new Path2D('M0 16L-22 21L-15 11L-34 2L-29 0L-42 -16L-16 -8L-21 -32L-7 -18L1 -51L9 -18L24 -34L19 -9L44 -19L32 -1L35 1L17 10L26 18L3 16Z');
  const veins=new Path2D('M2 30Q-2 16 1 -39M0 14L-33 -10M0 14L35 -11M0 14L-17 -24M0 14L19 -26');
  const leaves=Array.from({length:17},(_,i)=>[i===0?1.28:.27+random()*.79,random()*2020,random(),i]);
  function autumn(g,t,dark){
    for(const [k,sx,off,i] of leaves){
      const p=(off+t*(i%3===0?2:1)/10.5)%1,dy=p*1340-140;
      const x=(sx-470*p+120*sin(13*p+i)+2040)%1950-190;
      if(x<-84||x>1620||dy<-75||dy>1100)continue;
      const roll=cos(16*p+i*7),y=dy+25*sin(p*19+i);
      g.save();g.translate(x,y);g.rotate(3.1*sin(p*6+i)+p*4);
      g.scale(k*(.25+.75*abs(roll)),k);
      path(g,leafPath,['#d22d12','#eda32a','#ed5417','#b72811'][i%4],dark?'#fc9a40':'#962910',1.6);
      path(g,veins,null,'#ffce70',1.7);g.restore();
    }
  }
  const scene=makeCanvas(W,H),screen=scene.getContext('2d');
  function journey(g,t,dark){
    const plate=dark?night:day;
    g.drawImage(plate,0,0);
    air(g,t,dark);water(g,t,dark);
    const progress=smooth(t,2.27,9.12);
    train(g,carSets[+dark],progress*2200,t,dark);
    g.save();g.clip(banks);g.drawImage(plate,0,0);g.restore();
    if(dark)lights(g,t);
  }
  const gold=makeCanvas(370,370),foil=gold.getContext('2d');
  foil.translate(-600,-315);foil.clip(board.gap);foil.drawImage(foilImage(),619,337,337,337);
  path(foil,board.gap,null,'#fff5a8',10);
  const fixed=[false,true].map(dark=>{
    const c=makeCanvas(W,H),g=c.getContext('2d');
    g.drawImage(board.photo,0,0);if(dark)g.drawImage(gold,600,315);else g.drawImage(board.piece,0,0);
    return c;
  });
  // Each cardboard cut has its own hinge and delay. The ripple radiates from
  // the repaired tile. Completed flips reveal a single continuous moving scene.
  function wave(g,t,dark,level){
    if(level>1.36){journey(g,t,dark);return}
    journey(screen,t,dark);
    const still=fixed[+dark];
    // The unturned paper has another print beneath it, visible between folds.
    g.drawImage(scene,0,0);
    box(g,0,0,W,H,dark?'#0c16359e':'#40231178');
    for(const {path:cut,x,y,delay} of board.tiles){
      const p=smooth(level,delay,delay+.52),lift=sin(p*Math.PI);
      g.save();
      if(p>0&&p<1){
        g.translate(x,y-26*lift);g.transform(1+.015*lift,-.06*lift,.024*lift,Math.max(.024,abs(cos(p*Math.PI))),0,0);g.translate(-x,-y);
        path(g,cut,'#ffca75','#ffc776',10);
      }
      g.clip(cut);
      const u=Math.max(0,Math.floor(x-182)),v=Math.max(0,Math.floor(y-175));
      g.drawImage(p<.5?still:scene,u,v,364,350,u,v,364,350);
      if(lift>.02){g.globalAlpha=.48*lift;box(g,u,v,364,350,p<.5?'#ffefaf':'#481f15')}
      g.restore();
    }
  }
  const duration=10.5;
  function position(t){
    const u=1-smooth(t,.93,1.92)+smooth(t,9.65,duration),v=sin(Math.PI*u);
    return {x:790+u*600+v*42,y:490+u*421-253*v+u*19*sin(TAU*t/2.1),
      r:.28*u-.21*v+.073*u*sin(TAU*t/2.1),k:1+.135*u+.14*v,lift:u};
  }
  function piece(g,pos,t,dark){
    const {x,y,r,k,lift}=pos;
    g.save();g.translate(x,y);g.rotate(r);g.scale(k,k);g.translate(-790,-490);
    if(lift>.005){
      g.save();g.translate(6*lift,10*lift);g.shadowOffsetY=17*lift;g.shadowColor='#28130a9e';g.shadowBlur=21*lift;
      path(g,board.gap,'#80502a','#8f5a30',3);g.restore();
      path(g,board.gap,'#f3c590','#ffedbc',6*lift);
    }
    if(dark){
      g.drawImage(gold,600,315);
      g.save();g.clip(board.gap);
      const u=473+((t+.24)%1.6)*428;
      const shine=g.createLinearGradient(u,390,u+120,450);
      shine.addColorStop(0,'#fff9dd00');shine.addColorStop(.5,'#fffef7b0');shine.addColorStop(1,'#fff9dd00');
      box(g,600,315,370,370,shine);g.restore();
    }else g.drawImage(board.piece,600,315,370,370,600,315,370,370);
    g.restore();
  }
  function draw(g,t,dark=false,held=null){
    const level=Math.min(t-1.92,9.65-t);
    if(held||level<0){
      g.drawImage(board.photo,0,0);
      const pos=held||position(t);
      const d=Math.hypot(pos.x-790,pos.y-490);
      if(held||pos.lift>.07){
        g.save();g.lineJoin='round';g.setLineDash([15,13]);g.lineDashOffset=-t*64;
        path(g,board.gap,null,d<158?'#218371':'#c178347a',4);g.restore();
      }
      piece(g,pos,t,dark);
      if(pos.lift>.93){
        g.save();g.translate(pos.x+109,pos.y-159);g.rotate(.1*sin(t*6));
        g.lineCap='round';path(g,'M8 -15l-1 -39M43 5l37 -34M62 38l45 -1',null,'#ffefbc',17);
        path(g,'M8 -15l-1 -39M43 5l37 -34M62 38l45 -1',null,'#dc441f',10);g.restore();
      }
    }else{
      g.save();g.beginPath();g.rect(0,0,W,H);g.clip();wave(g,t,dark,level);g.restore();
      if(level<.62){
        for(let j=0;j<14;j++){
          const a=j*2.39996,r=148+123*smooth(level,0,.6);
          shine(g,790+cos(a)*r,490+sin(a)*r,28*sin(Math.PI*level/.62),'#fff6b2');
        }
      }
    }
    autumn(g,t,dark&&level>1);
  }
  return {draw,position,duration};
}
