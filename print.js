'use strict';
function foilImage(){
  const c=makeCanvas(900,900),g=c.getContext('2d');
  const shade=g.createLinearGradient(30,60,860,810);
  ['#9a5414','#e79920','#ffdb62','#e59b17','#ffdd6b','#be7316'].forEach((v,i)=>shade.addColorStop(i/5,v));
  g.fillStyle=shade;g.fillRect(0,0,900,900);
  g.lineWidth=3;g.strokeStyle='#fff1be8c';
  for(let j=0;j<13;j++)for(let i=-1;i<7;i++){
    const x=i*160+(j%2)*80,y=j*80;
    for(let r=16;r<=80;r+=16){
      g.beginPath();g.arc(x,y,r,Math.PI,2*Math.PI);g.stroke()
    }
    if(i%2===j%2){
      g.translate(x,y-38);g.fillStyle='#fff7c8';
      g.fill(new Path2D('M0 -21 Q2 -2 16 0 Q2 2 0 21 Q-2 2 -16 0 Q-2 -2 0 -21'));g.translate(-x,38-y);
    }
  }
  const d=g.getImageData(0,0,900,900);let z=707;
  for(let i=0;i<d.data.length;i+=4){
    z=(Math.imul(1664525,z)+1013904223)>>>0;
    const a=z/4294967296*26-13;for(let k=0;k<3;k++)d.data[i+k]+=a;
  }
  g.putImageData(d,0,0);return c;
}
function makePatch(lid,gap,match,maxSide=1250){
  // Keep source detail when the box photograph is sharper than the photograph of the gap.
  const k=clamp(1/match.scale,Math.min(2,maxSide/Math.max(gap.w,gap.h)),maxSide/Math.max(gap.w,gap.h));
  const c=makeCanvas(gap.w*k,gap.h*k),ctx=c.getContext('2d');
  ctx.imageSmoothingQuality='high';ctx.scale(c.width/gap.w,c.height/gap.h);ctx.translate(-gap.x,-gap.y);
  ctx.clip(gap.path,'evenodd');drawPicture(ctx,lid,gap,match);return c;
}
function coversGap(lid,gap,match){
  const m=pictureMatrix(gap,match).inverse();
  return gap.paths.every(path=>path.every(([x,y])=>{
    const u=x*m.a+y*m.c+m.e,v=x*m.b+y*m.d+m.f;
    return u>=0&&v>=0&&u<=lid.width&&v<=lid.height;
  }));
}
function saveBlob(blob,name){
  const url=URL.createObjectURL(blob),a=document.createElement('a');
  a.href=url;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),60000);
}
// Display units affect labels only. All page geometry stays in millimeters.
function sizeLabel(w,h,unit,separator=' × '){
  const digits=unit===1?1:3;
  return (w/unit).toFixed(digits)+separator+(h/unit).toFixed(digits)+(unit===1?' mm':' in');
}
function pdfColor(hex){
  const n=parseInt(hex.slice(1),16);
  return [(n>>16)&255,(n>>8)&255,n&255].map(v=>(v/255).toFixed(3).replace(/^0/,'')).join(' ');
}
// One layout description feeds both the PDF and the on-screen sheet preview.
// Every coordinate and stroke width is in millimeters measured from the page's top-left corner.
function sheetItems(mm,gap,paper,unit=1){
  const [W,H]=paper==='A4'?[210,297]:[215.9,279.4];
  const ink='#142e30',red='#c9381a',muted='#4a5957',line='#bdc2ba',dark='#383838',fade='#f7f5ed';
  const items=[];
  const rect=(x,y,w,h,fill)=>items.push({k:'rect',x,y,w,h,fill});
  const txt=(x,y,s,size=10,font=1,color=ink)=>items.push({k:'text',x,y,s,size,font,color});
  const rule=(x1,y1,x2,y2,stroke=line,width=.2)=>items.push({k:'line',x1,y1,x2,y2,stroke,width});
  rect(0,0,W,H,'#ffffff');rect(13,12,2.5,13,red);txt(19,20,'Last Piece',26,3);txt(19,25,'JIGSAW  /  REPAIR SHEET',8,2,red);
  txt(W-80,17,'PRINT AT 100%  /  ACTUAL SIZE',10,2);
  txt(W-80,23,paper+'    |    Turn off Fit to page',9,1,muted);
  rule(13,31,W-13,31,ink,.38);
  const row=(H-87)/2,col=(W-26)/2;
  rule(W/2,34,W/2,32+row*2);rule(13,33+row,W-13,33+row);
  function placement(ix,iy,factor,label,outline=false){
    const x=13+ix*col,top=33+iy*row;
    const w=mm*factor,h=w*gap.h/gap.w,left=x+(col-w)/2,v=top+10+(row-11-h)/2;
    txt(x+3,top+6,label,9,2,ix+iy===0?red:ink);
    txt(x+col-33,top+6,sizeLabel(w,h,unit,' x '),8.5,1,muted);
    items.push({k:'patch',x:left,y:v,w,h,outline,stroke:outline?ink:dark,width:outline?.15:.085,paths:gap.paths,gx:gap.x,gy:gap.y});
  }
  placement(0,0,1,'01   MEASURED');placement(1,0,1,'02   OUTLINE',true);
  placement(0,1,.98,'03   SMALLER');placement(1,1,1.02,'04   LARGER');
  rule(13,H-52,W-13,H-52,ink,.38);
  txt(13,H-43,'Check the scale first',13,2);
  txt(13,H-36,'The bar must measure 50 mm. Try the paper outline in the gap.',9);
  txt(13,H-30,'Pick the closest fit. Glue it to card as thick as the puzzle.',9);
  txt(13,H-24,'Let it dry, then trim along the fine line. Never force the fit.',9);
  const barX=W-66;
  txt(barX,H-43,'50 mm',10,2);
  for(let i=0;i<10;i++)rect(barX+i*5,H-37,5,4,i%2?fade:ink);
  rule(barX,H-33,barX+50,H-33,ink);
  for(let i=0;i<=10;i++)rule(barX+i*5,H-33,barX+i*5,H-(i%2?31:29),ink,.23);
  for(let i=0;i<=5;i++)txt(barX+i*10-1,H-25,String(i*10),8,1,muted);
  rule(13,H-17,W-13,H-17);txt(13,H-11,'LAST PIECE    /    A paper repair for a missing piece',8,2,muted);
  txt(W-52,H-11,'1 OF 1    /    '+paper.toUpperCase(),8,2,muted);
  return {W,H,items};
}
// Draw the exact print sheet onto a 2D context. (x0,y0) is in canvas pixels, scale is pixels per mm.
function drawSheetCanvas(ctx,patch,gap,mm,paper,unit,x0,y0,scale){
  const {W,H,items}=sheetItems(mm,gap,paper,unit);
  ctx.save();ctx.translate(x0,y0);ctx.scale(scale,scale);
  ctx.textBaseline='alphabetic';ctx.textAlign='left';ctx.lineJoin='round';
  for(const it of items){
    if(it.k==='rect'){ctx.fillStyle=it.fill;ctx.fillRect(it.x,it.y,it.w,it.h)}
    else if(it.k==='text'){
      const px=it.size*25.4/72;
      ctx.font=(it.font===1?'':'bold ')+px.toFixed(3)+'px '+(it.font===3?'"Times New Roman",Times,serif':'Helvetica,Arial,sans-serif');
      ctx.fillStyle=it.color;ctx.fillText(it.s,it.x,it.y);
    }else if(it.k==='line'){
      ctx.strokeStyle=it.stroke;ctx.lineWidth=Math.max(it.width,.35/scale);
      ctx.beginPath();ctx.moveTo(it.x1,it.y1);ctx.lineTo(it.x2,it.y2);ctx.stroke();
    }else if(it.k==='patch'){
      if(!it.outline&&patch)ctx.drawImage(patch,it.x,it.y,it.w,it.h);
      ctx.strokeStyle=it.stroke;ctx.lineWidth=Math.max(it.width,.3/scale);ctx.beginPath();
      for(const poly of it.paths){
        for(let i=0;i<poly.length;i++){
          const u=it.x+(poly[i][0]-it.gx)*it.w/gap.w,v=it.y+(poly[i][1]-it.gy)*it.h/gap.h;
          if(i)ctx.lineTo(u,v);else ctx.moveTo(u,v);
        }
        ctx.closePath();
      }
      ctx.stroke();
    }
  }
  ctx.restore();
  return [W*scale,H*scale];
}
// A single-page PDF. All layout lengths are in millimeters until the final conversion.
// Both the print outline and its cutting template share the traced vector boundaries.
function printSheet(patch,gap,mm,paper,unit=1){
  const {W,H,items}=sheetItems(mm,gap,paper,unit),pt=72/25.4;
  const out=[],f=n=>(n*pt).toFixed(4),y=v=>f(H-v);
  for(const it of items){
    if(it.k==='rect')out.push(pdfColor(it.fill)+' rg '+f(it.x)+' '+y(it.y+it.h)+' '+f(it.w)+' '+f(it.h)+' re f');
    else if(it.k==='text')out.push('BT /F'+it.font+' '+it.size+' Tf '+pdfColor(it.color)+' rg '+f(it.x)+' '+y(it.y)+' Td ('+it.s.replace(/[()\\]/g,a=>'\\'+a)+') Tj ET');
    else if(it.k==='line')out.push(pdfColor(it.stroke)+' RG '+f(it.width)+' w '+f(it.x1)+' '+y(it.y1)+' m '+f(it.x2)+' '+y(it.y2)+' l S');
    else if(it.k==='patch'){
      if(!it.outline)out.push('q '+f(it.w)+' 0 0 '+f(it.h)+' '+f(it.x)+' '+y(it.y+it.h)+' cm /Art Do Q');
      out.push(pdfColor(it.stroke)+' RG '+f(it.width)+' w 1 j');
      for(const poly of it.paths){
        for(let i=0;i<poly.length;i++)out.push(f(it.x+(poly[i][0]-it.gx)*it.w/gap.w)+' '+y(it.y+(poly[i][1]-it.gy)*it.h/gap.h)+(i?' l':' m'));
        out.push('h S');
      }
    }
  }
  const flat=makeCanvas(patch.width,patch.height),g=flat.getContext('2d');
  g.fillStyle='white';g.fillRect(0,0,flat.width,flat.height);g.drawImage(patch,0,0);
  const raw=atob(flat.toDataURL('image/jpeg',.98).split(',')[1]),bytes=Uint8Array.from(raw,ch=>ch.charCodeAt(0));
  const chunks=[],offsets=[0],encoder=new TextEncoder();let size=0;
  function write(s){const data=typeof s==='string'?encoder.encode(s):s;chunks.push(data);size+=data.length}
  function obj(n,s,stream){
    offsets[n]=size;write(n+' 0 obj\n'+s);
    if(stream){write('\nstream\n');write(stream);write('\nendstream')}
    write('\nendobj\n');
  }
  write('%PDF-1.4\n%LastPiece\n');
  obj(1,'<< /Type /Catalog /Pages 2 0 R /ViewerPreferences << /PrintScaling /None >> >>');
  obj(2,'<< /Type /Pages /Kids [3 0 R] /Count 1 >>');
  obj(3,'<< /Type /Page /Parent 2 0 R /MediaBox [0 0 '+f(W)+' '+f(H)+'] /Resources << /Font << /F1 4 0 R /F2 5 0 R /F3 6 0 R >> /XObject << /Art 7 0 R >> >> /Contents 8 0 R >>');
  ['Helvetica','Helvetica-Bold','Times-Bold'].forEach((font,i)=>obj(4+i,'<< /Type /Font /Subtype /Type1 /BaseFont /'+font+' >>'));
  obj(7,'<< /Type /XObject /Subtype /Image /Width '+flat.width+' /Height '+flat.height+' /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length '+bytes.length+' >>',bytes);
  const commands=encoder.encode(out.join('\n'));obj(8,'<< /Length '+commands.length+' >>',commands);
  const start=size;write('xref\n0 9\n0000000000 65535 f \n');
  for(const v of offsets.slice(1))write(String(v).padStart(10,'0')+' 00000 n \n');
  write('trailer\n<< /Size 9 /Root 1 0 R >>\nstartxref\n'+start+'\n%%EOF');
  return new Blob(chunks,{type:'application/pdf'});
}
