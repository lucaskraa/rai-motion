import {parseCaptions,signals} from './model.js';
const clamp=x=>Math.min(1,Math.max(0,x));
const ease=x=>1-(1-clamp(x))**4;
function write(c,text,x,y,size,width,color,font='Anton, sans-serif'){
 c.font=size+'px '+font;c.fillStyle=color;c.fillText(text,x,y,width)
}
function grid(c,w,h,t,s){
 c.strokeStyle='#ffffff21';c.lineWidth=1.5;
 for(let x=-s;x<w+s;x+=s*.072){c.beginPath();for(let y=0;y<h+12;y+=12)c.lineTo(x+15*Math.sin(y/s*6+t+x/s),y);c.stroke()}
 for(let y=-s;y<h+s;y+=s*.072){c.beginPath();for(let x=0;x<w+12;x+=12)c.lineTo(x,y+13*Math.sin(x/s*5+t+y/s));c.stroke()}
}
export function kinetic(c,p,frame,cover){
 const w=c.canvas.width,h=c.canvas.height,s=Math.min(w,h),t=frame/p.fps-(p.offset||0),beat=signals(p.analysis,p.start+t).beat*p.intensity;
 const lines=p.lines?.length?p.lines:parseCaptions(p.captionText);
 const i=lines.findLastIndex(l=>l.time<=t),line=lines[i],u=t-(line?.time||0);
 const accent=p.theme==='roots'?'#69fa77':p.theme==='dub'?'#ff4949':'#5adfff';
 const intro=Math.min(5.5,p.duration*.32,lines[0]?.time??5.5);
 c.save();c.textAlign='center';c.textBaseline='middle';
 const active=line&&t<(line.end??line.time+4);
 if(active&&line.rows){poster(c,line,t,w,h,beat);c.restore();return}
 if(!active&&(i>=0||(!lines.length&&t>4))){
 c.fillStyle='#08080a';c.fillRect(0,0,w,h);
 if(!lines.length){
 const wave=signals(p.analysis,t+p.start);
 for(let n=0;n<24;n++){const d=(.015+.23*wave.bands[n])*s;c.fillStyle=accent;c.fillRect(w*.14+n*w*.03,h*.55-d/2,w*.016,d)}
 write(c,p.title,w/2,h*.29,s*.085,w*.8,'#fafafa')
 }else if(t>line.end&&t-line.end<.18){c.globalAlpha=1-(t-line.end)/.18;write(c,'✦',w/2,h/2,s*.12,w,accent)}
 c.restore();return
 }
 const sig=signals(p.analysis,p.start+(line?.time||0));
 const light=active&&(i===0||sig.energy+sig.bass*.3<.73);
 c.fillStyle=light?'#f7f6f2':'#060607';c.fillRect(0,0,w,h);
 if(!active){
 const opening=t<intro*.48&&intro>1.4;
 if(opening){
 const a=ease(t/(intro*.48));c.translate(w/2,h/2);c.rotate((1-a)*1.6);
 c.shadowBlur=32;c.shadowColor=accent;
 for(let k=-2;k<=2;k++){const size=(.035+.105*a*(1-Math.abs(k)*.29)+.015*beat)*s;c.fillStyle=accent;c.beginPath();c.roundRect(k*.043*s*a-.012*s,-size/2,.024*s,size,.012*s);c.fill()}
 }else{
 grid(c,w,h,t,s);c.translate(w/2,h/2);
 const z=1+.35*(1-ease((t-intro*.48)*2))+.012*beat;c.scale(z,z);
 const d=s*.62;c.rotate(.018*Math.sin(t*2));
 if(cover){const m=Math.min(cover.width,cover.height);c.drawImage(cover,(cover.width-m)/2,(cover.height-m)/2,m,m,-d/2,-d/2,d,d)}
 else{
 c.fillStyle='#141416';c.fillRect(-d/2,-d/2,d,d);c.strokeStyle=accent;c.lineWidth=2;
 for(let k=0;k<16;k++){c.beginPath();c.ellipse(0,0,d*.42,d*(.08+.016*k),t*.3+k*.12,0,Math.PI*2);c.stroke()}
 c.fillStyle='#111';c.fillRect(-d/2,-s*.065,d,s*.13);write(c,(p.artist||p.title).toUpperCase(),0,0,s*.09,d*.91,accent);
 }
 write(c,p.artist.toUpperCase(),0,-s*.396,s*.074,w*.82,accent);
 write(c,p.title,0,s*.40,s*.079,w*.85,'#fff');
 if(w>h){write(c,p.year||'RAI',-s*.48,0,s*.038,s*.25,'#eee','monospace');write(c,p.reference?'03:17':Math.floor(p.duration/60)+':'+String(Math.floor(p.duration%60)).padStart(2,'0'),s*.48,0,s*.038,s*.25,'#eee','monospace')}
 }
 }else{
 const words=line.text.toUpperCase().split(/\s+/);
 const current=Math.max(0,Math.min(words.length-1,line.words?.findLastIndex(q=>q.at<=t)??Math.floor(u*3)));
 const block=sig.energy>.7?3:5,first=Math.floor(current/block)*block,group=words.slice(first,first+block);
 const rows=[];let pos=first;
 for(const word of group){const last=rows.at(-1);if(!last||last.text.length+word.length>9||word.length>5)rows.push({text:word,from:pos});else last.text+=' '+word;pos++}
 const maxWidth=Math.min(w*.83,h*1.07),base=Math.min(s*.237,h*.8/rows.length);
 const left=(w-maxWidth)*(.23+.54*sig.bass);
 c.textAlign='left';c.translate(w/2,h/2);c.rotate((i%2?1:-1)*.025*(1-ease(u*5)));c.scale(1+beat*.015,1+beat*.015);c.translate(-w/2,-h/2);
 rows.forEach((r,j)=>{
 if(r.from>current)return;
 const parts=r.text.split(' '),seen=parts.slice(0,current-r.from+1).join(' ');
 const last=r.from+parts.length-1>=current,dt=t-(line.words?.[current]?.at??line.time);
 const k=last?ease(dt*7):1,sz=base*(j%2?.91:1);
 c.font=sz+'px Anton, sans-serif';const ratio=Math.min(1,maxWidth/c.measureText(r.text).width);
 c.save();c.translate(left+(1-k)*s*.055,h/2+(j-(rows.length-1)/2)*base*1.065);c.scale(ratio,1);
 c.globalAlpha=.35+.65*k;
 if(!light&&last){c.shadowColor=accent;c.shadowBlur=s*.027}
 write(c,seen,0,0,sz,maxWidth/ratio,light?'#090909':last?accent:'#fff');c.restore()
 });
 if(t<2.5){c.textAlign='center';write(c,[p.artist,p.title].filter(Boolean).join('   /   '),w/2,h*.948,s*.037,w*.85,light?'#333':'#eee')}
 }
 c.restore()
}

function poster(c,line,t,w,h,pulse){
 const {style,rows}=line;
 const paper=['paper','gold','green','scarlet'].includes(style);
 const ink=paper?'#0b0a0b':'#fffdf9';
 const accent=({rose:'#ff174f',blue:'#1daaf6',island:'#38d969',lime:'#43ef31',green:'#21d22c',gold:'#ffdf00',red:'#ef1932',scarlet:'#d90923'})[style]||ink;
 c.fillStyle=paper?'#fcfbfa':'#060607';c.fillRect(0,0,w,h);
 if(style==='island'){
 c.strokeStyle='#e9ba1530';c.lineWidth=h*.12;
 for(const v of [0,1]){c.beginPath();c.moveTo(0,h*v);c.lineTo(w,h*(1-v));c.stroke()}
 }
 const single=rows.length===1,serif=single&&line.text==='UNDERSTAND';
 const face=serif?'bold Georgia,serif':'Anton, sans-serif';
 const maxW=Math.min(w*.88,h*(single?1.6:1.21));
 const weights=rows.map((r,i)=>single?1:style==='roots'?(i? .65:1):rows.length===2?(i?1.36:.79):i===1?1.14:1);
 const total=weights.reduce((a,b)=>a+b,0),unit=h*(single?.77:.82)/total;
 let y=(h-unit*total)/2;
 const left=(w-maxW)/2;
 rows.forEach(({at,text},j)=>{
 const cell=unit*weights[j],cy=y+cell/2;y+=cell;
 if(t<at)return;
 const age=t-at,entry=ease(age/.115),last=j===rows.length-1;
 const size=cell*(serif?.66:.92);
 c.save();c.font=serif?'bold '+size+'px Georgia,serif':size+'px '+face;
 const natural=c.measureText(text).width;
 const fit=Math.min(maxW/natural,single?1.06:1.23);
 const center=single||style==='roots'||rows.length===2;
 c.translate(center?w/2:left+natural*fit/2,cy+(1-entry)*cell*.09);
 const zoom=1+(single?.105:.045)*(1-entry)+pulse*.012;
 c.scale(fit*zoom,zoom);c.globalAlpha=.48+.52*entry;
 c.fillStyle=last?accent:ink;
 if(!paper&&last&&accent!==ink){c.shadowColor=accent+'99';c.shadowBlur=h*.024}
 if(style==='gold'&&last){c.shadowColor='#111';c.shadowOffsetX=h*.008;c.shadowOffsetY=h*.005}
 if(style==='roots'){
 if(j===0){
 const half=c.measureText('BAM ').width/2;
 c.fillStyle='#36e43d';c.fillText('BAM',-half,0);
 if(age>.23){c.fillStyle='#ffe028';c.fillText('BAM',half,0)}
 }else{c.fillStyle='#fa2445';c.fillText(text,0,0)}
 }else c.fillText(text,0,0);
 c.restore()
 })
}
