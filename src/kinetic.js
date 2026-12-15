import {phraseState,atmosphere,interlude,drawCaption} from './caption.js';
import {parseCaptions,signals} from './model.js';
const clamp=x=>Math.min(1,Math.max(0,x));
const ease=x=>1-(1-clamp(x))**4;
function write(c,text,x,y,size,width,color,font='Condensed, sans-serif'){
 c.font=size+'px '+font;c.fillStyle=color;c.fillText(text,x,y,width)
}
export function kinetic(c,p,frame,cover){
 const w=c.canvas.width,h=c.canvas.height,state=phraseState(p,frame);
 c.save();c.textAlign='center';c.textBaseline='middle';
 if(state.stage==='intro'){
 sleeve(c,p,w,h,frame/p.fps,cover)
 }else{
 const paper=Math.floor(state.i/4)%2===0;
 atmosphere(c,p,state,w,h,paper);interlude(c,p,state,w,h,paper);
 drawCaption(c,p,state,w*.5,h*.5,w*.814,h*.705,paper)
 }
 c.restore()
}

// Balance measured reading length and vocal pauses, without moving cue times.
export function compose(words,vertical){
 const rows=[];
 let start=0;
 const target=vertical?9:14;
 for(let i=0;i<words.length;i++){
 const next=words[i+1],part=words.slice(start,i+1);
 const text=part.map(w=>w.value).join(' ').toUpperCase();
 const stop=!next||next.at-(words[i].end??next.at)>.2||/[,;:!?]$/.test(text)||text.length+1+next.value.length>target;
 if(!next||(stop&&rows.length<2)){
 rows.push({text,tokens:part,at:part[0].at});start=i+1
 }
 }
 return rows
}
// Sleeve and record share the audio clock, including during a seek.
export function recordPose(t){
 const u=clamp((t-.08)/1.65),elapsed=Math.max(0,t-.23);
 return {slide:u*u*u*(10-15*u+6*u*u),angle:1.68*(elapsed-.55*(1-Math.exp(-elapsed/.55)))}
}
export function sleeve(c,p,w,h,t,cover){
 const s=Math.min(w,h),wide=w>h*1.24;
 const ink='#191815',paper='#eee9dc',tone=({roots:'#e59542',surf:'#78b4c6',dub:'#e77666'})[p.theme]||paper;
 const a=ease(t/.8),pose=recordPose(t);
 const r=wide?Math.min(s*.315,w*.132):Math.min(s*.245,h*.207);
 const x=wide?w*.72:w*.5,y=wide?h*.5:h*.309;
 const center=x-(cover?.62*r*pose.slide:0);
 c.save();
 const bg=c.createLinearGradient(0,0,w,h);
 bg.addColorStop(0,'#faf7ef');bg.addColorStop(.68,paper);bg.addColorStop(1,'#d6cdbc');
 c.fillStyle=bg;c.fillRect(0,0,w,h);
 c.translate(center+(cover?1.46*r*pose.slide:0),y);
 c.imageSmoothingQuality='high';
 function disk(rad,color){c.fillStyle=color;c.beginPath();c.arc(0,0,rad,0,Math.PI*2);c.fill()}
 c.shadowColor='#180f0844';c.shadowBlur=s*.034;c.shadowOffsetY=s*.018;disk(r,ink);c.shadowColor='transparent';
 const shine=c.createConicGradient(.24+Math.sin(t*.6)*.09,0,0);
 ['#131315','#444447','#0e0e10','#242425','#131315','#404042','#0e0e10','#242425','#131315'].forEach((v,i)=>shine.addColorStop(i/8,v));
 disk(r*.995,shine);
 for(let k=0;k<86;k++){
 c.beginPath();c.arc(0,0,r*(.395+k*.00675),0,Math.PI*2);c.lineWidth=s*.00085;c.strokeStyle=k%17?'#ffffff12':'#070709b5';c.stroke()
 }
 c.save();c.rotate(pose.angle);disk(r*.365,tone);
 if(cover){c.clip();const m=Math.min(cover.width,cover.height);c.drawImage(cover,(cover.width-m)/2,(cover.height-m)/2,m,m, -r*.365,-r*.365,r*.73,r*.73)}
 else{write(c,'RAI',0,-r*.147,r*.167,r*.47,ink);write(c,'M O T I O N',0,r*.13,r*.056,r*.47,ink)}
 disk(r*.034,'#0e0d0e');disk(r*.019,paper);c.restore();c.restore();
 if(cover)jacketArt(c,cover,center,y,r*2.04,t);
 c.save();c.textAlign=wide?'left':'center';
 const left=wide?w*.056:w*.5,top=wide?h*.5:h*.76,span=wide?w*.405:w*.825;
 const words=(p.title||'RAI MOTION').toUpperCase().split(/\s+/);
 let cut=0,best=Infinity;
 if(words.join(' ').length>12)for(let i=1;i<words.length;i++){
 const diff=Math.abs(words.slice(0,i).join(' ').length-words.slice(i).join(' ').length);
 if(diff<best){cut=i;best=diff}
 }
 const rows=cut?[words.slice(0,cut).join(' '),words.slice(cut).join(' ')]:[words.join(' ')];
 const size=Math.min(s*.153,h*.105+(wide?s*.05:0),span/(Math.max(...rows.map(l=>l.length))*.495));
 const step=size*1.16;
 const y0=top-(rows.length-1)*step/2;
 c.globalAlpha=.88+.12*a;
 write(c,p.artist||'RAI MOTION',left,y0-step*.65-s*.062,s*.061,span,ink,'Sleeve, sans-serif');
 rows.forEach((v,i)=>write(c,v,left,y0+step*i+(1-ease((t-i*.07)/.6))*s*.033,size,span,ink));
 c.restore()
}

function jacketArt(c,cover,x,y,d,t){
 const m=Math.min(cover.width,cover.height);
 c.save();c.translate(Math.round(x),Math.round(y));
 c.shadowColor='#1d150e45';c.shadowBlur=d*.051;c.shadowOffsetY=d*.026;
 c.fillStyle='#3e362b';c.fillRect(-d/2,-d/2,d,d+d*.004);
 c.shadowColor='transparent';
 c.imageSmoothingQuality='high';
 c.drawImage(cover,(cover.width-m)/2,(cover.height-m)/2,m,m,-d/2,-d/2,d,d);
 const sheen=c.createLinearGradient(-d/2,0,d/2,0);
 for(const [at,color] of [[0,'#0003'],[.006,'#fff3'],[.015,'#0001'],[.025,'#fff1'],[.17,'#fff0'],[.98,'#0000'],[1,'#0002']])sheen.addColorStop(at,color);
 c.fillStyle=sheen;c.fillRect(-d/2,-d/2,d,d);
 c.restore()
}
