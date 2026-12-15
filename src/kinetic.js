import {parseCaptions,signals} from './model.js';
const clamp=x=>Math.min(1,Math.max(0,x));
const ease=x=>1-(1-clamp(x))**4;
function write(c,text,x,y,size,width,color,font='Condensed, sans-serif'){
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
 const intro=Math.min(8.6,p.duration*.32,lines[0]?.time??5.5);
 c.save();c.textAlign='center';c.textBaseline='middle';
 const next=lines[i+1]?.time??Infinity;
 const end=line?.end??(line?.time??0)+4;
 const gap=next-end;
 const active=line&&t<end+(!p.reference&&gap<2.6?Math.max(0,gap):0);
 const clock=frame/p.fps;
 if(active&&line.rows){poster(c,line,t,w,h,beat);c.restore();return}
 if(!active&&!p.reference){
 sleeve(c,p,w,h,clock,cover,beat);c.restore();return
 }
 const sig=signals(p.analysis,p.start+(line?.time||0));
 const light=active&&(i===0||sig.energy+sig.bass*.3<.73);
 c.fillStyle=light?'#f7f6f2':'#060607';c.fillRect(0,0,w,h);
 if(!active){
 const opening=t<intro*.48&&intro>1.4;
 if(opening){
 const a=ease(t/(intro*.48));c.translate(w/2,h/2);c.rotate((1-a)*.55);
 c.shadowBlur=15;c.shadowColor=accent;
 for(let k=-2;k<=2;k++){const size=(.035+.105*a*(1-Math.abs(k)*.29)+.015*beat)*s;c.fillStyle=accent;c.beginPath();c.roundRect(k*.043*s*a-.012*s,-size/2,.024*s,size,.012*s);c.fill()}
 }else{
 grid(c,w,h,t,s);c.translate(w/2,h/2);
 const z=1+.045*(1-ease((t-intro*.48)*1.45))+.002*beat;c.scale(z,z);
 const d=s*.655;c.rotate(.005*Math.sin(t*1.2));
 if(cover){const m=Math.min(cover.width,cover.height);c.drawImage(cover,(cover.width-m)/2,(cover.height-m)/2,m,m,-d/2,-d/2,d,d)}
 else{
 const wave=signals(p.analysis,p.start+t);
 c.fillStyle='#131313';c.fillRect(-d/2,-d/2,d,d);
 c.fillStyle=accent;
 wave.bands.forEach((v,k)=>{
 const y=(.025+.2*v)*d;
 c.fillRect((k-12)*d*.035,-y-d*.105,d*.024,y);
 c.fillRect((k-12)*d*.035,d*.105,d*.024,y*.6)
 });
 write(c,(p.title||p.artist).toUpperCase(),0,0,s*.095,d*.91,'#fff');
 }
 write(c,p.artist,0,-s*.397,s*.09,w*.82,p.reference?'#488ed1':accent,'Sleeve, sans-serif');
 write(c,p.title,0,s*.421,s*.092,w*.85,'#fff','Sleeve, sans-serif');
 if(w>h){write(c,p.year||'RAI',-s*.48,0,s*.068,s*.248,'#eee','Sleeve, sans-serif');write(c,p.reference?'03:17':Math.floor(p.duration/60)+':'+String(Math.floor(p.duration%60)).padStart(2,'0'),s*.48,0,s*.068,s*.248,'#eee','Sleeve, sans-serif')}
 }
 }else{
 const vocal=line.words?.length?line.words:line.text.split(/\s+/).map((value,j)=>({value,at:line.time+j*.26}));
 const rows=compose(vocal,w<h);
 const style=light?(sig.bass>.62?'scarlet':'paper'):sig.energy>.78?'rose':p.theme==='surf'?'blue':p.theme==='roots'?'islandText':'red';
 const card=cover&&line.time+(p.offset||0)<4.25;
 const wide=w>h*1.24;
 const panel=card&&wide;
 const layer={rows,style,text:line.text,custom:true,side:sig.bass>.52?1:-1,phase:i,rest:Math.max(0,t-end)};
 if(card){
 sleeve(c,p,w,h,clock,cover,beat,true);
 c.save();
 if(panel)c.translate(w*.025,h*.21);else c.translate(w*.05,h*.605);
 layer.style='paper';layer.clear=true;
 poster(c,layer,t,panel?w*.445:w*.90,panel?h*.66:h*.34,beat);
 c.restore()
 }else{
 poster(c,layer,t,w,h,beat)
 }

 }
 c.restore()
}

function poster(c,line,t,w,h,pulse){
 const {style,rows}=line;
 const paper=['paper','gold','green','scarlet'].includes(style);
 const ink=paper?'#0b0a0b':'#fffdf9';
 const shades=paper?['#b53223','#105c6a','#94344f','#265595']:['#ffc879','#99debe','#f7a3a4','#8ac9ff'];
 const accent=line.custom?shades[line.phase%4]:({islandText:'#a7e5a1',rose:'#ff174f',blue:'#1daaf6',island:'#38d969',lime:'#43ef31',green:'#21d22c',gold:'#ffdf00',red:'#ef1932',scarlet:'#d90923'})[style]||ink;
 if(!line.clear){c.fillStyle=paper?'#f5f1e9':'#101113';c.fillRect(0,0,w,h)}
 if(style==='island'){
 c.strokeStyle='#e9ba1530';c.lineWidth=h*.12;
 for(const v of [0,1]){c.beginPath();c.moveTo(0,h*v);c.lineTo(w,h*(1-v));c.stroke()}
 }
 const single=rows.length===1,serif=single&&line.text.length>=9;
 const face=serif?'Display, Georgia, serif':'Condensed, sans-serif';
 const maxW=Math.min(w*.88,h*(single?1.52:1.14));
 const weights=rows.map((r,i)=>single?1:style==='roots'?(i?.65:1):rows.length===2?(i?1.42:.72):Math.max(.74,Math.min(1.44,9/r.text.length)));
 const total=weights.reduce((a,b)=>a+b,0),unit=h*(single?(serif?.44:.86):.845)/total;
 let y=(h-unit*total)/2;
 const left=(w-maxW)/2;
 rows.forEach(({at,text,tokens},j)=>{
 const cell=unit*weights[j],cy=y+cell/2;y+=cell;
 if(t<at)return;
 const age=t-at,entry=ease(age/.19),last=j===rows.length-1;
 const size=cell*(serif?.93:1.02);
 c.save();c.font=size+'px '+face;
 const natural=c.measureText(text).width;
 const fit=Math.min(maxW/natural,single?(serif?.74:.91):.99);
 const center=single||style==='roots'||rows.length===2;
 c.translate(center?w/2:left+natural*fit/2,cy+(1-entry)*cell*.037);
 if(line.custom){
 const shift=(1-entry)*Math.min(w,h)*.016;
 c.translate((j%2?-1:1)*line.side*shift,shift*.45);
 }
 const zoom=1+.005*(1-entry)+pulse*.0015+(line.rest?.012*ease(line.rest/.52):0);
 c.scale(fit*zoom,zoom*(line.custom?Math.min(1,fit*1.42):1));c.globalAlpha=.3+.7*entry;
 c.fillStyle=last?accent:ink;
 if(!paper&&last&&accent!==ink){c.shadowColor=accent+'99';c.shadowBlur=h*.012}
 if(style==='gold'&&last){c.shadowColor='#111';c.shadowOffsetX=h*.008;c.shadowOffsetY=h*.005}
 if(style==='roots'){
 if(j===0){
 const half=c.measureText('BAM ').width/2;
 c.fillStyle='#36e43d';c.fillText('BAM',-half,0);
 if(age>.23){c.fillStyle='#ffe028';c.fillText('BAM',half,0)}
 }else{c.fillStyle='#fa2445';c.fillText(text,0,0)}
 }else if(tokens){
 c.textAlign='left';
 tokens.forEach((q,k)=>{
 if(q.at>t)return;
 const prefix=tokens.slice(0,k).map(x=>x.value.toUpperCase()+' ').join('');
 const rise=ease((t-q.at)/.145);
 c.globalAlpha=.72+.28*rise;
 c.fillStyle=t<(q.end??q.at+.28)?accent:last&&k===tokens.length-1?accent:ink;
 c.fillText(q.value.toUpperCase(),-natural/2+c.measureText(prefix).width,size*.042*(1-rise))
 })
 }else c.fillText(text,0,0);
 c.restore()
 })
 if(line.rest>0){
 const k=clamp(line.rest/.9);
 const width=w*.19*ease(k);
 c.fillStyle=accent;c.globalAlpha=.84*Math.sin(Math.PI*k);
 c.fillRect((w-width)/2,h*.958,width,Math.max(2,h*.005));c.globalAlpha=1
 }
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
function sleeve(c,p,w,h,t,cover,beat,withText=false){
 const s=Math.min(w,h),wide=w>h*1.24;
 const ink='#191815',paper='#eee9dc',tone=({roots:'#e59542',surf:'#78b4c6',dub:'#e77666'})[p.theme]||paper;
 const a=ease(t/.8),pose=recordPose(t);
 const r=wide?Math.min(s*.315,w*.132):Math.min(s*.245,h*.207);
 const x=wide?w*.72:w*.5,y=wide?h*.5:h*.309;
 const center=x-(cover?.62*r*pose.slide:0);
 c.save();c.fillStyle=paper;c.fillRect(0,0,w,h);
 c.translate(center+(cover?1.46*r*pose.slide:0),y);
 c.imageSmoothingQuality='high';
 function disk(rad,color){c.fillStyle=color;c.beginPath();c.arc(0,0,rad,0,Math.PI*2);c.fill()}
 c.shadowColor='#180f0844';c.shadowBlur=s*.034;c.shadowOffsetY=s*.018;disk(r,ink);c.shadowColor='transparent';
 const shine=c.createConicGradient(.24+Math.sin(t*.6)*.09,0,0);
 ['#131315','#444447','#0e0e10','#242425','#131315','#404042','#0e0e10','#242425','#131315'].forEach((v,i)=>shine.addColorStop(i/8,v));
 disk(r*.995,shine);
 for(let k=0;k<48;k++){
 c.beginPath();c.arc(0,0,r*(.39+k*.012),0,Math.PI*2);c.lineWidth=s*.0012;c.strokeStyle=k%11?'#ffffff14':'#070709ab';c.stroke()
 }
 c.save();c.rotate(pose.angle);disk(r*.365,tone);
 if(cover){c.clip();const m=Math.min(cover.width,cover.height);c.drawImage(cover,(cover.width-m)/2,(cover.height-m)/2,m,m, -r*.365,-r*.365,r*.73,r*.73)}
 else{write(c,'RAI',0,-r*.147,r*.167,r*.47,ink);write(c,'M O T I O N',0,r*.13,r*.056,r*.47,ink)}
 disk(r*.03,paper);c.restore();c.restore();
 if(cover)jacketArt(c,cover,center,y,r*2.04,t);
 if(withText){
 c.save();c.textAlign=wide?'left':'center';
 write(c,[p.artist,p.title].filter(Boolean).join('   /   '),wide?w*.061:w*.5,wide?h*.147:h*.572,s*.039,wide?w*.38:w*.86,ink,'Sleeve, sans-serif');c.restore();return
 }
 c.save();c.textAlign=wide?'left':'center';
 const left=wide?w*.056:w*.5,top=wide?h*.5:h*.76,span=wide?w*.405:w*.825;
 const words=(p.title||'RAI MOTION').toUpperCase().split(/\s+/);
 let cut=0,best=Infinity;
 if(words.join(' ').length>12)for(let i=1;i<words.length;i++){
 const diff=Math.abs(words.slice(0,i).join(' ').length-words.slice(i).join(' ').length);
 if(diff<best){cut=i;best=diff}
 }
 const rows=cut?[words.slice(0,cut).join(' '),words.slice(cut).join(' ')]:[words.join(' ')];
 const size=Math.min(s*.153,h*.105+(wide?s*.05:0),span/(Math.max(...rows.map(l=>l.length))*.495));
 const step=size*1.16;
 const y0=top-(rows.length-1)*step/2;
 c.globalAlpha=.88+.12*a;
 write(c,p.artist||'RAI MOTION',left,y0-step*.65-s*.062,s*.061,span,ink,'Sleeve, sans-serif');
 rows.forEach((v,i)=>write(c,v,left,y0+step*i+(1-ease((t-i*.07)/.6))*s*.033,size,span,ink));
 const b=signals(p.analysis,p.start+t).bands,base=y0+step*(rows.length-1)+step*.65+s*.06;
 b.forEach((v,i)=>{const d=s*(.005+.056*v);c.fillStyle=tone;c.fillRect(left+(wide?0:-span*.23)+i*span*.019,base-d/2,span*.012,d)});
 c.restore()
}

function jacketArt(c,cover,x,y,d,t){
 const m=Math.min(cover.width,cover.height);
 c.save();c.translate(Math.round(x),Math.round(y));
 c.shadowColor='#0005';c.shadowBlur=d*.047;c.shadowOffsetY=d*.022;
 c.imageSmoothingQuality='high';
 c.drawImage(cover,(cover.width-m)/2,(cover.height-m)/2,m,m,-d/2,-d/2,d,d);
 c.restore()
}
