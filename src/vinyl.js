import {palettes,signals,parseCaptions} from './model.js';
import {Vector3,Euler} from 'three';
const tau=Math.PI*2;
const clock=t=>Math.floor(t/60)+':'+String(Math.floor(t)%60).padStart(2,'0');
export function paint(c,p,frame,cover){
 const {width:w,height:h}=c.canvas,t=frame/p.fps,a=palettes[p.theme],s=signals(p.analysis,p.start+t);
 const pulse=s.beat*p.intensity,wide=w>h,square=w===h;
 const W=wide?1920:1080,H=wide||square?1080:1920;
 c.save();c.scale(w/W,h/H);
 const rect=(x,y,b,d,color)=>{c.fillStyle=color;c.fillRect(x,y,b,d)};
 const disk=(x,y,r,color)=>{c.beginPath();c.arc(x,y,r,0,tau);c.fillStyle=color;c.fill()};
 const label=(str,x,y,size,color,max,weight=800)=>{c.fillStyle=color;c.font=weight+' '+size+'px Arial,sans-serif';c.fillText(str,x,y,max)};
 const bg=c.createRadialGradient(W*.38,H*.33,10,W*.42,H*.44,H*.8);bg.addColorStop(0,a.warm);bg.addColorStop(.49,a.bg);bg.addColorStop(1,'#080e0d');rect(0,0,W,H,bg);
 c.globalAlpha=.17;disk(W*.36,H*.34,330+s.bass*50*p.intensity,a.accent);c.globalAlpha=1;
 for(let j=0;j<21;j++){c.strokeStyle=a.light+'28';c.lineWidth=2;c.beginPath();for(let x=0;x<=W;x+=8)c.lineTo(x,H*.615+j*10+Math.sin(x*.007+t+j*.08)*(35+40*s.bass*p.intensity));c.stroke()}
 label('RAI   /   MOTION',72,81,27,a.light,410);c.textAlign='right';label('●   '+a.name.toUpperCase(),W-72,81,24,a.accent,350);c.textAlign='left';
 const type=p.layout==='type',caption=parseCaptions(p.captionText).filter(q=>q.time<=t).at(-1);
 if(!type){
 c.save();c.translate(wide?500:540,wide?510:square?370:670);
 const scale=(square?.66:wide?.88:1)*(1+pulse*.045+.027*Math.sin(t*1.5));c.scale(scale,scale);
 c.rotate(-.08+.055*Math.sin(.88*t));
 c.shadowColor='#0009';c.shadowBlur=42;c.shadowOffsetY=30;disk(155,0,335,'#090a0c');c.shadowBlur=0;c.shadowOffsetY=0;
 c.save();c.translate(155,0);c.rotate(t*1.4);
 for(let i=113;i<334;i+=4){c.strokeStyle=i%5?'#29292b':'#484846';c.lineWidth=1.6;c.beginPath();c.arc(0,0,i,0,tau);c.stroke()}
 for(let j=0;j<2;j++){c.beginPath();c.moveTo(0,0);c.arc(0,0,332,j*Math.PI-.22,j*Math.PI+.2);c.fillStyle='#ffffff10';c.fill()}
 disk(0,0,110,a.accent);disk(0,0,16,a.bg);c.restore();
 const rot=new Euler(.14*Math.sin(t*.75),.34*Math.cos(t*.9)+.14,-.04);
 const project=(x,y)=>{let v=new Vector3(x,y,0).applyEuler(rot);return [v.x*1800/(1800-v.z)-147,v.y*1800/(1800-v.z)]};
 const [x,y]=project(-320,-320),[bx,by]=project(320,-320),[dx,dy]=project(-320,320);
 c.transform((bx-x)/640,(by-y)/640,(dx-x)/640,(dy-y)/640,x,y);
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
 const text=(type&&caption?caption.text:p.title).toUpperCase();
 label(text,x,y+(type?165:112), (type?165:110)*(1+pulse*.045),a.light,m,900);
 if(!type&&caption)label(caption.text,x,y+180,47,a.light,m);
 const n=72;for(let i=0;i<n;i++){const b=s.bands[Math.floor(i/3)],height=7+Math.min(96,b*98*p.intensity*(.8+.2*Math.sin(i*7+t)));rect(80+i*(W-160)/n,H-190-height/2,(W-160)/n-5,height,i%9?a.accent:a.warm)}
 rect(80,H-112,W-160,4,'#ffffff40');rect(80,H-112,(W-160)*t/p.duration,4,a.accent);
 label(clock(t),80,H-56,26,a.light,180);c.textAlign='right';label(clock(p.duration),W-80,H-56,26,a.light,180);
 if(p.grain)for(let i=0;i<H;i+=5)rect(0,i,W,1,'#0002');
 c.restore();
}
