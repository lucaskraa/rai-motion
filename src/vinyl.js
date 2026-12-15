import {phraseState,interlude,drawCaption} from './caption.js';
import {palettes,signals,parseCaptions} from './model.js';
import {recordPose} from './kinetic.js';
import {clipClock} from './clock.js';
const tau=Math.PI*2;
const clock=t=>Math.floor(t/60)+':'+String(Math.floor(t)%60).padStart(2,'0');
export function paint(c,p,frame,cover){
 const {width:w,height:h}=c.canvas,t=frame/p.fps,a=palettes[p.theme],s=signals(p.analysis,clipClock(p,frame).audioTime);
 const pulse=s.beat*p.intensity,wide=w>h,square=w===h,state=phraseState(p,frame);
 const W=wide?1920:1080,H=wide||square?1080:1920;
 c.save();c.scale(w/W,h/H);
 const rect=(x,y,b,d,color)=>{c.fillStyle=color;c.fillRect(x,y,b,d)};
 const disk=(x,y,r,color)=>{c.beginPath();c.arc(x,y,r,0,tau);c.fillStyle=color;c.fill()};
 const label=(str,x,y,size,color,max,weight=800)=>{c.fillStyle=color;c.font=weight+' '+size+'px Arial,sans-serif';c.fillText(str,x,y,max)};
 const bg=c.createRadialGradient(W*.38,H*.33,10,W*.42,H*.44,H*.8);bg.addColorStop(0,a.warm);bg.addColorStop(.49,a.bg);bg.addColorStop(1,'#080e0d');rect(0,0,W,H,bg);
 c.globalAlpha=.17;disk(W*.36,H*.34,330+s.bass*50*p.intensity,a.accent);c.globalAlpha=1;
 for(let j=0;j<21;j++){c.strokeStyle=a.light+'28';c.lineWidth=2;c.beginPath();for(let x=0;x<=W;x+=8)c.lineTo(x,H*.615+j*10+Math.sin(x*.007+t+j*.08)*(35+40*s.bass*p.intensity));c.stroke()}
 const type=p.layout==='type';
 if(state.stage!=='intro'){
 const rest=state.stage==='break';
 const shade=c.createRadialGradient(W*.5,H*.5,0,W*.5,H*.5,W*.75);
 shade.addColorStop(0,'#08090fbd');shade.addColorStop(1,'#0907107a');
 rect(0,0,W,H,shade);
 if(rest){
 c.globalAlpha=.055+pulse*.105;disk(W*(.5+.28*Math.sin(t)),H*.55,Math.min(W,H)*(.29+pulse*.095),a.accent);c.globalAlpha=1
 }
 interlude(c,p,state,W,H,false);drawCaption(c,p,state,W*.5,H*.5,W*.812,H*(type?.71:.59));
 c.restore();return
 }
 if(!type){
 c.save();c.translate(wide?500:540,wide?510:square?370:670);
 const pose=recordPose(t),scale=square?.66:wide?.78:.86;
 c.scale(scale,scale);c.translate(-214*pose.slide,0);
 c.shadowColor='#0009';c.shadowBlur=25;c.shadowOffsetY=12;
 c.save();c.translate(465*pose.slide,0);disk(0,0,312,'#090a0c');c.shadowBlur=0;c.shadowOffsetY=0;
 c.rotate(pose.angle);
 for(let i=113;i<312;i+=4){c.strokeStyle=i%5?'#29292b':'#484846';c.lineWidth=1.6;c.beginPath();c.arc(0,0,i,0,tau);c.stroke()}
 for(let j=0;j<2;j++){c.beginPath();c.moveTo(0,0);c.arc(0,0,311,j*Math.PI-.22,j*Math.PI+.2);c.fillStyle='#ffffff10';c.fill()}
 disk(0,0,110,a.accent);
 if(p.coverUrl&&cover){c.save();c.clip();const d=Math.min(cover.width,cover.height);c.drawImage(cover,(cover.width-d)/2,(cover.height-d)/2,d,d,-110,-110,220,220);c.restore()}
 disk(0,0,11,a.bg);c.restore();c.translate(-320,-320);
 rect(-7,-5,650,652,'#151411');rect(0,0,640,640,a.light);
 if(cover){const d=Math.min(cover.width,cover.height);c.drawImage(cover,(cover.width-d)/2,(cover.height-d)/2,d,d,0,0,640,640)}
 else{
 rect(14,14,612,612,a.warm);disk(320,302,190,a.accent);
 for(let j=0;j<12;j++){c.beginPath();c.moveTo(14,620);for(let i=14;i<=626;i+=3)c.lineTo(i,319+j*23+Math.sin(i*.013+j*.53)*25);c.lineTo(626,620);c.fillStyle=j%2?a.bg:'#101c19';c.fill()}
 label(p.title.toUpperCase(),41,99,72,a.light,555,900);label(p.artist.toUpperCase(),43,585,27,a.accent,545);
 }
 c.restore();
 }
 const x=wide&&!type?1000:82,y=type?H*.39:wide?450:square?695:1190,m=W-x-82;
 label(p.artist.toUpperCase(),x,y,32,a.accent,m);
 label(p.title.toUpperCase(),x,y+(type?165:112),type?165:110,a.light,m,900);
 if(p.grain)for(let i=0;i<H;i+=5)rect(0,i,W,1,'#0002');
 c.restore();
}
