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
// Pick a strong phrase-sized excerpt instead of always starting at the intro.
export function excerpt(a,total,d){
 let best=-1,start=0;
 for(let sec=0;sec<=total-d;sec+=1){
 const rows=a.levels.slice(Math.floor(sec*a.rate),Math.ceil((sec+d)*a.rate));
 let energy=0,diff=0,density=0;
 rows.forEach((r,i)=>{energy+=r[0];diff+=Math.abs(r[0]-(rows[i-1]?.[0]??r[0]));density+=r[2]});
 const score=(energy+diff*.65)/rows.length+.12*Math.min(2,density/d);
 if(score>best){best=score;start=sec}
 }
 return a.beats.find(t=>t>=start&&t<=start+.65&&t+d<=total)??start
}
export function timed(rows,start,duration){
 return phrases(rows.flatMap((l,i)=>{
 const end=Math.min(l.end??l.time+4.5,rows[i+1]?.time??Infinity);
 if(end<=start||l.time>=start+duration)return [];
 const text=l.text.replace(/<\d+:\d+(?:\.\d+)?>/g,'').replace(/^[♪♫\s]+|[♪♫\s]+$/g,'').trim();
 if(!text||/^\[.*\]$/.test(text))return [];
 const parts=text.split(/\s+/),unit=(end-l.time)/parts.reduce((n,x)=>n+x.length+2,0);
 let cursor=l.time;
 return parts.flatMap((text,k)=>{
 const at=cursor;cursor+=unit*(text.length+2);
 return cursor<=start?[]:[{text,boundary:k===0||parts.length===7&&k===4,timestamp:[Math.max(0,at-start),cursor-start]}]
 })
 }),duration)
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
 for(const query of [{track_name:title,artist_name:artist},{q:artist+' '+title}]){
 const params=String(new URLSearchParams(query));
 let list=searches.get(params);
 if(!list){
 const r=await fetch('https://lrclib.net/api/search?'+params,{signal,credentials:'omit',referrerPolicy:'no-referrer'});
 if(!r.ok)continue;
 list=await r.json();
 if(searches.size>=12)searches.delete(searches.keys().next().value);
 searches.set(params,list)
 }
 const match=bestLyrics(list,p,duration);
 if(match)return lrc(match.syncedLyrics)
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
export function highlight(a,total,rows=[],target=60){
 const d=Math.min(total,target);
 if(total<=target+3)return {start:0,duration:total};
 const cues=rows.filter(r=>r.time>=0&&r.time<total&&r.text?.trim());
 if(cues.length<2)return {start:excerpt(a,total,d),duration:d};
 const counts=new Map(),key=r=>norm(r.text);
 for(const r of cues)counts.set(key(r),1+(counts.get(key(r))||0));
 let best=-Infinity,winner;
 for(let i=0;i<cues.length;i++){
 const start=Math.max(0,cues[i].time-.18);
 if(total-start<d*.85)continue;
 const boundary=cues.filter(r=>r.time-start>=d*.9&&r.time-start<=d+3)
 .sort((a,b)=>Math.abs(a.time-start-d)-Math.abs(b.time-start-d))[0];
 const end=Math.min(total,boundary?boundary.time-.035:start+d);
 const duration=end-start;
 const span=cues.slice(i).filter(r=>r.time<end);
 const hooks=span.filter(r=>counts.get(key(r))>1).length;
 const data=a.levels.slice(Math.floor(start*a.rate),Math.ceil(end*a.rate));
 let energy=0,change=0,beats=0;
 data.forEach((v,j)=>{energy+=v[0];change+=Math.abs(v[0]-(data[j-1]?.[0]||0));beats+=v[2]});
 const score=(energy+change*1.7)/(data.length||1)+.18*Math.min(1,beats/duration)+
 .4*Math.min(1,span.length*3/duration)+.25*hooks/span.length+
 (counts.get(key(cues[i]))>1?.14:0)+(i===0||cues[i].time-cues[i-1].time>3.4?.09:0)-
 Math.abs(duration-d)/d;
 if(score>best){best=score;winner={start,duration}}
 }
 return winner||{start:excerpt(a,total,d),duration:d}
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
