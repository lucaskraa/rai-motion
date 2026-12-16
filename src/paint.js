import {phraseState,interlude,drawCaption,atmosphere} from './caption.js';
import {kinetic,sleeve} from './kinetic.js';
import {paint as vinyl} from './vinyl.js';
import {signals} from './model.js';
import {photos} from './photos.js';
import {clipClock,projectClock} from './clock.js';
import {look} from './looks.js';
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
 if(p.layout==="kinetic"||p.layout==="type")return rootsEdit(c,p,frame);
 if(p.layout==="record")return rootsEdit(c,p,frame);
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

function editorial(c,p,frame,cover){
 const W=c.canvas.width,H=c.canvas.height,t=frame/p.fps,state=phraseState(p,frame),sig=signals(p.analysis,clipClock(p,frame).audioTime),style=look(p),mode=(p.look||0)%4;
 const z=Math.min(W,H),drive=(p.intensity??.8),pulse=sig.beat*drive;
 c.save();c.fillStyle=style.bg;c.fillRect(0,0,W,H);
 if(mode===0||mode===2){
 const img=cover||photos.find(Boolean);
 if(img){const k=Math.max(W/img.width,H/img.height)*(1.17+.05*Math.sin(t*.43)+.014*pulse);c.save();c.globalAlpha=.56;c.translate(W*.5,H*.5);c.rotate(.035*Math.sin(t*.27));c.drawImage(img,-img.width*k/2,-img.height*k/2,img.width*k,img.height*k);c.restore();}
 const g=c.createLinearGradient(0,0,W,H);g.addColorStop(0,'#08090bc9');g.addColorStop(.55,'#08090b45');g.addColorStop(1,'#08090be0');c.fillStyle=g;c.fillRect(0,0,W,H);
 }else if(mode===1){
 c.save();c.translate(W*.5,H*.5);c.rotate(-.22+t*.025);for(let i=-9;i<10;i++){c.fillStyle=i%2?style.ink:style.bg;c.globalAlpha=.07+.03*pulse;c.fillRect(-W*2,i*z*.13+Math.sin(t*.7)*z*.06,W*4,z*.065)}c.restore();
 }else{
 atmosphere(c,p,state,W,H,false,.55);
 }
 if(state.stage==='intro'||state.stage==='break'){
 const alpha=state.stage==='intro'?Math.min(1,Math.max(0,t+.3)*2):.65;
 c.save();c.globalAlpha=alpha;c.textAlign='center';c.textBaseline='middle';c.fillStyle=style.ink;
 c.font='600 '+z*.035+'px Sleeve, sans-serif';c.fillText(p.artist||'RAI MOTION',W*.5,H*.42,W*.8);
 c.font='900 '+z*.13+'px Condensed, sans-serif';c.fillText((p.title||'').toUpperCase(),W*.5,H*.53,W*.86);c.restore();
 }
 drawCaption(c,p,state,W*.5,H*.51,W*.85,H*.69);
 if(p.grain)film(c,W,H,frame);
 c.restore();
}

function rootsEdit(c,p,frame){
 const W=c.canvas.width,H=c.canvas.height,z=Math.min(W,H),state=phraseState(p,frame),sig=signals(p.analysis,clipClock(p,frame).audioTime),natural=p.theme==='surf';
 const i=state.i??0,light=i%5===0||i%5===3;
 c.save();c.fillStyle=light?'#f7f6f2':'#080909';c.fillRect(0,0,W,H);
 if(natural){const img=photos[(Math.floor(frame/p.fps/8))%photos.length]||photos.find(Boolean);if(img){const k=Math.max(W/img.width,H/img.height)*1.05;c.drawImage(img,(W-img.width*k)/2,(H-img.height*k)/2,img.width*k,img.height*k);c.fillStyle='#0009';c.fillRect(0,0,W,H)}}
 if(state.stage==='lyric'&&state.words?.length){
 const words=state.words.map(v=>v.value.toUpperCase()),rows=[];let line='';
 for(const word of words){if(line&&line.length+word.length>18){rows.push(line);line=word}else line+=(line?' ':'')+word}if(line)rows.push(line);
 const age=Math.max(0,state.t-state.start),entry=1-ease(age/.18),size=Math.min(z*.24,H*.76/(rows.length*1.12));
 c.textAlign='center';c.textBaseline='middle';c.translate(W/2,H/2);c.scale(1+.018*sig.beat,1+.018*sig.beat);
 rows.forEach((row,j)=>{c.save();const emphasis=j===i%rows.length;c.font='900 '+size*(emphasis?1:.72)+'px Condensed, sans-serif';c.translate((i%2?1:-1)*entry*z*.08,(j-(rows.length-1)/2)*size*1.04);c.globalAlpha=1-entry*.6;c.fillStyle=!natural&&i%4===2?['#25c84c','#eac72e','#d9362e'][j%3]:light&&!natural?'#090909':'#fff';c.fillText(row,0,0,W*.88);c.restore()});
 }
 c.restore()
}
