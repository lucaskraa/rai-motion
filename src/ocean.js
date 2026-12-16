/* Molduras marítimas em estilo gravura, só nas bordas. Pré-desenhadas para não travar. */
const cache=new Map();
function wave(g,s){
 const path=(d,fill,line)=>{const q=new Path2D(d);if(fill){g.fillStyle=fill;g.fill(q)}if(line){g.strokeStyle=line[0];g.lineWidth=line[1];g.stroke(q)}};
 g.save();g.scale(s/400,s/400);g.lineCap='round';
 path('M0 400V70C70 20 190 30 235 105C255 140 235 180 200 172C225 150 205 115 165 118C105 125 100 225 170 285C230 335 320 330 400 400Z','#0b2e4f',['#f3ecd9',7]);
 path('M0 400V150C40 115 100 110 130 135C70 180 80 290 190 345C240 368 300 372 330 400Z','#12678a');
 path('M0 400V250C40 225 80 250 100 290C130 345 200 370 250 400Z','#27a6b0',['#f3ecd9',5]);
 for(let i=0;i<9;i++)path(`M0 ${92+i*27}C${60+i*8} ${60+i*25} ${70+i*12} ${230+i*15} ${190+i*17} ${322+i*9}`,null,[i%2?'#8fd8d255':'#f3ecd966',2.5]);
 /* garras de espuma na crista */
 for(const [x,y,r] of [[70,48,17],[108,42,21],[148,48,23],[186,66,21],[217,92,18],[235,122,15],[232,152,12],[212,170,9]]){
  path(`M${x-r} ${y}q${r*.3} ${-r*1.5} ${r*1.5} ${-r*.8}q${r*.8} ${r*.6} ${r*.4} ${r*1.5}q${-r*.2} ${-r*.9} ${-r} ${-r*.6}z`,'#f8f4e6');
  g.fillStyle='#f8f4e6';for(let k=1;k<4;k++){g.beginPath();g.arc(x+r*k*.75,y-r*(1.1-k*.12)-k*5,Math.max(1.5,5-k),0,7);g.fill()}
 }
 g.restore();
}
function leaf(g,s){
 g.save();g.scale(s/400,s/400);
 for(let f=0;f<4;f++){g.save();g.rotate(.12+f*.42);g.fillStyle=['#0f5c4a','#1d8a6b','#0b4a42','#e8735a'][f];
  for(let i=1;i<15;i++){const x=i*20,y=i*i*.55,len=85*Math.sin(i/15*3.1);for(const d of [-1,1]){g.beginPath();g.moveTo(x,y);g.quadraticCurveTo(x+len*.6,y+d*len*.25,x+len*.85,y+d*len*.8);g.quadraticCurveTo(x+len*.25,y+d*len*.45,x+14,y+4);g.fill()}}
  g.restore()}
 g.restore();
}
function sprite(kind,size){
 const key=kind+size;
 if(!cache.has(key)){const cv=document.createElement('canvas');cv.width=cv.height=size;(kind==='leaf'?leaf:wave)(cv.getContext('2d'),size);if(cache.size>12)cache.clear();cache.set(key,cv)}
 return cache.get(key);
}
/* canto: 0 inf.esq, 1 inf.dir, 2 sup.dir, 3 sup.esq. Seis composições. */
const SETS=[[['wave',0,1],['wave',2,.7]],[['wave',1,1],['leaf',3,.8]],[['wave',0,.8],['wave',1,.8]],[['wave',2,.9],['wave',0,.65],['leaf',1,.6]],[['leaf',2,.8],['wave',1,.95]],[['wave',3,.75],['wave',1,.9]]];
export function oceanFrame(c,W,H,t,n,age,drive=.5){
 const z=Math.min(W,H),enter=1-(1-Math.min(1,age/.5))**3;
 SETS[n%6].forEach(([kind,corner,k],j)=>{
  const s=Math.round(z*.46*k),right=corner===1||corner===2,top=corner>1;
  const sway=Math.sin(t*(1+drive)+j*2)*z*.008,hide=(1-enter)*s*.55;
  c.save();c.translate(right?W+hide:-hide,top?-hide:H+hide);
  c.scale(right?-1:1,top?-1:1);
  c.translate(0,sway);c.rotate(Math.sin(t*.8+j)*.025);
  if(kind==='leaf'){c.translate(0,-s);c.drawImage(sprite(kind,s),-s*.08,-s*.05)}
  else c.drawImage(sprite(kind,s),-s*.03,-s*.97);
  c.restore();
 });
}
