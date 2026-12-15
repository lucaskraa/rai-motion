import express from 'express';
import multer from 'multer';
import {randomUUID} from 'node:crypto';
import {mkdir,rm,readFile,stat} from 'node:fs/promises';
import {resolve,basename} from 'node:path';
import {fileURLToPath} from 'node:url';
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {bundle} from '@remotion/bundler';
import {selectComposition,renderMedia} from '@remotion/renderer';
import {analyze} from './analysis.mjs';
import {initial,palettes,dimensions} from '../src/model.js';
const run=promisify(execFile),root=fileURLToPath(new URL('../',import.meta.url)),data=resolve(root,'.renders');
await mkdir(data,{recursive:true});
const port=Number(process.env.PORT||8787),origin='http://127.0.0.1:'+port;
const app=express(),jobs=new Map(),audioInfo=new Map();
const upload=multer({dest:data,limits:{fileSize:100*1024*1024,files:1}});
const ffmpeg=process.env.FFMPEG_PATH||'ffmpeg';
const ffprobe=process.env.FFPROBE_PATH||'ffprobe';
app.use(express.json({limit:'2mb'}));
app.use('/media',express.static(data,{index:false,dotfiles:'deny'}));
app.get('/api/health',(_,res)=>res.json({ok:true}));
function asyncRoute(fn){return (req,res,next)=>Promise.resolve(fn(req,res,next)).catch(next)}
app.post('/api/audio',upload.single('file'),asyncRoute(async(req,res)=>{
 if(!req.file)throw Error('Selecione um arquivo de áudio.');
 const id=randomUUID(),target=resolve(data,id+'.m4a');
 try{
  const {stdout}=await run(ffprobe,['-v','error','-show_entries','format=duration','-of','default=nw=1:nk=1',req.file.path]);
  const duration=Number(stdout);if(!Number.isFinite(duration)||duration<=0||duration>600)throw Error('Áudio deve ter até 10 minutos.');
  await run(ffmpeg,['-v','error','-y','-i',req.file.path,'-vn','-c:a','aac','-b:a','192k',target]);
  const {stdout:pcm}=await run(ffmpeg,['-v','error','-i',target,'-f','f32le','-ac','1','-ar','22050','pipe:1'],{encoding:'buffer',maxBuffer:60*1024*1024});
  const samples=new Float32Array(pcm.length/4);for(let i=0;i<samples.length;i++)samples[i]=pcm.readFloatLE(i*4);
  const analysis=analyze(samples);audioInfo.set(id,{duration,analysis});
  res.json({id,url:'/media/'+id+'.m4a',duration,analysis,name:basename(req.file.originalname)});
 }catch(e){await rm(target,{force:true});throw e}finally{await rm(req.file.path,{force:true})}
}));
app.post('/api/cover',upload.single('file'),asyncRoute(async(req,res)=>{
 if(!req.file)throw Error('Selecione uma imagem.');
 const id=randomUUID(),target=resolve(data,id+'.jpg');
 try{await run(ffmpeg,['-v','error','-y','-i',req.file.path,'-frames:v','1','-vf','scale=1024:1024:force_original_aspect_ratio=increase,crop=1024:1024','-q:v','2',target]);res.json({id,url:'/media/'+id+'.jpg'})}
 catch(e){await rm(target,{force:true});throw e}finally{await rm(req.file.path,{force:true})}
}));
const validId=x=>typeof x==='string'&&/^[a-f0-9-]{36}$/.test(x);
async function validate(raw){
 const p={...initial};
 for(const key of ['title','artist','captionText'])p[key]=String(raw[key]??initial[key]).slice(0,key==='captionText'?3000:60);
 p.theme=Object.hasOwn(palettes,raw.theme)?raw.theme:'roots';p.layout=raw.layout==='type'?'type':'record';
 p.format=['vertical','square','wide'].includes(raw.format)?raw.format:'vertical';
 p.fps=raw.fps===60?60:30;p.duration=Math.min(60,Math.max(1,Number(raw.duration)||15));p.start=Math.max(0,Number(raw.start)||0);
 p.intensity=Math.max(0,Math.min(1.5,Number(raw.intensity)||0));p.grain=!!raw.grain;
 if(validId(raw.audioId)){
  const info=audioInfo.get(raw.audioId);if(!info)throw Error('Importe novamente o áudio após reiniciar o servidor.');
  p.audioId=raw.audioId;p.audioUrl=origin+'/media/'+p.audioId+'.m4a';p.analysis=info.analysis;
  p.start=Math.min(p.start,Math.max(0,info.duration-1));p.duration=Math.max(1,Math.min(p.duration,info.duration-p.start));
 }
 if(validId(raw.coverId)){await stat(resolve(data,raw.coverId+'.jpg'));p.coverId=raw.coverId;p.coverUrl=origin+'/media/'+p.coverId+'.jpg'}
 return p;
}
let bundling;
app.post('/api/render',asyncRoute(async(req,res)=>{
 if([...jobs.values()].some(x=>x.status==='rendering'))return res.status(409).json({error:'Já existe uma exportação em andamento.'});
 const project=await validate(req.body||{}),id=randomUUID(),job={id,status:'rendering',progress:0};
 jobs.set(id,job);res.status(202).json(job);
 try{
  bundling??=bundle({rspack:true,entryPoint:resolve(root,'src/remotion.jsx'),onProgress:p=>{job.progress=p/100*.12}}).catch(e=>{bundling=null;throw e});
  const serveUrl=await bundling,inputProps={project};
  const browserExecutable=process.env.CHROME_PATH||null;
  const chromiumOptions={gl:'swangle'};
  const composition=await selectComposition({serveUrl,id:'RaiMotion',inputProps,browserExecutable,chromiumOptions});
  const outputLocation=resolve(data,id+'.mp4');
  await renderMedia({composition,serveUrl,codec:'h264',outputLocation,inputProps,browserExecutable,chromiumOptions,concurrency:2,crf:19,onProgress:({progress})=>{job.progress=.14+progress*.84}});
  await run(ffprobe,['-v','error','-show_entries','format=duration','-of','json',outputLocation]);
  job.status='done';job.progress=1;job.url='/media/'+id+'.mp4';
 }catch(e){console.error(e);job.status='error';job.error=e.message;await rm(resolve(data,id+'.mp4'),{force:true})}
}));
app.get('/api/render/:id',(req,res)=>{const job=jobs.get(req.params.id);if(!job)return res.status(404).json({error:'Exportação não encontrada.'});res.json(job)});
app.use(express.static(resolve(root,'dist')));
app.use((err,req,res,next)=>{console.error(err.message);res.status(400).json({error:err.message||'Erro no processamento.'})});
app.listen(port,'127.0.0.1',()=>console.log('RAI MOTION: '+origin));
