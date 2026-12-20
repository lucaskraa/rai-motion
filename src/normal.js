import {signals} from './model.js';

const ease=x=>1-(1-Math.min(1,Math.max(0,x)))**3;
const backdrops=new WeakMap();

// Blur once at low resolution, then move the crop continuously across cues.
function backdrop(image){
 if(backdrops.has(image))return backdrops.get(image);
 const tile=document.createElement('canvas');
 tile.width=tile.height=384;
 const ctx=tile.getContext('2d'),k=480/Math.min(image.width,image.height);
 ctx.filter='blur(15px) saturate(1.3)';
 ctx.drawImage(image,192-image.width*k/2,192-image.height*k/2,image.width*k,image.height*k);
 backdrops.set(image,tile);
 return tile
}

function background(c,p,t,w,h,image){
 const {beat,bass}=signals(p.analysis,(p.start||0)+t);
 const side=Math.max(w,h),phase=t*.19;
 c.fillStyle='#101525';
 c.fillRect(0,0,w,h);
 if(image){
  const size=side*(1.16+.04*Math.sin(phase)+.008*beat);
  c.globalAlpha=.42;
  c.drawImage(backdrop(image),(w-size)/2+.05*side*Math.sin(phase),(h-size)/2+.05*side*Math.cos(phase),size,size);
  c.globalAlpha=1
 }
 for(const [x,y,color] of [[.18,.12,'#739dff'],[.84,.88,'#ffad87']]){
  const glow=c.createRadialGradient(w*(x+.16*Math.sin(phase+y*4)),h*(y+.13*Math.cos(phase)),0,w*x,h*y,side*.62);
  glow.addColorStop(0,color);
  glow.addColorStop(1,color+'00');
  c.globalAlpha=(image?.12:.31)+.055*bass+.025*beat;
  c.fillStyle=glow;
  c.fillRect(0,0,w,h)
 }
 c.globalAlpha=1;
 const shade=c.createLinearGradient(0,0,0,h);
 shade.addColorStop(0,'#04071326');
 shade.addColorStop(.48,'#0407138c');
 shade.addColorStop(1,'#04071366');
 c.fillStyle=shade;
 c.fillRect(0,0,w,h)
}

// Balance rows before animating so the words never reflow during playback.
function layout(c,words,w,h,font){
 c.font='100px '+font;
 const space=c.measureText(' ').width;
 const tokens=words.map(word=>({...word,width:c.measureText(word.value).width}));
 const width=row=>row.reduce((sum,a)=>sum+space+a.width,-space);
 const count=Math.min(tokens.length,4,Math.ceil(width(tokens)/(w>h?1250:770))||1);
 const rows=[];
 for(let left=count;left>0;left--){
  const ideal=width(tokens)/left;
  let n=1;
  while(n<=tokens.length-left&&Math.abs(width(tokens.slice(0,n+1))-ideal)<=Math.abs(width(tokens.slice(0,n))-ideal))n++;
  rows.push(tokens.splice(0,left===1?tokens.length:n))
 }
 const size=Math.min(Math.min(w,h)*.116,h*.52/(rows.length*1.24),w*82/Math.max(1,...rows.map(width)));
 return {rows,size,width,space}
}

export function normal(c,p,state,time,image){
 const {width:w,height:h}=c.canvas;
 c.save();
 background(c,p,time,w,h,image);
 if(state.stage!=='lyric'||!state.words.length){c.restore();return}
 const {words,start,end,t}=state;
 const mode=p.captionEffect||'flow';
 const font=mode==='soft'?'"Display",Georgia,serif':mode==='lift'?'"Condensed",sans-serif':'"Sleeve",sans-serif';
 const {rows,size,width,space}=layout(c,words,w,h,font);
 const enter=ease((t-start)/Math.min(.24,(end-start)*.38));
 const exit=state.next===end?1:Math.min(1,(end-t)/Math.min(.14,(end-start)*.2));
 c.translate(w*.5,h*.48);
 c.font=size+'px '+font;
 c.textBaseline='middle';
 c.shadowColor='#0009';
 c.shadowBlur=size*.1;
 c.shadowOffsetY=size*.035;
 if(mode==='soft'){
  const scale=.982+.018*enter;
  c.scale(scale,scale)
 }
 for(const [i,row] of rows.entries()){
  const y=(i-(rows.length-1)/2)*size*1.24;
  c.fillStyle='#fffaf2';
  if(mode==='flow'){
   let x=-width(row)*size/200;
   for(const word of row){
    const rise=ease((t-(word.at??start))/.12);
    c.globalAlpha=exit*(.52+.48*rise);
    c.fillText(word.value,x,y+size*.055*(1-rise));
    x+=(word.width+space)*size/100
   }
  }else{
   c.textAlign='center';
   const lift=mode==='lift';
   const progress=lift?ease((t-start-i*Math.min(.035,(end-start)*.04))/Math.min(.21,(end-start)*.32)):enter;
   c.globalAlpha=exit*(.65+.35*progress);
   c.fillText(row.map(a=>a.value).join(' '),0,y+(lift?size*.24*(1-progress):0))
  }
 }
 c.restore()
}
