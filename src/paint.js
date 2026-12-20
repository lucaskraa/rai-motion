import {rootsFrame} from './roots.js';
import {typeFrame} from './typeEdit.js';
import {normal} from './normal.js';
import {phraseState} from './caption.js';
import {photos} from './photos.js';
import {projectClock} from './clock.js';

const clamp=x=>Math.max(0,Math.min(1,x)),out=x=>1-(1-clamp(x))**4;
const HEAVY='"Heavy","Condensed",Impact,sans-serif',SERIF='"Display",Georgia,serif';
function fill(c,img,W,H,zoom=1,dx=0,dy=0){const k=Math.max(W/img.width,H/img.height)*zoom;c.drawImage(img,(W-img.width*k)/2+dx,(H-img.height*k)/2+dy,img.width*k,img.height*k)}
function square(c,img,x,y,d){const m=Math.min(img.width,img.height);c.drawImage(img,(img.width-m)/2,(img.height-m)/2,m,m,x,y,d,d)}
function circle(c,r,color){c.beginPath();c.arc(0,0,r,0,Math.PI*2);c.fillStyle=color;c.fill()}
export function paint(c,p,frame,cover){const W=c.canvas.width,H=c.canvas.height;if(p.open){const clock=projectClock(p,frame),cut=p.open.cut??p.open.first;if(clock.outputTime+1e-7<cut){opening(c,p,W,H,clock.outputTime,cut,p.coverUrl?cover:null);return}frame=clock.clipFrame}
 if(p.typeCards?.length&&['type','outline','mono'].includes(p.captionEffect)){
  const t=frame/p.fps-(p.offset||0);
  if(p.captionEffect==='type'&&p.theme==='roots')return rootsFrame(c,p,t);
  if(p.captionEffect==='type'&&p.theme==='surf')return normal(c,{...p,captionEffect:'flow'},phraseState(p,frame),frame/p.fps,null,photos);
  typeFrame(c,p,t);return
 }
 normal(c,p,phraseState(p,frame),frame/p.fps,p.coverUrl?cover:null,photos)}
function opening(c,p,W,H,t,cut,cover){
 const z=Math.min(W,H),d=Math.min(W*.6,H*.52),r=d*.485,u=clamp((t-.35)/1.1),slide=u*u*(3-2*u),push=out((t-(cut-.32))/.32),cx=W/2-d*.23*slide,cy=H*.45;
 c.save();c.fillStyle='#0c0c0d';c.fillRect(0,0,W,H);
 if(cover){c.save();c.filter='blur('+Math.round(z*.06)+'px) saturate(1.15)';fill(c,cover,W,H,1.25+Math.min(t,8)*.025);c.restore();c.fillStyle='#000a';c.fillRect(0,0,W,H)}
 c.translate(W/2,cy);c.scale(1+.22*push,1+.22*push);c.translate(-W/2,-cy);c.globalAlpha=out(t/.3);
 c.save();c.translate(cx+d*.49*slide,cy);c.shadowColor='#000c';c.shadowBlur=z*.04;circle(c,r,'#050506');c.shadowColor='transparent';
 c.save();c.rotate(Math.max(0,t-.6)*3.5);
 for(let q=.4,i=0;q<.97;q+=.0065,i++){c.beginPath();c.arc(0,0,r*q,0,Math.PI*2);c.lineWidth=r*.0022;c.strokeStyle=i%5?'#ffffff12':'#ffffff26';c.stroke()}
 circle(c,r*.34,'#b3202a');if(cover){c.save();c.beginPath();c.arc(0,0,r*.34,0,Math.PI*2);c.clip();square(c,cover,-r*.34,-r*.34,r*.68);c.restore()}circle(c,r*.025,'#000');c.restore();
 if(c.createConicGradient){const g=c.createConicGradient(-.75,0,0);for(const [at,col] of [[0,'#fff0'],[.07,'#ffffff30'],[.15,'#fff0'],[.5,'#fff0'],[.57,'#ffffff24'],[.65,'#fff0'],[1,'#fff0']])g.addColorStop(at,col);c.beginPath();c.arc(0,0,r*.99,0,Math.PI*2);c.arc(0,0,r*.35,0,Math.PI*2,true);c.fillStyle=g;c.fill()}
 c.restore();c.shadowColor='#000b';c.shadowBlur=z*.045;c.fillStyle='#222';c.fillRect(cx-d/2,cy-d/2,d,d);c.shadowColor='transparent';if(cover)square(c,cover,cx-d/2,cy-d/2,d);else{c.fillStyle='#ddd';c.textAlign='center';c.font=z*.03+'px sans-serif';c.fillText('Sem capa',cx,cy)}
 c.globalAlpha=out((t-.8)/.6);c.textAlign='center';c.textBaseline='middle';c.fillStyle='#fff';c.font=z*.085+'px '+HEAVY;c.fillText(String(p.title||'').toUpperCase(),W/2,cy+d/2+z*.1,W*.86);c.font='italic '+z*.042+'px '+SERIF;c.fillText(p.artist||'',W/2,cy+d/2+z*.18,W*.8);c.restore()
}
