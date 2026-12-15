import React,{useEffect,useRef} from 'react';
import {looks,look} from './looks.js';
import {drawCaption} from './caption.js';
function Sample({index,custom}){
 const ref=useRef(null);
 useEffect(()=>{
 const canvas=ref.current,c=canvas.getContext('2d'),p={look:index,custom,layout:'kinetic',fps:30,intensity:1,grain:true};
 let visible=true;
 const observer=new IntersectionObserver(([entry])=>{visible=entry.isIntersecting});
 observer.observe(canvas);
 const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
 const draw=()=>{
 if(!visible||document.hidden)return;
 const t=reduce?.6:performance.now()/1000%2.6;
 c.fillStyle=look(p).bg;c.fillRect(0,0,320,150);
 drawCaption(c,p,{stage:'lyric',i:0,t,start:0,end:2.6,next:2.6,sig:{energy:.6},effect:'rise',words:[{value:'Maré'}]},160,75,290,116)
 };
 draw();const id=setInterval(draw,reduce?1000:66);
 return ()=>{clearInterval(id);observer.disconnect()}
 },[index,custom]);
 return <canvas aria-hidden="true" width="320" height="150" ref={ref}/>
}
export function Styles({p,set}){
 const s=look(p),edit=(key,value)=>set('custom',{...p.custom,[key]:value});
 return <section className="stylePanel"><h3>ESTILO DA LETRA</h3>
 <select aria-label="Estilo da letra" value={p.look??0} onChange={e=>set('look',Number(e.target.value))}>{looks.map(([name],i)=><option key={name} value={i}>{name}</option>)}</select>
 <div className="styleGrid">{looks.map(([name],i)=><button key={name} aria-pressed={(p.look??0)===i} onClick={()=>set('look',i)}><Sample index={i} custom={i===11?p.custom:null}/>{name}</button>)}</div>
 {p.look===11&&<div>
 <label>Fonte<select value={s.font} onChange={e=>edit('font',e.target.value)}>{[...new Set(looks.map(a=>a[1]))].map(f=><option key={f} value={f}>{f.split(',')[0]}</option>)}</select></label>
 <label>Movimento<select value={s.move} onChange={e=>edit('move',e.target.value)}>{looks.slice(0,11).map(a=><option key={a[4]} value={a[4]}>{a[0]}</option>)}</select></label>
 <label>Alinhamento<select value={s.align} onChange={e=>edit('align',e.target.value)}><option value="left">Esquerda</option><option value="center">Centro</option><option value="right">Direita</option></select></label>
 {['ink','bg'].map(k=><label key={k}>{k==='ink'?'Texto':'Fundo'}<input type="color" value={s[k]} onChange={e=>edit(k,e.target.value)}/></label>)}
 {[[ 'size','Tamanho',.45,1.3,.05],['y','Altura',.35,.65,.01],['outline','Contorno',0,.12,.01],['space','Espaçamento',0,8,.5]].map(([k,label,min,max,step])=><label key={k}>{label}<input type="range" min={min} max={max} step={step} value={s[k]} onChange={e=>edit(k,+e.target.value)}/></label>)}
 <label className="check"><input type="checkbox" checked={s.shadow} onChange={e=>edit('shadow',e.target.checked)}/> Sombra</label>
 </div>}
 </section>
}
