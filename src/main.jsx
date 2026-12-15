import React,{useState,useRef,useEffect} from 'react';
import {createRoot} from 'react-dom/client';
import {Player} from '@remotion/player';
import {Audio,useCurrentFrame,useVideoConfig} from 'remotion';
import {upload,art,encode} from './browser.js';
import {paint} from './paint.js';
import {initial,palettes,dimensions} from './model.js';
import './style.css';
import {direct,names} from './director.js';
import {ready,urls} from './photos.js';
function Scene({project}){
 const frame=useCurrentFrame(),{width,height,fps}=useVideoConfig(),ref=useRef(null);
 React.useLayoutEffect(()=>paint(ref.current.getContext('2d'),project,frame,art()),[project,frame]);
 return <><canvas ref={ref} width={width} height={height}/>{project.audioUrl&&<Audio src={project.audioUrl} trimBefore={Math.round(project.start*fps)}/>}</>
}
function App(){
 const [settings,setP]=useState(initial),[audio,setAudio]=useState(null),[cover,setCover]=useState(null),[busy,setBusy]=useState(''),[error,setError]=useState(''),[job,setJob]=useState(null),[frame,setFrame]=useState(0),[playing,setPlaying]=useState(false);
 const [loaded,setLoaded]=useState(false);
 useEffect(()=>{ready.then(()=>setLoaded(true))},[]);
 const plan=React.useMemo(()=>direct(settings),[settings.analysis,settings.start,settings.duration,settings.variant]);
 const p=React.useMemo(()=>({...settings,plan,loaded}),[settings,plan,loaded]);
 const player=useRef(null),audioInput=useRef(null),coverInput=useRef(null);
 useEffect(()=>{setJob(null)},[settings]);
 const set=(k,v)=>setP(x=>({...x,[k]:v}));
 const [width,height]=dimensions(p.format),frames=Math.max(1,Math.round(p.duration*p.fps));
 useEffect(()=>{const ref=player.current;if(!ref)return;const time=({detail})=>setFrame(detail.frame),play=()=>setPlaying(true),pause=()=>setPlaying(false);ref.addEventListener('frameupdate',time);ref.addEventListener('play',play);ref.addEventListener('pause',pause);return()=>{ref.removeEventListener('frameupdate',time);ref.removeEventListener('play',play);ref.removeEventListener('pause',pause)}},[]);
 const load=async(type,file)=>{if(!file)return;setBusy(type);setError('');setJob(null);try{
 const result=await upload(type,file);player.current?.pause();player.current?.seekTo(0);
 if(type==='audio'){setAudio(result);setP(x=>({...x,layout:"motion",variant:0,audioId:result.id,audioUrl:result.url,analysis:result.analysis,start:0,duration:Math.min(x.duration,result.duration),title:x.title==='Late Tide'?result.name.replace(/\.[^.]+$/,'').slice(0,60):x.title}))}
 else{setCover(file.name);setP(x=>({...x,coverId:result.id,coverUrl:result.url}))}
 }catch(e){setError(e.message)}finally{setBusy('')}};
 const changeStart=v=>setP(x=>({...x,start:v,duration:Math.min(x.duration,Math.max(1,(audio?.duration??60)-v))}));
 const render=async()=>{setError('');setJob({status:'rendering',progress:0});player.current?.pause();try{
 const url=await encode(p,progress=>setJob({status:'rendering',progress}));setJob({status:'done',url});
 }catch(e){setError(e.message);setJob(null)}};
 useEffect(()=>()=>{if(job?.url)URL.revokeObjectURL(job.url)},[job?.url]);
 const waveform=Array.from({length:120},(_,i)=>{const a=p.analysis;if(!a?.levels?.length)return .12+Math.abs(Math.sin(i*1.9)*Math.cos(i*.13))*.48;const index=Math.min(a.levels.length-1,Math.floor((p.start+p.duration*i/119)*a.rate));return Math.max(.035,a.levels[index][0])});
 const formatTime=s=>Math.floor(s/60)+':'+String(Math.floor(s)%60).padStart(2,'0');
 const blocked=!!busy||job?.status==="rendering";
 const auto=()=>{setP(x=>({...x,variant:(x.variant||0)+1,layout:'motion'}));player.current?.seekTo(0)};
 return <div className="studio">
 <header><div className="brand"><span className="brandmark"><i/><i/><i/></span><div>RAI<span> MOTION</span><small>STUDIO</small></div></div><span className="workspace-name">{p.title} <span className="live-dot"/> Local</span><button className="primary" disabled={blocked||!loaded} onClick={render}>{job?.status==='rendering'?'Renderizando…':'Exportar MP4 ↗'}</button></header>
 <main inert={job?.status==="rendering"?"":undefined}>
 <aside className="left"><h2>Mídia e estilo</h2><div className="section"><h3>MÍDIA</h3>
 <input ref={audioInput} type="file" accept="audio/*,.mp3,.wav,.m4a,.flac,.ogg" hidden onChange={e=>load('audio',e.target.files[0])}/>
 <button disabled={blocked} className="media" onClick={()=>audioInput.current.click()}><span className="media-icon">♫</span><span><b>{busy==='audio'?'Analisando…':audio?audio.name:'Importar música'}</b><small>{audio?formatTime(audio.duration)+' · '+(audio.analysis.bpm?audio.analysis.bpm+' BPM estimado':'Ritmo analisado'):'MP3, WAV, M4A'}</small></span><em>+</em></button>
 <input ref={coverInput} type="file" accept="image/*" hidden onChange={e=>load('cover',e.target.files[0])}/>
 <button disabled={blocked} className="media" onClick={()=>coverInput.current.click()}>{p.coverUrl?<img className="thumb" src={p.coverUrl}/>:<span className="media-icon">▧</span>}<span><b>{busy==='cover'?'Importando…':cover||'Importar capa'}</b><small>JPG, PNG, WEBP</small></span><em>+</em></button>
 </div><div className="section"><h3>IDENTIDADE</h3><label>Faixa<input value={p.title} maxLength={60} onChange={e=>set('title',e.target.value)}/></label><label>Artista<input value={p.artist} maxLength={60} onChange={e=>set('artist',e.target.value)}/></label></div>
 <div className="section"><h3>COR DE DESTAQUE</h3><div className="presets">{Object.entries(palettes).map(([key,c])=><button key={key} className={'preset '+(p.theme===key?'selected':'')} onClick={()=>set('theme',key)}><span style={{background:'linear-gradient(135deg,'+c.bg+','+c.warm+')'}}><i style={{background:c.accent}}/></span>{c.name}</button>)}</div><button className="secondary auto" onClick={auto} disabled={!audio||blocked}>✦ Variar seleção de fotos</button></div></aside>
 <section className="center"><div className="viewport-top"><span>MONITOR</span><span>{width} × {height} <i/> {p.fps} FPS</span></div><div className="stage"><div className="preview" style={{aspectRatio:width+'/'+height,maxWidth:'100%',width:width>height?'100%':width===height?'min(100%, 52vh)':'min(100%, 29.5vh)'}}><Player ref={player} component={Scene} inputProps={{project:p}} durationInFrames={frames} compositionWidth={width} compositionHeight={height} fps={p.fps} style={{width:'100%',height:'100%'}} loop acknowledgeRemotionLicense /></div></div>
 <div className="transport"><span>{formatTime(frame/p.fps)} / {formatTime(p.duration)}</span><div><button aria-label="Início" onClick={()=>player.current?.seekTo(0)}>│◀</button><button aria-label={playing?'Pausar':'Reproduzir'} className="play" onClick={()=>player.current?.toggle()}>{playing?'Ⅱ':'▶'}</button><button aria-label="Fim" onClick={()=>player.current?.seekTo(frames-1)}>▶│</button></div><span>{p.format==='vertical'?'9:16':p.format==='square'?'1:1':'16:9'}</span></div>
 <div className="timeline"><div className="timeline-head"><b>Linha do tempo</b><span>{audio?'ÁUDIO ANALISADO':'SEM ÁUDIO'}</span></div><div className="ticks">{Array.from({length:6},(_,i)=><span key={i}>{formatTime(p.duration*i/5)}</span>)}</div>{p.layout==='motion'&&<div className="clips">{plan.map(({at,end,name,photo},i)=><button key={at} title={name+' · '+names[photo]+' · '+at.toFixed(2)+' s'} style={{flexGrow:end-at,backgroundImage:'linear-gradient(#08080f30,#090a10bb),url('+urls[photo]+')'}} className={frame/p.fps>=at&&frame/p.fps<end?'active':''} onClick={()=>player.current?.seekTo(Math.min(frames-1,Math.ceil((at+.16)*p.fps)))}>{name}</button>)}</div>}<div className="wave" onClick={e=>{const r=e.currentTarget.getBoundingClientRect();player.current?.seekTo(Math.min(frames-1,Math.round((e.clientX-r.left)/r.width*(frames-1))))}}><div className="bars">{waveform.map((h,i)=><i key={i} style={{height:h*100+'%'}}/>)}</div><div className="playhead" style={{left:100*frame/Math.max(1,frames-1)+'%'}}/></div><input aria-label="Posição da prévia" className="scrub" type="range" min="0" max={frames-1} value={Math.min(frame,frames-1)} onChange={e=>player.current?.seekTo(+e.target.value)}/></div>
 {error&&<p role="alert" className="error">{error}</p>}
 {job&&<div className="render-status">{job.status==='done'?<><strong>Vídeo pronto</strong><a className="primary" href={job.url} download="rai-motion.mp4">Baixar MP4</a></>:job.status==='error'?<span role="alert" className="error">{job.error}</span>:<><span>Renderizando {Math.round(job.progress*100)}%</span><progress max={1} value={job.progress}/></>}</div>}
 </section>
 <aside className="right"><h2>Inspetor</h2><div className="section"><h3>COMPOSIÇÃO</h3><label>Formato<select value={p.format} onChange={e=>set('format',e.target.value)}><option value="vertical">Vertical · 9:16</option><option value="square">Quadrado · 1:1</option><option value="wide">Horizontal · 16:9</option></select></label><label>Modelo<select value={p.layout} onChange={e=>set('layout',e.target.value)}><option value="motion">Montagem musical</option><option value="record">Vinil 3D</option><option value="type">Tipografia cinética</option></select></label><label>Quadros por segundo<select value={p.fps} onChange={e=>set('fps',+e.target.value)}><option>30</option><option>60</option></select></label></div>
 <div className="section"><h3>RECORTE</h3><label>Início (segundos)<input type="number" min="0" max={Math.max(0,(audio?.duration??60)-1)} step=".1" value={p.start} onChange={e=>changeStart(Math.max(0,Math.min(+(e.target.value),Math.max(0,(audio?.duration??60)-1))))}/></label><label>Duração (segundos)<input type="number" min="1" max={Math.min(60,(audio?.duration??60)-p.start)} step=".1" value={p.duration} onChange={e=>set('duration',Math.max(1,Math.min(+e.target.value,60,(audio?.duration??60)-p.start)))}/></label></div>
 <div className="section"><h3>MOVIMENTO</h3><label>Reação à música <span className="number">{Math.round(p.intensity*100)}%</span><input type="range" min="0" max="1.5" step=".05" value={p.intensity} onChange={e=>set('intensity',+e.target.value)}/></label><label className="check"><input type="checkbox" checked={p.grain} onChange={e=>set('grain',e.target.checked)}/> Grão de filme</label></div>
 <div className="section"><h3>LETRAS / FRASES</h3><textarea rows={5} placeholder={'0 | Primeira frase\n3.5 | Segunda frase'} value={p.captionText} onChange={e=>set('captionText',e.target.value)}/><small>Use segundos do recorte. Sem frases, o vídeo mostra o título e o artista.</small></div></aside>
 </main><footer><span>RAI MOTION · v0.4</span><span>Processamento no navegador</span></footer>
 </div>
}
createRoot(document.getElementById('root')).render(<App/>);
