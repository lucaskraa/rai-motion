import {parseCaptions} from './model.js';
export const names=['Show','Entardecer','Espuma','Tubo','Praia','Palco','Mar','Coqueiro'];
// Each shot uses only features inside the selected range. No global BPM grid.
export function direct(p){
 const {analysis:a,start,duration:d}=p,rate=a?.rate||30;
 const levels=a?.levels||[],beats=(a?.beats||[]).map(b=>b-start).filter(b=>b>=0&&b<d);
 const feature=(t,len)=>{
 const rows=levels.slice(Math.floor((start+t)*rate),Math.ceil((start+Math.min(t+len,d))*rate));
 let energy=0,low=0,high=0,peak=0;
 for(const row of rows){energy+=row[0];low+=row[1];peak=Math.max(peak,row[0]);for(let j=18;j<27;j++)high+=row[j]/9}
 const n=rows.length||1;
 return {energy:energy/n,low:low/n,high:high/n,peak,density:beats.filter(b=>b>=t&&b<t+len).length/len}
 };
 const offset=p.offset||0;
 const lines=(p.lines?.length?p.lines:parseCaptions(p.captionText)).map(l=>({...l,time:l.time+offset,end:l.end==null?undefined:l.end+offset}));
 const plan=[];let t=0;
 while(t<d){
 const f=feature(t,Math.min(2.6,d-t)),i=plan.length;
 const drive=a?Math.min(1,.36*f.energy+.2*f.low+.19*f.density+.5*f.high):[.35,.56,.84,.4,.7,.24][i%6];
 const target=t+3.75-drive*2.55;
 let end=target,best=-Infinity;
 for(const b of beats){if(b<t+1.03||Math.abs(b-target)>.85)continue;
 const after=feature(b,.18),before=feature(Math.max(0,b-.25),.22);
 const score=after.peak-before.energy+.5*after.low-.83*Math.abs(b-target);
 if(score>best){best=score;end=b}}
 const cue=lines.find(l=>l.time>t+1.15&&Math.abs(l.time-end)<.58);
 if(cue)end=cue.time;
 if(end>d-.95)end=d;
 const pool=drive>.78?[0,3,5,2]:f.low>.44?[6,2,3,0]:drive>.47?[3,6,4,2]:[1,4,7,6];
 const seed=Math.round(f.high*221+f.low*19+f.energy*41)+(p.variant||0);
 let photo=pool[(seed+i)%pool.length];
 if(photo===plan.at(-1)?.photo)photo=pool[(seed+i+1)%pool.length];
 const vocal=lines.find(l=>l.time<end&&(l.end??l.time+3)>t);
 const text=vocal?.text.toLowerCase()||'';
 if(/\b(mar|praia|ondas?|sea|beach|ocean|waves?)\b/.test(text))photo=[2,6,3][seed%3];
 if(/\b(sun|sol|sunset|amanhecer)\b/.test(text))photo=[1,4][seed%2];
 if(/\b(dance|show|dançar|festa|stage)\b/.test(text))photo=[0,5][seed%2];
 const rise=drive-(plan.at(-1)?.drive??drive);
 let mode=vocal?(drive>.53||rise>.13?5:7):rise>.17?3:f.low>.5?2:drive<.38?7:drive>.73?3:0;
 if(!i&&!vocal)mode=drive>.68?2:0;
 if(!vocal&&plan.at(-1)?.mode===mode)mode=mode===7?0:7;
 if(!vocal&&i&&mode===0)mode=drive>.47?2:7;
 if(i&&photo===plan.at(-1).photo)photo=pool.find(n=>n!==photo);
 const pan=(seed%5-2)/2,zoom=.04+.14*drive+.04*Math.abs(rise);
 plan.push({at:t,end,photo,drive,mode,pan,zoom,rise,name:vocal?'Voz':({0:'Abertura',2:'Grave',3:'Impulso',5:'Letra',7:'Foto',8:'Final'})[mode]});
 t=end;
 }
 return plan
}
