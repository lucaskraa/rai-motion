const clean=s=>String(s||'').normalize('NFD').replace(/\p{M}/gu,'').toLowerCase().replace(/[^\p{L}\p{N}]+/gu,' ').trim();
const primary=s=>clean(String(s||'').split(/\s*(?:[\/;,•]|\s+&\s+|\bfeat\.?\s+|\bft\.?\s+)/i)[0]);
function tidy(s){
 return String(s||'').replace(/\s*[(\[]\s*(?:(?:official|oficial)\s+)?(?:lyrics?\s*vide[oó]|vídeo\s*com\s*letra|vídeo\s*oficial|visuali[sz]er)(?:\s*[-|,]?\s*(?:hd|4k|\d+p))?\s*[)\]]/gi,'')
  .replace(/\s+(?:official\s+)?lyrics?\s+video\s*$/i,'')
  .replace(/\s*\[(?:[A-Za-z0-9_-]{11}|\d{3,4}p)\]\s*$/g,'')
  .replace(/^(?:y2mate(?:\.com)?|yt1s(?:\.com)?|ytmp3|snapinsta|savefrom)\s*[-–—:]?\s*/i,'')
  .replace(/\s*[-–—|:]?\s*(?:official (?:music )?(?:audio|video)|clipe oficial|video oficial|letra e tradu[cç][aã]o|legendado|lyrics?|visuali[sz]er|\d{2,3}\s*kbps|\d{3,4}p)\s*$/i,'')
  .replace(/\s*\((?:official (?:music )?(?:video|audio)|lyrics?|clipe oficial|\d+\s*kbps)\)/gi,'')
  .replace(/\s+/g,' ').trim()
}
export function identity(name,m={}){
 const raw=String(name||'').replace(/\.(?:mp3|m4a|wav|flac|ogg|opus|aac|mp4|webm|wma)+$/gi,'').replace(/\s*\[[^\]]*(?:ezmp3|\.cc|\.com|\.net|\.io)[^\]]*\]/gi,'').replace(/\s*\([^)]*(?:ezmp3|\.cc|\.com|\.net|\.io)[^)]*\)/gi,'').replace(/\.(?:mp3|m4a|wav|flac|ogg|opus|aac|mp4)$/gi,'').replace(/_/g,' ').replace(/\s*\((?:\d+)\)\s*$/,'').replace(/\s+(?:official music video|official video|clipe oficial|letra oficial|lyrics video|official audio|áudio oficial)\s*$/i,'')
 .replace(/^(?:y2mate(?:\.com)?|ytmp3|snapinsta|ssyoutube|savefrom)\s*[-–—:]?\s*/i,'')
 .replace(/^\s*\d{1,2}[. -]+(?=\p{L})/u,'')
 .replace(/[[(](?:[^\])]*(?:official|oficial|lyrics|vídeo|video|áudio|audio|kbps|letra|visualizer|1080p|720p|4k|hd))[^\])]*[\])]/gi,'')
 .replace(/\s*[-|]?\s*(?:official (?:music )?video|clipe oficial|\d{2,3}\s*kbps)$/i,'').trim();
 const cleaned=tidy(tidy(raw.replace(/^(?:spotidown(?:loader)?|spotifydown|yt5s|onlymp3|youtubetomp3)(?:\.\w+)?\s*[-–—:]?\s*/i,'')
 .replace(/\s*[(\[]\s*(?:letra e tradu[cç][aã]o|legendado|tradu[cç][aã]o|explicit|clean lyrics|\d{2,3}\s*k)(?:\s*\)|\])/gi,'')));
 const separator=/\s+[-–—|:]\s+|[–—|]/;
 const parts=cleaned.split(separator.test(cleaned)?separator:/\s*-\s*/).map(x=>x.trim()).filter(Boolean);
 const valid=v=>v&&!/^(unknown( artist| title| album)?|artista desconhecido|título desconhecido|desconhecido|untitled|track \d+)$/i.test(v.trim())?v.trim():'';
 const sanitize=v=>String(v||'').replace(/\s*\[[^\]]*(?:ezmp3|\.cc|\.com|\.net)[^\]]*\]/gi,'').replace(/\.(?:mp3|m4a|wav|flac|ogg|mp4)$/gi,'').trim();
 let artist=valid(sanitize(m.artist))||valid(sanitize(m.albumartist)),title=valid(tidy(sanitize(m.title)));
 // A downloaded video may repeat the whole display name in the title tag.
 if(title&&separator.test(title)){
  const [who,...track]=title.split(separator);
  const same=clean(artist)===clean(who)||primary(artist)===primary(who);
  const channel=/(?:vevo|official|oficial| - topic|youtube)$/i.test(artist);
  const matchesName=parts.length>1&&clean(parts[0])===clean(who);
  if(who&&track.join(' ').trim()&&(!artist||same||channel||matchesName)){
   return {artist:who.trim(),title:tidy(track.join(' – ')),source:'Título combinado do arquivo'}
  }
 }
 if(parts.length>1&&title&&clean(title)===clean(cleaned))title='';
 if(parts.length>1&&/(?:vevo|official|oficial| - topic|youtube)$/i.test(artist))artist='';
 const source=artist&&title?'Metadados da faixa':'Nome do arquivo · confira';
 if(parts.length>1){
 if(clean(parts[0])===clean(title)||clean(parts.at(-1))===clean(artist)){artist||=parts.pop();title||=parts[0]}
 else{const first=parts.shift();artist||=first;title||=parts.join(' – ')}
 }
 return {artist,title:title||cleaned,source}
}
export function candidate(list,info,seconds){
 const title=clean(info.title),artist=clean(info.artist);
 const matches=list.filter(v=>{
 const t=clean(v.trackName),a=clean(v.artistName);
 return t&&a&&Math.abs(v.duration-seconds)<3&&
 (artist?((title===t&&(artist===a||primary(info.artist)===primary(v.artistName)))||(title===a&&artist===t)):(title===t||title===a+' '+t||title===t+' '+a))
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
 data.append('return','apple_music,spotify,deezer');data.append('file',wav(samples),'sample.wav');
 const r=await fetch('https://api.audd.io/',{method:'POST',body:data,credentials:'omit',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(35000)});
 if(r.status===429)throw Error("AudD: limite de consultas. Tente mais tarde.");
 const body=await r.json();
 if(!r.ok||body.status!=='success')throw Error('AudD recusou a consulta. Confira a chave ou a cota. Código: '+(body.error?.error_code||r.status)+'.');
 const hit=body.result;
 if(!hit?.artist||!hit.title)return null;
 return {images:coverLinks(hit),album:hit.album,artist:hit.artist,title:hit.title,year:hit.release_date?.slice(0,4),source:'Identificada pelo som · AudD'}
}

export function coverLinks(hit){
 return [hit.spotify?.album?.images?.[0]?.url,hit.apple_music?.artwork?.url?.replace('{w}','1200').replace('{h}','1200'),hit.deezer?.album?.cover_xl,hit.deezer?.album?.cover_big,hit.deezer?.album?.cover_medium].filter(Boolean)
}

export function matchStore(items,info,duration){
 const name=s=>clean((s||'').replace(/[\[(](?:feat\.?|ft\.?|part\.)\s+[^)\]]+[)\]]/ig,'').replace(/\s*[(\[]?\b(?:feat\.?|ft\.?|part\.)\s+.*$/i,'').replace(/\s*[(\[](?:(?:feat|ft)\.? |(?:\d+ )?remaster).*?[)\]]/ig,''));
 const artist=name(info.artist),title=name(info.title),combined=[artist,title].filter(Boolean).join(' ');
 const edition=s=>clean(s).match(/\b(ao vivo|live|acustico|acoustic|remix|karaoke|instrumental|cover|sped up|slowed)\b/g)?.join(' ')||'';
 const results=items.filter(v=>{
 if(edition(v.trackName)!==edition(info.title))return false;
 const a=name(v.artistName),t=name(v.trackName);
 if(!a||!t)return false;
 if(artist)return ((a===artist||primary(v.artistName)===primary(info.artist)||a.startsWith(artist+' '))&&t===title)||(a===title&&t===artist)||(Math.abs(v.trackTimeMillis/1000-duration)<3&&(combined===a+' '+t||combined===t+' '+a));
 return (a+' '+t===title||t+' '+a===title)||(t===title&&Math.abs(v.trackTimeMillis/1000-duration)<3)
 });
 if(!results.length)return null;
 if(!artist&&new Set(results.map(v=>name(v.artistName)+'|'+name(v.trackName))).size!==1)return null;
 const distance=v=>Number.isFinite(v.trackTimeMillis)&&Number.isFinite(duration)?Math.abs(v.trackTimeMillis/1000-duration):Infinity;
 const close=results.filter(v=>distance(v)<3);
 const pool=close.length?close:results;
 const album=clean(info.album);
 const same=album?pool.filter(v=>clean(v.collectionName)===album):[];
 const best=[...(same.length?same:pool)].sort((a,b)=>distance(a)-distance(b)||Number(!!(b.cover||b.artworkUrl100))-Number(!!(a.cover||a.artworkUrl100)))[0];
 return {artist:best.artistName,title:best.trackName,source:best.provider||'Catálogo Apple · confira a edição',album:best.collectionName,year:best.releaseDate?.slice(0,4),images:best.cover?[best.cover]:best.artworkUrl100?[best.artworkUrl100.replace('100x100','1200x1200'),best.artworkUrl100.replace('100x100','600x600'),best.artworkUrl100]:[]}
}
// Near matches are offered for review, never silently assigned.
export function alternatives(items,info,duration){
 const tokens=s=>new Set(clean(s).split(' ').filter(Boolean));
 const target=tokens([info.artist,info.title].join(' '));
 const seen=new Set(),choices=[];
 for(const v of items){
  if(!v.trackName||!v.artistName)continue;
  const words=tokens(v.artistName+' '+v.trackName);
  const overlap=[...target].filter(w=>words.has(w)).length;
  const similarity=overlap/Math.max(1,Math.min(target.size,words.size));
  if(similarity<.55)continue;
  const id=clean(v.artistName+' '+v.trackName);
  const distance=Math.abs(v.trackTimeMillis/1000-duration);
  const score=similarity+(distance<4?.6:0)+(clean(v.trackName)===clean(info.title)?.3:0);
  choices.push({id,score,title:v.trackName,artist:v.artistName,album:v.collectionName,
   duration:Math.round(v.trackTimeMillis/1000)||0,images:v.cover?[v.cover]:v.artworkUrl100?[v.artworkUrl100.replace('100x100','600x600')]:[]})
 }
 return choices.sort((a,b)=>b.score-a.score).filter(x=>!seen.has(x.id)&&seen.add(x.id)).slice(0,4)
}
async function extraCatalogs(term){
 const query=encodeURIComponent(term);
 const get=async url=>{
  const response=await fetch(url,{credentials:'omit',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(9000)});
  if(!response.ok)throw Error('Catálogo indisponível');
  return response.json()
 };
 const [dz,lr]=await Promise.all([
  get('https://api.deezer.com/search?q='+query).catch(()=>jsonp('https://api.deezer.com/search?output=jsonp&q='+query)),
  get('https://lrclib.net/api/search?'+new URLSearchParams({q:term})).catch(()=>[])
 ]);
 return [
  ...(dz?.data||[]).map(r=>({trackName:r.title,artistName:r.artist?.name,collectionName:r.album?.title,
   trackTimeMillis:r.duration*1000,cover:r.album?.cover_big,provider:'Deezer · nome e duração'})),
  ...(Array.isArray(lr)?lr:[]).map(r=>({trackName:r.trackName,artistName:r.artistName,collectionName:r.albumName,
   trackTimeMillis:r.duration*1000,provider:'LRCLIB · nome e duração'}))
 ]
}
export async function storeMatch(info,duration,suggest){
 const term=[info.artist,String(info.title||'').replace(/\s*[(\[]?\b(?:feat\.?|ft\.?|part\.)\s+.*$/i,'')].filter(Boolean).join(' ');
 if(!term||/^(?:whatsapp (?:video|audio)|aud[- ]?\d|vid[- ]?\d|ptt[- ]?\d|recording \d)/i.test(term)||/^([\da-f]{14,}|\d+|audio\s*\d*)$/i.test(term))return null;
 const params=new URLSearchParams({term,entity:'song',limit:'15'});
 const search=async(country,term)=>{
 const query=new URLSearchParams(params);query.set('term',term);query.set('country',country);query.set('limit','50');
 try{const r=await fetch('https://itunes.apple.com/search?'+query,{credentials:'omit',signal:AbortSignal.timeout(5000)});if(r.ok)return (await r.json()).results||[]}catch{}
 // Apple Search API supports JSONP for cross-origin browser searches.
 if(typeof document==='undefined')return [];
 return new Promise(resolve=>{
 const cb='raiApple_'+Math.random().toString(36).slice(2);const script=document.createElement('script');
 const finish=rows=>{clearTimeout(timer);script.remove();delete window[cb];resolve(rows)};
 const timer=setTimeout(()=>finish([]),8000);
 window[cb]=data=>finish(data?.results||[]);script.onerror=()=>finish([]);
 query.set('callback',cb);script.src='https://itunes.apple.com/search?'+query;document.head.appendChild(script);
 });
 };
 const lists=await Promise.allSettled([search('BR',term),search('US',term),extraCatalogs(term)]);
 const items=lists.flatMap(x=>x.status==='fulfilled'?x.value:[]).filter(x=>x?.artistName&&x?.trackName);
 if(!info.artist&&!items.length)return null;
 let hit=matchStore(items,info,duration);if(hit)return hit;
 const simple=primary(info.artist)+' '+clean(info.title).replace(/ (?:feat|ft|part|remastered) .*/,'');
 if(simple.trim()&&clean(simple)!==clean(term)){
  items.push(...await search('BR',simple.trim()));
  hit=matchStore(items,info,duration);if(hit)return hit
 }
 const titleOnly=clean(info.title);
 if(info.artist&&titleOnly.length>=4&&!alternatives(items,info,duration).length){
  items.push(...await search('BR',titleOnly));
  hit=matchStore(items,info,duration);if(hit)return hit
 }
 const options=alternatives(items,info,duration);
 suggest?.(options);
 if(options.length||!info.artist)return null;
 // Independent catalogue, including title and artist in either filename order.
 const q=new URLSearchParams({query:'recording:"'+String(info.title||'').replace(/["\\]/g,'')+'"'+(info.artist?' AND artist:"'+String(info.artist).replace(/["\\]/g,'')+'"':''),fmt:'json',limit:'20'});
 try{const r=await fetch('https://musicbrainz.org/ws/2/recording?'+q,{signal:AbortSignal.timeout(9000)});if(!r.ok)return null;const data=await r.json();const rows=(data.recordings||[]).filter(v=>clean(v.title)===clean(info.title)&&clean(v['artist-credit']?.map(a=>a.name).join(' '))===clean(info.artist)&&Math.abs(v.length/1000-duration)<4);const v=rows[0];if(!v)return null;const release=v.releases?.find(x=>x.status==='Official')||v.releases?.[0];return {title:v.title,artist:v['artist-credit'].map(a=>a.name).join(' '),album:release?.title,source:'MusicBrainz · nome e duração',images:release?['https://coverartarchive.org/release/'+release.id+'/front-500']:[]}}catch{return null}
}
export async function fetchArt(url){
 const u=new URL(url);
 if(u.protocol!=='https:'||!/(^|\.)(mzstatic\.com|scdn\.co|dzcdn\.net|coverartarchive\.org)$/.test(u.hostname))throw Error('Origem não suportada');
 const r=await fetch(u,{credentials:'omit',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(12000)});
 if(!r.ok)throw Error('Imagem indisponível');
 const blob=await r.blob();
 if(!blob.type.startsWith('image/')||blob.size>12000000)throw Error('Arte inválida');
 return new File([blob],'capa.jpg',{type:blob.type})
}


// Hash decoded samples, not file names or container tags. Never persist audio.
export async function audioKey(samples){
 if(!globalThis.crypto?.subtle||!samples.length)return '';
 const pcm=new Int16Array(Math.min(samples.length,16000*12));
 for(let i=0;i<pcm.length;i++)pcm[i]=Math.round(Math.max(-1,Math.min(1,samples[i]))*32767);
 const digest=await crypto.subtle.digest('SHA-256',pcm);
 return 'rai:track:'+Array.from(new Uint8Array(digest),v=>v.toString(16).padStart(2,'0')).join('')
}
export function recalled(key){
 try{
 const item=key&&JSON.parse(localStorage.getItem(key));
 if(item?.artist&&item?.title)return {artist:item.artist,title:item.title,source:'Identificação confirmada neste navegador'}
 }catch{}
 return null
}

 // Local spectral fingerprint: robust to gain changes; only matches confirmed local recordings.
export function fingerprint(samples){
 const bands=[180,280,440,690,1080,1700,2650,4100],rows=[];
 for(let start=0;start+2048<=samples.length;start+=4096){
 const powers=bands.map(hz=>{const k=2*Math.cos(2*Math.PI*hz/16000);let a=0,b=0;for(let i=0;i<2048;i++){const n=samples[start+i]*(.5-.5*Math.cos(2*Math.PI*i/2047))+k*a-b;b=a;a=n}return Math.log1p(Math.max(0,a*a+b*b-k*a*b))});
 rows.push(powers.map((v,i)=>i&&v>powers[i-1]?1:0).slice(1).join(''));
 }
 return rows.join('');
}
export function fingerprintMatch(a,b){
 if(!a||!b||a.length<140||Math.abs(a.length-b.length)>14)return 0;
 let best=0;
 for(let shift=-7;shift<=7;shift+=7){let same=0,n=0;for(let i=0;i<a.length;i++){const j=i+shift;if(j>=0&&j<b.length){n++;same+=a[i]===b[j]?1:0}}best=Math.max(best,same/n)}
 return best;
}
export function rememberFingerprint(fp,info){
 if(!fp||!fp.includes('1')||!info.artist||!info.title)return;
 try{const rows=JSON.parse(localStorage.getItem('rai:fingerprints')||'[]').filter(r=>r.fp!==fp);rows.push({fp,artist:info.artist,title:info.title});localStorage.setItem('rai:fingerprints',JSON.stringify(rows.slice(-100)))}catch{}
}
export function recallFingerprint(fp){
 try{const rows=JSON.parse(localStorage.getItem('rai:fingerprints')||'[]').map(r=>({...r,score:fingerprintMatch(fp,r.fp)})).filter(r=>r.score>=.96).sort((a,b)=>b.score-a.score);
 if(rows.length&& !rows.some(r=>r.artist!==rows[0].artist||r.title!==rows[0].title))return {...rows[0],source:'Impressão acústica local · confira'};
 }catch{}return null
}

function jsonp(url){
 if(typeof document==='undefined')return Promise.resolve(null);
 return new Promise(resolve=>{
  const cb='raiArt_'+Math.random().toString(36).slice(2),el=document.createElement('script');
  const done=v=>{clearTimeout(timer);el.remove();delete window[cb];resolve(v)};
  const timer=setTimeout(()=>done(null),7000);window[cb]=done;el.onerror=()=>done(null);
  el.src=url+'&callback='+cb;document.head.appendChild(el);
 });
}
/* Reserva de capas: exige o mesmo artista e título, sem parênteses, remaster ou feat. */
export async function moreCovers(info){
 const base=s=>clean(String(s||'').replace(/[([].*?[)\]]|\s-\s.*(remaster|version|edit).*$|\b(feat|ft)\b\.?.*$/gi,''));
 const artist=primary(info.artist),title=base(info.title);
 if(!artist||!title)return [];
 const same=(a,t)=>primary(a)===artist&&base(t)===title;
 const q=encodeURIComponent(artist+' '+title);
 const [apple,deezer]=await Promise.all([jsonp('https://itunes.apple.com/search?entity=song&limit=25&term='+q),jsonp('https://api.deezer.com/search?output=jsonp&q='+q)]);
 return [
  ...(apple?.results||[]).filter(v=>same(v.artistName,v.trackName)&&v.artworkUrl100).slice(0,2).map(v=>v.artworkUrl100.replace('100x100','1200x1200')),
  ...(deezer?.data||[]).filter(v=>same(v.artist?.name,v.title)).slice(0,2).map(v=>v.album?.cover_xl).filter(Boolean)
 ];
}

// Prefer a verified recording identifier over a download or messaging filename.
export async function recordingId(meta){
 const id=String(meta.musicbrainz||'').trim();
 const isrc=String(meta.isrc||'').toUpperCase().replace(/[ -]/g,'');
 const mb=/^[\da-f]{8}-(?:[\da-f]{4}-){3}[\da-f]{12}$/i.test(id);
 if(!mb&&!/^[A-Z]{2}[A-Z0-9]{3}\d{7}$/.test(isrc))return null;
 const endpoint=mb?'recording/'+id:'isrc/'+isrc;
 const resp=await fetch('https://musicbrainz.org/ws/2/'+endpoint+'?fmt=json&inc=artists+releases',{
  signal:AbortSignal.timeout(6500),credentials:'omit',referrerPolicy:'no-referrer'
 });
 if(!resp.ok)return null;
 const body=await resp.json();
 const rows=(mb?[body]:body.recordings||[]).map(v=>{
  const artist=(v['artist-credit']||[]).map(a=>(a.name||a.artist?.name||'')+(a.joinphrase||'')).join('').trim();
  const release=v.releases?.find(x=>x.status==='Official')||v.releases?.[0];
  return {title:v.title,artist,album:release?.title,source:mb?'MusicBrainz · código da gravação':'MusicBrainz · ISRC'}
 }).filter(v=>v.title&&v.artist);
 if(!rows.length||rows.some(r=>clean(r.artist)!==clean(rows[0].artist)||clean(r.title)!==clean(rows[0].title)))return null;
 return rows[0]
}
