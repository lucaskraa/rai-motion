import React,{useEffect,useMemo} from 'react';
import {AbsoluteFill,Audio,useCurrentFrame,useVideoConfig,interpolate} from 'remotion';
import {ThreeCanvas} from '@remotion/three';
import * as THREE from 'three';
import {useLoader} from '@react-three/fiber';
import {palettes,signals,parseCaptions} from './model.js';

function labelTexture(p,title,artist){
 const canvas=document.createElement('canvas');canvas.width=canvas.height=640;const c=canvas.getContext('2d');
 const g=c.createLinearGradient(0,0,640,640);g.addColorStop(0,p.bg);g.addColorStop(1,p.warm);c.fillStyle=g;c.fillRect(0,0,640,640);
 c.fillStyle=p.accent;c.beginPath();c.arc(320,260,155,0,Math.PI*2);c.fill();
 c.fillStyle=p.bg;
 for(let j=0;j<10;j++){c.beginPath();c.moveTo(0,280+j*24);for(let x=0;x<=640;x+=8)c.lineTo(x,280+j*24+Math.sin(x*.018+j*.65)*17);c.lineTo(640,300+j*24);c.lineTo(0,300+j*24);c.fill()}
 c.fillStyle=p.light;c.textAlign='center';c.font='bold 52px sans-serif';c.fillText(title.toUpperCase().slice(0,22),320,98,580);c.font='24px monospace';c.fillText(artist.toUpperCase().slice(0,32),320,570,570);
 const tex=new THREE.CanvasTexture(canvas);tex.colorSpace=THREE.SRGBColorSpace;return tex;
}
function ImportedCover({url}){const tex=useLoader(THREE.TextureLoader,url);tex.colorSpace=THREE.SRGBColorSpace;return <mesh position={[-.72,0,.151]}><planeGeometry args={[2.84,2.84]}/><meshBasicMaterial map={tex}/></mesh>}
function Record({p,frame,fps,s,project}){
 const t=frame/fps, strength=project.intensity;
 const texture=useMemo(()=>labelTexture(p,project.title,project.artist),[p,project.title,project.artist]);
 useEffect(()=>()=>texture.dispose(),[texture]);
 const grooves=useMemo(()=>Array.from({length:29},(_,i)=>.68+i*.043),[]);
 const f=project.format==='vertical'?.79:project.format==='square'?.91:1;
 return <group rotation={[.15+Math.sin(t*.71)*.13,Math.sin(t*.62)*.42,-.12+Math.sin(t*.41)*.14]} scale={f*(1+s.beat*.065*strength)}>
   <group position={[.77,-.1,-.15]} rotation={[Math.PI/2,0,t*.85]}>
    <mesh><cylinderGeometry args={[1.93,1.93,.075,96]}/><meshStandardMaterial color="#101215" roughness={.32} metalness={.65}/></mesh>
    {grooves.map((r,i)=><mesh key={i} rotation={[-Math.PI/2,0,0]} position={[0,.04,0]}><ringGeometry args={[r,r+.009,96]}/><meshBasicMaterial color={i%3===0?'#55574f':'#282a28'} side={THREE.DoubleSide}/></mesh>)}
    <mesh rotation={[-Math.PI/2,0,0]} position={[0,.045,0]}><circleGeometry args={[.61,64]}/><meshBasicMaterial map={texture} side={THREE.DoubleSide}/></mesh>
    <mesh rotation={[-Math.PI/2,0,0]} position={[0,.049,0]}><circleGeometry args={[.065,32]}/><meshBasicMaterial color="#252822"/></mesh>
   </group>
   <mesh position={[-.72,0,.08]}><boxGeometry args={[2.9,2.9,.12]}/><meshStandardMaterial color={p.bg} roughness={.85}/></mesh>
   <mesh position={[-.72,0,.15]}><planeGeometry args={[2.84,2.84]}/><meshBasicMaterial map={texture}/></mesh>{project.coverUrl&&<React.Suspense fallback={null}><ImportedCover url={project.coverUrl}/></React.Suspense>}
 </group>;
}
function Wave({p,t,s,intensity,j}){
 const geometry=useMemo(()=>new THREE.BufferGeometry(),[]);
 useEffect(()=>()=>geometry.dispose(),[geometry]);
 const points=Array.from({length:84},(_,i)=>new THREE.Vector3((i-41.5)*.13,Math.sin(i*.145+t*1.5+j*.53)*(.1+s.bass*.24*intensity),0));
 geometry.setFromPoints(points);
 return <line geometry={geometry} position={[0,j*.15,-j*.2]}><lineBasicMaterial color={j%3===0?p.accent:p.warm} transparent opacity={.28+j*.055}/></line>;
}
function Waves({p,t,s,intensity}){return <group rotation={[-.35,0,0]} position={[0,-1.8,-2]}>{Array.from({length:9},(_,j)=><Wave key={j} {...{p,t,s,intensity,j}}/>)}</group>}
export function Scene({project}){
 const frame=useCurrentFrame(),{fps,width,height,durationInFrames}=useVideoConfig(),t=frame/fps,p=palettes[project.theme]||palettes.roots;
 const sig=signals(project.analysis,project.start+t),progress=frame/Math.max(1,durationInFrames-1);
 const cut= Math.floor(t/4)%3;
 const cameraDrift=Math.sin(t*.8)*.09;
 const caption=parseCaptions(project.captionText).filter(x=>x.time<=t).at(-1);
 const landscape=width>height, scale=Math.min(width/1080,height/1080), pulse=sig.beat*project.intensity;
 const start=interpolate(frame,[0,Math.min(18,durationInFrames-1)||1],[.88,1],{extrapolateRight:'clamp'});

 const typeMode=project.layout==='type';
 return <AbsoluteFill style={{background:`radial-gradient(ellipse at 50% 36%, ${p.warm}77, transparent 52%), linear-gradient(145deg,${p.bg},#0b100e 83%)`,color:p.light,fontFamily:'Arial, Helvetica, sans-serif',overflow:'hidden'}}>
 {project.audioUrl&&<Audio src={project.audioUrl} trimBefore={Math.round(project.start*fps)}/>}
 <AbsoluteFill style={{opacity:.8,background:`repeating-linear-gradient(115deg, transparent 0 50px,${p.accent}0a 51px 52px)`}}/>
 <AbsoluteFill style={{opacity:start}}>
 <ThreeCanvas width={width} height={height} camera={{position:[0,0,8.8],fov:landscape?39:46}} gl={{antialias:true,alpha:true}}>
   <ambientLight intensity={1.9}/><directionalLight position={[3,4,5]} intensity={3.2} color={p.accent}/>
   <group position={[landscape?-2.1:0,landscape?.25:.75,cut===1?.25:0]} rotation={[0,cameraDrift+(cut===2?.2:0),0]}>
    {!typeMode&&<Record p={p} frame={frame} fps={fps} s={sig} project={project}/>}
   </group>
   <Waves p={p} t={t} s={sig} intensity={project.intensity}/>
 </ThreeCanvas>
 </AbsoluteFill>
 <div style={{position:'absolute',top:'6%',left:'8%',right:'8%',display:'flex',justifyContent:'space-between',alignItems:'center',fontSize:24*scale,fontWeight:800,letterSpacing:4*scale}}><span>RAI / MOTION</span><span style={{color:p.accent}}>● ON AIR</span></div>
 <div style={{position:'absolute',left:landscape?'53%':'9%',right:'9%',top:typeMode?'30%':landscape?'29%':'59%',transform:`translateY(${(1-start)*30}px) scale(${1+pulse*.035})`,transformOrigin:'left',opacity:start}}>
 <div style={{fontSize:23*scale,letterSpacing:5*scale,color:p.accent,fontWeight:700,marginBottom:15*scale}}>{project.artist.toUpperCase()}</div>
 <div style={{fontWeight:950,fontSize:(typeMode?128:100)*scale,lineHeight:.94,letterSpacing:-4*scale,overflowWrap:'anywhere',textTransform:'uppercase',textShadow:'0 6px 28px #0005'}}>{typeMode&&caption?caption.text:project.title}</div>
 {!typeMode&&caption&&<div style={{fontSize:33*scale,marginTop:25*scale,fontWeight:700}}>{caption.text}</div>}
 </div>
 <div style={{position:'absolute',bottom:'12%',left:'9%',right:'9%',height:75*scale,display:'flex',alignItems:'center',gap:5*scale}}>
 {sig.bands.map((v,i)=><div key={i} style={{flex:1,height:`${8+Math.min(92,v*90*project.intensity)}%`,background:i%7===0?p.warm:p.accent,borderRadius:2*scale,opacity:.85}}/>)}
 </div>
 <div style={{position:'absolute',bottom:'7%',left:'9%',right:'9%',fontSize:21*scale,letterSpacing:2*scale,display:'flex',flexDirection:'column',gap:12*scale}}>
 <div style={{height:3*scale,background:'#ffffff35'}}><div style={{height:'100%',width:`${progress*100}%`,background:p.accent}}/></div>
 <div style={{display:'flex',justifyContent:'space-between'}}><span>0:{String(Math.floor(t)).padStart(2,'0')}</span><span>SELECTA / VOL. 01</span></div>
 </div>
 {project.grain&&<AbsoluteFill style={{pointerEvents:'none',opacity:.13,background:'repeating-linear-gradient(0deg,#0000 0px,#0000 3px,#000 4px,#0000 5px)'}}/>}
 </AbsoluteFill>
}
