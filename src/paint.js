import {paint as vinyl} from './vinyl.js';
import {signals,parseCaptions} from './model.js';
import {PerspectiveCamera,Vector3} from 'three';
export const cuts=[[0,'Luz'],[2,'Pulso'],[3,'Player'],[4.15,'Zoom'],[6,'Card'],[8.2,'Letra'],[11,'Balão'],[12.2,'Capa'],[14,'Volta']];
const clamp=x=>Math.max(0,Math.min(1,x)),ease=x=>1-(1-clamp(x))**4;
const pad=n=>String(Math.floor(n)).padStart(2,'0');
let card,art,key;
function box(c,x,y,w,h,r,color){c.beginPath();c.roundRect(x,y,w,h,r);c.fillStyle=color;c.fill()}
function txt(c,str,x,y,size,max,color='white',font='800',face='Arial'){
 c.fillStyle=color;c.font=font+' '+size+'px '+face;c.fillText(str,x,y,max)
}
function crop(c,img,x,y,w,h,k=1){
 const d=Math.min(img.width/w,img.height/h)/k;
 c.drawImage(img,(img.width-w*d)/2,(img.height-h*d)/2,w*d,h*d,x,y,w,h)
}
function sunset(a,b){
 if(key===a)return art;key=a;art=document.createElement('canvas');art.width=art.height=900;
 const g=art.getContext('2d'),grad=g.createLinearGradient(0,0,0,900);
 grad.addColorStop(0,'#19142f');grad.addColorStop(.42,b);grad.addColorStop(.6,'#ffb36c');grad.addColorStop(1,'#151126');box(g,0,0,900,900,0,grad);
 box(g,357,268,330,330,165,'#ffe1a1');box(g,0,516,900,384,0,'#191935');
 for(let i=0;i<600;i++){const y=516+(i*167%380);box(g,510+Math.sin(i*112)*(y-350)*.6,y,10+i%63,1+i%4,1,i%4?b+'77':'#ffc48188')}
 for(let j=0;j<3;j++){g.save();g.translate([40,830,100][j],660);g.scale([1,-.65,.46][j],[1,.65,.46][j]);g.fillStyle='#100e1d';g.beginPath();g.moveTo(-45,80);g.quadraticCurveTo(20,-310,165,-480);g.quadraticCurveTo(55,-275,9,80);g.fill();g.translate(165,-480);
 for(let n=0;n<10;n++){g.rotate(.63);g.beginPath();g.moveTo(0,0);g.quadraticCurveTo(165,-118,280,27);for(let i=28;i>=0;i--){g.lineTo(i*10,27-55*Math.sin(i/28*Math.PI)-(i%2)*22)}g.fill()}g.restore()}
 return art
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
 if(p.layout!=='motion')return vinyl(c,p,frame,cover);
 const t=frame/p.fps,sec=t*16/Math.min(16,p.duration)%16;
 const idx=cuts.findLastIndex(([at])=>sec>=at),at=cuts[idx][0],u=(sec-at)/((cuts[idx+1]?.[0]||16)-at),enter=ease(u*3);
 const sig=signals(p.analysis,p.start+t),beat=p.intensity*sig.beat;
 const [a,b]=({roots:['#8bffae','#fc629e'],surf:['#64f5ff','#437afa'],dub:['#c59aff','#f546c6']})[p.theme];
 const img=cover||sunset(a,b),W=c.canvas.width,H=c.canvas.height,wide=W>H,S=Math.min(W,H),cx=W/2,cy=H/2;
 const captions=parseCaptions(p.captionText),line=captions.filter(v=>v.time<=t).at(-1);
 const words=(line?.text||p.title||'RAI MOTION').trim().split(/\s+/);
 c.save();c.fillStyle='#09090e';c.fillRect(0,0,W,H);
 const glow=c.createRadialGradient(cx+Math.sin(t)*W*.19,cy,0,cx,cy,W*.79);glow.addColorStop(0,b+'77');glow.addColorStop(.55,'#231a3390');glow.addColorStop(1,'#08080e');box(c,0,0,W,H,0,glow);
 c.globalAlpha=.13;c.filter='blur(35px)';crop(c,img,-55,-55,W+110,H+110,1.15+u*.15);c.filter='none';c.globalAlpha=1;
 if(idx===0){
 c.save();c.translate(cx,cy);c.rotate(-.16+.16*u);c.scale(1+u*u*2,.53+u*u*2.45);
 for(let j=-5;j<=5;j++)for(let i=-4;i<=4;i++){const lit=!j&&!i||Math.abs(i)+Math.abs(j)===1&&u>.75;
 c.shadowBlur=lit?80:0;c.shadowColor=b;box(c,i*360-176,j*360-176,352,352,10,lit?b:'#16121fdd')}
 c.shadowBlur=100;c.shadowColor='white';box(c,-147,-147,294,294,20,'#ffffff'+(Math.floor(80+175*u)).toString(16));c.restore()
 }else if(idx===1){
 const r=S*(.1+.12*enter+.023*beat)*(1-.45*ease((u-.8)*5));c.save();c.translate(cx,cy);c.rotate(.55*(1-enter));c.shadowColor=a;c.shadowBlur=70;box(c,-r,-r,r*2,r*2,r,a);c.shadowBlur=0;
 for(let j=-2;j<=2;j++){let h=r*(.35+.86*Math.cos(j*.68)**2);box(c,j*r*.27-r*.067,-h/2,r*.134,h,r*.06,'#10171b')}c.restore()
 }else if(idx===5){
 c.globalAlpha=.63;c.filter='grayscale(1) contrast(1.25)';crop(c,img,0,0,W,H,1.08+u*.27);c.filter='none';c.globalAlpha=1;box(c,0,0,W,H,0,'#0007');
 const count=line?words.length:Math.max(1,Math.ceil(u*1.45*words.length));
 const rows=[];for(const word of words.slice(0,count)){if(!rows.length||rows.at(-1).length+word.length>(wide?12:8))rows.push(word);else rows[rows.length-1]+=' '+word}
 const size=Math.min(W*.19,H*.76/Math.max(3,rows.length));rows.forEach((s,i)=>{let last=i===rows.length-1&&count>=words.length;
 txt(c,last?s:s.toUpperCase(),W*.065,H*.2+(i+.6)*size,size*(1+.035*beat),W*.87,last?b:'white',last?'italic 900':'900',last?'Georgia':'Arial')})
 }else{
 card??=document.createElement('canvas');
 const compact=idx===2||idx===8,full=idx===3,bubble=idx===6,solo=idx===7;
 card.width=compact||solo?800:1200;card.height=compact||solo?800:full?720:bubble?335:570;
 const g=card.getContext('2d'),w=card.width,h=card.height;
 const grad=g.createLinearGradient(0,0,w,h);grad.addColorStop(0,idx===4||bubble?b:'#413948');grad.addColorStop(1,idx===4||bubble?'#753abd':'#12121e');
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
 const width=(compact?.72:solo?.72:wide?1.28:.86)*S*(.78+.22*enter+.035*beat)*(full?1+.39*u*u:1);
 plane(c,card,cx,cy+(1-enter)*S*.14,width,full?-.04-.18*u:idx===4?.09*u:.09*(1-enter)-.03,full?-.68*u:idx===4?.65*Math.sin(u*2):.55*(1-enter)+.12*Math.cos(t));
 }
 if(p.grain)for(let i=frame%4;i<H;i+=4)box(c,0,i,W,1,0,'#00000014');
 if(u<.09&&idx>0){c.globalAlpha=.24*(1-u/.09);box(c,0,0,W,H,0,b)}
 c.restore()
}
