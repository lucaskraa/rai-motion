export function phrases(chunks,duration){
 const rows=[];
 const tokens=chunks.flatMap(({timestamp,text},i)=>{
 const start=timestamp?.[0],end=Math.min(duration,timestamp?.[1]??chunks[i+1]?.timestamp?.[0]??duration);
 const words=text?.trim().split(/\s+/)||[];
 if(!Number.isFinite(start)||end<=start||/^[[(♪♫]/.test(text?.trim()))return [];
 let cursor=start;
 const unit=(end-start)/words.reduce((n,w)=>n+w.length+2,0);
 return words.map(word=>{const at=cursor;cursor+=unit*(word.length+2);return {text:word,timestamp:[at,cursor]}});
 });
 for(const {text,timestamp} of tokens){
 const value=text?.trim(),start=timestamp?.[0];
 if(!value||!Number.isFinite(start)||start<0||start>=duration||/^[[(♪♫]|^music$|^música$/i.test(value))continue;
 const end=Math.min(duration,Math.max(start+.08,timestamp[1]??start+.42));
 let row=rows.at(-1);
 if(row&&start<row.words.at(-1).at)continue;
 if(!row||start-row.end>.52||start-row.time>2.8||row.words.length>=6||row.text.length+value.length>32||/[.!?]$/.test(row.text)){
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
 const parts=l.text.trim().split(/\s+/),unit=(end-l.time)/parts.reduce((n,x)=>n+x.length+2,0);
 let cursor=l.time;
 return parts.flatMap(text=>{
 const at=cursor;cursor+=unit*(text.length+2);
 return cursor<=start?[]:[{text,timestamp:[Math.max(0,at-start),cursor-start]}]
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
