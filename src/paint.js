import {phraseState,interlude,drawCaption,atmosphere} from './caption.js';
import {kinetic,sleeve} from './kinetic.js';
import {paint as vinyl} from './vinyl.js';
import {signals} from './model.js';
import {photos} from './photos.js';
import {clipClock,projectClock} from './clock.js';
import {direct} from './director.js';
const clamp=x=>Math.max(0,Math.min(1,x)),ease=x=>1-(1-clamp(x))**4;
let grain;
function film(c,W,H,frame){
 if(!grain){grain=document.createElement('canvas');grain.width=grain.height=180;
 const g=grain.getContext('2d'),d=g.createImageData(180,180);
 for(let j=0;j<d.data.length;j+=4){d.data[j]=d.data[j+1]=d.data[j+2]=Math.sin(j*4321.8)>0?255:0;d.data[j+3]=9}g.putImageData(d,0,0)}
 c.save();c.translate(-frame*17%180,-frame*7%180);c.fillStyle=c.createPattern(grain,'repeat');c.fillRect(0,0,W+180,H+180);c.restore()
}
// Keep both cameras moving through the cut, including on random access.
function drift(c,img,W,H,t,shot,beat){
 const u=(t-shot.at)/Math.max(.1,shot.end-shot.at);
 const z=1.12+shot.zoom*(.5+.5*Math.sin(u*2.3-1.1))+.014*beat;
 const d=Math.min(img.width/W,img.height/H)/z;
 const x=(img.width-W*d)*(.5+.38*shot.pan*Math.sin(u*2-1));
 const y=(img.height-H*d)*(.5+.28*Math.sin(t*.69));
 c.drawImage(img,x,y,W*d,H*d,0,0,W,H)
}
export function paint(c,p,frame,cover){
 if(p.open){
 const clock=projectClock(p,frame);
 const cut=Math.min(3.45,p.open.first);
 if(clock.outputTime<cut){
 const remaining=cut-clock.outputTime;
 const w=c.canvas.width,h=c.canvas.height;
 c.save();c.textAlign='center';c.textBaseline='middle';
 const push=ease(1-remaining/.44);
 c.translate(w*.5,h*.42);c.scale(1+.32*push,1+.32*push);c.translate(-w*.5,-h*.42);
 sleeve(c,p,w,h,clock.outputTime,p.coverUrl?cover:null);
 c.globalAlpha=clamp(1-remaining/.21);c.fillStyle='#090e10';c.fillRect(0,0,w,h);
 c.restore();return
 }
 frame=clock.clipFrame
 }
 if(p.layout==="kinetic")return kinetic(c,p,frame,p.coverUrl?cover:null);
 if(p.layout!=="motion")return vinyl(c,p,frame,cover||photos.find(Boolean));
 const t=frame/p.fps,plan=p.plan||direct(p),i=Math.max(0,plan.findLastIndex(v=>v.at<=t)),shot=plan[i];
 const sig=signals(p.analysis,clipClock(p,frame).audioTime),beat=p.intensity*sig.beat;
 const W=c.canvas.width,H=c.canvas.height,state=phraseState(p,frame);
 const bg=photos[shot.photo]||photos.find(Boolean)||cover;
 c.save();
 if(bg){
 const previous=plan[i-1],prior=photos[previous?.photo]||bg;
 const mix=clamp((t-shot.at)/(.62-.39*shot.drive));
 if(previous&&mix<1){
 drift(c,prior,W,H,t,previous,beat);
 c.globalAlpha=mix*mix*(3-2*mix)
 }
 drift(c,bg,W,H,t,shot,beat);c.globalAlpha=1;
 const shade=c.createLinearGradient(0,0,0,H);
 shade.addColorStop(0,'#070a1026');shade.addColorStop(.55,'#090a1180');shade.addColorStop(1,'#050812dc');
 c.fillStyle=shade;c.fillRect(0,0,W,H)
 }
 atmosphere(c,p,{i:0,...state},W,H,false,bg ? .24 : 1);
 interlude(c,p,state,W,H,false);
 drawCaption(c,p,state,W*.5,H*.56,W*.81,H*.48);
 if(p.grain)film(c,W,H,frame);
 c.restore()
}
