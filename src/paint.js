import {kinetic} from './kinetic.js';
import {paint as vinyl} from './vinyl.js';
import {signals,parseCaptions} from './model.js';
import {PerspectiveCamera,Vector3} from 'three';
import {photos} from './photos.js';
import {direct} from './director.js';
const clamp=x=>Math.max(0,Math.min(1,x)),ease=x=>1-(1-clamp(x))**4;
const pad=n=>String(Math.floor(n)).padStart(2,'0');
let card,grain;
function box(c,x,y,w,h,r,color){c.beginPath();c.roundRect(x,y,w,h,r);c.fillStyle=color;c.fill()}
function txt(c,str,x,y,size,max,color='white',font='800',face='Arial'){
 c.fillStyle=color;c.font=font+' '+size+'px '+face;c.fillText(str,x,y,max)
}
function crop(c,img,x,y,w,h,k=1){
 const d=Math.min(img.width/w,img.height/h)/k;
 c.drawImage(img,(img.width-w*d)/2,(img.height-h*d)/2,w*d,h*d,x,y,w,h)
}
function film(c,W,H,frame){
 if(!grain){grain=document.createElement('canvas');grain.width=grain.height=180;
 const g=grain.getContext('2d'),d=g.createImageData(180,180);
 for(let j=0;j<d.data.length;j+=4){d.data[j]=d.data[j+1]=d.data[j+2]=Math.sin(j*4321.8)>0?255:0;d.data[j+3]=9}g.putImageData(d,0,0)}
 c.save();c.translate(-frame*17%180,-frame*7%180);c.fillStyle=c.createPattern(grain,'repeat');c.fillRect(0,0,W+180,H+180);c.restore()
}
function drift(c,img,W,H,u,shot,beat){
 const z=1.045+shot.zoom*(shot.photo%2?u:1-u)+beat*.008;
 const d=Math.min(img.width/W,img.height/H)/z;
 const x=(img.width-W*d)*(.5+shot.pan*.68*(u-.5));
 c.drawImage(img,x,(img.height-H*d)*.5,W*d,H*d,0,0,W,H)
}
// Project a textured plane in narrow strips so the far edge recedes.
const camera=new PerspectiveCamera(45,1,.1,30);camera.position.z=3;camera.updateMatrixWorld();
function plane(c,img,x,y,w,angle,tilt){
 c.save();c.translate(x,y);c.rotate(angle);
 const h=w*img.height/img.width;
 const edge=u=>{const v=new Vector3(u*Math.cos(tilt),0,-u*Math.sin(tilt)).project(camera);return [v.x*w*.62132,h*3/(3+u*Math.sin(tilt))]};
 let prev=edge(-1);
 for(let i=0;i<img.width;i+=4){const step=Math.min(4,img.width-i),next=edge((i+step)*2/img.width-1);c.drawImage(img,i,0,step,img.height,prev[0],-prev[1]/2,next[0]-prev[0]+.65,prev[1]);prev=next}
 c.restore()
}
export function paint(c,p,frame,cover){
 if(p.layout==="kinetic")return kinetic(c,p,frame,p.coverUrl?cover:null);
 if(p.layout!=="motion")return vinyl(c,p,frame,cover||photos.find(Boolean));
 const t=frame/p.fps,plan=p.plan||direct(p),i=Math.max(0,plan.findLastIndex(v=>v.at<=t)),shot=plan[i],idx=shot.mode;
 const u=clamp((t-shot.at)/(shot.end-shot.at)),enter=ease((t-shot.at)*2.6);
 const sig=signals(p.analysis,p.start+t),beat=p.intensity*sig.beat;
 const [a,b]=({roots:['#8bffae','#fc629e'],surf:['#64f5ff','#437afa'],dub:['#c59aff','#f546c6']})[p.theme];
 const bg=photos[shot.photo]||photos.find(Boolean)||cover,img=cover||bg,W=c.canvas.width,H=c.canvas.height,wide=W>H,S=Math.min(W,H),cx=W/2,cy=H/2;
 const captions=p.lines?.length?p.lines:parseCaptions(p.captionText),line=captions.findLast(v=>v.time<=t&&t<(v.end??v.time+4));
 const words=(line?.text||p.title||'RAI MOTION').trim().split(/\s+/);
 c.save();c.fillStyle='#09090e';c.fillRect(0,0,W,H);
 if(!bg){c.fillStyle='white';c.font='38px Arial';c.fillText(p.loaded?'Importe uma capa para continuar':'Carregando fotos…',60,100);c.restore();return}
 const prior=photos[plan[i-1]?.photo];
 if(prior&&u<.35){drift(c,prior,W,H,1,plan[i-1],0);c.globalAlpha=clamp((t-shot.at)/(.47-.38*shot.drive))}
 drift(c,bg,W,H,u,shot,beat);c.globalAlpha=1;
 const shade=c.createLinearGradient(0,0,0,H);shade.addColorStop(0,'#070a1026');shade.addColorStop(.45,'#090a1108');shade.addColorStop(1,'#050812cd');box(c,0,0,W,H,0,shade);
 if(line){
 const big=idx===5||shot.drive>.61;
 const active=line.words?.findLastIndex(w=>w.at<=t)??Math.floor((t-line.time)*3.2);
 const n=Math.min(words.length,Math.max(1,active+1));
 const hot=line.words?.[n-1],phase=clamp((t-(hot?.at??line.time))/.18);
 const size=Math.min(W*(big?.115:.079),H*(big?.145:.082));
 const color=shot.photo===5?'#ffdf9c':a;
 c.save();c.shadowColor='#050508bb';c.shadowBlur=16;
 if(big){
 box(c,0,0,W,H,0,'#05061050');
 const start=Math.floor((n-1)/3)*3;
 const anchor=shot.pan<0?W*.92:W*.08;
 c.textAlign=shot.pan<0?'right':'left';
 words.slice(start,n).forEach((w,j)=>{
 const emphasis=j===n-start-1;
 const y=H*.38+j*size*1.06+(emphasis?size*.12*(1-ease(phase)):0);
 txt(c,emphasis?w:w.toUpperCase(),anchor,y,size*(emphasis?1.05:1),W*.84,emphasis?color:'#fffdf6',emphasis?'italic 700':'900',emphasis?'Georgia':'Arial')
 });
 }else{
 c.textAlign='center';
 const phrase=words.slice(0,n).join(' ');
 txt(c,phrase,cx,H*.79+8*(1-ease(phase)),size,W*.86,'#fffaf0','italic 700','Georgia');
 }
 c.restore()
 }else if(idx===0||idx===7||idx===5){
 c.save();c.shadowColor='#0008';c.shadowBlur=18;
 const baseline=H*.82+(1-enter)*24;
 txt(c,idx===0?p.title:'',W*.065,baseline,S*(idx===0?.114:.076),W*.87,'#fffdf5','italic 700','Georgia');
 if(idx===0)txt(c,p.artist.toUpperCase(),W*.068,baseline+S*.064,S*.032,W*.82,'#fffdf5','600');
 c.restore()
 }else{
 card??=document.createElement('canvas');
 const compact=idx===2||idx===8,full=idx===3,bubble=idx===6,solo=idx===7;
 card.width=compact||solo?800:1200;card.height=compact||solo?800:full?720:bubble?335:570;
 const g=card.getContext('2d'),w=card.width,h=card.height;
 box(c,0,0,W,H,0,'#09081560');const grad=g.createLinearGradient(0,0,w,h);grad.addColorStop(0,idx===4||bubble?b:'#413948');grad.addColorStop(1,idx===4||bubble?'#753abd':'#101218');
 box(g,0,0,w,bubble?h-50:h,solo?130:bubble?140:64,grad);
 if(bubble){g.beginPath();g.moveTo(94,240);g.lineTo(76,333);g.lineTo(225,245);g.fillStyle=b;g.fill()}
 if(compact||full||solo){
 g.save();g.beginPath();g.roundRect(compact?56:0,compact?56:0,compact?290:w,compact?290:full?525:h,compact?46:64);g.clip();crop(g,img,compact?56:0,compact?56:0,compact?290:w,compact?290:full?525:h,full?1+u*.21:1);g.restore();
 if(!solo){
 if(full){const shade=g.createLinearGradient(0,200,0,550);shade.addColorStop(0,'#0000');shade.addColorStop(1,'#11111d');box(g,0,200,w,350,0,shade);box(g,55,515,1090,7,3,'#ffffff55');box(g,55,515,1090*t/p.duration,7,3,'white');box(g,44+1090*t/p.duration,507,23,23,12,'white');txt(g,'0:'+pad(t),55,566,24,100);txt(g,'0:'+pad(p.duration),1075,566,24,100)}
 txt(g,p.title,56,compact?455:412,compact?76:61,w-170);txt(g,p.artist,56,compact?524:469,compact?47:35,w-150,'#ede8f1','400');
 const yy=compact?665:618;box(g,w/2-75,yy-75,150,150,75,'white');for(let j of [-1,1]){box(g,w/2+j*19-8,yy-28,16,56,3,'#15131c');for(let k=0;k<2;k++){const x=w/2+j*(160+k*39);g.fillStyle='white';g.beginPath();g.moveTo(x,yy-30);g.lineTo(x+j*39,yy);g.lineTo(x,yy+30);g.fill()}}
 box(g,w-155,56,100,100,50,a);txt(g,'✓',w-129,126,55,62,'#101711')
 }
 }else{
 if(!bubble)txt(g,'LETRA',65,84,29,310);
 const phrase=bubble?(line?.text||p.artist):words.slice(0,Math.max(1,Math.ceil(u*words.length*1.7))).join(' ');
 g.textAlign=bubble?'center':'left';txt(g,phrase,bubble?w/2:64,bubble?187:390,bubble?130:190,w-135)
 }
 const width=(compact?.72:solo?.72:wide?1.28:.86)*S*(.92+.08*enter+.012*beat)*(full?1+.26*u*u:1);
 plane(c,card,cx,cy+(1-enter)*S*.14,width,full?-.04-.18*u:idx===4?.09*u:.09*(1-enter)-.03,full?-.68*u:idx===4?.65*Math.sin(u*2):.55*(1-enter)+.12*Math.cos(t));
 }
 if(p.grain)film(c,W,H,frame);
 c.restore()
}
