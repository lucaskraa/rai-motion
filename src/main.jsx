import {Styles} from './Styles.jsx';
import {signature,knownRecording,saveRecording,samplePositions} from './recordings.js';
import {recordingId,audioKey,recalled,fingerprint,recallFingerprint,rememberFingerprint} from './identify.js';
import {opening} from './opening.js';
import {outputFrameAtClipTime,projectClock} from './clock.js';
import {identity,recognize,fetchArt,storeMatch} from './identify.js';
import {Folder} from "./Folder.jsx";
import React,{useState,useRef,useEffect} from 'react';
import {createRoot} from 'react-dom/client';
import {Player} from '@remotion/player';
import {Audio,Sequence,useCurrentFrame,useVideoConfig} from 'remotion';
import {matches,jacket,referenceLines,referenceMetadata} from './reference.js';
import {tags} from './tags.js';
import {phrases,videoCut,syncShift,timed,suspicious,lookup,subtitleRows} from './lyrics.js';
import {upload,art,encode,vocalSamples} from './browser.js';
import {paint} from './paint.js';
import {typePlan} from './typeEdit.js';
import {initial,palettes,dimensions,parseCaptions} from './model.js';
import './style.css';
import {direct,names} from './director.js';
import {ready,urls} from './photos.js';
function Scene({project}){
 const frame=useCurrentFrame(),{width,height}=useVideoConfig(),ref=useRef(null);
 const scale=width>height?.5:Math.min(.5,480/width);
 React.useLayoutEffect(()=>paint(ref.current.getContext('2d'),project,frame,art()),[project,frame]);
 return <><canvas ref={ref} width={width*scale} height={height*scale} style={{width:"100%",height:"100%"}}/>{project.audioUrl&&<Sequence from={project.open.silent} layout="none"><Audio src={project.audioUrl} trimBefore={project.open.trim}/></Sequence>}</>
}
function App(){
 const [settings,setP]=useState({...initial,title:'RAI MOTION',artist:'',theme:'roots',captionEffect:'type',layout:'record',format:'wide'}),[audio,setAudio]=useState(null),[cover,setCover]=useState(null),[busy,setBusy]=useState(''),[error,setError]=useState(''),[job,setJob]=useState(null),[frame,setFrame]=useState(0),[playing,setPlaying]=useState(false);
 const pending=useRef(false),autoCut=useRef(false),cues=useRef([]);
 const [choice,choose]=useState('60'),pastCuts=useRef([]);
 function selectCut(mode,another=false){
 pastCuts.current=another?[...pastCuts.current,settings.start].slice(-4):[];
 choose(mode);autoCut.current=false;
 const cut=mode==='all'?{start:0,duration:audio.duration}:videoCut(audio.analysis,audio.duration,cues.current,Number(mode),pastCuts.current);
 player.current?.seekTo(0);setP(x=>({...x,reason:null,...cut}))
 }
 const [last,setLast]=useState(null),[sent,setSent]=useState(false);
 const rendering=job?.status==='rendering';
 const [loaded,setLoaded]=useState(false);
 useEffect(()=>{Promise.allSettled([ready,document.fonts.load("100px Anton"),...[['Condensed','oswald'],['Display','bodoni-moda'],['Sleeve','josefin-sans']].map(async ([family,file])=>{
 const face=await new FontFace(family,'url(./type/'+file+'.woff2)').load();document.fonts.add(face)
 })]).then(()=>setLoaded(true))},[]);
 const [keepCut,setKeepCut]=useState(true);
 const [online,setOnline]=useState(true);
 const [autoExport,setAutoExport]=useState(false);
 const [demo,setDemo]=useState(false);
 const [suggestions,suggest]=useState([]);
 const [soundID,setSoundID]=useState(false),[token,setToken]=useState(''),[credit,setCredit]=useState('');
 const [artNote,note]=useState('');
 async function findArt(info,duration,keep,search=true){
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
 if(keep){note('Capa do arquivo');return info}
 if(info.images?.length&&await apply(info.images))return info;
 const item=search?await storeMatch(info,duration,suggest).catch(()=>null):null;
 if(!await apply(item?.images))note('Capa não encontrada. Confira artista e faixa ou importe uma imagem.');
 return item?{...info,...item}:info
 }
 async function identify(base,duration,start,bySound,keep,forceSound=false,analysis=audio?.analysis){
 let info=base;
 if(!forceSound&&(online||bySound)){
 setBusy('catalog');
 const match=await storeMatch(base,duration,suggest).catch(()=>null);
 if(match){
  suggest([]);setCredit(match.source);
  return await findArt({...base,...match},duration,keep,false)
 }
 }
 if(bySound&&token.trim()){
 const length=Math.min(12,duration);
 const offsets=samplePositions(analysis,duration,start);
 try{
 for(const [index,offset] of offsets.entries()){
 setBusy(index?'retrying':'identifying');
 const hit=await recognize(await vocalSamples(offset,length),token);
 if(hit){
  suggest([]);setCredit(hit.source);
  if(!keep)setP(x=>({...x,coverId:'',coverUrl:''}));
  const resolved=await findArt(hit,duration,keep);
  return {...resolved,title:hit.title,artist:hit.artist,source:hit.source}
 }
 }
 info={...base,source:'Sem correspondência pelo som. '+base.source};
 }catch(e){info={...base,source:(e.message.startsWith('AudD')?e.message:e.name==='TimeoutError'?'O serviço demorou. Tente de novo.':'Falha de conexão com o AudD.')+' '+base.source}}
 }
 if(!info.artist||!info.title)info={...info,source:info.source+' · confirme o artista e a faixa'};
 setCredit(info.source);
 if(!keep)note('Confira o nome da música ou importe uma capa.');
 return info
 }
 async function pickTrack(item){
  if(!audio||busy)return;
  suggest([]);autoCut.current=choice!=='all';pastCuts.current=[];
  setP(x=>({...x,artist:item.artist,title:item.title,album:item.album||'',coverUrl:'',coverId:''}));
  setCredit('Faixa escolhida por você');
  try{saveRecording(audio.signature,item)}catch{}
  try{await findArt(item,audio.duration,false)}finally{setBusy('')}
 }
 async function byName(){
 if(!audio||busy||!settings.title.trim())return;
 suggest([]);setError('');
 try{
 const info=await identify({artist:settings.artist.trim(),title:settings.title.trim(),source:'Sem correspondência segura. Confira o nome.'},audio.duration,0,false,false);
 if(info.artist&&info.title&&!info.source.startsWith('Sem correspondência')){
  autoCut.current=choice!=='all';pastCuts.current=[];
  setP(x=>({...x,artist:info.artist,title:info.title,album:info.album||'',year:info.year||x.year}));
  retry(n=>n+1)
 }
 }finally{setBusy('')}
 }
 async function artOnly(){
 if(!audio||busy)return;
 try{await findArt(settings,audio.duration,false)}finally{setBusy('')}
 }
 async function again(){
 if(!audio||busy)return;
 setError('');
 try{
 const id=await identify({title:settings.title,artist:settings.artist,source:'Confira o título e o artista.'},audio.duration,settings.start+(player.current?.getCurrentFrame()||0)/settings.fps-opening(settings).lead,true,false,true);
 setCredit(id.source);setOnline(true);
 if(id.artist!==settings.artist||id.title!==settings.title){
 autoCut.current=choice!=='all';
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
 const cut=videoCut(audio.analysis,audio.duration,cues.current,Number(choice));
 if(cut.start===settings.start&&cut.duration===settings.duration){setP(x=>({...x,reason:cut.reason}))}else{
 player.current?.seekTo(0);setP(x=>({...x,reason:null,...cut}));return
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
 const rows=await lookup(identity(settings.artist+' - '+settings.title,settings),audio.duration,controller.signal).catch(()=>[]);
 clearTimeout(stop);if(closed)return;
const shift=rows.some(r=>r.text.includes('<'))?0:syncShift(audio.analysis,rows);
 full=rows.map(r=>({...r,time:Math.max(0,r.time+shift)}));
 source='LRCLIB · frases sincronizadas'+(shift?' · ajuste '+Math.round(shift*1000)+' ms':'');
 }
 cues.current=full;
 if(autoCut.current&&full.length){
 autoCut.current=false;
 const cut=videoCut(audio.analysis,audio.duration,full,Number(choice));
 if(cut.start===settings.start&&cut.duration===settings.duration){setP(x=>({...x,reason:cut.reason}))}else{
 player.current?.seekTo(0);setP(x=>({...x,reason:null,...cut}));return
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
 const p=React.useMemo(()=>{
 const lines=audio?(settings.lines?.length?settings.lines:parseCaptions(settings.captionText)):[
 {time:0,end:1.8,text:'No ritmo da voz',rows:[{at:0,text:'No ritmo'},{at:.68,text:'da voz'}]},
 {time:1.8,end:2.6,text:'Som'},{time:2.6,end:3.35,text:'Som'},
 {time:3.35,end:5.6,text:'Deixa a batida chegar'},{time:5.6,end:7.4,text:'Sente o grave'}];
 const project=audio?{...settings,fixedSeconds:choice==='all'?null:Number(choice)}:{...settings,duration:7.4,lines};
 return {...project,plan,loaded,open:opening(project),typeCards:typePlan(lines,project.duration,settings.format==='wide')}
 },[settings,plan,loaded,audio,choice]);
 const player=useRef(null),audioInput=useRef(null),coverInput=useRef(null);
 useEffect(()=>{if(loaded&&!audio)player.current?.seekTo(p.open.leadFrames+Math.round(.97*p.fps))},[loaded]);
 useEffect(()=>{setJob(j=>j?.status==="rendering"?j:null)},[settings]);
 const set=(k,v)=>setP(x=>({...x,[k]:v}));
 const [width,height]=dimensions(p.format),frames=p.open.frames,clipTime=projectClock(p,frame).clipTime;
 useEffect(()=>{const ref=player.current;if(!ref)return;const time=({detail})=>setFrame(detail.frame),play=()=>setPlaying(true),pause=()=>setPlaying(false);ref.addEventListener('frameupdate',time);ref.addEventListener('play',play);ref.addEventListener('pause',pause);return()=>{ref.removeEventListener('frameupdate',time);ref.removeEventListener('play',play);ref.removeEventListener('pause',pause)}},[]);
 const load=async(type,file)=>{if(!file)return;setBusy(type);setError('');setJob(null);try{
 const result=await upload(type,file);player.current?.pause();player.current?.seekTo(0);
 if(type==='audio'){
 note('');suggest([]);
 const reference=await matches(file).catch(()=>false);result.reference=reference;
 const guide=reference?referenceLines(0,result.duration):[];
 const {start,duration,reason}=videoCut(result.analysis,result.duration,guide,60);
 autoCut.current=!reference;cues.current=guide;pastCuts.current=[];choose('60');
 const meta=await tags(file).catch(()=>({}));result.meta=meta;
 if(reference){Object.assign(meta,referenceMetadata);const videoUrl=URL.createObjectURL(file);
 try{meta.image=await jacket(videoUrl).catch(()=>null)}finally{URL.revokeObjectURL(videoUrl)}}
 const at=Math.max(0,(result.duration-12)*.43);
 const sample=await vocalSamples(at,Math.min(result.duration,12)).catch(()=>null);
 result.key=sample?await audioKey(sample).catch(()=>''):'';result.fp=sample?fingerprint(sample):'';
 result.signature=signature(result.analysis);
 const saved=!reference&&(recalled(result.key)||knownRecording(result.signature)||recallFingerprint(result.fp)||
  (online&&await recordingId(meta).catch(()=>null)));
 const base={...(reference?referenceMetadata:identity(file.name||result.name,saved||meta)),album:reference?referenceMetadata.album:(saved?.album||meta.album)};
 if(saved)base.source=saved.source;
 const allow=soundID&&!!token.trim();
 const id=reference?{...base,source:'Edição de referência'}:base;
 const {artist}=id;setCredit(id.source);
 const artFile=meta.image?await upload('cover',meta.image).catch(()=>null):null;
 setCover(artFile?'Capa da faixa':null);
 setDemo(false);setAudio(result);setP(x=>({...x,reason,offset:-.10,reference,year:id.year||meta.year,coverUrl:artFile?.url||'',coverId:artFile?.id||'',variant:0,audioId:result.id,audioUrl:result.url,analysis:result.analysis,start,duration,artist,album:base.album||'',title:id.title.slice(0,90),captionText:'',lines:[],layout:'record'}))
 if((allow||online)&&!(reference&&artFile)&&(reference||saved||base.source==='Metadados da faixa'&&!allow)){
 const resolved=await findArt(base,result.duration,!!artFile);
 setP(x=>({...x,artist:resolved.artist||x.artist,title:resolved.title||x.title,album:resolved.album||base.album||'',year:resolved.year||x.year}));
 }else if(!reference&&(allow||online)){
 const detected=await identify(base,result.duration,start||Math.min(30,result.duration*.28),allow,!!artFile,false,result.analysis);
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
 autoCut.current=choice!=='all';pastCuts.current=[];setP(x=>({...x,offset:0}));setError('');setAudio(x=>({...x,subtitles}));player.current?.seekTo(0)
 }catch(e){setError(e.message)}
 };
 const [draftStart,setDraftStart]=useState(null);
 useEffect(()=>setDraftStart(null),[audio,settings.start,choice]);
 function changeStart(){
  if(draftStart==null)return;
  autoCut.current=false;player.current?.seekTo(0);
  setP(x=>({...x,start:draftStart,reason:'Início escolhido por você'}));setDraftStart(null)
 }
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
 setP(x=>({...x,variant:(x.variant||0)+1,look:((x.look??0)+1)%11,captionEffect:({flow:'soft',soft:'lift',lift:'flow'})[x.captionEffect]}));
 player.current?.seekTo(0)
 }
 function remember(){
 try{if(audio.key)localStorage.setItem(audio.key,JSON.stringify({artist:p.artist.trim(),title:p.title.trim()}));rememberFingerprint(audio.fp,p);saveRecording(audio.signature,p);setCredit('Gravação salva neste navegador para reconhecer outros trechos.')}
 catch{setError('O navegador bloqueou o armazenamento local.')}
 }
 const auto=()=>{setP(x=>({...x,variant:(x.variant||0)+1,layout:'motion'}));player.current?.seekTo(0)};
 return <div className="studio simpleStudio">
 <style>{`.simpleStudio{max-width:1100px;margin:auto;padding:20px;display:block;height:auto;min-height:100vh}.simpleStudio header{position:static;display:flex;justify-content:space-between;margin-bottom:18px}.simpleStudio main{display:grid;grid-template-columns:minmax(230px,300px) minmax(0,1fr);height:auto;gap:20px}.simpleStudio .left,.simpleStudio .center{padding:16px;border:1px solid #ffffff18;border-radius:14px;overflow:visible;min-width:0}.simpleStudio .stage{min-height:0;padding:0;background:#101010}.simpleStudio label{display:block;margin:12px 0}.simpleStudio .media{width:100%}.simpleStudio details{margin:16px 0}.simpleStudio .styleChoice{display:flex;gap:8px}.simpleStudio .styleChoice button{flex:1;padding:14px 8px}.simpleStudio .styleChoice button[aria-pressed=true]{border:1px solid #e2c66a;background:#34342a}.simpleStudio .preview{margin:auto}.simpleStudio .delivery{margin-bottom:16px}@media(max-width:720px){.simpleStudio main{grid-template-columns:1fr}.simpleStudio .center{grid-row:1}.simpleStudio{padding:10px}}`}</style>
 <header><div className="brand">RAI MOTION <small style={{fontSize:11,color:"#d7bc77"}}>TIPOGRAFIA 6.1</small></div><button className="primary" disabled={blocked||!audio||!loaded} onClick={()=>render()}>Exportar MP4</button></header>
 <div className="delivery" role="status">{busy?'Preparando música e capa…':listening?voice:job?.status==='rendering'?'Exportando '+Math.floor(job.progress*100)+'%':audio?voice:'Reproduza a prévia ou importe sua música'} {last&&job?.status==="done"&&<a href={last.url} download={last.name}>Baixar MP4</a>}</div>
 <main><aside className="left"><h2>1. Música</h2><input ref={audioInput} type="file" hidden onChange={e=>{load('audio',e.target.files[0]);e.target.value=''}}/><button className="media" disabled={blocked} onClick={()=>audioInput.current.click()}>♫ {audio?'Trocar música':'Importar música'}</button>
 {audio&&<><p><b>{p.title}</b><br/>{p.artist}</p><small>{credit}</small><p>{p.coverUrl?<img src={p.coverUrl} alt="Capa do álbum" style={{width:100,borderRadius:5}}/>:'Capa oficial não encontrada'}</p><small>{artNote}</small></>}
 {audio&&suggestions.length>0&&<details open><summary>Qual é a gravação?</summary>
 {suggestions.map(item=><button key={item.id} disabled={blocked} style={{width:'100%',marginTop:5}} onClick={()=>pickTrack(item)}>{item.artist} — {item.title} {item.duration?formatTime(item.duration):''}</button>)}</details>}
 <h2>2. Estilo</h2><div className="styleChoice"><button aria-pressed={p.theme==='normal'} onClick={()=>setP(x=>({...x,theme:'normal',captionEffect:'type'}))}>Normal<br/><small>Contraste</small></button><button aria-pressed={p.theme==='roots'} onClick={()=>setP(x=>({...x,theme:'roots',layout:'record',captionEffect:'type',look:0}))}>Reggae<br/><small>Roots</small></button><button aria-pressed={p.theme==='surf'} onClick={()=>setP(x=>({...x,theme:'surf',layout:'record',captionEffect:'type',look:0}))}>Ondas<br/><small>Mar</small></button></div>
 <label>Estilo da letra
 <select value={p.captionEffect} onChange={e=>set('captionEffect',e.target.value)}>
 <option value="type">{p.theme==='roots'?'Reggae · letras em três cores':p.theme==='surf'?'Ondas · letra sobre o mar':'Normal · cortes e contornos'}</option>
 <option value="outline">Contorno · palavra por palavra</option>
 <option value="mono">Preto e branco · blocos</option>
 <option value="flow">Destaque · palavra final</option>
 <option value="soft">Discreta · frase pequena</option>
 <option value="lift">Impacto · duas linhas</option>
 </select></label>
 <label>Sincronia da letra · {Math.round((p.offset||0)*1000)} ms
 <input type="range" min="-1500" max="1500" step="10" value={Math.round((p.offset||0)*1000)} onChange={e=>set('offset',Number(e.target.value)/1000)}/>
 </label>
 <div style={{display:'flex',justifyContent:'space-between',alignItems:'center'}}><button onClick={()=>set('offset',Math.max(-1.5,(p.offset||0)-1/p.fps))}>−1 quadro</button><button onClick={()=>set('offset',0)}>Zerar</button><button onClick={()=>set('offset',Math.min(1.5,(p.offset||0)+1/p.fps))}>+1 quadro</button></div>
 <h2>3. Vídeo</h2><label>Formato<select value={p.format} onChange={e=>set('format',e.target.value)}><option value="vertical">Vertical · 9:16</option><option value="square">Quadrado · 1:1</option><option value="wide">Horizontal · 16:9</option></select></label><label>Duração<select disabled={!audio||blocked} value={choice} onChange={e=>selectCut(e.target.value)}><option value="15">15 segundos</option><option value="30">30 segundos</option><option value="60">1 minuto</option><option value="90">1 minuto e 30</option><option value="all">Faixa inteira</option></select></label>
 {audio&&choice!=='all'&&<section aria-label="Trecho da música">
 <strong>Vídeo de {formatTime(frames/p.fps)} · intro incluída</strong>
 <div><small>Trecho da faixa · {formatTime(Math.max(0,p.open.rawStart))} – {formatTime(Math.round(p.open.rawStart+frames/p.fps))}</small></div>
 {audio.duration<Number(choice)&&<small>A faixa é mais curta. O vídeo termina com o áudio.</small>}
 <p style={{margin:'4px 0 10px'}}><small>{p.duration>=audio.duration?'Faixa inteira':p.reason||'Energia, ritmo e melodia'}</small></p>
 {audio.duration>Number(choice)+3&&<div className="styleChoice">
 <button disabled={blocked||listening} onClick={()=>selectCut(choice)}>Melhor trecho</button>
 <button disabled={blocked||listening} onClick={()=>selectCut(choice,true)}>Outro trecho</button>
 </div>}
 {audio.duration>p.duration&&<><label>Escolher início · {formatTime(draftStart??p.start)}
 <input type="range" min="0" max={audio.duration-p.duration} step=".1" value={draftStart??p.start} onChange={e=>setDraftStart(Number(e.target.value))}/></label>
 <button disabled={draftStart==null||blocked} onClick={changeStart}>Usar este trecho</button></>}
 </section>}
 {audio&&!p.artist&&<p><small>Sem artista confirmado. Busque pelo nome ou use o reconhecimento pelo áudio com a sua chave AudD.</small></p>}
 <details><summary>Identificar música ou corrigir letra</summary><label>Artista<input value={p.artist} onChange={e=>set('artist',e.target.value)}/></label><label>Título<input value={p.title} onChange={e=>set('title',e.target.value)}/></label><button disabled={!audio||blocked||!p.title.trim()} onClick={byName}>Buscar pelo nome</button><button disabled={!audio||blocked||!p.title.trim()||!p.artist.trim()} onClick={remember}>Lembrar desta faixa</button><button disabled={!audio||blocked} onClick={artOnly}>Buscar capa</button><input ref={coverInput} type="file" hidden accept="image/*" onChange={e=>load('cover',e.target.files[0])}/><button onClick={()=>coverInput.current.click()}>Importar capa</button><button disabled={!audio||blocked||listening} onClick={()=>{setOnline(true);retry(n=>n+1)}}>Buscar letra novamente</button><label>Importar LRC/SRT<input type="file" accept=".lrc,.srt" onChange={importSubs}/></label><textarea rows={5} value={p.captionText} onChange={e=>setP(x=>({...x,captionText:e.target.value,lines:[]}))}/><label>Chave AudD (opcional)<input type="password" value={token} onChange={e=>{setToken(e.target.value);setSoundID(false)}}/></label><label><input type="checkbox" disabled={!token.trim()} checked={soundID&&!!token.trim()} onChange={e=>setSoundID(e.target.checked)}/> Se a busca falhar, enviar até dois trechos de 12 s ao AudD por música nesta sessão. Pode consumir cota.</label><button disabled={!audio||blocked||!token.trim()} onClick={()=>{if(confirm('Enviar até dois trechos de 12 s ao AudD? Pode consumir cota.'))again()}}>Reconhecer pelo áudio</button></details></aside>
 <section className="center"><div className="stage"><div className="preview" style={{aspectRatio:width+'/'+height,width:width>height?'100%':'min(100%, 48vh)'}}><Player ref={player} component={Scene} inputProps={{project:p}} durationInFrames={frames} compositionWidth={width} compositionHeight={height} fps={p.fps} style={{width:'100%',height:'100%'}} loop acknowledgeRemotionLicense/></div></div><div className="transport"><button onClick={()=>player.current?.toggle()}>{playing?'Pausar':'Reproduzir'}</button><span>{formatTime(frame/p.fps)} / {formatTime(frames/p.fps)}</span></div><input aria-label="Posição" type="range" min="0" max={frames-1} value={Math.min(frame,frames-1)} onChange={e=>player.current?.seekTo(+e.target.value)}/>{error&&<p role="alert">{error}</p>}</section>
 </main><footer><span>RAI MOTION · Tipografia 6.1</span><span>Processamento no navegador</span></footer>
 </div>
}
createRoot(document.getElementById('root')).render(<App/>);
