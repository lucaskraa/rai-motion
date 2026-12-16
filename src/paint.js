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
 if(p.layout==='record' && clock.outputTime<cut){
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
 if(p.layout==="kinetic"||p.layout==="type")return editorial(c,p,frame,p.coverUrl?cover:null);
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
 const W=c.canvas.width,H=c.canvas.height,z=Math.min(W,H),t=frame/p.fps,state=phraseState(p,frame),sig=signals(p.analysis,clipClock(p,frame).audioTime),natural=p.theme==='surf';
 c.save();c.fillStyle=natural?'#e9e3d4':'#121713';c.fillRect(0,0,W,H);
 if(state.stage!=='lyric'&&sig.beat>.52&&sig.bass>.48&&p.analysis){
 c.fillStyle='#050505';c.fillRect(0,0,W,H);c.translate(W/2,H/2);const r=z*(.045+.045*sig.beat);c.fillStyle='#fff9e9';c.beginPath();for(let i=0;i<8;i++){const a=i*Math.PI/4-Math.PI/2,rr=i%2?r*.22:r;c.lineTo(Math.cos(a)*rr,Math.sin(a)*rr)}c.closePath();c.fill();c.restore();return
 }
 if(natural){for(let j=0;j<4;j++){c.beginPath();c.moveTo(0,H);for(let x=0;x<=W;x+=W/100)c.lineTo(x,H*(.81+j*.045)+Math.sin(x/W*7+t*.65+j*.6)*z*.035);c.lineTo(W,H);c.closePath();c.fillStyle=['#a5b6a7','#829e96','#62857f','#466e6c'][j];c.fill()}}
 if(state.stage==='lyric'){
 const text=state.words.map(x=>x.value).join(' '),words=text.split(' '),rows=[];let line='';for(const word of words){if(line&&line.length+word.length>23){rows.push(line);line=word}else line+=(line?' ':'')+word}if(line)rows.push(line);
 const size=Math.min(z*.115,H*.48/Math.max(1,rows.length));c.font='800 '+size+'px Condensed, sans-serif';c.textAlign='center';c.textBaseline='middle';const age=state.t-state.start,entry=1-ease(age/.32),mode=state.i%4;c.translate(W*.5+(mode===1?z*.12*entry:mode===2?-z*.12*entry:0),H*.47+z*.06*entry);c.scale(1+.035*sig.beat+(mode===3?.16*entry:0),1+.035*sig.beat+(mode===3?.16*entry:0));c.globalAlpha=1-entry*.85;
 rows.forEach((row,i)=>{c.save();const emphasis=rows.length>1&&i===state.i%rows.length;c.font=(emphasis?'900 ':'700 ')+(size*(emphasis?1.13:.92))+'px '+(mode===2?'Sleeve, sans-serif':'Condensed, sans-serif');c.translate(0,(i-(rows.length-1)/2)*size*1.24);const colorful=!natural&&(state.i%4===2||state.repeat);if(colorful){const g=c.createLinearGradient(0,-size*.55,0,size*.55);g.addColorStop(0,'#e45543');g.addColorStop(.5,'#eac74b');g.addColorStop(1,'#65b36b');c.fillStyle=g}else c.fillStyle=natural?'#263c35':'#f5eee0';c.fillText(row,0,0,W*.84);c.restore()})
 }
 c.restore()
}
