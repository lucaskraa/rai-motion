import {Styles} from './Styles.jsx';
import {audioKey,recalled,fingerprint,recallFingerprint,rememberFingerprint} from './identify.js';
import {opening} from './opening.js';
import {outputFrameAtClipTime,projectClock} from './clock.js';
import {identity,catalog,recognize,fetchArt,storeMatch} from './identify.js';
import {Folder} from "./Folder.jsx";
import React,{useState,useRef,useEffect} from 'react';
import {createRoot} from 'react-dom/client';
import {Player} from '@remotion/player';
import {Audio,Sequence,useCurrentFrame,useVideoConfig} from 'remotion';
import {matches,jacket,referenceLines,referenceMetadata} from './reference.js';
import {tags} from './tags.js';
import {phrases,highlight,syncShift,timed,suspicious,lookup,subtitleRows} from './lyrics.js';
import {upload,art,encode,vocalSamples} from './browser.js';
import {paint} from './paint.js';
import {initial,palettes,dimensions} from './model.js';
import './style.css';
import {direct,names} from './director.js';
import {ready,urls} from './photos.js';
function Scene({project}){
 const frame=useCurrentFrame(),{width,height}=useVideoConfig(),ref=useRef(null);
 const scale=2/3;
 React.useLayoutEffect(()=>paint(ref.current.getContext('2d'),project,frame,art()),[project,frame]);
 return <><canvas ref={ref} width={width*scale} height={height*scale} style={{width:"100%",height:"100%"}}/>{project.audioUrl&&<Sequence from={project.open.silent} layout="none"><Audio src={project.audioUrl} trimBefore={project.open.trim}/></Sequence>}</>
}
function App(){
 const [settings,setP]=useState(initial),[audio,setAudio]=useState(null),[cover,setCover]=useState(null),[busy,setBusy]=useState(''),[error,setError]=useState(''),[job,setJob]=useState(null),[frame,setFrame]=useState(0),[playing,setPlaying]=useState(false);
 const pending=useRef(false),autoCut=useRef(false),cues=useRef([]);
 const [choice,choose]=useState('60'),pastCuts=useRef([]);
 function selectCut(mode,another=false){
 pastCuts.current=another?[...pastCuts.current,settings.start].slice(-4):[];
 choose(mode);autoCut.current=false;
 const cut=mode==='all'?{start:0,duration:audio.duration}:highlight(audio.analysis,audio.duration,cues.current,Number(mode),pastCuts.current);
 player.current?.seekTo(0);setP(x=>({...x,...cut}))
 }
 const [last,setLast]=useState(null),[sent,setSent]=useState(false);
 const rendering=job?.status==='rendering';
 const [loaded,setLoaded]=useState(false);
 useEffect(()=>{Promise.allSettled([['Condensed','oswald'],['Display','bodoni-moda'],['Sleeve','josefin-sans']].map(async ([family,file])=>{
 const face=await new FontFace(family,'url(./type/'+file+'.woff2)').load();document.fonts.add(face)
 })).then(()=>setLoaded(true))},[]);
 const [keepCut,setKeepCut]=useState(true);
 const [online,setOnline]=useState(true);
 const [autoExport,setAutoExport]=useState(false);
 const [demo,setDemo]=useState(false);
 const [soundID,setSoundID]=useState(null),[token,setToken]=useState(''),[credit,setCredit]=useState('');
 const [artNote,note]=useState('');
 async function findArt(info,duration,keep){
 setBusy('art');note('Buscando arte do álbum…');
 async function apply(images){
 if(keep)return true;
 if(!images?.length)return false;
 try{
 const high=images.find(u=>u.includes('1200x1200'));
 const file=high?await fetchArt(high).catch(()=>Promise.any(images.filter(u=>u!==high).map(fetchArt))):await Promise.any(images.map(fetchArt));
 const img=await upload('cover',file);
 setP(x=>({...x,coverUrl:img.url,coverId:img.id}));setCover('Capa do álbum');note('Capa encontrada');return true
 }catch{return false}
 }
 if(info.images?.length&&await apply(info.images))return info;
 const item=await storeMatch(info,duration).catch(()=>null);
 if(!await apply(item?.images))note('Capa não encontrada. Confira artista e faixa ou importe uma imagem.');
 return item?{...info,...item}:info
 }
 async function identify(base,duration,start,bySound,keep){
 let info=base;
 if(online||bySound){
 setBusy('catalog');
 const item=await storeMatch(base,duration).catch(()=>null);
 if(item){setCredit(item.source);return await findArt({...base,...item},duration,keep)}
 }
 if(bySound&&token.trim()){
 const length=Math.min(12,duration);
 const at=Math.min(duration-length,Math.max(0,start));
 const alt=Math.min(duration-length,duration*(at<duration*.45?.63:.22));
 const offsets=Math.abs(alt-at)>=length?[at,alt]:[at];
 try{
 for(const [index,offset] of offsets.entries()){
 setBusy(index?'retrying':'identifying');
 const hit=await recognize(await vocalSamples(offset,length),token);
 if(hit){setCredit(hit.source);return await findArt(hit,duration,keep)}
 }
 info={...base,source:'Sem correspondência pelo som. '+base.source};
 }catch(e){info={...base,source:(e.message.startsWith('AudD')?e.message:e.name==='TimeoutError'?'O serviço demorou. Tente de novo.':'Falha de conexão com o AudD.')+' '+base.source}}
 }
 if((online||bySound)&&base.source!=='Metadados da faixa'){
 setBusy('catalog');
 try{info=(await catalog(base,duration))||info}catch{}
 }
 setCredit(info.source);
 return (online||bySound)?findArt(info,duration,keep):info
 }
 async function artOnly(){
 if(!audio||busy)return;
 try{await findArt(settings,audio.duration,false)}finally{setBusy('')}
 }
 async function again(){
 if(!audio||busy)return;
 setError('');
 try{
 const id=await identify({title:settings.title,artist:settings.artist,source:'Confira o título e o artista.'},audio.duration,settings.start+(player.current?.getCurrentFrame()||0)/settings.fps-opening(settings).lead,true,!!settings.coverUrl);
 setCredit(id.source);setOnline(true);
 if(id.artist!==settings.artist||id.title!==settings.title){
 setP(x=>({...x,artist:id.artist,title:id.title,year:id.year||x.year}));
 }
 if(!audio.subtitles)retry(x=>x+1)
 }finally{setBusy('')}
 }
 const [language,setLanguage]=useState('auto');
 const [voice,setVoice]=useState(''),[attempt,retry]=useState(0),[listening,setListening]=useState(false);
 useEffect(()=>{
 if(!audio)return;
 if(busy==='audio'||busy==='retrying'||busy==='identifying'||busy==='catalog'||busy==='art')return;
 let closed=false,worker,timeout;const controller=new AbortController();
 const finish=(msg)=>{if(closed)return;clearTimeout(timeout);worker?.terminate();pending.current=true;setListening(false);setVoice(msg)};
 pending.current=false;setListening(true);setVoice('Preparando letra automática…');
 setP(x=>({...x,lines:[],captionText:''}));
 const timer=setTimeout(async()=>{
 try{
 if(audio.subtitles){
 cues.current=audio.subtitles;
 if(autoCut.current){
 autoCut.current=false;
 const cut=highlight(audio.analysis,audio.duration,cues.current);
 if(cut.start!==settings.start||cut.duration!==settings.duration){
 player.current?.seekTo(0);setP(x=>({...x,...cut}));return
 }
 }
 const lines=timed(audio.subtitles,settings.start,settings.duration);
 setP(x=>({...x,lines,captionText:lines.map(l=>l.time.toFixed(2)+' | '+l.text).join('\n')}));
 finish(lines.length?'Legenda importada · '+lines.length+' frases.':'Sem frases neste recorte. Ajuste o início.');return
 }
 if(audio.reference){
 const lines=referenceLines(settings.start,settings.duration);
 setP(x=>({...x,lines,captionText:lines.map(l=>l.time.toFixed(2)+' | '+l.text).join('\n')}));
 finish('Bam Bam · '+lines.length+' blocos marcados pelo vídeo original.');return
 }
 
 if(closed)return;
 let full=audio.meta.synced||[];
 let source='Letra sincronizada do arquivo.';
 if(!full.length&&online&&settings.artist&&settings.title){
 setVoice('Buscando letra sincronizada…');
 const stop=setTimeout(()=>controller.abort(),24000);
 const rows=await lookup(settings,audio.duration,controller.signal).catch(()=>[]);
 clearTimeout(stop);if(closed)return;
const shift=syncShift(audio.analysis,rows);
 full=rows.map(r=>({...r,time:Math.max(0,r.time+shift)}));
 source='LRCLIB · frases sincronizadas'+(shift?' · ajuste '+Math.round(shift*1000)+' ms':'');
 }
 cues.current=full;
 if(autoCut.current&&full.length){
 autoCut.current=false;
 const cut=highlight(audio.analysis,audio.duration,full);
 if(cut.start!==settings.start||cut.duration!==settings.duration){
 player.current?.seekTo(0);setP(x=>({...x,...cut}));return
 }
 }
 const supplied=timed(full,settings.start,settings.duration);
 if(supplied.length){setP(x=>({...x,lines:supplied,captionText:supplied.map(l=>l.time.toFixed(2)+' | '+l.text).join('\n')}));finish(source);return}
 const samples=await vocalSamples(settings.start,settings.duration);
 if(closed)return;
 worker=new Worker('./voice-v9.js',{type:'module'});
 timeout=setTimeout(()=>finish('A IA demorou demais. Tente de novo ou use o campo manual.'),240000);
 worker.onerror=()=>finish('Não foi possível iniciar a IA.');
 worker.onmessage=({data})=>{
 if(closed)return;
 if(data.status){setVoice(data.status);return}
 if(data.error){console.warn(data.error);finish('Falha ao carregar ou executar o reconhecimento. Confira a conexão.');return}
 if(suspicious(data.chunks,settings.duration)){finish('Transcrição pouco confiável. Revise o idioma ou use uma letra sincronizada.');return}
 const lines=phrases(data.chunks,settings.duration);
 if(lines.length){
 setP(x=>({...x,lines,captionText:lines.map(l=>l.time.toFixed(2)+' | '+l.text).join('\n')}));
 }
 finish(lines.length?'Letra gerada · '+lines.length+' frases. Revise antes de exportar.':'Nenhuma frase reconhecida. A montagem continua sem letra.');
 };
 worker.postMessage({samples,language},[samples.buffer]);
 }catch{finish('Não foi possível processar a voz.')}
 },500);
 return ()=>{closed=true;controller.abort();clearTimeout(timer);clearTimeout(timeout);worker?.terminate()}
 },[audio,settings.start,settings.duration,settings.artist,settings.title,settings.album,attempt,language,online,['audio','retrying','identifying','catalog','art'].includes(busy)]);
 const plan=React.useMemo(()=>direct(settings),[settings.analysis,settings.start,settings.duration,settings.variant,settings.offset,settings.lines,settings.captionText]);
 const p=React.useMemo(()=>({...settings,plan,loaded,open:opening(settings)}),[settings,plan,loaded]);
 const player=useRef(null),audioInput=useRef(null),coverInput=useRef(null);
 useEffect(()=>{setJob(j=>j?.status==="rendering"?j:null)},[settings]);
 const set=(k,v)=>setP(x=>({...x,[k]:v}));
 const [width,height]=dimensions(p.format),frames=p.open.frames,clipTime=projectClock(p,frame).clipTime;
 useEffect(()=>{const ref=player.current;if(!ref)return;const time=({detail})=>setFrame(detail.frame),play=()=>setPlaying(true),pause=()=>setPlaying(false);ref.addEventListener('frameupdate',time);ref.addEventListener('play',play);ref.addEventListener('pause',pause);return()=>{ref.removeEventListener('frameupdate',time);ref.removeEventListener('play',play);ref.removeEventListener('pause',pause)}},[]);
 const load=async(type,file)=>{if(!file)return;setBusy(type);setError('');setJob(null);try{
 const result=await upload(type,file);player.current?.pause();player.current?.seekTo(0);
 if(type==='audio'){
 note('');
 const reference=await matches(file).catch(()=>false);result.reference=reference;
 const {start,duration}=highlight(result.analysis,result.duration);
 autoCut.current=!reference;cues.current=[];pastCuts.current=[];choose('60');
 const meta=await tags(file).catch(()=>({}));result.meta=meta;
 if(reference){Object.assign(meta,referenceMetadata);meta.image=await jacket(result.url).catch(()=>null)}
 const at=Math.max(0,(result.duration-12)*.43);
 const sample=await vocalSamples(at,Math.min(result.duration,12)).catch(()=>null);
 result.key=sample?await audioKey(sample).catch(()=>''):'';result.fp=sample?fingerprint(sample):'';
 const saved=!reference&&(recalled(result.key)||recallFingerprint(result.fp));
 const base={...(saved||identity(file.name||result.name,meta)),album:meta.album};
 let allow=soundID;
 if(!reference&&allow===null&&!online){
 allow=window.confirm('Identificar música e buscar capa e letra sincronizada nesta aba?\n\nO AudD receberá até dois trechos de 12 segundos por música. Para completar dados ausentes, o app pode consultar Apple e LRCLIB com título, artista ou nome do arquivo. Cancelar mantém a importação local.');
 setSoundID(allow);setOnline(allow)
 }
 const id=reference?{...base,source:'Edição de referência'}:base;
 const {artist}=id;setCredit(id.source);
 const artFile=meta.image?await upload('cover',meta.image).catch(()=>null):null;
 setCover(artFile?'Capa da faixa':null);
 setDemo(false);setAudio(result);setP(x=>({...x,offset:0,reference,year:id.year||meta.year,coverUrl:artFile?.url||'',coverId:artFile?.id||'',variant:0,audioId:result.id,audioUrl:result.url,analysis:result.analysis,start,duration,artist,album:base.album||'',title:id.title.slice(0,90),captionText:'',lines:[],theme:reference?'roots':result.analysis.bpm>120?'dub':result.analysis.bpm>85?'surf':'roots'}))
 if(!reference&&(allow||online)&&(saved||base.source==='Metadados da faixa')){
 const resolved=await findArt(base,result.duration,!!artFile);
 setP(x=>({...x,artist:resolved.artist||x.artist,title:resolved.title||x.title,album:resolved.album||base.album||'',year:resolved.year||x.year}));
 }else if(!reference&&(allow||online)){
 const detected=await identify(base,result.duration,start||Math.min(30,result.duration*.28),allow,!!artFile);
 setCredit(detected.source);
 if(detected.artist!==artist||detected.title!==id.title||detected.album){
 setP(x=>x.artist===artist&&x.title===id.title.slice(0,90)?{...x,title:detected.title,artist:detected.artist,album:detected.album||x.album,year:detected.year||x.year}:x);
 if(allow||online)retry(x=>x+1)
 }
 }
 }
 else{note('Capa manual');setCover(file.name);setP(x=>({...x,coverId:result.id,coverUrl:result.url}))}
 }catch(e){setError(e.message)}finally{setBusy('')}};
 const importSubs=async e=>{
 const file=e.target.files[0];e.target.value='';if(!file||!audio)return;
 try{
 const subtitles=subtitleRows(await file.text());
 if(!subtitles.length)throw Error('Não encontrei tempos no LRC ou SRT.');
 setError('');setAudio(x=>({...x,subtitles}));player.current?.seekTo(0)
 }catch(e){setError(e.message)}
 };
 const changeStart=v=>{autoCut.current=false;choose('manual');setP(x=>({...x,start:v,duration:Math.min(x.duration,Math.max(1,(audio?.duration??60)-v))}))};
 const render=async(automatic=false)=>{if(listening){if(!confirm('A letra ainda está em processamento. Exportar agora sem ela?'))return}else if(automatic!==true&&audio&&!p.captionText.trim()&&!confirm('Nenhuma legenda disponível. Exportar apenas a visualização musical?'))return;setError('');setJob({status:'rendering',progress:0});player.current?.pause();try{
 const url=await encode(p,progress=>setJob({status:'rendering',progress}));
 pending.current=false;const name=([p.artist,p.title].filter(Boolean).join(' - ').replace(/[^\p{L}\p{M}\p{N} ._-]/gu,'').trim().slice(0,100)||'RAI Motion')+'.mp4';
 setLast({url,name});setSent(false);setJob({status:'done',url});
 }catch(e){setError(e.message);setJob(null)}};
 useEffect(()=>()=>{if(last?.url)URL.revokeObjectURL(last.url)},[last?.url]);
 const waveform=React.useMemo(()=>Array.from({length:120},(_,i)=>{const a=p.analysis;if(!a?.levels?.length)return .12+Math.abs(Math.sin(i*1.9)*Math.cos(i*.13))*.48;const index=Math.min(a.levels.length-1,Math.floor(projectClock(p,frames*i/119).sourceTime*a.rate));if(index<0)return .01;return Math.max(.035,a.levels[index][0])}),[p,frames]);
 const formatTime=s=>Math.floor(s/60)+':'+String(Math.floor(s)%60).padStart(2,'0');
 useEffect(()=>{
 if(!pending.current||!voice||listening||busy||!loaded||job||!audio)return;
 pending.current=false;
 if(autoExport)render(true)
 },[listening,voice,busy,loaded,job,audio,p]);
 const blocked=!!busy||job?.status==="rendering";
 function alternate(){
 if(!keepCut&&audio&&choice!=='all')selectCut(choice==='manual'?String(settings.duration):choice,true);
 setP(x=>({...x,variant:(x.variant||0)+1,look:((x.look??0)+1)%11,theme:({roots:'surf',surf:'dub',dub:'roots'})[x.theme]}));
 player.current?.seekTo(0)
 }
 function remember(){
 try{localStorage.setItem(audio.key,JSON.stringify({artist:p.artist.trim(),title:p.title.trim()}));rememberFingerprint(audio.fp,p);setCredit('Salvo para este áudio neste navegador.')}
 catch{setError('O navegador bloqueou o armazenamento local.')}
 }
 const auto=()=>{setP(x=>({...x,variant:(x.variant||0)+1,layout:'motion'}));player.current?.seekTo(0)};
 return <div className="studio">
 <header><div className="brand"><span className="brandmark"><i/><i/><i/></span><div>RAI<span> MOTION</span><small>STUDIO</small></div></div><span className="workspace-name">{p.title} <span className="live-dot"/> Local</span><button className="primary" disabled={blocked||!loaded} onClick={render}>{job?.status==='rendering'?Math.floor(job.progress*100)+'%':job?.url?'Gerar de novo':'Exportar MP4 ↗'}</button></header>
 <div className="delivery" role="status" aria-live="polite">
 <div>{rendering?<>{job.progress>.995?'Finalizando MP4':'Gerando MP4 · '+Math.floor(job.progress*100)+'%'} <progress max={1} value={job.progress}/></>:busy==='art'?'Buscando a capa…':busy==='retrying'?'Testando outro trecho…':busy==='identifying'?'Identificando pelo som…':busy==='catalog'?'Consultando catálogo…':busy?'Importando arquivo…':listening?voice:job?.url?(sent?'Download solicitado · confira Ctrl + J ou a pasta Downloads':'MP4 pronto · clique para salvar no computador'):audio?voice:demo?'Teste visual sem áudio · importe sua música para editar':'Importe uma música ou teste as animações'}</div>
 {last&&<a className="primary" title={last.name} href={last.url} download={last.name} onClick={()=>setSent(true)}>{job?.url?(sent?'Baixar novamente':'Baixar MP4 ↓'):'Baixar versão anterior ↓'}</a>}
 </div>
 <nav className="modes" aria-label="Edição">
 <button disabled={blocked} onClick={()=>audioInput.current.click()}>Editar automaticamente</button>
 <button disabled={blocked} onClick={()=>{const el=document.querySelector('.stylePanel select');el.scrollIntoView({block:'center'});el.focus()}}>Personalizar estilos</button>
 <button disabled={blocked||(!audio&&!demo)} onClick={alternate}>Gerar outra edição</button>
 <label className="check"><input type="checkbox" checked={keepCut} onChange={e=>setKeepCut(e.target.checked)}/>Manter recorte</label>
 </nav>
 <main inert={rendering?"":undefined}>
 <aside className="left"><h2>Mídia e estilo</h2><div className="section"><h3>MÍDIA</h3>
 <input ref={audioInput} type="file" hidden onChange={e=>{load('audio',e.target.files[0]);e.target.value=''}}/>
 <button disabled={blocked} className="media" onClick={()=>audioInput.current.click()}><span className="media-icon">♫</span><span><b>{busy==='audio'?'Analisando…':audio?audio.name:'Importar música'}</b><small>{audio?formatTime(audio.duration)+' · '+(audio.analysis.bpm?audio.analysis.bpm+' BPM estimado':'Ritmo analisado'):'Áudio ou vídeo com som'}</small></span><em>+</em></button>
 <div className="recognition">
 {audio?<><b>{p.artist||'Artista não identificado'} · {p.title}</b>
 <small role="status">{busy==='retrying'?'Tentando outro trecho…':busy==='identifying'?'Consultando o AudD…':credit}</small>
 <button disabled={blocked||!audio.key||!p.artist.trim()||!p.title.trim()} onClick={remember}>Memorizar título e artista neste aparelho</button>
 <button className="match" disabled={blocked} onClick={()=>{if(soundID||confirm('Enviar até dois trechos de 12 segundos ao AudD e consultar Apple e LRCLIB?'))again()}}>{busy==='identifying'?'Identificando…':'Identificar e buscar letra · '+formatTime(Math.max(0,projectClock(p,frame).sourceTime))}</button>
 </>:<button className="match" disabled={blocked||!loaded} onClick={()=>{
 setDemo(true);setP(x=>({...x,layout:'kinetic',duration:12,captionText:'2.4 | O sol atravessa a janela\n5 | O grave chega devagar\n8 | E o dia muda de cor',lines:[]}));
 player.current?.seekTo(0);player.current?.play()
 }}>▶ Testar animações sem áudio</button>}
 <label className="check"><input type="checkbox" disabled={blocked} checked={!!soundID} onChange={e=>{setSoundID(e.target.checked);if(e.target.checked)setOnline(true)}}/> Identificar, buscar capa e letra ao importar</label>
 <small>AudD: até 2 trechos de 12 s por faixa. Apple e LRCLIB: artista e título ou nome do arquivo.</small>
 <details><summary>Chave AudD (opcional)</summary><input type="password" autoComplete="off" placeholder="Só nesta aba" value={token} onChange={e=>setToken(e.target.value)}/></details>
 </div><Folder load={load} blocked={blocked} /><label className="check"><input type="checkbox" checked={online} disabled={blocked} onChange={e=>setOnline(e.target.checked)}/> Buscar título, capa e letra sem enviar áudio (Apple e LRCLIB recebem o nome da faixa e artista)</label><label>Idioma da voz<select disabled={blocked} value={language} onChange={e=>setLanguage(e.target.value)}><option value="auto">Automático</option><option value="portuguese">Português</option><option value="english">English</option><option value="spanish">Español</option><option value="french">Français</option><option value="italian">Italiano</option><option value="german">Deutsch</option><option value="japanese">日本語</option><option value="korean">한국어</option></select></label><div className="ai" role="status">{audio?voice:'Na primeira transcrição, a IA baixa cerca de 65 MB.'}{audio&&voice&&!listening&&<button disabled={blocked} onClick={()=>retry(n=>n+1)}>{online?'Buscar de novo':'Refazer letra'}</button>}</div>
 {audio&&<div className="recognition"><small role="status">{artNote}</small><button disabled={blocked||!p.title} onClick={artOnly}>Buscar capa por título e artista</button></div>}
 <input ref={coverInput} type="file" accept="image/*" hidden onChange={e=>load('cover',e.target.files[0])}/>
 <button disabled={blocked} className="media" onClick={()=>coverInput.current.click()}>{p.coverUrl?<img className="thumb" src={p.coverUrl}/>:<span className="media-icon">▧</span>}<span><b>{busy==='cover'?'Importando…':cover||'Importar capa'}</b><small>JPG, PNG, WEBP</small></span><em>+</em></button>
 </div><div className="section"><h3>IDENTIDADE</h3><label>Faixa<input value={p.title} maxLength={60} onChange={e=>set('title',e.target.value)}/></label><label>Artista<input value={p.artist} maxLength={60} onChange={e=>set('artist',e.target.value)}/></label></div>
 <div className="section"><h3>COR DE DESTAQUE</h3><div className="presets">{Object.entries(palettes).map(([key,c])=><button key={key} className={'preset '+(p.theme===key?'selected':'')} onClick={()=>set('theme',key)}><span style={{background:'linear-gradient(135deg,'+c.bg+','+c.warm+')'}}><i style={{background:c.accent}}/></span>{c.name}</button>)}</div>{p.layout==='motion'&&<button className="secondary auto" onClick={auto} disabled={!audio||blocked}>✦ Variar seleção de fotos</button>}</div></aside>
 <section className="center"><div className="viewport-top"><span>MONITOR</span><span>{width} × {height} <i/> {p.fps} FPS</span></div><div className="stage"><div className="preview" style={{aspectRatio:width+'/'+height,maxWidth:'100%',width:width>height?'100%':width===height?'min(100%, 52vh)':'min(100%, 29.5vh)'}}><Player ref={player} component={Scene} inputProps={{project:p}} durationInFrames={frames} compositionWidth={width} compositionHeight={height} fps={p.fps} style={{width:'100%',height:'100%'}} loop acknowledgeRemotionLicense /></div></div>
 <div className="transport"><span>{formatTime(frame/p.fps)} / {formatTime(frames/p.fps)}</span><div><button aria-label="Início" onClick={()=>player.current?.seekTo(0)}>│◀</button><button aria-label={playing?'Pausar':'Reproduzir'} className="play" onClick={()=>player.current?.toggle()}>{playing?'Ⅱ':'▶'}</button><button aria-label="Fim" onClick={()=>player.current?.seekTo(frames-1)}>▶│</button></div><span>{p.format==='vertical'?'9:16':p.format==='square'?'1:1':'16:9'}</span></div>
 <div className="timeline"><div className="timeline-head"><b>Linha do tempo</b><span>{audio?'ÁUDIO ANALISADO':'SEM ÁUDIO'}</span></div> <div className="ticks">{Array.from({length:6},(_,i)=><span key={i}>{formatTime(frames/p.fps*i/5)}</span>)}</div>{p.layout==='motion'&&<div className="clips">{plan.map(({at,end,name,photo},i)=><button key={at} title={name+' · '+names[photo]+' · '+at.toFixed(2)+' s'} style={{flexGrow:end-at,backgroundImage:'linear-gradient(#08080f30,#090a10bb),url('+urls[photo]+')'}} className={clipTime>=at&&clipTime<end?'active':''} onClick={()=>player.current?.seekTo(Math.min(frames-1,outputFrameAtClipTime(p,at+.16)))}>{name}</button>)}</div>}{p.layout!=='motion'&&<div className="clips">{(p.lines||[]).map((l,i)=><button key={i} className={clipTime>=l.time+(p.offset||0)&&clipTime<l.end+(p.offset||0)?'active':''} title={l.text} onClick={()=>player.current?.seekTo(Math.min(frames-1,Math.max(0,outputFrameAtClipTime(p,l.time+(p.offset||0)))))}>{l.text}</button>)}</div>}<div className="wave" onClick={e=>{const r=e.currentTarget.getBoundingClientRect();player.current?.seekTo(Math.min(frames-1,Math.round((e.clientX-r.left)/r.width*(frames-1))))}}><div className="bars">{waveform.map((h,i)=><i key={i} style={{height:h*100+'%'}}/>)}</div><div className="playhead" style={{left:100*frame/Math.max(1,frames-1)+'%'}}/></div><input aria-label="Posição da prévia" className="scrub" type="range" min="0" max={frames-1} value={Math.min(frame,frames-1)} onChange={e=>player.current?.seekTo(+e.target.value)}/></div>
 {error&&<p role="alert" className="error">{error}</p>}
 </section>
 <aside className="right"><h2>Personalizar</h2><Styles p={p} set={set}/>
 <div className="section">{[['Suave',.35],['Equilibrado',.8],['Intenso',1.35]].map(([name,value])=><button key={name} onClick={()=>set('intensity',value)} aria-pressed={p.intensity===value}>{name}</button>)}</div><div className="section"><h3>COMPOSIÇÃO</h3><label className="check"><input type="checkbox" checked={autoExport} onChange={e=>setAutoExport(e.target.checked)}/> Gerar MP4 após a transcrição</label><label>Formato<select value={p.format} onChange={e=>set('format',e.target.value)}><option value="vertical">Vertical · 9:16</option><option value="square">Quadrado · 1:1</option><option value="wide">Horizontal · 16:9</option></select></label><label>Modelo<select value={p.layout} onChange={e=>set('layout',e.target.value)}><option value="kinetic">Letra em movimento</option><option value="motion">Montagem musical</option><option value="record">Vinil 3D</option><option value="type">Tipografia cinética</option></select></label><label>Quadros por segundo<select value={p.fps} onChange={e=>set('fps',+e.target.value)}><option>30</option><option>60</option></select></label></div>
 <div className="section"><h3>RECORTE</h3>{p.open.lead>0&&<small>Abertura adicional: {p.open.lead.toFixed(1)} s{p.open.silent>0?" · início sem áudio":""}</small>}<label>Seleção automática<select disabled={!audio||blocked} value={choice} onChange={e=>selectCut(e.target.value)}><option disabled value="manual">Manual</option><option value="30">Destaque · 30 s</option><option value="60">Destaque · 1 min</option><option value="90">Destaque · 1 min 30 s</option><option value="all">Faixa inteira</option></select></label>{audio&&choice!=='all'&&audio.duration>Number(choice==='manual'?60:choice)+3&&<button className="lyricsAction" disabled={blocked||listening} onClick={()=>selectCut(choice==='manual'?'60':choice,true)}>Outro destaque</button>}{p.duration>95&&<small>Exportações longas exigem mais memória. Prefira 30 FPS.</small>}<label>Início (segundos)<input type="number" min="0" max={Math.max(0,(audio?.duration??60)-1)} step=".1" value={p.start} onChange={e=>changeStart(Math.max(0,Math.min(+(e.target.value),Math.max(0,(audio?.duration??60)-1))))}/></label><label>Duração (segundos)<input type="number" min="1" max={Math.min(audio?.duration??60,(audio?.duration??60)-p.start)} step=".1" value={p.duration} onChange={e=>{autoCut.current=false;choose('manual');set('duration',Math.max(1,Math.min(+e.target.value,audio?.duration??60,(audio?.duration??60)-p.start)))}}/></label></div>
 <div className="section"><h3>MOVIMENTO</h3><label>Reação à música <span className="number">{Math.round(p.intensity*100)}%</span><input type="range" min="0" max="1.5" step=".05" value={p.intensity} onChange={e=>set('intensity',+e.target.value)}/></label><label className="check"><input type="checkbox" checked={p.grain} onChange={e=>set('grain',e.target.checked)}/> Grão de filme</label></div>
 <div className="section"><h3>LETRA AUTOMÁTICA</h3><button className="lyricsAction" disabled={!audio||blocked||listening||!!audio.subtitles} onClick={()=>{setOnline(true);retry(n=>n+1)}}>Buscar letra sincronizada</button><small>Consulta o LRCLIB com título e artista.</small><input hidden id="subs" type="file" disabled={!audio||blocked} accept=".lrc,.srt" onChange={importSubs}/><button style={{marginBottom:12}} disabled={!audio||blocked} onClick={()=>document.getElementById('subs').click()}>Importar LRC ou SRT</button>{audio?.subtitles&&<button disabled={blocked} onClick={()=>setAudio(x=>({...x,subtitles:null}))}>Usar letra automática</button>}<div className="nudge"><button onClick={()=>set('offset',Math.max(-2,(p.offset||0)-.1))}>Adiantar 0,1 s</button><button onClick={()=>set('offset',Math.min(2,(p.offset||0)+.1))}>Atrasar 0,1 s</button></div><label>Ajuste da letra · {Math.round((p.offset||0)*1000)} ms<input type="range" min="-2" max="2" step="0.01" value={p.offset||0} onChange={e=>set('offset',+e.target.value)}/></label><textarea disabled={listening||blocked} rows={5} placeholder={'0 | Primeira frase\n3.5 | Segunda frase'} value={p.captionText} onChange={e=>setP(x=>({...x,captionText:e.target.value,lines:[]}))}/><small>Ajuste frases em segundos. Mudar o recorte ou refazer a letra substitui as edições.</small></div></aside>
 </main><footer><span>RAI MOTION · Estúdio 2</span><span>Processamento no navegador</span></footer>
 </div>
}
createRoot(document.getElementById('root')).render(<App/>);
