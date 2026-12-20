import {signals} from './model.js';

const trio=['#1ae23e','#ffdc18','#ef1e34'];
const accents={red:'#ff1931',green:'#1bea36',lime:'#29f029',gold:'#ffdc10',scarlet:'#dd1125',rose:'#ff004d',blue:'#2256c8',island:'#28ec48'};
const ramp=x=>Math.min(1,Math.max(0,x));
const ease=x=>1-(1-ramp(x))**4;

function flag(c,w,h,t){
 c.fillStyle='#050808';c.fillRect(0,0,w,h);
 // A cloth surface made of vertical strips, with the cross continuing across the folds.
 const n=120;
 for(let j=0;j<n;j++){
  const u=(j+.5)/n,x=j*w/n,sw=w/n+1;
  const fold=Math.sin(13*u-1.65*t),y=h*(.032*fold+.012*Math.sin(23*u-t));
  const a=Math.min(u,1-u)*h,b=h-a;
  c.fillStyle='#07572f';
  c.fillRect(x,0,sw,Math.max(0,a+y));c.fillRect(x,b+y,sw,h);
  c.fillStyle='#b69522';
  for(const v of [a,b])c.fillRect(x,v+y-h*.057,sw,h*.114);
  c.fillStyle='rgba(0,0,0,'+(.48+.14*fold)+')';c.fillRect(x,0,sw,h)
 }
}
function rip(c,w,h,side,progress){
 c.save();if(side){c.translate(w,h);c.rotate(Math.PI)}
 const d=w*(.022+.95*(1-progress));
 for(const [k,color] of trio.entries()){
  c.fillStyle=color;c.beginPath();c.moveTo(0,0);
  for(let j=0;j<=42;j++){
   const x=d-k*w*.007+w*.006*Math.sin(j*32.1)+w*.005*Math.cos(j*4.7);
   c.lineTo(x,h*j/42)
  }
  c.lineTo(0,h);c.fill()
 }
 c.restore()
}

export function rootsFrame(c,p,t){
 const {width:w,height:h}=c.canvas;
 const card=p.typeCards.findLast(a=>a.at<=t+1e-7);
 const i=card?.index??0,style=card?.style;
 const lastCard=card===p.typeCards.at(-1);
 const pulse=signals(p.analysis,(p.start||0)+t+(p.offset||0)).beat;
 const intro=!card,rest=intro||t>=card.end;
 const jamaica=intro||style==='island'||(rest&&lastCard)||(!style&&i%8===5);
 const paper=!jamaica&&(style?['paper','gold','blue','scarlet'].includes(style):[1,3,6].includes(i%8));
 const ink=paper?'#0b0b09':'#fffdf2';
 const unit=Math.min(w,h),wide=w>h;
 c.save();
 if(jamaica)flag(c,w,h,t);
 else {c.fillStyle=paper?'#fbf8ee':'#070909';c.fillRect(0,0,w,h)}
 if(rest){
  if(intro||lastCard){
   c.textAlign='center';c.textBaseline='middle';
   const size=unit*(.18+.004*pulse);
   c.fillStyle='#fffbee';c.font=size+'px Anton,sans-serif';
   c.fillText((intro?p.artist:p.title||'').toUpperCase(),w*.5,h*.47,w*.8);
   const strip=unit*.082;
   trio.forEach((color,j)=>{c.fillStyle=color;c.fillRect(w/2+(j-1.5)*strip,h*.61,strip,unit*.013)});
   if(intro&&p.year){c.font=unit*.058+'px Condensed,sans-serif';c.fillStyle='#ffda38';c.fillText(String(p.year),w/2,h*.72)}
  }
  c.restore();return
 }
 const age=t-card.at,span=card.end-card.at;
 const rows=card.rows,single=rows.length===1;
 const pattern=style==='roots'||(!style&&i%4===0);
 const punch=single&&rows[0].text.length<=6;
 const contour=!style&&i%8===2||style==='ink'&&!single&&i%3===1;
 const torn=style==='scarlet'||(!style&&i%4===3)||i===0;
 if(torn&&!jamaica)rip(c,w,h,i%2,ease(age/Math.min(.16,span*.3)));
 const align=single||pattern?'center':i%5===3?'right':i%3===1?'center':'left';
 const capH=h*(wide?.80:.62),capW=w*(wide?.84:.85);
 const lineSpecs=rows.map((r,j)=>{
  const text=r.text.toUpperCase(),end=j===rows.length-1;
  const serif=(style==='scarlet'&&!punch)||(!style&&i%8===6&&end);
  const face=serif?'Display,serif':end&&i%5===3&&!punch?'Condensed,sans-serif':'Anton,sans-serif';
  c.font='100px '+face;
  const m=c.measureText(text),asc=m.actualBoundingBoxAscent||85,desc=Math.max(0,m.actualBoundingBoxDescent||0);
  const large=single?1:pattern&&j===0?1:rows.length===3&&j===1?.63:end?.61:.4;
  const size=Math.min(capW*100/(m.width+3),capH*large*100/(asc+desc+1));
  return {...r,text,face,size,width:m.width*size/100,height:(asc+desc)*size/100,asc:asc*size/100}
 });
 const gap=unit*.026,total=lineSpecs.reduce((n,l)=>n+l.height+gap,-gap);
 const block=Math.max(...lineSpecs.map(l=>l.width)),k=Math.min(1,capH/total);
 c.translate(w*(wide?.5:.48),h*(wide?.49:.47));
 const z=k*(1+(punch?.04:.007)*pulse);
 c.scale(z,z);
 if(punch)c.rotate((i%2?1:-1)*.025*(1-ease(age/.23)));
 c.textAlign='left';c.textBaseline='alphabetic';c.lineJoin='round';
 let y=-total/2;
 for(const [j,row] of lineSpecs.entries()){
  const top=y;y+=row.height+gap;
  if(t+1e-7<row.at)continue;
  const enter=ease((t-row.at)/Math.min(.15,span*.3));
  const last=j===rows.length-1;
  const x=align==='left'?-block/2:align==='right'?block/2-row.width:-row.width/2;
  c.save();c.translate(x,top+row.asc);
  c.font=row.size+'px '+row.face;
  if(punch){
   const zoom=1+(1-enter)*(i%2?.21:-.14);
   c.translate(row.width/2,-row.height/2);c.scale(zoom,zoom);c.translate(-row.width/2,row.height/2)
  }else if(i%3===0)c.translate((1-enter)*unit*-.08,0);
  else c.translate(0,row.size*(1-enter)*.10);
  c.globalAlpha=.55+.45*enter;
  function word(text,dx,color,hollow=false){
   c.save();
   if(hollow){
    c.lineWidth=row.size*.015;c.strokeStyle=color;c.strokeText(text,dx,0)
   }else{
    if(color!==ink&&paper){
     c.fillStyle='#171209';c.fillText(text,dx+row.size*.028,row.size*.012)
    }else if(color!==ink&&punch){
     c.shadowColor=color+'66';c.shadowBlur=unit*.047
    }
    c.fillStyle=color;c.fillText(text,dx,0)
   }
   c.restore()
  }
  if(pattern){
   let prefix='';
   for(const [n,value] of row.text.split(/\s+/).entries()){
    word(value,c.measureText(prefix).width,trio[style==='roots'&&j?2:(n+j)%3]);
    prefix+=value+' '
   }
  }else{
   const color=last&&(accents[style]||(!style||style==='island')&&trio[i%3])||ink;
   if(contour&&j===0)word(row.text,0,ink,true);
   else if(style==='island'&&last&&row.text.includes(' ')){
    const at=row.text.lastIndexOf(' ')+1;
    word(row.text.slice(0,at),0,ink);word(row.text.slice(at),c.measureText(row.text.slice(0,at)).width,color)
   }else word(row.text,0,color)
  }
  c.restore()
 }
 c.restore()
}
