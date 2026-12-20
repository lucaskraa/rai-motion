export function phrases(chunks,duration){
 const rows=[];
 const tokens=chunks.flatMap(({timestamp,text,boundary},i)=>{
 const start=timestamp?.[0],end=Math.min(duration,timestamp?.[1]??chunks[i+1]?.timestamp?.[0]??duration);
 const words=text?.trim().split(/\s+/)||[];
 if(!Number.isFinite(start)||end<=start||/^[[(♪♫]/.test(text?.trim()))return [];
 let cursor=start;
 const unit=(end-start)/words.reduce((n,w)=>n+w.length+2,0);
 return words.map((word,j)=>{const at=cursor;cursor+=unit*(word.length+2);return {boundary:boundary&&j===0,text:word,timestamp:[at,cursor]}});
 });
 for(const {text,timestamp,boundary} of tokens){
 const value=text?.trim(),start=timestamp?.[0];
 if(!value||!Number.isFinite(start)||start<0||start>=duration||/^[[(♪♫]|^music$|^música$/i.test(value))continue;
 const end=Math.min(duration,Math.max(start+.08,timestamp[1]??start+.42));
 let row=rows.at(-1);
 if(row&&start<row.words.at(-1).at)continue;
 if(!row||boundary||start-row.end>.52||start-row.time>2.8||row.words.length>=6||row.text.length+value.length>32||/[.!?]$/.test(row.text)){
 row={time:start,text:'',words:[]};rows.push(row)
 }
 row.words.push({at:start,end,value});row.text+=(row.text?' ':'')+value;row.end=end;
 }
 return rows.map((row,i)=>({...row,end:Math.min(duration,rows[i+1]?.time??duration,row.end+.4)}))
}
// Compare the first two seconds with the whole cut. Mid-band activity is
// a useful cue for melodic passages, but is not a vocal detector.
function musicScore(data,rate){
 if(!data.length)return 0;
 let energy=0,opening=0,change=0,beats=0,mid=0,quiet=0;
 const head=Math.min(data.length,Math.ceil(2*rate));
 for(let i=0;i<data.length;i++){
  const v=data[i];
  energy+=v[0];beats+=v[2]||0;
  change+=Math.abs(v[0]-(data[i-1]?.[0]??v[0]));
  if(i<head)opening+=v[0];
  if(v[0]<.045)quiet++;
  for(let band=13;band<22;band++)mid+=(v[band]||0)/9
 }
 return (.68*energy+1.4*change+.45*mid-.8*quiet)/data.length+
  .32*opening/head+.18*Math.min(1,beats*rate/data.length/2)
}
const penalty=(avoid,start,d)=>avoid.reduce((n,x)=>n+4*Math.max(0,1-Math.abs(x-start)/(d*.85)),0);
// Compare changes in six frequency ranges over six seconds. Repeated
// passages must be separated and have internal motion (ignore steady tones).
function recurrence(a,total){
 const n=Math.min(1200,Math.floor(total));
 const marks=new Float32Array(n);
 if(n<25||a.levels[0]?.length<27)return marks;
 const bands=Array.from({length:n},(_,i)=>{
  const out=new Float32Array(6);
  const start=Math.floor(i*a.rate),end=Math.floor((i+1)*a.rate);
  for(let k=start;k<end&&k<a.levels.length;k++)
   for(let b=0;b<24;b++)out[b>>2]+=a.levels[k][3+b]/(4*a.rate);
  return out
 });
 const signatures=bands.map((base,i)=>{
  if(i+6>n)return null;
  const vector=[];
  for(let b=0;b<6;b++){
   let avg=0;
   for(let j=0;j<6;j++)avg+=bands[i+j][b]/6;
   for(let j=0;j<6;j++)vector.push(bands[i+j][b]-avg)
  }
  const length=Math.hypot(...vector);
  return length>.09?vector.map(x=>x/length):null
 });
 for(let i=0;i<n;i++){
  if(!signatures[i])continue;
  for(let j=i+14;j<n;j++){
   if(!signatures[j])continue;
   let dot=0;
   for(let k=0;k<36;k++)dot+=signatures[i][k]*signatures[j][k];
   if(dot>.84){
    marks[i]=Math.max(marks[i],dot);marks[j]=Math.max(marks[j],dot)
   }
  }
 }
 return marks
}
export function excerpt(a,total,d,avoid=[]){
 const echoes=recurrence(a,total);
 let best=-Infinity,start=0;
 for(let sec=0;sec<=total-d;sec++){
  const rows=a.levels.slice(Math.floor(sec*a.rate),Math.ceil((sec+d)*a.rate));
  const window=Math.max(1,Math.round(a.rate*Math.min(6,d*.25)));
  const head=musicScore(rows.slice(0,window),a.rate);
  const tail=musicScore(rows.slice(-window),a.rate);
  const before=sec?musicScore(a.levels.slice(Math.max(0,Math.floor(sec*a.rate)-window),Math.floor(sec*a.rate)),a.rate):head;
  const rise=Math.min(.3,Math.max(0,head-before));
  const repeat=(echoes[sec]||0)+(echoes[sec+1]||0)+(echoes[sec+2]||0);
  const score=musicScore(rows,a.rate)+.17*repeat+.4*head+.18*tail+.52*rise-penalty(avoid,sec,d);
  if(score>best){best=score;start=sec}
 }
 return a.beats?.find(t=>t>=start&&t<=start+.55&&t+d<=total)??start
}
export function timed(rows,start,duration){
 const blocks=[];
 rows.forEach((l,i)=>{
 const marks=Array.from(l.text.matchAll(/<(\d+):(\d+(?:\.\d+)?)>/g));
 const times=marks.map(m=>Number(m[1])*60+Number(m[2]));
 const next=rows[i+1]?.time??Infinity;
 const end=Math.min(l.end??Math.max(l.time+4.5,(times.at(-1)??0)+.45),next);
 if(end<=start||l.time>=start+duration||end<=l.time)return;
 const clean=s=>s.replace(/^[♪♫\s]+|[♪♫\s]+$/g,'').trim();
 const raw=clean(l.text);
 if(!raw||/^\[.*\]$/.test(raw))return;
 const words=[];
 function span(text,from,to){
  const parts=clean(text).split(/\s+/).filter(Boolean);
  if(!parts.length||to<=from)return;
  const unit=(to-from)/parts.reduce((n,x)=>n+x.length+2,0);
  let cursor=from;
  for(const value of parts){
   const at=cursor;cursor+=unit*(value.length+2);
   if(cursor>start+1e-6&&at<start+duration)
    words.push({value,at:Math.max(0,at-start),end:Math.min(duration,cursor-start)})
  }
 }
 // Enhanced LRC marks are absolute, including a possible final empty end tag.
 if(marks.length&&times.every((t,j)=>t>=(times[j-1]??l.time)&&t<=end)){
  span(raw.slice(0,raw.indexOf('<')),l.time,times[0]);
  marks.forEach((m,j)=>span(l.text.slice(m.index+m[0].length,marks[j+1]?.index),times[j],times[j+1]??(l.end!=null?end:Math.min(end,times[j]+.65))))
 }else{
  const text=raw.replace(/<\d+:\d+(?:\.\d+)?>/g,'');
  span(text,l.time,l.end!=null?end:Math.min(end,l.time+Math.max(3,.45+text.length*.085)))
 }
 // Keep a real lyric line together. Only split unusually long lines at a breath.
 while(words.length){
 let take=words.length;
 if(take>11||words.map(q=>q.value).join(' ').length>65){
 const mid=Math.min(9,Math.ceil(take/2));
 const stop=words.slice(0,mid+1).findIndex((w,k)=>k>=mid-3&&/[,;:.!?]$/.test(w.value));
 take=stop>=0?stop+1:mid
 }
 const group=words.splice(0,take);
 blocks.push({time:group[0].at,end:group.at(-1).end,text:group.map(q=>q.value).join(' '),words:group})
 }
 });
 return blocks
}
export function suspicious(chunks,duration){
 const words=chunks.map(q=>q.text).join(' ').toLowerCase().replace(/[^\p{L} ]/gu,'').split(/\s+/);
 if(words.length>duration*6+5||/thank(s| you) for watching|obrigad[oa] por assistir|subtitles by|amara org/.test(words.join(' ')))return true;
 const seen=new Map();
 for(let i=0;i+5<=words.length;i++){
 const key=words.slice(i,i+5).join(' ');
 seen.set(key,(seen.get(key)||0)+1);
 if(seen.get(key)>=5)return true
 }
 return false
}
export function lrc(text){
 return String(text||'').split(/\r?\n/).flatMap(line=>{
 const words=line.replace(/\[.*?\]/g,'').trim();
 return words?Array.from(line.matchAll(/\[(\d+):(\d+(?:\.\d+)?)\]/g),m=>({time:+m[1]*60+Number(m[2]),text:words})):[]
 }).sort((a,b)=>a.time-b.time)
}
const norm=s=>String(s||'').normalize('NFD').replace(/\p{M}/gu,'').toLowerCase().replace(/[^\p{L}\p{N}]+/gu,' ').trim();
const lead=s=>String(s||'').split(/\s*(?:[\/;,•]|\s+&\s+|\bfeat\.?\s+|\bft\.?\s+)\s*/i)[0].trim();
const song=s=>String(s||'').replace(/\s*[(\[]?(?:feat\.?|ft\.?|part\.)\s+.*$/i,'').trim();
export function bestLyrics(list,p,duration){
 const title=norm(song(p.title)),artist=norm(lead(p.artist));
 let best=null,min=Infinity;
 for(const v of list){
 const diff=Math.abs(v.duration-duration);
 if(!v.syncedLyrics||!Number.isFinite(diff)||diff>Math.min(9,Math.max(2,duration*.033)))continue;
 if(!artist||norm(lead(v.artistName))!==artist||norm(song(v.trackName))!==title)continue;
 const score=diff+(norm(v.artistName)===norm(p.artist)?0:.4);
 if(score<min){min=score;best=v}
 }
 return best
}
const searches=new Map();
export async function lookup(p,duration,signal){
 const title=song(p.title),artist=lead(p.artist);
 if(!title||!artist)return [];
 try{
 const params=new URLSearchParams({track_name:title,artist_name:artist,duration:String(Math.round(duration))});
 if(p.album)params.set('album_name',p.album);
 const r=await fetch('https://lrclib.net/api/get?'+params,{signal,credentials:'omit',referrerPolicy:'no-referrer'});
 if(r.ok){const match=bestLyrics([await r.json()],p,duration);if(match){const rows=lrc(match.syncedLyrics);if(rows.length)return rows}}
 }catch(error){if(signal?.aborted)throw error}
 for(const query of [{track_name:title,artist_name:artist},{q:artist+' '+title}]){
 const params=String(new URLSearchParams(query));
 let list=searches.get(params);
 if(!list){
 try{
 const r=await fetch('https://lrclib.net/api/search?'+params,{signal,credentials:'omit',referrerPolicy:'no-referrer'});
 if(!r.ok)continue;
 list=await r.json();
 if(!Array.isArray(list))continue;
 if(searches.size>=12)searches.delete(searches.keys().next().value);
 if(list.length)searches.set(params,list)
 }catch(error){
 if(signal?.aborted)throw error;
 continue
 }
 }
 const match=bestLyrics(list,p,duration);
 if(match){const rows=lrc(match.syncedLyrics);if(rows.length)return rows}
 }
 return []
}
export function subtitleRows(text){
 const stamp=s=>s.split(':').reduce((t,x)=>t*60+Number(x.replace(',','.')),0);
 const srt=text.replace(/\r/g,'').split(/\n\s*\n/).flatMap(block=>{
 const m=block.match(/(\d+:\d+:\d+[,.]\d+)\s*-->\s*(\d+:\d+:\d+[,.]\d+)[^\n]*\n([\s\S]+)/);
 if(!m)return [];
 return [{time:stamp(m[1]),end:stamp(m[2]),text:m[3].replace(/<[^>]*>/g,'').replace(/\s+/g,' ').trim()}]
 });
 return srt.length?srt.sort((a,b)=>a.time-b.time):lrc(text)
}

// Prefer repeated hooks with a vocal entrance, dynamics and a clean phrase ending.
export function highlight(a,total,rows=[],target=60,avoid=[],fixed=false){
 const d=Math.min(total,target);
 if(total<=target+3)return {start:0,duration:total};
 const cues=rows.filter(r=>r.time>=0&&r.time<total&&r.text?.trim());
 if(cues.length<2)return {start:excerpt(a,total,d,avoid),duration:d};
 const counts=new Map(),key=r=>norm(r.text.replace(/<\d+:\d+(?:\.\d+)?>/g,''));
 // A repeated pair in separate sections is stronger evidence than a repeated word.
 const pairs=new Map(),refrain=new Set();
 for(let i=0;i+1<cues.length;i++){
  const first=key(cues[i]),second=key(cues[i+1]);
  if(!first||!second||first===second||cues[i+1].time-cues[i].time>7)continue;
  const pair=first+'|'+second,prev=pairs.get(pair);
  if(prev==null)pairs.set(pair,i);
  else if(cues[i].time-cues[prev].time>=12){refrain.add(prev);refrain.add(i)}
 }
 for(const r of cues)counts.set(key(r),1+(counts.get(key(r))||0));
 let best=-Infinity,winner;
 for(let i=0;i<cues.length;i++){
 const start=cues[i].time;
 if(total-start<(fixed?d:d*.85))continue;
 const beginsSection=j=>j===0||cues[j].time-(cues[j-1].end??cues[j-1].time+3.3)>.5||/[.!?…]$/.test(cues[j-1].text);
 const hook=j=>counts.get(key(cues[j]))>1;
 const cutCost=j=>Math.abs(cues[j].time-start-d)/d+(beginsSection(j)?0:.068)+(hook(j)&&hook(j-1)?.13:0);
 const options=[];
 for(let j=i+1;j<cues.length&&cues[j].time<=start+d*1.15;j++){
 if(cues[j].time>=start+d*.82)options.push(j)
 }
 const boundary=options.sort((a,b)=>cutCost(a)-cutCost(b))[0];
 if(!fixed&&boundary==null&&total-start>d*1.16)continue;
 const lead=fixed?Math.ceil(30*Math.max(2.05,Math.min(2.65,3.35*60/(a.bpm||86))))/30:0;
 const end=fixed?start+Math.max(.01,d-lead):boundary!=null?cues[boundary].time-.015:total;
 const duration=end-start;
 const span=cues.slice(i).filter(r=>r.time<end);
 const hooks=span.filter(r=>counts.get(key(r))>1).length;
 const data=a.levels.slice(Math.max(0,Math.floor((start-lead)*a.rate)),Math.ceil(end*a.rate));
 const previousPenalty=penalty(avoid,start,d);
 const chorus=refrain.has(i)&&!refrain.has(i-1);
 const hookScore=chorus?1.15:refrain.has(i)?.3:0;
 // Reward an early hook even if the chorus itself is too close to the end.
 const early=span.findIndex((r,k)=>r.time-start<=Math.min(14,d*.35)&&refrain.has(i+k)&&!refrain.has(i+k-1));
 const firstHook=early<0?0:.42*(1-(span[early].time-start)/d);
 const tail=span.at(-1);
 const nextTime=cues[i+span.length]?.time??total;
 const tailGap=end-Math.min(nextTime,tail.end??tail.time+4);
 const chopped=nextTime>end+.16&&end-tail.time<.7;
 const cleanEnd=Math.abs(end-nextTime)<.3||Math.abs(end-(tail.end??Infinity))<.4;
 const ending=fixed?(cleanEnd?.2:chopped?-.35:0)-Math.min(.9,Math.max(0,tailGap-1)*.15):0;
 const openingGap=(span[1]?.time??end)-Math.min(span[0].end??start+4,end);
 const silenceCost=Math.min(.8,Math.max(0,openingGap-1)*.16);
 const coverage=span.reduce((sum,r,k)=>sum+Math.max(0,Math.min(span[k+1]?.time??end,r.end??r.time+3.8)-r.time),0)/duration;
 const hookStart=hook(i)&&(i===0||!hook(i-1)||beginsSection(i));
 const complete=beginsSection(i)&&!/^([,;]|e |mas |que |and |but |cause |or |porque )/i.test(cues[i].text);
 const score=(complete?.24:0)+(hookStart?.28:0)+(!fixed&&boundary!=null&&beginsSection(boundary)?.12:0)-previousPenalty+
 musicScore(data,a.rate)+hookScore+firstHook+ending-silenceCost+.65*coverage+
 .4*Math.min(1,span.length*3/duration)+.25*hooks/span.length+
 (counts.get(key(cues[i]))>1?.14:0)+(i===0||cues[i].time-cues[i-1].time>3.4?.09:0)-
 Math.abs(duration-d)/d;
 if(score>best){best=score;winner={start,duration,reason:chorus?'Provável refrão · sequência repetida':hookStart?'Verso repetido':'Entrada de frase e ritmo'}}
 }
 return winner||{start:excerpt(a,total,d,avoid),duration:d}
}

// Conservative correction only when many independent lyric starts agree
// with rises in the mid-frequency bands. Never retime imported subtitles.
export function syncShift(a,rows){
 if(!a?.rate||rows.length<10)return 0;
 const energy=a.levels.map(v=>v.slice(13,22).reduce((s,n)=>s+n,0)/9);
 const size=Math.round(a.rate*.08);
 const starts=rows.filter((v,i)=>!i||v.time-rows[i-1].time>1.25).map(r=>Math.round(r.time*a.rate));
 if(starts.length<10)return 0;
 const scores=[];
 for(let k=-Math.round(a.rate*.55);k<=Math.round(a.rate*.55);k++){
 let sum=0;
 for(const s of starts){
 const j=s+k;
 if(j-size<0||j+size>=energy.length)continue;
 sum+=Math.min(.25,Math.max(0,energy[j+size]-energy[j-size]))
 }
 scores.push({k,v:sum/starts.length})
 }
 const mean=scores.reduce((s,x)=>s+x.v,0)/scores.length;
 const peak=scores.sort((x,y)=>y.v-x.v)[0];
 const zero=scores.find(x=>x.k===0).v;
 return peak.v>.033&&peak.v>mean*1.85&&peak.v>zero*1.45?peak.k/a.rate:0
}

// Reserve the complete export window even if the preferred lyric boundary
// is a few seconds early or late. Never pad a short track with repeated audio.
export function videoCut(a,total,rows=[],seconds=60,avoid=[]){
 const duration=Math.min(total,seconds);
 const best=highlight(a,total,rows,seconds,avoid,true);
 const latest=Math.max(0,total-duration);
 const start=Math.min(latest,total<=seconds+3&&rows.length?
  Math.max(0,rows[0].time-2.5):best.start);
 return {...best,start,duration}
}
