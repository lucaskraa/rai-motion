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
