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
 const s=Math.min(w,h),wide=w>h*1.24;
 const ink='#191815',paper='#eee9dc',tone=({roots:'#e59542',surf:'#78b4c6',dub:'#e77666'})[p.theme]||paper;
 const a=ease(t/.8),drop=p.open?.drop??1.9,pose=recordPose(t*1.78/Math.min(1.78,drop));
 const r=wide?Math.min(s*.315,w*.132):Math.min(s*.245,h*.207);
 const x=wide?w*.72:w*.5,y=wide?h*.5:h*.309;
 const center=x-.62*r*pose.slide;
 c.save();
 const bg=c.createRadialGradient(x,y,0,x,y,Math.max(w,h)*.83);
 bg.addColorStop(0,'#49463e');bg.addColorStop(.48,'#232624');bg.addColorStop(1,'#090c0c');
 c.fillStyle=bg;c.fillRect(0,0,w,h);
 // Brushed aluminum plinth, inset platter and strobe dots.
 c.save();c.translate(x,y);c.scale(r,r);
 const metal=c.createLinearGradient(-2,-1.5,1.8,1.4);
 ['#505250','#282b2b','#484b49','#1e2222','#363837'].forEach((v,i)=>metal.addColorStop(i/4,v));
 c.shadowColor='#000b';c.shadowBlur=r*.14;c.shadowOffsetY=r*.08;
 c.beginPath();c.roundRect(-1.93,-1.48,3.86,2.96,.095);c.fillStyle=metal;c.fill();
 c.shadowColor='transparent';c.lineWidth=.009;c.strokeStyle='#ffffff39';c.stroke();
 for(let j=0;j<295;j++){c.fillStyle=j%3?'#ffffff05':'#0000000b';c.fillRect(-1.9,-1.44+j*.0098,3.8,.003)}
 const ring=(x,y,d,color)=>{c.fillStyle=color;c.beginPath();c.arc(x,y,d,0,Math.PI*2);c.fill()};
 const axis=.84;
 ring(axis,0,1.086,'#101112');ring(axis,0,1.059,'#848582');ring(axis,0,1.052,'#262726');
 for(let j=0;j<156;j++){
 const f=j*Math.PI/78;
 ring(axis+1.034*Math.cos(f),1.034*Math.sin(f),.009,'#c0c1bb')
 }
 ring(axis,0,1.012,'#090a0c');
 for(let j=0;j<10;j++){ring(axis,0,.95-j*.072,'#1f2021');ring(axis,0,.936-j*.072,'#171819')}
 ring(axis,0,.039,'#94938f');
 ring(-1.6,1.205,.136,'#141616');ring(-1.6,1.205,.115,'#979894');ring(-1.6,1.205,.1,'#60615d');
 ring(-1.38,1.22,.024,t<drop?'#f29c51':'#8fefad');
 for(let i=0;i<4;i++){
 const xx=i%2?1.79:-1.79,yy=i<2?-1.34:1.34;
 ring(xx,yy,.035,'#131515');ring(xx,yy,.026,'#757774');c.fillStyle='#222';c.fillRect(xx-.018,yy-.004,.036,.008)
 }
 c.restore();
 c.translate(center+1.46*r*pose.slide,y);
 c.imageSmoothingQuality='high';
 function disk(rad,color){c.fillStyle=color;c.beginPath();c.arc(0,0,rad,0,Math.PI*2);c.fill()}
 c.shadowColor='#180f0844';c.shadowBlur=s*.034;c.shadowOffsetY=s*.018;disk(r,ink);c.shadowColor='transparent';
 const shine=c.createConicGradient(.24+Math.sin(t*.6)*.09,0,0);
 for(const [at,v] of [[0,'#080a0b'],[.11,'#1c1e22'],[.156,'#51565a'],[.18,'#202328'],[.25,'#08090b'],[.44,'#101114'],[.57,'#25272b'],[.63,'#66696b'],[.67,'#21242a'],[.72,'#0b0d10'],[1,'#080a0b']])shine.addColorStop(at,v);
 disk(r*.995,shine);
 for(let k=0;k<144;k++){
 c.beginPath();c.arc(0,0,r*(.394+k*.0041),0,Math.PI*2);c.lineWidth=r*.0025;c.strokeStyle=k%24?(k%3?'#ffffff19':'#0507084a'):'#010204ce';c.stroke()
 }
 c.save();c.rotate(pose.angle);
 for(let j=0;j<47;j++){
 c.beginPath();c.arc(0,0,r*(.41+.56*((j*.618)%1)),j*2.4,j*2.4+.09+.07*Math.cos(j));c.strokeStyle='#ffffff12';c.lineWidth=r*.002;c.stroke()
 }
 disk(r*.365,tone);
 if(cover){c.clip();const m=Math.min(cover.width,cover.height);c.drawImage(cover,(cover.width-m)/2,(cover.height-m)/2,m,m, -r*.365,-r*.365,r*.73,r*.73)}
 else{write(c,'RAI',0,-r*.147,r*.167,r*.47,ink);write(c,'M O T I O N',0,r*.13,r*.056,r*.47,ink)}
 disk(r*.034,'#0e0d0e');disk(r*.019,'#999b9a');disk(r*.011,'#f4f5ee');c.restore();c.restore();
 if(cover)jacketArt(c,cover,center,y,r*2.04,t);
 else fallbackJacket(c,p,center,y,r*2.04,tone);
 arm(c,x+.84*r,y,r,t,drop);
 c.save();c.textAlign=wide?'left':'center';
 const left=wide?w*.04:w*.5,top=wide?h*.5:h*.81,span=wide?w*.387:w*.825;
 const words=(p.title||'RAI MOTION').toUpperCase().split(/\s+/);
 let cut=0,best=Infinity;
 if(words.join(' ').length>12)for(let i=1;i<words.length;i++){
 const diff=Math.abs(words.slice(0,i).join(' ').length-words.slice(i).join(' ').length);
 if(diff<best){cut=i;best=diff}
 }
 const rows=cut?[words.slice(0,cut).join(' '),words.slice(cut).join(' ')]:[words.join(' ')];
 const size=Math.min(s*.133,h*.089+(wide?s*.05:0),span/(Math.max(...rows.map(l=>l.length))*.495));
 const step=size*1.16;
 const y0=top-(rows.length-1)*step/2;
 c.globalAlpha=.88+.12*a;
 write(c,p.artist||'RAI MOTION',left,y0-step*.65-s*.062,s*.061,span,tone,'Sleeve, sans-serif');
 rows.forEach((v,i)=>write(c,v,left,y0+step*i+(1-ease((t-i*.07)/.6))*s*.033,size,span,paper));
 c.restore()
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
