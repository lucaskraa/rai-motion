import {test} from 'node:test';
import assert from 'node:assert/strict';
import {phrases,excerpt,lookup} from '../src/lyrics.js';
import {direct} from '../src/director.js';
test('timestamps, pauses and non-vocal labels',()=>{
 const rows=phrases([{text:'[Music]',timestamp:[0,1]},{text:'o',timestamp:[1,1.2]},{text:'mar',timestamp:[1.2,1.65]},{text:'vem aí',timestamp:[3,4]}],5);
 assert.equal(rows.length,2);assert.equal(rows[0].text,'o mar');assert.equal(rows[0].words[1].at,1.2);assert.ok(rows[0].end<rows[1].time);
 const shot=direct({duration:5,start:0,lines:rows})[0];assert.ok([2,6,3].includes(shot.photo));assert.equal(shot.name,'Voz')
});
test('skip quiet intro',()=>assert.equal(excerpt({levels:[[0,0,0],[0,0,0],[1,1,1],[1,1,0]],beats:[2],rate:1},4,2),2));
import {lrc,suspicious,timed} from '../src/lyrics.js';
test('embedded timing and looping errors',()=>{
 assert.equal(timed(lrc('[00:05.10] uma onda\n[00:08.22] volta'),4,3)[0].text,'uma onda');
 assert.ok(suspicious([{text:'um dois tres quatro cinco '.repeat(9)}],18));
 assert.ok(!suspicious([{text:'um caminho na areia'}],5));
});
test('reject common transcription artifact',()=>assert.ok(suspicious([{text:'Thank you for watching!'}],10)));
import {subtitleRows} from '../src/lyrics.js';
test('SRT and LRC align to an excerpt including a phrase in progress',()=>{
 const rows=subtitleRows('1\r\n00:00:01,500 --> 00:00:03,900\r\nMar azul\r\n\r\n2\r\n00:00:05,000 --> 00:00:06,000\r\nOnda');
 assert.equal(rows[1].end,6);assert.equal(timed(rows,2,2)[0].time,0);assert.equal(subtitleRows('[00:02.20] Lua')[0].time,2.2);
});
import {compose} from '../src/kinetic.js';
test('Preserva o instante das palavras e agrupa pausas',()=>{
 const words=[{value:'Coração',at:0,end:.4},{value:'do',at:.7,end:.9},{value:'mar',at:.9,end:1.2}];
 const rows=compose(words,false);
 assert.deepEqual(rows.map(r=>r.text),['CORAÇÃO','DO MAR']);
 assert.deepEqual(rows.flatMap(r=>r.tokens),words)
});
import {candidate,identity,wav} from '../src/identify.js';
test('identidade e acentos',()=>{
 assert.equal(identity('01 - João – Canção (Clipe Oficial).mp3').artist,'João');
 assert.equal(identity('001.mp3',{albumartist:'João',title:'Mar'}).artist,'João');
 const item={trackName:'Canção',artistName:'João',duration:159};
 assert.equal(candidate([item],{title:'Cancao'},160).artist,'João');
 assert.equal(candidate([item,{...item,artistName:'Maria'}],{title:'Cancao'},160),null);
 assert.equal(candidate([{trackName:'Song',artistName:'Natiruts, Amani Kush',duration:180}],{title:'Song',artist:'Natiruts feat. Amani Kush'},180).artist,'Natiruts, Amani Kush');
 assert.equal(candidate([item],{title:'Cancao'},140),null)
});
test('trecho WAV de doze segundos',async()=>{
 const data=new DataView(await wav(new Float32Array(12*16000)).arrayBuffer());
 assert.equal(data.getUint32(24,true),16000);assert.equal(data.byteLength,384044)
});
import {coverLinks,matchStore} from '../src/identify.js';
test('Capas por identificação e catálogo, sem adivinhar homônimos',()=>{
 const hit={apple_music:{artwork:{url:'https://is1.mzstatic.com/{w}x{h}bb.jpg'}}};
 assert.equal(coverLinks(hit)[0],'https://is1.mzstatic.com/1200x1200bb.jpg');
 const record={trackName:'Mar',artistName:'João',trackTimeMillis:180000,artworkUrl100:'https://a.mzstatic.com/100x100.jpg'};
 assert.equal(matchStore([record],{title:'Mar',artist:'Joao'},25).images[0],'https://a.mzstatic.com/1200x1200.jpg');
 assert.equal(matchStore([record,{...record,artistName:'Ana'}],{title:'Mar'},180),null)
})
test('Escolhe a edição Apple mais próxima da duração da faixa',()=>{
 const old={trackName:'Mar',artistName:'Joao',collectionName:'Old album',trackTimeMillis:120000,artworkUrl100:'https://old.mzstatic.com/100x100.jpg'};
 const current={...old,collectionName:'Current album',trackTimeMillis:240000,artworkUrl100:'https://current.mzstatic.com/100x100.jpg'};
 assert.equal(matchStore([old,current],{title:'Mar',artist:'Joao'},240).images[0],'https://current.mzstatic.com/1200x1200.jpg')
});
import {bestLyrics} from '../src/lyrics.js';
import {recordPose} from '../src/kinetic.js';
test('Consulta alternativa de letra após falha de rede no LRCLIB',async()=>{
 const originalFetch=globalThis.fetch;
 globalThis.fetch=async input=>{
  if(new URL(input).searchParams.has('track_name'))throw new TypeError('network unavailable');
  return {ok:true,json:async()=>[{trackName:'Test song',artistName:'Natiruts',duration:180,syncedLyrics:'[00:03.00]Line'}]}
 };
 try{
  assert.deepEqual(await lookup({title:'Test song',artist:'Natiruts'},180,new AbortController().signal),[{time:3,text:'Line'}])
 }finally{
  globalThis.fetch=originalFetch
 }
});
test('Artistas convidados e versões com a mesma faixa',()=>{
 const p={artist:'Natiruts/Amani Kush',title:'Tudo Vai Dar Certo'};
 const v={artistName:'Natiruts, Amani Kush',trackName:p.title,duration:240,syncedLyrics:'[00:03] teste'};
 assert.equal(bestLyrics([{...v,duration:253},{...v,artistName:'Outro'},v],p,240.294),v);
 assert.equal(bestLyrics([v],p,180),null);
 assert.equal(bestLyrics([v],{...p,title:p.title+' (Ao Vivo)'},240),null)
});
test('Recorte não reinicia palavras anteriores',()=>{
 const result=timed([{text:'abc def ghi',time:200,end:203}],202,3);
 assert.equal(result[0].text,'ghi')
});
test('Vinil começa escondido, desliza sem ultrapassar a capa e gira',()=>{
 assert.equal(recordPose(0).slide,0);assert.equal(recordPose(0).angle,0);
 assert.ok(recordPose(.75).slide>0&&recordPose(.75).slide<1);
 assert.equal(recordPose(2).slide,1);assert.ok(recordPose(4).angle>recordPose(2).angle)
});
import {highlight,syncShift} from '../src/lyrics.js';
import {current} from '../src/caption.js';
test('Destaque de um minuto prefere trecho energético e segue a entrada vocal',()=>{
 const levels=Array.from({length:1800},(_,i)=>[i>=900&&i<1500?.91:.05,.1,0]);
 const a={levels,rate:10,beats:[]};
 const rows=Array.from({length:60},(_,i)=>({time:i*3,text:'verso '+i}));
 const cut=highlight(a,180,rows);
 assert.ok(Math.abs(cut.start-90)<1);assert.ok(Math.abs(cut.duration-60)<1);
 assert.equal(highlight(a,23,rows).duration,23);
 assert.ok(highlight(a,180,[]).start>=89)
});
test('Ajusta apenas ataques consistentes e mantém silêncio neutro',()=>{
 const rows=Array.from({length:14},(_,i)=>({time:1+2*i}));
 const levels=Array.from({length:900},()=>Array(27).fill(0));
 const a={rate:30,levels};assert.equal(syncShift(a,rows),0);
 for(const r of rows)for(let k=0;k<8;k++)levels[r.time*30-7+k].fill(.5,13,22);
 assert.ok(syncShift(a,rows)<-.15)
});
test('Relógio comum e offset nos quatro modelos',()=>{
 for(const layout of ['motion','kinetic','record','type']){
 const p={layout,fps:30,offset:-.2,captionText:'1 | Coração do mar'};
 assert.equal(current(p,23),null);assert.equal(current(p,24).words[0].value,'Coração');
 assert.equal(current(p,200),null)
 }
});
test('Mantém entradas de linhas curtas sem juntar frases do catálogo',()=>{
 const lines=timed(lrc('[00:00.00] Sol\n[00:01.00] Mar'),0,3);
 assert.deepEqual(lines.map(l=>l.text),['Sol','Mar']);
});
import {phraseState,drawCaption} from '../src/caption.js';
test('Repetição, intervalo e batida mudam a animação, não os tempos',()=>{
 const p={fps:30,start:0,lines:[{time:1,end:2,text:'Outra vez'},{time:2,end:3,text:'Outra vez!'},{time:7,end:8,text:'Uma nova ideia'}],analysis:{beats:[6.87]}};
 assert.equal(phraseState(p,29).stage,'intro');assert.equal(phraseState(p,30).stage,'lyric');
 assert.equal(phraseState(p,60).effect,'echo');
 assert.equal(phraseState(p,209).stage,'break');
 assert.equal(phraseState(p,210).effect,'impact');
 assert.equal(phraseState(p,900).stage,'break');
});
test('Nenhum marcador de palavra, mesmo com tempos individuais',()=>{
 const p={fps:30,start:0,lines:[{time:0,end:2,text:'Sol e mar',words:[{at:0,value:'Sol'}]}],intensity:1};
 const seen=[];
 const c={save(){},restore(){},translate(){},scale(){},measureText:s=>({width:50*s.length}),fillText:t=>seen.push(t)};
 for(const f of [0,30])drawCaption(c,p,current(p,f),0,0,800,400);
 assert.deepEqual(seen,['SOL E MAR','SOL E MAR'])
});
import {opening} from '../src/opening.js';
import {outputFrameAtClipTime,projectClock} from '../src/clock.js';
test('Abertura sempre antecede a voz e não remove áudio',()=>{
 for(const fps of [30,60]){
 const p={start:0,duration:12,fps,lines:[{time:0}],analysis:{beats:[],bpm:90}};
 const o=opening(p);
 assert.ok(o.first>2&&o.drop<o.first);
 assert.equal(o.silent,o.leadFrames);assert.equal(o.frames-o.silent,12*fps);
 const q=opening({...p,start:20});
 assert.equal(q.silent,0);assert.ok(Math.abs(q.rawStart+q.lead-20)<.0001);
 const song=opening({...p,lines:[{time:5}],analysis:{beats:[.1,1.71,2.4]}});
 assert.equal(song.drop,1.71);assert.equal(song.leadFrames,0)
 }
});
test('Relógio compartilhado alinha letra, áudio e pré-rolagem do recorte',()=>{
 const p={start:0,duration:12,fps:30,offset:-.2,lines:[{time:.5}],analysis:{beats:[],bpm:90}};
 const open=opening(p),frame=open.leadFrames+Math.ceil((p.lines[0].time+p.offset)*p.fps);
 const clock=projectClock({...p,open},frame);
 assert.ok(open.silent>0);assert.equal(open.trim,0);
 assert.equal(outputFrameAtClipTime({...p,open},p.lines[0].time+p.offset),frame);
 assert.ok(Math.abs(clock.lyricTime-p.lines[0].time)<1e-9);
 assert.ok(Math.abs(clock.sourceTime-(p.start+p.lines[0].time+p.offset))<=1/p.fps);
 const cropped={...p,start:20,offset:.25,lines:[{time:5}]},cropOpen=opening(cropped);
 const cropFrame=cropOpen.leadFrames+Math.ceil((cropped.lines[0].time+cropped.offset)*cropped.fps);
 const cropClock=projectClock({...cropped,open:cropOpen},cropFrame);
 assert.equal(outputFrameAtClipTime({...cropped,open:cropOpen},cropped.lines[0].time+cropped.offset),cropFrame);
 assert.ok(Math.abs(cropClock.sourceTime-(cropped.start+cropped.lines[0].time+cropped.offset))<=1/cropped.fps)
});
test('Não solta a última palavra e alterna destaques sem mudar a faixa',()=>{
 const a={rate:1,beats:[],levels:Array.from({length:180},()=>[.5,.3,0])};
 const rows=Array.from({length:45},(_,i)=>({time:i*4,text:'Uma frase inteira de sete palavras aqui'}));
 const one=highlight(a,180,rows),two=highlight(a,180,rows,60,[one.start]);
 assert.ok(Math.abs(one.start-two.start)>20);
 for(const cut of [one,two]){
 assert.ok(rows.some(l=>l.time===cut.start));
 assert.ok(timed(rows,cut.start,cut.duration).every(l=>l.text===rows[0].text))
 }
});
