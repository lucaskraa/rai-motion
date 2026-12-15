const clean=s=>String(s||'').normalize('NFD').replace(/\p{M}/gu,'').toLowerCase().replace(/[^\p{L}\p{N}]+/gu,' ').trim();
export function identity(name,m={}){
 const raw=name.replace(/\.[^.]+$/,'').replace(/_/g,' ')
 .replace(/^(?:y2mate(?:\.com)?|ytmp3|snapinsta|ssyoutube|savefrom)\s*[-–—:]?\s*/i,'')
 .replace(/^\s*\d{1,2}[. -]+(?=\p{L})/u,'')
 .replace(/[[(](?:[^\])]*(?:official|oficial|lyrics|vídeo|video|áudio|audio|kbps|letra|visualizer|1080p|720p|4k|hd))[^\])]*[\])]/gi,'')
 .replace(/\s*[-|]?\s*(?:official (?:music )?video|clipe oficial|\d{2,3}\s*kbps)$/i,'').trim();
 const parts=raw.split(/\s+[-|]\s+|\s*[–—]\s*|\s* -|- (?=\S)/).filter(Boolean);
 const valid=v=>v&&!/^(unknown( artist)?|artista desconhecido|desconhecido|untitled|track \d+)$/i.test(v.trim())?v.trim():'';
 let artist=valid(m.artist)||valid(m.albumartist),title=valid(m.title);
 const source=artist&&title?'Metadados da faixa':'Nome do arquivo · confira';
 if(parts.length>1){
 if(clean(parts[0])===clean(title)||clean(parts.at(-1))===clean(artist)){artist||=parts.pop();title||=parts[0]}
 else{const first=parts.shift();artist||=first;title||=parts.join(' – ')}
 }
 return {artist,title:title||raw,source}
}
export function candidate(list,info,seconds){
 const title=clean(info.title),artist=clean(info.artist);
 const matches=list.filter(v=>{
 const t=clean(v.trackName),a=clean(v.artistName);
 return t&&a&&Math.abs(v.duration-seconds)<3&&
 (artist?((title===t&&artist===a)||(title===a&&artist===t)):(title===t||title===a+' '+t||title===t+' '+a))
 });
 const ids=new Set(matches.map(m=>clean(m.artistName)+'|'+clean(m.trackName)));
 if(ids.size!==1)return null;
 const hit=matches.find(x=>x.syncedLyrics)||matches[0];
 return {title:hit.trackName,artist:hit.artistName,source:'Catálogo LRCLIB · nome e duração'}
}
export async function catalog(info,seconds){
 const q=[info.artist,info.title].filter(Boolean).join(' ');
 if(!q||/^([\da-f]{15,}|\d+|audio\s*\d*)$/i.test(q))return null;
 const r=await fetch('https://lrclib.net/api/search?'+new URLSearchParams({q}),{credentials:'omit',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(8000)});
 if(!r.ok)throw Error('Catálogo indisponível');
 return candidate(await r.json(),info,seconds)
}
export function wav(samples){
 const size=samples.length*2,buf=new ArrayBuffer(44+size),v=new DataView(buf);
 const ascii=(at,s)=>[...s].forEach((letter,i)=>v.setUint8(at+i,letter.charCodeAt(0)));
 ascii(0,'RIFF');ascii(8,'WAVEfmt ');ascii(36,'data');
 for(const [at,n] of [[4,size+36],[16,16],[24,16000],[28,32000],[40,size]])v.setUint32(at,n,true);
 for(const [at,n] of [[20,1],[22,1],[32,2],[34,16]])v.setUint16(at,n,true);
 samples.forEach((s,i)=>v.setInt16(44+2*i,Math.round(Math.max(-1,Math.min(1,s))*32767),true));
 return new Blob([buf],{type:'audio/wav'})
}
export async function recognize(samples,key){
 const data=new FormData();
 if(key.trim())data.append('api_token',key.trim());
 data.append('file',wav(samples),'sample.wav');
 const r=await fetch('https://api.audd.io/',{method:'POST',body:data,credentials:'omit',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(35000)});
 if(r.status===429)throw Error("AudD: limite de consultas. Tente mais tarde.");
 const body=await r.json();
 if(!r.ok||body.status!=='success')throw Error('AudD recusou a consulta. Confira a chave ou a cota. Código: '+(body.error?.error_code||r.status)+'.');
 const hit=body.result;
 if(!hit?.artist||!hit.title)return null;
 return {artist:hit.artist,title:hit.title,year:hit.release_date?.slice(0,4),source:'Identificada pelo som · AudD'}
}
