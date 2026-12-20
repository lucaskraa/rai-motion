import {look,letterPose,styleLayer} from './looks.js';
import {parseCaptions,signals} from './model.js';
import {clipClock} from './clock.js';
const clamp=v=>Math.min(1,Math.max(0,v));
const smooth=v=>{const k=clamp(v);return k*k*(3-2*k)};
const normalized=s=>s.toLowerCase().replace(/[^\p{L}\p{N}]+/gu,' ').trim();
export function phraseState(p,frame){
 const clock=clipClock(p,frame),t=clock.lyricTime;
 const list=p.lines?.length?p.lines:parseCaptions(p.captionText);
 const i=list.findLastIndex(l=>l.time<=t),l=list[i];
 if(!l)return {stage:'intro',t};
 const next=list[i+1]?.time??Infinity;
 const end=Math.min(next,l.end??l.time+4);
 const prev=list[i-1];
 const gap=prev?Math.max(0,l.time-(prev.end??prev.time+4)):0;
 const repeat=!!prev&&normalized(l.text)===normalized(prev.text);
 const at=clock.cueAudioTime(l.time);
 const a=p.analysis,sig=signals(a,at);
 // Search just before the vocal entrance. The audio decides the motion, not the cue time.
 const attack=(a?.beats||[]).findLast(b=>b<=at+.09&&b>=at-Math.min(.72,.2+gap));
 const impact=attack!=null&&(gap>.24||sig.bass>.51||sig.energy>.69);
 const effect=repeat?'echo':impact?'impact':gap>.46?'unfold':sig.energy>.59?'glide':'rise';
 const stage=t>=end?'break':'lyric';
 return {stage,t,i,start:l.time,end,next,effect,impact,repeat,sig,
 words:l.text.trim().split(/\s+/).map((value,j)=>({value,at:l.words?.[j]?.value===value?l.words[j].at:undefined}))}
}
export function current(p,frame){
 const state=phraseState(p,frame);
 return state.stage==='lyric'?state:null
}
export function atmosphere(c,p,state,w,h,light,opacity=1){
 const {end,stage}=state;
 const t=state.t+(p.offset||0);
 const s=signals(p.analysis,clipClock(p,t*p.fps).audioTime);
 const intensity=p.intensity??.8;
 const pause=stage==='break'?smooth((state.t-end)/.42)*(1-smooth(1-(state.next-state.t)/.35)):0;
 const pulse=s.beat*intensity;
 const colors=p.theme==='surf'?['#256581','#335455']:p.theme==='dub'?['#72435a','#553d79']:['#386459','#9c562c'];
 c.save();c.globalAlpha=opacity;
 c.fillStyle=light?'#f2eee4':'#101012';c.fillRect(0,0,w,h);
 const x=w*(.47+.32*Math.cos(t*.61)),y=h*(.48+.34*Math.sin(t*.83));
 const radius=Math.max(w,h)*(.66+.05*pulse+.1*s.bass);
 const glow=c.createRadialGradient(x,y,0,x,y,radius);
 glow.addColorStop(0,colors[0]);glow.addColorStop(1,'transparent');
 c.globalAlpha=opacity*((light?.085:.58)+pause*.31+pulse*(.055+.18*pause));
 c.fillStyle=glow;c.fillRect(0,0,w,h);
 // Two banks of contours share a continuous phase across vocal cues.
 const size=Math.min(w,h),phase=t*.76+(p.variant||0)*1.73;
 c.globalCompositeOperation='screen';
 for(const side of [-1,1]){
 c.strokeStyle=side===1?colors[1]:colors[0];
 for(let j=0;j<26;j++){
 const u=j/25,band=s.bands[Math.floor(u*19)];
 c.globalAlpha=opacity*(.18+.38*u+.15*pulse);
 c.lineWidth=size*(.0016+.002*u);
 c.beginPath();
 for(let k=0;k<=64;k++){
 const v=k/64;
 const wave=Math.sin(v*5+phase*side+u*2.2)*(.092+.028*s.bass*intensity)+.041*Math.sin(v*9-phase*.65+u);
 const depth=.015+u*.224+wave+.035*intensity*band+.022*pulse;
 c.lineTo(w*v,h*(side===1?depth:1-depth))
 }
 c.stroke()
 }
 }
 c.restore()
}
export function drawCaption(c,p,cap,x,y,w,h,light=false){
 const style=look(p);
 if(c.canvas){
 const time=(cap?.t||0)+(p.offset||0);
 const sig=signals(p.analysis,time+(p.start||0));
 const unit=p.layout==='record'||p.layout==='type';
 const W=unit?(c.canvas.width>c.canvas.height?1920:1080):c.canvas.width;
 styleLayer(c,p,time,W,W*c.canvas.height/c.canvas.width,sig.beat);
 if(p.look===11)y=style.y*W*c.canvas.height/c.canvas.width
 }
 if(!cap||cap.stage==='intro')return;
 const {words,t,i,start,end,sig,effect}=cap;
 const age=t-start,rest=Math.max(0,t-end);
 const handoff=smooth(1-(end-t)/Math.min(.18,Math.max(.04,(end-start)*.28)));
 const exit=cap.next===end?handoff:smooth(rest/.38);
 if(exit>=1)return;
 const drive=clamp((.55+sig.energy*.55)*(p.intensity??.8));
 const attack=effect==='impact';
 const enter=1-(1-clamp(age/(attack?.22:.36)))**3;
 const now=signals(p.analysis,clipClock(p,t*p.fps).audioTime);
 const tone=light?['#a43823','#095c65','#863956','#254a80']:['#ffcd80','#9fe9c8','#ff9e99','#91ccff'];
 const accent=tone[(i+Math.round(p.analysis?.bpm||0))%4];
 const ink=cap.repeat&&p.look!==11?accent:style.ink;
 const total=words.map(v=>v.value.toUpperCase());
 const count=Math.min(4,words.length,Math.max(1,Math.ceil(total.join(' ').length/(w/h>1.8?21:13))));
 const phase=(t+(p.offset||0))*.95;
 c.save();c.translate(x+w*.018*Math.sin(phase)*drive,y+h*.033*Math.cos(phase)*drive);
 const z=1+drive*((attack?.105:effect==='echo'?-.09:-.023)*(1-enter)+.009*now.beat+.023*exit+.035*(1-Math.exp(-age)));
 c.scale(z,z);c.textBaseline='middle';c.textAlign='center';
 const font=style.font;
 if('letterSpacing' in c)c.letterSpacing=style.space+'px';
 c.font='100px '+font;
 const length=a=>c.measureText(a.join(' ')).width;
 const rows=[];let from=0;
 for(let j=0;j<count;j++){
 const left=count-j,ideal=length(total.slice(from))/left;
 let to=total.length;
 if(left>1){
 to=from+1;
 while(to<total.length-left+1&&Math.abs(length(total.slice(from,to+1))-ideal)<Math.abs(length(total.slice(from,to))-ideal))to++;
 }
 rows.push({text:total.slice(from,to).join(' '),width:length(total.slice(from,to))});from=to
 }
 const size=Math.min(h/(count*1.34),w*89/Math.max(1,...rows.map(r=>r.width)),w*.23*style.size)*(style.move==='soft'?.68:style.move==='focus'?.8:Math.min(1,style.size));
 c.font=size+'px '+font;
 if(!light&&style.shadow){c.shadowColor='#08060880';c.shadowBlur=size*.052;c.shadowOffsetY=size*.022}
 const alpha=(1-exit)*(style.move==='soft'?(.32+.68*enter):(.82+.18*enter));
 rows.forEach(({text},j)=>{
 c.save();
 const pose=letterPose(style,t,age,j,drive);
 const align=style.move==='column'?(j%2?'right':'left'):style.align;
 const factor=count>1&&j!==((i+(p.variant||0))%count)?.79:1;
 c.font=(style.move==='surf'?'italic ':'')+size*factor+'px '+font;
 c.textAlign=align;
 const anchor=align==='left'?-w*.44:align==='right'?w*.44:0;
 c.translate(anchor+size*pose.dx,(j-(count-1)/2)*size*1.24+size*pose.dy);
 if(pose.angle)c.rotate?.(pose.angle);
 c.scale(pose.zoom,pose.zoom);
 const dir=j%2?-1:1;
 const settle=clamp((age-j*.035)/(attack?.28:.36));
 const bounce=attack?Math.sin(2*Math.PI*settle)*(1-settle)*.09:0;
 const delta=drive*(1-settle)**3*size;
 const dx=attack?dir*delta*.18:effect==='glide'?dir*delta*.34:effect==='echo'?-delta*.21:0;
 const dy=(effect==='rise'?.32:effect==='unfold'?dir*.42:0)*delta;
 const baseline=dy-size*.35*exit+size*bounce*drive;
 if((attack||effect==='echo')&&age<.42){
 const k=smooth(age/.42);c.lineWidth=Math.max(1,size*.009);c.strokeStyle=accent;
 c.globalAlpha=drive*(1-k)*.35*alpha;
 c.strokeText(text,dx+dir*k*size*.23,baseline-k*size*.14)
 }
 if(style.move==='echo'||style.move==='tape'||style.move==='press'||style.move==='surf'){
 for(let k=3;k>0;k--){
 c.globalAlpha=alpha*(.45/k);c.fillStyle=style.move==='tape'?'#fc3984':accent;
 const trail=style.move==='echo'?.05+.06*Math.sin(age*4):.022;
 c.fillText(text,dx+size*k*trail,baseline+size*k*.023,w*.86)
 }
 }
 if(style.outline){c.lineWidth=size*style.outline;c.strokeStyle='#0a1018';c.strokeText(text,dx,baseline,w*.86)}
 c.globalAlpha=alpha;c.fillStyle=ink;c.fillText(text,dx,baseline,w*.86);
 c.restore()
 });
 c.restore()
}
// Off-axis light passing through a record groove. No position or lyric tracking.
export function interlude(c,p,state,w,h,light){
 if(state.stage!=='break')return;
 const time=state.t+(p.offset||0),age=state.t-state.end;
 const sig=signals(p.analysis,clipClock(p,time*p.fps).audioTime);
 const strength=clamp(p.intensity??.8);
 const k=smooth(age/.35)*(1-smooth(1-(state.next-state.t)/.23))*strength;
 if(k<=0)return;
 const s=Math.min(w,h);
 const hue=light?['#114355','#a84125','#69446e']:['#f4ab76','#7fc6ba','#bb91dd'];
 const ink=hue[state.i%3];
 c.save();c.globalCompositeOperation=light?'multiply':'screen';
 c.translate(w*(.51+.13*Math.sin(time*.83)),h*(.55+.09*Math.cos(time)));
 c.rotate(-.34+.15*Math.sin(time*.76));
 const speed=1+sig.beat*.061;
 c.scale(speed,speed);
 c.strokeStyle=ink;
 for(let j=0;j<23;j++){
 const u=j/22;
 c.globalAlpha=k*(.13+.27*sig.beat)*Math.sin(u*Math.PI);
 c.lineWidth=s*(.0013+.0015*sig.energy);
 c.beginPath();
 for(let n=-48;n<=48;n++){
 const v=n/48,x=w*v;
 const y=s*((u-.5)*.64*Math.cos(v*4+age*.94)+(.11+.05*sig.bass)*Math.sin(v*5+u*2.8+time*1.6));
 c.lineTo(x,y)
 }
 c.stroke()
 }
 c.restore()
}
