import {parseCaptions,signals} from './model.js';
const clamp=v=>Math.min(1,Math.max(0,v));
export function current(p,frame){
 const t=frame/p.fps-(p.offset||0);
 const list=p.lines?.length?p.lines:parseCaptions(p.captionText);
 const i=list.findLastIndex(l=>l.time<=t),l=list[i];
 if(!l)return null;
 const end=l.end??l.time+4,next=list[i+1]?.time??Infinity;
 if(t>=end&&next-end>1.2)return null;
 const values=l.text.trim().split(/\s+/);
 const words=l.words?.length?l.words:values.map((value,j)=>({value,at:l.time+j*Math.min(.29,(end-l.time)/values.length)}));
 return {words,t,i,start:l.time,end:Math.min(end,next)}
}
// Fixed row coordinates: changing the highlight must never reflow a phrase.
export function drawCaption(c,p,cap,x,y,w,h,light=false){
 if(!cap)return;
 const {words,t,i,start,end}=cap;
 const age=t-start,enter=1-(1-clamp(age/.22))**3;
 const sig=signals(p.analysis,p.start+start);
 const tone=light?['#963c25','#00626b','#783450','#284c86']:['#ffcf7c','#9cebd6','#ff9eb1','#9fcaff'];
 const accent=tone[(i+Math.floor(sig.bass*4)+Math.round(p.analysis?.bpm||0))%tone.length],ink=light?'#181819':'#fffaf1';
 const total=words.map(v=>v.value.toUpperCase());
 const count=Math.min(3,words.length,Math.max(1,Math.ceil(total.join(' ').length/(w/h>1.8?19:12))));
 c.save();c.translate(x,y);
 const drive=clamp((.45+sig.energy*.55)*p.intensity);
 const breath=1+Math.sin(Math.min(age,1)*Math.PI)*.011*drive;
 c.scale(breath,breath);c.textBaseline='middle';c.textAlign='left';
 c.font='100px Condensed, sans-serif';
 const length=a=>c.measureText(a.join(' ')).width;
 const rows=[];let from=0;
 for(let j=0;j<count;j++){
 const left=count-j,ideal=length(total.slice(from))/left;
 let to=total.length;
 if(left>1){
 to=from+1;
 while(to<total.length-left+1&&Math.abs(length(total.slice(from,to+1))-ideal)<Math.abs(length(total.slice(from,to))-ideal))to++;
 }
 rows.push({from,to,width:length(total.slice(from,to))});from=to
 }
 const size=Math.min(h/(count*1.24),w*96/Math.max(1,...rows.map(r=>r.width)),w*.26);
 const hot=Math.max(0,words.findLastIndex(q=>q.at<=t));
 const step=size*1.23;
 const center=p.layout!=='kinetic'||count<2||i%3===1;
 c.font=size+'px Condensed, sans-serif';
 if(!light){c.shadowColor='#050408cc';c.shadowBlur=size*.07;c.shadowOffsetY=size*.028}
 rows.forEach(({from,to,width},j)=>{
 const slide=(1-enter)*(j%2?-1:1)*size*.13*drive;
 const origin=center?-width*size/200:-Math.max(...rows.map(r=>r.width))*size/200;
 const baseline=(j-(count-1)/2)*step;
 for(let k=from;k<to;k++){
 const pos=origin+slide+c.measureText(total.slice(from,k).join(' ')+(k>from?' ':'')).width;
 const active=k===hot;
 const ripple=active?Math.sin(Math.PI*clamp((t-words[k].at)/.26)):0;
 c.fillStyle=active?accent:ink;c.globalAlpha=(k>hot?.80:1)*(.87+enter*.13);
 c.fillText(total[k],pos,baseline+size*(.07*(1-enter)-.035*ripple));
 if(active){
 const progress=clamp((t-words[k].at)/Math.max(.08,(words[k+1]?.at??end)-words[k].at));
 c.globalAlpha=.9;c.fillRect(pos,baseline+size*.54,c.measureText(total[k]).width*(1-(1-progress)**2),size*.034)
 }
 }
 });
 if(t>end){
 const f=clamp((t-end)/1.15);
 c.globalAlpha=Math.sin(Math.PI*f)*.82;c.fillStyle=accent;
 for(let j=-2;j<=2;j++){
 const rise=size*.05*(1.25+Math.sin(f*6+j*.93));
 c.fillRect(j*size*.105-size*.027,h*.49-rise,size*.054,rise)
 }
 }
 c.restore()
}
