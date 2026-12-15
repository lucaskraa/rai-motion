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
 if(end>d-.95)end=d;
 const pool=drive>.78?[0,3,5,2]:f.low>.44?[6,2,3,0]:drive>.47?[3,6,4,2]:[1,4,7,6];
 const seed=Math.round(f.high*221+f.low*19+f.energy*41)+(p.variant||0);
 let photo=pool[(seed+i)%pool.length];
 if(photo===plan.at(-1)?.photo)photo=pool[(seed+i+1)%pool.length];
 let mode=i===0?0:end===d?8:i===1?2:i===2?3:drive>.75?[5,3,7][i%3]:[7,5,2,3][i%4];
 if(mode===plan.at(-1)?.mode) mode=mode===7?5:7;
 plan.push({at:t,end,photo,drive,mode,name:({0:'Abertura',2:'Player',3:'Zoom',5:'Letra',7:'Foto',8:'Final'})[mode]});
 t=end;
 }
 return plan
}
