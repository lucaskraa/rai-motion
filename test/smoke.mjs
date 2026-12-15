import assert from 'node:assert/strict';
import {spawn,execFileSync} from 'node:child_process';
import {readFile,writeFile,mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
const port=8791,origin='http://127.0.0.1:'+port;
const server=spawn(process.execPath,['server/index.mjs'],{env:{...process.env,PORT:String(port)},stdio:'inherit'});server.on('exit',(code,signal)=>console.log('Render server exited:',code,signal));
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const tmp=await mkdtemp(join(tmpdir(),'rai-test-'));
async function json(path,options){const r=await fetch(origin+path,options);const data=await r.json();assert.ok(r.ok,JSON.stringify(data));return data}
try{
 for(let i=0;i<60;i++){try{await json('/api/health');break}catch{await sleep(500)}}
 const wav=join(tmp,'beat.wav');execFileSync('ffmpeg',['-v','error','-f','lavfi','-i','sine=frequency=82:duration=3','-y',wav]);
 const file=new FormData();file.append('file',new Blob([await readFile(wav)],{type:'audio/wav'}),'test.wav');
 const audio=await json('/api/audio',{method:'POST',body:file});assert.ok(audio.analysis.levels.length>0);
 const jpg=join(tmp,'cover.jpg');execFileSync('ffmpeg',['-v','error','-f','lavfi','-i','color=c=orange:s=128x128','-frames:v','1','-y',jpg]);
 const img=new FormData();img.append('file',new Blob([await readFile(jpg)],{type:'image/jpeg'}),'cover.jpg');
 const cover=await json('/api/cover',{method:'POST',body:img});
 let job=await json('/api/render',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({audioId:audio.id,coverId:cover.id,title:'Smoke Test',artist:'RAI MOTION',duration:1,format:'square',fps:30,intensity:.8,theme:'roots',grain:true})});
 for(let i=0;i<240&&job.status==='rendering';i++){await sleep(1000);job=await json('/api/render/'+job.id);if(i%10===0)console.log('Render',job.progress)}
 assert.equal(job.status,'done',job.error);
 const mp4=join(tmp,'output.mp4');await writeFile(mp4,Buffer.from(await (await fetch(origin+job.url)).arrayBuffer()));
 const probe=JSON.parse(execFileSync('ffprobe',['-v','error','-show_streams','-show_format','-of','json',mp4]));
 assert.ok(probe.streams.some(s=>s.codec_name==='h264'&&s.width===1080&&s.height===1080));assert.ok(probe.streams.some(s=>s.codec_type==='audio'));assert.ok(Number(probe.format.duration)>=1);
 console.log('PASS: audio + cover + Remotion Three.js render + H.264/AAC MP4',job.url);
}finally{server.kill();await rm(tmp,{recursive:true,force:true})}
