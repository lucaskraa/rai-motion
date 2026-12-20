import {parseCaptions} from './model.js';
// When no timed lyrics exist, hold through the quiet lead-in.
function audioEntrance(p){
 const a=p.analysis;
 if(!a?.levels?.length||!a.rate)return 0;
 const from=Math.round((p.start||0)*a.rate),stop=Math.min(a.levels.length,from+Math.ceil(p.duration*a.rate));
 const span=Math.max(1,Math.round(.15*a.rate));
 let count=0;
 for(let i=from;i<stop;i++){
  count=a.levels[i][0]>.065?count+1:0;
  if(count>=span)return (i-from+1-span)/a.rate
 }
 return 0
}
export function opening(p){
 const lines=p.lines?.length?p.lines:parseCaptions(p.captionText);
 const first=lines.length?lines[0].time+(p.offset||0):Infinity;
 const fps=p.fps;
 const target=Math.max(2.05,Math.min(2.65,3.35*60/(p.analysis?.bpm||86)));
 const leadFrames=Math.max(0,Math.ceil((target-Math.min(lines[0]?.time??Infinity,p.duration))*fps));
 const lead=leadFrames/fps;
 const rawStart=p.start-lead;
 const frames=p.fixedSeconds?Math.round(Math.min(p.fixedSeconds,p.duration)*fps):leadFrames+Math.round(p.duration*fps);
 const cut=lines.length?Math.max(0,first+lead):Math.max(3.45,audioEntrance(p)+lead);
 const entrance=Math.min(cut,3.45,p.duration+lead);
 const beats=(p.analysis?.beats||[]).map(t=>t-rawStart).filter(t=>t>=1.42&&t<=entrance-.12);
 const drop=beats.reduce((best,t)=>best==null||Math.abs(t-1.86)<Math.abs(best-1.86)?t:best,null)??Math.min(1.91,entrance-.12);
 return {leadFrames,lead,rawStart,drop,cut,first:first+lead,frames,silent:Math.max(0,Math.round(-rawStart*fps)),trim:Math.max(0,Math.round(rawStart*fps))}
}
