import React,{useState,useEffect} from 'react';
export function Folder({load,blocked}){
 const [dir,setDir]=useState(null),[files,setFiles]=useState([]),[info,status]=useState(''),[tick,refresh]=useState(0);
 useEffect(()=>{
 if(!dir)return;
 let cancelled=false,timer;
 async function scan(){
 try{
 const rows=[];
 for await(const entry of dir.values()){
 if(cancelled)return;
 if(entry.kind==='file'&&/\.(mp3|mp4|wav|m4a|flac|ogg|aac|opus|webm|mov|mkv|aiff?|aifc|m4v|oga|weba|caf|mpga|3gp)$/i.test(entry.name)){
 try{const f=await entry.getFile();if(f.size)rows.push(f)}catch{}
 }
 }
 if(cancelled)return;
 setFiles(rows.sort((a,b)=>b.lastModified-a.lastModified));
 status(rows.length+' arquivo(s) · '+new Date().toLocaleTimeString('pt-BR'))
 }catch{if(!cancelled){setFiles([]);status('Acesso perdido. Selecione a pasta novamente.');return}}
 if(!cancelled)timer=setTimeout(scan,6000)
 }
 scan();return()=>{cancelled=true;clearTimeout(timer)}
 },[dir,tick]);
 if(!window.showDirectoryPicker)return <small>Para acompanhar uma pasta, use Chrome ou Edge no computador.</small>;
 async function pick(){
 try{const d=await window.showDirectoryPicker({mode:'read',id:'raiMusic'});setFiles([]);setDir(d);status('Lendo pasta…');refresh(n=>n+1)}
 catch(e){if(e.name!=='AbortError')status('Escolha uma subpasta, como Downloads/RAI.')}
 }
 return <div className="folder">
 <button onClick={pick}>{dir?dir.name:'Acompanhar pasta'}</button>
 {dir&&<><button onClick={()=>refresh(n=>n+1)}>Atualizar</button><button aria-label="Desconectar pasta" onClick={()=>{setDir(null);setFiles([]);status('')}}>×</button></>}
 <small>{info||'Escolha uma subpasta de Downloads. Novos áudios aparecem aqui enquanto a aba estiver aberta.'}</small>
 {dir&&<div>{files.map(f=><button key={f.name} title={f.name} disabled={blocked} onClick={()=>load('audio',f)}>♫ {f.name}</button>)}</div>}
 </div>
}
