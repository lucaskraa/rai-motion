import {trimPadding} from './presentation.js';
import {mediaType,decodeAiff,pcmWave} from './media.js';
import {analyze} from '../server/analysis.mjs';
import {dimensions} from './model.js';
import {paint} from './paint.js';
import {projectClock} from './clock.js';
let audio,cover;
export function art(){return cover}
export async function upload(type,file){
 if(type==='cover'){
 const image=await createImageBitmap(file);cover?.close();cover=image;
 return {url:URL.createObjectURL(file),id:file.name};
 }
 const ctx=new AudioContext({sampleRate:48000});
 try{
 if(!file.size)throw Error('Arquivo vazio. Selecione um áudio ou vídeo com som.');
 const bytes=await file.arrayBuffer(),mime=mediaType(bytes);
 let decoded,playback=file;
 if(mime==='audio/aiff'){
 try{decoded=decodeAiff(ctx,bytes)}catch{}
 }
 if(!decoded){
 try{decoded=await ctx.decodeAudioData(bytes)}
 catch{throw Error('Não consegui decodificar o som. Verifique se há uma faixa de áudio e tente WAV PCM ou MP3.')}
 }
 if(!decoded.length)throw Error('Nenhum som decodificado.');
 if(mime==='audio/aiff'||!file.type||!new Audio().canPlayType(file.type)||file.type.startsWith('video/')){
 playback=pcmWave(decoded)
 }
 const mono=new OfflineAudioContext(1,Math.ceil(decoded.duration*22050),22050);
 const src=mono.createBufferSource();src.buffer=decoded;src.connect(mono.destination);src.start();
 const samples=(await mono.startRendering()).getChannelData(0);
 const analysis=analyze(samples);audio=decoded;cover?.close();cover=null;
 return {name:file.name,id:file.name,url:URL.createObjectURL(playback),duration:decoded.duration,analysis};
 }finally{await ctx.close()}
}
let registered=false;
export async function encode(p,progress){
 const {Output,BufferTarget,Mp4OutputFormat,CanvasSource,AudioBufferSource,canEncodeAudio,canEncodeVideo}=await import('mediabunny');
 const [width,height]=dimensions(p.format),fps=p.fps,count=p.open?.frames??Math.round(p.duration*fps);
 const canvas=document.createElement('canvas');canvas.width=width;canvas.height=height;
 const ctx=canvas.getContext('2d',{alpha:false});
 const bitrate=fps===60?26000000:18000000;
 if(!await canEncodeVideo('avc',{width,height,bitrate}))throw Error('Este navegador não codifica H.264. Abra no Chrome ou Edge atualizado no computador.');
 const target=new BufferTarget(),out=new Output({format:new Mp4OutputFormat(),target});
 const video=new CanvasSource(canvas,{codec:'avc',bitrate});out.addVideoTrack(video,{frameRate:fps});
 let sound,clip;
 if(audio&&p.audioUrl){
 if(!registered&&!await canEncodeAudio('aac')){(await import('@mediabunny/aac-encoder')).registerAacEncoder();registered=true}
 sound=new AudioBufferSource({codec:'aac',bitrate:audio.numberOfChannels===1?128000:192000});out.addAudioTrack(sound);
 const rate=audio.sampleRate,offset=Math.round(rate*projectClock(p,0).sourceTime);
 clip=new AudioBuffer({length:Math.round(count*rate/fps),sampleRate:rate,numberOfChannels:Math.min(2,audio.numberOfChannels)});
 for(let i=0;i<clip.numberOfChannels;i++)clip.copyToChannel(audio.getChannelData(i).subarray(Math.max(0,offset),offset+clip.length),i,Math.max(0,-offset));
 }
 await out.start();
 try{
 async function addSound(){
 if(!sound)return;
 const rate=clip.sampleRate;
 for(let i=0;i<clip.length;i+=rate){
 const part=new AudioBuffer({sampleRate:rate,length:Math.min(rate,clip.length-i),numberOfChannels:clip.numberOfChannels});
 for(let ch=0;ch<part.numberOfChannels;ch++)part.copyToChannel(clip.getChannelData(ch).subarray(i,i+part.length),ch);
 await sound.add(part)
 }
 }
 let lastProgress=performance.now();
 const frames=async()=>{for(let i=0;i<count;i++){
 paint(ctx,p,i,cover);await video.add(i/fps,1/fps);
 if(i%5===0){lastProgress=performance.now();progress(.99*i/count);await new Promise(r=>setTimeout(r,0))}
 }};
 let watchdog;
 const protect=new Promise((_,reject)=>{
 watchdog=setInterval(()=>{
 if(performance.now()-lastProgress>60000)reject(Error('Exportação sem resposta. Tente um trecho menor ou 30 FPS.'))
 },5000)
 });
 try{
 await Promise.race([Promise.all([addSound(),frames()]),protect]);
 progress(.999);
 await Promise.race([out.finalize(),protect])
 }finally{clearInterval(watchdog)}
 return URL.createObjectURL(new Blob([trimPadding(target.buffer,count/fps)],{type:'video/mp4'}));
 }catch(e){void out.cancel().catch(()=>{});throw e}
}
export async function vocalSamples(start,duration){
 const ctx=new OfflineAudioContext(1,Math.ceil(duration*16000),16000);
 const source=ctx.createBufferSource();source.buffer=audio;
 const filter=ctx.createBiquadFilter();filter.type='highpass';filter.frequency.value=115;
 source.connect(filter).connect(ctx.destination);source.start(0,start,duration);
 return (await ctx.startRendering()).getChannelData(0).slice();
}
