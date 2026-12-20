// Build the whole block before drawing the first line. Its anchor stays fixed
// while later words appear, including when seeking directly into a phrase.
const clean=s=>s.toLocaleUpperCase('pt-BR');
const clamp=x=>Math.max(0,Math.min(1,x));
const ease=x=>1-(1-clamp(x))**3;
const link=/^(a|o|os|as|de|dos?|das?|pra|com|em|no|na|que|e|um|uma|the|a|and|to|of|my|your|in|for)$/i;
const palettes={
 normal:['#e42532','#225ad2','#11875a'],
 roots:['#10bc36','#ffca00','#ef2635'],
 surf:['#028eba','#0463b9','#03b59b']
};
const hues={lime:'#14dc21',scarlet:'#c30b25',red:'#ed1023',green:'#09c832',gold:'#ffd51c',rose:'#ff0054',blue:'#1361df'};

function tokens(line,end){
 const values=line.text.trim().split(/\s+/);
 const weight=v=>Math.min(9,v.length)+2;
 const total=values.reduce((n,v)=>n+weight(v),0);
 let cursor=0;
 return values.map((value,i)=>{
  const word=line.words?.[i];
  const at=word?.value===value&&Number.isFinite(word.at)?word.at:line.time+(end-line.time)*cursor/total;
  cursor+=weight(value);
  return {value,at}
 })
}
function stack(words,wide){
 const limit=wide?15:11;
 const rows=[];
 let row=[];
 function push(){
  rows.push({at:row[0].at,text:row.map(w=>w.value).join(' '),words:row});
  row=[]
 }
 for(const [i,w] of words.entries()){
  row.push(w);
  const next=words[i+1];
  if(!next){push();break}
  const chars=row.map(x=>x.value).join(' ').length;
  const split=chars+next.value.length+1>limit||row.length>=3||/[,;!?]$/.test(w.value);
  if(split||words.length===2||words.length===3&&i===0&&!link.test(w.value)){
   if(row.length>1&&link.test(w.value)){row.pop();push();row.push(w)}
   else push()
  }
 }
 return rows
}
export function typePlan(lines,duration,wide){
 const cards=[];
 for(const [i,line] of lines.entries()){
  const start=line.time,end=Math.min(line.end??start+4,lines[i+1]?.time??duration,duration);
  if(!line.text?.trim()||end<=start)continue;
  const add=(rows,stop,style,kind)=>{
   const at=rows[0]?.at;
   if(!(at<stop))return;
   cards.push({at,end:stop,rows,style,kind,index:cards.length})
  };
  if(line.rows?.length){
   const recorded=line.rows.filter(r=>r.at<end);
   const mapped=recorded.map((r,j)=>({...r,words:tokens({time:r.at,text:r.text},recorded[j+1]?.at??end)}));
   add(mapped,end,line.style,'stack');
   continue
  }
  const words=tokens(line,end);
  const repeated=words.length>1&&words.every(w=>clean(w.value)===clean(words[0].value));
  if(repeated&&words.every((w,j)=>(words[j+1]?.at??end)-w.at>=.32)){
   words.forEach((w,j)=>add([{at:w.at,text:w.value}],words[j+1]?.at??end,null,'hit'));
   continue
  }
  const rows=stack(words,wide);
  while(rows.length){
   let n=Math.min(3,rows.length);
   if(rows.length===4)n=2;
   while(n<rows.length&&(rows[n].at-rows[0].at<.55||end-rows[n].at<.48))n++;
   const group=rows.splice(0,n),stop=rows[0]?.at??end;
   const kind=words.length===1?'hit':['stack','stack','outline','accent','small','stack','accent','outline'][cards.length%8];
   add(group,stop,null,kind)
  }
 }
 return cards
}

function island(c,w,h){
 c.fillStyle='#073421';c.fillRect(0,0,w,h);
 c.fillStyle='#090a09';
 for(const x of [0,w]){
  c.beginPath();c.moveTo(x,0);c.lineTo(w/2,h/2);c.lineTo(x,h);c.fill()
 }
 c.lineWidth=Math.min(w,h)*.11;c.strokeStyle='#56451b';
 for(const x of [0,w]){
  c.beginPath();c.moveTo(x,0);c.lineTo(w-x,h);c.stroke()
 }
}

export function typeFrame(c,p,t){
 const {width:w,height:h}=c.canvas;
 const cards=p.typeCards;
 const card=cards.findLast(q=>q.at<=t+1e-7);
 const i=card?.index??0,rows=card?.rows;
 const contrast=p.theme==='normal'&&p.captionEffect==='type'&&p.reference;
 const style=contrast?null:card?.style;
 const pure=p.captionEffect==='mono';
 const white=style?['paper','scarlet','gold','blue'].includes(style):i%2===0;
 const paper=white?'#fafafa':'#070708',ink=white?'#09090b':'#fffefa';
 const palette=style==='roots'?palettes.roots:palettes[p.theme]||palettes.normal;
 c.save();c.fillStyle=paper;c.fillRect(0,0,w,h);
 if(!pure&&style==='island')island(c,w,h);
 if(!card||t>=card.end){
  if(p.artist&&(!card||card===cards.at(-1))){
   const label=(card?p.title:p.artist).toUpperCase();
   c.font=Math.min(w,h)*.21+'px Anton,sans-serif';
   c.textBaseline='middle';c.textAlign='center';
   c.fillStyle=ink;c.fillText(label,w*.5,h*.5,w*.81)
  }
  c.restore();return
 }
 const outline=!pure&&(card.kind==='outline'||p.captionEffect==='outline'||contrast&&[1,4,7].includes(i%9));
 const small=(card.kind==='small'||contrast&&i%9===3)&&!outline&&!pure;
 const single=rows.length===1;
 const serif=style==='scarlet'&&rows[0].text.length>5;
 const face=small?'bold SIZEpx Arial,sans-serif':serif?'SIZEpx Display,serif':'SIZEpx Anton,Impact,sans-serif';
 const font=size=>face.replace('SIZE',String(size));
 const accent=hues[style]||palette[Math.floor(i/2)%3];
 const narrow=w<h;
 const maxWidth=w*(narrow?.84:.89),maxHeight=h*(narrow?.61:.8);
 const family=single?.79:rows.length===2?.48:.365;
 c.textBaseline='alphabetic';c.textAlign='left';c.lineJoin='round';
 c.font=font(100);
 const specs=rows.map((row,j)=>{
  const text=small?row.text.toLowerCase():clean(row.text);
  const m=c.measureText(text),height=Math.max(86,(m.actualBoundingBoxAscent||82)+(m.actualBoundingBoxDescent||0));
  const max=style==='roots'&&j>0?h*.24:small?Math.min(h*.18,w*.09):Math.min(h*family,w*(single?.59:.36));
  const size=Math.min(max,100*maxWidth/Math.max(1,m.width));
  return {row,text,size,ascent:(m.actualBoundingBoxAscent||82)*size/100,height:height*size/100,width:m.width*size/100}
 });
 const gap=Math.min(w,h)*.023;
 const total=specs.reduce((n,r)=>n+r.height+gap,-gap);
 const scale=Math.min(1,maxHeight/total);
 const block=Math.max(...specs.map(s=>s.width));
 const left=!small&&!single&&style!=='roots'&&(style==='island'||i%3===0||outline);
 let y=-total/2;
 c.translate(w*(narrow?.48:.5),h*(narrow?.47:.49));
 c.scale(scale,scale);
 for(const [j,s] of specs.entries()){
  const top=y;y+=s.height+gap;
  const age=t-s.row.at;
  if(age< -1e-7)continue;
  const enter=ease(age/Math.min(.135,(card.end-s.row.at)*.36));
  const last=j===rows.length-1;
  const color=!pure&&(style==='roots'?palette[j===0?0:2]:style==='island'&&last?'#27dd3c':
   (style==='lime'||(last&&(hues[style]||card.kind==='accent'||contrast&&i%9===5||card.kind==='hit'&&i%3===2)))?accent:null);
  const x=left?-block/2:-s.width/2;
  c.save();
  c.translate(x,top+s.ascent+(1-enter)*s.size*.086);
  c.font=font(s.size);
  c.globalAlpha=.52+.48*enter;
  if(single&&!small){
   const z=1+.045*(1-enter);
   c.translate(s.width/2,-s.height/2);c.scale(z,z);c.translate(-s.width/2,s.height/2)
  }
  const paint=(text,px,fill,hollow)=>{
   c.fillStyle=fill;c.strokeStyle=fill;
   if(hollow){c.lineWidth=Math.max(1,s.size*.012);c.strokeText(text,px,0)}
   else c.fillText(text,px,0)
  };
  if(color&&!white){
   c.shadowColor=color+'70';c.shadowBlur=Math.min(w,h)*.043
  }
  if(white&&color==='#ffd51c'||white&&color==='#ffca00'){
   c.shadowColor='#141414';c.shadowOffsetX=s.size*.027;c.shadowOffsetY=s.size*.018
  }
  if((outline||small)&&s.row.words){
   let prefix='';
   for(const word of s.row.words){
    const px=c.measureText(prefix).width;
    const value=small?word.value.toLowerCase():clean(word.value);
    if(t+1e-7>=word.at)paint(value,px,ink,outline&&word.at!==s.row.words.findLast(a=>a.at<=t+1e-7)?.at);
    prefix+=value+' '
   }
  }else if(style==='roots'&&j===0&&!pure){
   const split=s.text.indexOf(' ')+1;
   paint(s.text.slice(0,split),0,palette[0],false);
   paint(s.text.slice(split),c.measureText(s.text.slice(0,split)).width,palette[1],false)
  }else paint(s.text,0,color||ink,outline&&j===0&&!single);
  c.restore()
 }
 c.restore()
}
