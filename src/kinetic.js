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
 if(state.stage==='intro'&&!p.open){
 sleeve(c,p,w,h,frame/p.fps,cover)
 }else{
 const paper=false;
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
 const z=Math.min(w,h),r=z*.29,x=w*.43,y=h*.43,pose=recordPose(t);
 c.save();c.fillStyle='#101411';c.fillRect(0,0,w,h);
 if(cover){c.save();c.filter='blur('+Math.round(z*.085)+'px)';c.globalAlpha=.68;const k=Math.max(w/cover.width,h/cover.height)*1.3;c.drawImage(cover,(w-cover.width*k)/2,(h-cover.height*k)/2,cover.width*k,cover.height*k);c.restore()}
 const bg=c.createRadialGradient(x,y,0,w*.5,h*.5,Math.max(w,h)*.7);bg.addColorStop(0,'#00000010');bg.addColorStop(1,'#000000d9');c.fillStyle=bg;c.fillRect(0,0,w,h);
 c.translate(x+r*1.04*pose.slide,y);c.shadowColor='#0009';c.shadowBlur=z*.035;c.shadowOffsetY=z*.016;
 const disk=(rad,fill)=>{c.beginPath();c.arc(0,0,rad,0,Math.PI*2);c.fillStyle=fill;c.fill()};
 disk(r,'#08090a');c.shadowColor='transparent';
 const shine=c.createConicGradient(.3,0,0);[[0,'#090a0b'],[.16,'#41454a'],[.22,'#101113'],[.55,'#08090a'],[.68,'#55585c'],[.75,'#151619'],[1,'#090a0b']].forEach(([a,b])=>shine.addColorStop(a,b));disk(r*.99,shine);
 for(let i=0;i<120;i++){c.beginPath();c.arc(0,0,r*(.38+i*.005),0,Math.PI*2);c.strokeStyle=i%4?'#ffffff12':'#00000075';c.lineWidth=r*.0018;c.stroke()}
 c.save();c.rotate(pose.angle*1.6);disk(r*.34,'#343b34');if(cover){c.clip();c.drawImage(cover,-r*.34,-r*.34,r*.68,r*.68)}disk(r*.027,'#08090a');c.restore();c.restore();
 if(cover)jacketArt(c,cover,x,y,r*2.04,t);else{c.fillStyle='#252925';c.fillRect(x-r,y-r,r*2,r*2);c.fillStyle='#ddd';c.textAlign='center';c.font=z*.025+'px sans-serif';c.fillText('Capa não encontrada',x,y,r*1.8)}
 c.save();c.textAlign='center';c.textBaseline='middle';c.fillStyle='#f5f2eb';c.font='700 '+z*.055+'px sans-serif';c.fillText(p.title||'',w*.5,h*.82,w*.86);c.fillStyle='#d3d4ca';c.font=z*.032+'px sans-serif';c.fillText(p.artist||'',w*.5,h*.89,w*.8);c.restore()
}

function jacketArt(c,cover,x,y,d,t){
 const m=Math.min(cover.width,cover.height);
 c.save();c.translate(x,y);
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

// The pivot is fixed to the deck. Only the arm swings and lowers.
function arm(c,x,y,r,time,drop){
 const u=clamp((time-drop+.77)/.69),v=u*u*(3-2*u);
 const down=ease((time-drop+.105)/.105);
 c.save();c.translate(x+r*.855,y-r*1.185);c.scale(r,r);
 c.lineCap='round';c.lineJoin='round';
 function disc(radius,color){
 c.fillStyle=color;c.beginPath();c.arc(0,0,radius,0,2*Math.PI);c.fill()
 }
 c.shadowColor='#160f0740';c.shadowBlur=r*.036;c.shadowOffsetY=r*.026;
 disc(.135,'#29282a');c.shadowColor='transparent';disc(.106,'#8b8986');disc(.088,'#1e1d1c');
 c.rotate(.32*v-.21+.009*Math.max(0,time-drop));
 const bar=(width,color)=>{
 c.beginPath();c.moveTo(0,-.142);c.lineTo(0,.66);c.quadraticCurveTo(0,.74,-.064,.802);c.lineTo(-.168,.91);c.lineWidth=width;c.strokeStyle=color;c.stroke()
 };
 c.shadowColor='#0008';c.shadowOffsetY=r*(.018+.045*(1-down));c.shadowBlur=r*.025;
 bar(.056,'#17171b');c.shadowColor='transparent';const chrome=c.createLinearGradient(-.024,0,.024,0);
 ['#626463','#e4e7e4','#949697','#fdfdfb','#5f6264'].forEach((v,i)=>chrome.addColorStop(i/4,v));
 bar(.043,chrome);bar(.008,'#ffffff8a');
 c.fillStyle='#242527';c.fillRect(-.07,-.195,.14,.116);
 disc(.067,'#c9c8c5');disc(.036,'#333234');disc(.012,'#e6e0d4');
 c.translate(-.16,.901);c.rotate(.696);
 c.scale(1+.1*(1-down),1+.1*(1-down));
 c.shadowColor='#0009';c.shadowOffsetY=r*(.012+.065*(1-down));c.shadowBlur=r*.023;
 c.fillStyle='#161619';c.fillRect(-.061,-.09,.122,.245);
 c.shadowColor='transparent';c.fillStyle='#535456';c.fillRect(-.043,-.06,.086,.11);
 c.fillStyle='#e17545';c.fillRect(-.053,.097,.106,.057);
 c.restore()
}
function fallbackJacket(c,p,x,y,d,tone){
 c.save();c.translate(x,y);
 c.shadowColor='#241a1138';c.shadowBlur=d*.046;c.shadowOffsetY=d*.024;
 c.fillStyle='#242423';c.fillRect(-d/2,-d/2,d,d);c.shadowColor='transparent';
 c.beginPath();c.rect(-d/2,-d/2,d,d);c.clip();
 for(let j=0;j<22;j++){
 c.strokeStyle=tone;c.lineWidth=d*.007;c.beginPath();
 c.ellipse(-d*.09,d*.18,d*(.25+j*.019),d*(.14+j*.019),-.61,0,Math.PI*2);c.stroke()
 }
 write(c,(p.artist||p.title).toUpperCase(),0,-d*.353,d*.104,d*.83,'#faf6ed');
 c.restore()
}
