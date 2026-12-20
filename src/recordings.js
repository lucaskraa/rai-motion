// A short sequence of spectral changes, with overlapping windows for sub-beat alignment.
// The browser keeps signatures only after the user confirms a recording.
const key='rai:confirmed-recordings:v1';
const diff=Array.from({length:4096},(_,n)=>n.toString(2).split('1').length-1);
export function signature(a){
 if(!a?.rate||!a.levels?.length||a.levels[0].length<27)return '';
 const count=Math.min(18000,Math.floor(a.levels.length*30/a.rate));
 let code='';
 // Compare adjacent 1/6-second windows, sliding one analysis frame at a time.
 for(let i=0;i+10<=count;i++){
  let bits=0,power=0;
  for(let k=0;k<12;k++){
   let delta=0;
   for(let j=0;j<10;j++){
    const row=a.levels[Math.floor((i+j)*a.rate/30)];
    delta+=(j<5?-1:1)*(row[3+2*k]+row[4+2*k])
   }
   power+=Math.abs(delta);
   if(delta>0)bits|=1<<k
  }
  code+=String.fromCharCode(65+(power<.12?4096:bits))
 }
 return code
}
export function similarity(one,two){
 if(!one||!two)return 0;
 const [a,b]=one.length<=two.length?[one,two]:[two,one];
 const length=Math.min(a.length,540);
 if(length<220)return 0;
 const offset=Math.floor((a.length-length)/2);
 let best=0;
 for(let at=0;at<=b.length-length;at++){
  let hits=0,n=0;
  for(let i=0;i<length;i+=5){
   const x=a.charCodeAt(offset+i)-65,y=b.charCodeAt(at+i)-65;
   if(x>=4096||y>=4096)continue;
   hits+=12-diff[x^y];n++
  }
  if(n>length*.76/5)best=Math.max(best,hits/(12*n))
 }
 return best
}
export function saveRecording(code,info){
 if(!code||code.length<220||!info.artist?.trim()||!info.title?.trim())return;
 const rows=JSON.parse(localStorage.getItem(key)||'[]').filter(r=>r.code!==code);
 rows.push({code,artist:info.artist.trim(),title:info.title.trim(),album:info.album||'',year:info.year});
 localStorage.setItem(key,JSON.stringify(rows.slice(-50)))
}
export function knownRecording(code){
 try{
  const hits=JSON.parse(localStorage.getItem(key)||'[]').map(row=>({...row,score:similarity(code,row.code)}))
   .filter(r=>r.score>=.82).sort((a,b)=>b.score-a.score);
  const hit=hits[0];
  if(!hit||hits.some(r=>r.score>hit.score-.055&&(r.title!==hit.title||r.artist!==hit.artist)))return null;
  const {artist,title,album,year}=hit;
  return {artist,title,album,year,source:'Trecho de uma gravação confirmada neste navegador'}
 }catch{return null}
}

// Pick separated, non-silent samples for the optional remote lookup.
export function samplePositions(a,duration,preferred=0){
 const length=Math.min(duration,12),limit=duration-length;
 if(!a?.rate||limit<1)return [0];
 const choices=[];
 for(let t=0;t<=limit;t++){
  const span=a.levels.slice(Math.floor(t*a.rate),Math.floor((t+length)*a.rate));
  let score=0;
  for(const row of span){
   const mid=((row[13]||0)+(row[16]||0)+(row[19]||0))/3;
   score+=row[0]<.05?-1:.45*row[0]+.55*mid+.1*(row[2]||0)
  }
  choices.push({t,score:score/(span.length||1)+.13*Math.exp(-Math.abs(t-preferred)/8)})
 }
 choices.sort((a,b)=>b.score-a.score);
 const first=choices[0],other=choices.find(r=>Math.abs(r.t-first.t)>=length&&r.score>.03);
 return other?[first.t,other.t]:[first.t]
}
