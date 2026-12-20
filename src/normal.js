import {signals} from './model.js';

const ease=x=>1-(1-Math.min(1,Math.max(0,x)))**3;
const join=words=>words.map(w=>w.value).join(' ');
const connector=/^(a|o|os|as|de|dos?|das?|pra|com|em|no|na|que|e|um|uma|the|a|and|to|of|my|your|in|for)$/i;

// Keep a short thought together. A new card needs enough time on both sides.
export function fragment(state){
 let {words,start,end,t}=state;
 while(words.length>5||join(words).length>30){
  let best=Infinity,split=0;
  for(let j=2;j<=Math.min(5,words.length-2);j++){
   const at=words[j].at,prev=words[j-1].value;
   if(!Number.isFinite(at)||at-start<.68||end-at<.68)continue;
   const cost=Math.abs(j-Math.min(4,words.length/2))+(connector.test(prev)?3:0)-(/[,;.!?]$/.test(prev)?2:0);
   if(cost<best){best=cost;split=j}
  }
  if(!split)break;
  const at=words[split].at;
  if(t<at){end=at;words=words.slice(0,split);break}
  start=at;words=words.slice(split)
 }
 return {words,start,end,t}
}

function scenery(c,p,time,image,photos){
 const {width:w,height:h}=c.canvas;
 const surf=p.theme==='surf',roots=p.theme==='roots';
 const {beat}=signals(p.analysis,(p.start||0)+time);
 const pool=(surf?[2,6,1,4]:roots?[0,4,1,7]:[5,0]).map(i=>photos[i]).filter(Boolean);
 const cycle=8*60/(p.analysis?.bpm||84)*2;
 const phase=Math.max(0,time)/cycle;
 const still=!surf&&!roots&&image;
 c.fillStyle='#151522';c.fillRect(0,0,w,h);
 function shot(img,k,alpha){
  if(!img)return;
  const z=Math.max(w/img.width,h/img.height)*(1.13+.07*Math.sin(k*2.4)+beat*.005);
  c.globalAlpha=alpha;
  c.drawImage(img,(w-z*img.width)/2+w*.036*Math.sin(k*3),(h-z*img.height)/2+h*.022*Math.cos(k*2),z*img.width,z*img.height)
 }
 if(still)shot(image,phase,1);
 else if(pool.length){
  const i=Math.floor(phase),u=phase-i;
  shot(pool[i%pool.length],u,1);
  if(u>.92)shot(pool[(i+1)%pool.length],u-1,ease((u-.92)/.08))
 }
 c.globalAlpha=1;
 const shade=c.createLinearGradient(0,0,0,h);
 shade.addColorStop(0,surf?'#01293130':roots?'#4e190c54':'#0b092281');
 shade.addColorStop(.47,surf?'#001d2a94':roots?'#1e1009aa':'#080514bd');
 shade.addColorStop(1,surf?'#001821bb':roots?'#0a1a0ee6':'#060516de');
 c.fillStyle=shade;c.fillRect(0,0,w,h)
}

function linesFor(words,mode){
 if(words.length===1)return [words];
 if(mode==='soft'&&join(words).length<=20)return [words];
 if(mode==='flow'&&words.length<=5&&join(words.slice(0,-1)).length<=18){
  const cut=words.length>2&&connector.test(words.at(-2).value)?-2:-1;
  return [words.slice(0,cut),words.slice(cut)]
 }
 let lines=[],rest=words;
 while(join(rest).length>18||(!lines.length&&mode==='lift')){
  const target=Math.min(17,join(rest).length/2);
  let best=Infinity,cut=0;
  for(let i=1;i<rest.length;i++){
   const cost=Math.abs(join(rest.slice(0,i)).length-target)+(connector.test(rest[i-1].value)?4:0);
   if(cost<best){best=cost;cut=i}
  }
  if(!cut)break;
  lines.push(rest.slice(0,cut));rest=rest.slice(cut)
 }
 return [...lines,rest]
}

export function normal(c,p,state,time,image,photos=[]){
 const {width:w,height:h}=c.canvas;
 c.save();scenery(c,p,time,image,photos);
 if(state.stage!=='lyric'||!state.words.length){c.restore();return}
 const {words,start,end,t}=fragment(state);
 const mode=p.captionEffect||'flow',surf=p.theme==='surf',roots=p.theme==='roots';
 const marked=surf&&p.lines?.[state.i]?.rows;
 const rows=marked?.length?marked.map(r=>[{value:r.text,at:r.at}]):linesFor(words,mode),unit=Math.min(w,h);
 const accent=roots?['#ffd45b','#a2e6a0','#ff9974'][state.i%3]:surf?'#bfefff':'#ffe3bf';
 const specs=rows.map((row,i)=>{
  const last=i===rows.length-1,hero=last&&mode==='flow';
  const italic=(hero&&!roots)||(mode==='soft'&&surf);
  const font=italic?'italic "Display",Georgia,serif':mode==='soft'?'bold Arial,sans-serif':'"Condensed",sans-serif';
  const text=mode==='soft'?join(row):italic?join(row).toLowerCase():join(row).toUpperCase();
  const face=size=>font.replace(/^(italic |bold )?/,(_,style)=>(style||'')+size+'px ');
  c.font=face(100);
  const cap=hero?.168:mode==='soft'?.059:mode==='lift'?.116:.076;
  const size=Math.min(unit*cap,w*78/Math.max(1,c.measureText(text).width));
  return {text,size,face,last,hero,at:row[0].at??start}
 });
 const height=specs.reduce((n,s)=>n+s.size*1.15,0),scale=Math.min(1,h*.48/height);
 c.translate(w*.48,h*(mode==='soft'?.57:.465));c.scale(scale,scale);
 c.textAlign='center';c.textBaseline='middle';c.shadowColor='#000b';
 const tail=end===state.end&&state.next-end>.12?Math.min(1,(end-t)/Math.min(.12,(end-start)/4)):1;
 let y=-height/2;
 for(const s of specs){
  if(surf&&t+1e-7<s.at){y+=s.size*1.15;continue}
  const progress=ease((t-start)/Math.min(.18,(end-start)*.24));
  const hit=ease((t-s.at)/.095);
  const delayed=mode!=='soft'&&s.last&&s.at>start&&s.at<end-.25;
  const lit=delayed?hit:1;
  c.globalAlpha=tail*(.78+.22*progress)*(.64+.36*lit);
  c.font=s.face(s.size);
  c.fillStyle=s.hero||(mode==='lift'&&s.last)?accent:'#fffaf1';
  c.shadowBlur=s.size*.09;c.shadowOffsetY=s.size*.038;
  const dy=(1-progress)*(mode==='lift'?.16:.045)+(1-lit)*.04;
  c.fillText(s.text,0,y+s.size*(.575+dy));
  y+=s.size*1.15
 }
 c.restore()
}
