import {normal} from './normal.js';
import {phraseState} from './caption.js';
import {photos} from './photos.js';
import {projectClock} from './clock.js';
import {signals} from './model.js';
const clamp=x=>Math.max(0,Math.min(1,x)),out=x=>1-(1-clamp(x))**4;
const HEAVY='"Heavy","Condensed",Impact,sans-serif',SERIF='"Display",Georgia,serif',ACCENTS=['#13d42c','#f7e11b','#e0142f','#f5185e'];
function fill(c,img,W,H,zoom=1,dx=0,dy=0){const k=Math.max(W/img.width,H/img.height)*zoom;c.drawImage(img,(W-img.width*k)/2+dx,(H-img.height*k)/2+dy,img.width*k,img.height*k)}
function square(c,img,x,y,d){const m=Math.min(img.width,img.height);c.drawImage(img,(img.width-m)/2,(img.height-m)/2,m,m,x,y,d,d)}
function circle(c,r,color){c.beginPath();c.arc(0,0,r,0,Math.PI*2);c.fillStyle=color;c.fill()}
export function paint(c,p,frame,cover){const W=c.canvas.width,H=c.canvas.height;if(p.open){const clock=projectClock(p,frame),cut=Math.min(3.45,p.open.first);if(clock.outputTime<cut){opening(c,p,W,H,clock.outputTime,cut,p.coverUrl?cover:null);return}frame=clock.clipFrame}if(p.theme==='normal')return normal(c,p,phraseState(p,frame),frame/p.fps,p.coverUrl?cover:null);lyrics(c,p,frame,W,H)}
function opening(c,p,W,H,t,cut,cover){
 const z=Math.min(W,H),d=Math.min(W*.6,H*.52),r=d*.485,u=clamp((t-.35)/1.1),slide=u*u*(3-2*u),push=out((t-(cut-.32))/.32),cx=W/2-d*.23*slide,cy=H*.45;
 c.save();c.fillStyle='#0c0c0d';c.fillRect(0,0,W,H);
 if(cover){c.save();c.filter='blur('+Math.round(z*.06)+'px) saturate(1.15)';fill(c,cover,W,H,1.25+t*.025);c.restore();c.fillStyle='#000a';c.fillRect(0,0,W,H)}
 c.translate(W/2,cy);c.scale(1+.22*push,1+.22*push);c.translate(-W/2,-cy);c.globalAlpha=out(t/.3);
 c.save();c.translate(cx+d*.49*slide,cy);c.shadowColor='#000c';c.shadowBlur=z*.04;circle(c,r,'#050506');c.shadowColor='transparent';
 c.save();c.rotate(Math.max(0,t-.6)*3.5);
 for(let q=.4,i=0;q<.97;q+=.0065,i++){c.beginPath();c.arc(0,0,r*q,0,Math.PI*2);c.lineWidth=r*.0022;c.strokeStyle=i%5?'#ffffff12':'#ffffff26';c.stroke()}
 circle(c,r*.34,'#b3202a');if(cover){c.save();c.beginPath();c.arc(0,0,r*.34,0,Math.PI*2);c.clip();square(c,cover,-r*.34,-r*.34,r*.68);c.restore()}circle(c,r*.025,'#000');c.restore();
 if(c.createConicGradient){const g=c.createConicGradient(-.75,0,0);for(const [at,col] of [[0,'#fff0'],[.07,'#ffffff30'],[.15,'#fff0'],[.5,'#fff0'],[.57,'#ffffff24'],[.65,'#fff0'],[1,'#fff0']])g.addColorStop(at,col);c.beginPath();c.arc(0,0,r*.99,0,Math.PI*2);c.arc(0,0,r*.35,0,Math.PI*2,true);c.fillStyle=g;c.fill()}
 c.restore();c.shadowColor='#000b';c.shadowBlur=z*.045;c.fillStyle='#222';c.fillRect(cx-d/2,cy-d/2,d,d);c.shadowColor='transparent';if(cover)square(c,cover,cx-d/2,cy-d/2,d);else{c.fillStyle='#ddd';c.textAlign='center';c.font=z*.03+'px sans-serif';c.fillText('Sem capa',cx,cy)}
 c.globalAlpha=out((t-.8)/.6);c.textAlign='center';c.textBaseline='middle';c.fillStyle='#fff';c.font=z*.085+'px '+HEAVY;c.fillText(String(p.title||'').toUpperCase(),W/2,cy+d/2+z*.1,W*.86);c.font='italic '+z*.042+'px '+SERIF;c.fillText(p.artist||'',W/2,cy+d/2+z*.18,W*.8);c.restore()
}
function lyrics(c,p,frame,W,H){
 const state=phraseState(p,frame),t=frame/p.fps,natural=p.theme==='surf',n=Math.max(0,state.i||0),words=state.words||[],big=words.length<=2&&words.every(w=>w.value.length<=6),light=!natural&&!big&&[0,1,0,0,1,1,0,1][n%8]===1;
 c.save();c.fillStyle=light?'#f8f7f3':'#050505';c.fillRect(0,0,W,H);
 if(natural){const ready=photos.filter(Boolean);if(ready.length)fill(c,ready[Math.floor(n/2)%ready.length],W,H,1.1+.12*(t%20)/20,W*.025*Math.sin(t*.22));c.fillStyle='#0008';c.fillRect(0,0,W,H)}
 if(state.stage!=='lyric'||!words.length){c.restore();return}
 const rows=[];for(const w of words){const row=rows.at(-1);if(row&&row.length<3&&row.map(x=>x.value).join(' ').length+w.value.length+1<=(big?5:W>H?16:11))row.push(w);else rows.push([w])}
 const maxW=W*.82,maxH=H*.65,age=state.t-state.start,variant=n%4;
 const metrics=rows.map((row,j)=>{const serif=natural&&(j+n)%3===1,font=serif?SERIF:HEAVY,text=row.map(w=>w.value).join(' '),shown=serif?text.toLowerCase():text.toUpperCase();c.font=(serif?'italic ':'')+'100px '+font;return {shown,font,serif,size:Math.min(maxW/Math.max(1,c.measureText(shown).width)*100,H*.3,W*.5)}});
 const total=metrics.reduce((a,m)=>a+m.size*1.05,0),k=Math.min(1,maxH/total),beat=signals(p.analysis,(p.start||0)+t).beat,e=out(age/.18);
 c.translate(W/2,H/2);c.scale(1+(1-e)*.08+beat*.008,1+(1-e)*.08+beat*.008);let y=-total*k/2;c.textBaseline='alphabetic';c.textAlign='center';
 metrics.forEach((m,j)=>{const size=m.size*k;y+=size*1.05;c.save();c.font=(m.serif?'italic ':'')+size+'px '+m.font;c.fillStyle=n%3===2&&j===metrics.length-1?ACCENTS[n%4]:light?'#080808':'#fafaf7';c.globalAlpha=e;c.fillText(m.shown,variant===1?(j%2?1:-1)*(1-e)*W*.22:0,y+(variant===0?(1-e)*size*.45:0));c.restore()});c.restore()
}
