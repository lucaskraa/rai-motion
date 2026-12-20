import {test} from 'node:test';
import assert from 'node:assert/strict';
import {identity,alternatives,rememberFingerprint,recallFingerprint} from '../src/identify.js';
import {excerpt,videoCut} from '../src/lyrics.js';

test('Metadados combinados e nomes de artistas com hífen',()=>{
 const info=identity('audio.mp3',{title:'A-ha - Take on Me (Official Video)'});
 assert.equal(info.artist,'A-ha');assert.equal(info.title,'Take on Me');
 const file=identity('01 - A-ha - Take on Me [abc12345678].mp3');
 assert.equal(file.artist,'A-ha');assert.equal(file.title,'Take on Me')
});
test('Edições ambíguas aparecem em ordem de duração e sem duplicação',()=>{
 const options=alternatives(['A','B','B','C'].map(artistName=>({artistName,trackName:'Luz',trackTimeMillis:artistName==='B'?150000:300000})),{title:'Luz'},150);
 assert.deepEqual(options.map(v=>v.artist),['B','A','C'])
});
test('Correção de música local substitui a identificação anterior',()=>{
 const m=new Map();globalThis.localStorage={getItem:k=>m.get(k),setItem:(k,v)=>m.set(k,v)};
 const fp='1010'.repeat(50);
 rememberFingerprint(fp,{artist:'A',title:'Mar'});
 rememberFingerprint(fp,{artist:'B',title:'Som'});
 assert.equal(recallFingerprint(fp).title,'Som');
 delete globalThis.localStorage
});
test('Busca sem letra valoriza padrão de frequência repetido sobre volume constante',()=>{
 const levels=Array.from({length:90},(_,s)=>{
  const t=s%40;
  return [s<15?.8:.65,0,0,...Array.from({length:24},(_,b)=>t>=20&&t<29?((b*13+t*3)%11)/10:.1)]
 });
 const chosen=excerpt({rate:1,levels,beats:[]},90,15);
 assert.ok(chosen>=15&&chosen<=22)
});
test('Duração fixa não escolhe refrão tardio que seria deslocado ao limitar a faixa',()=>{
 const a={rate:1,levels:Array.from({length:120},()=>[.4,0,0]),beats:[]};
 const rows=Array.from({length:40},(_,i)=>({time:i*3,text:'linha '+i}));
 for(const i of [8,22]){rows[i].text='Repete aqui';rows[i+1].text='Outra vez'}
 const cut=videoCut(a,120,rows,60);
 assert.equal(cut.start,24);assert.equal(cut.duration,60)
});

test('Natural Mystic separa o canal, artista e Lyric Video nas tags e no nome',()=>{
 const artist='Bob Marley & The Wailers',title=artist+' - Natural Mystic (Lyric Video)';
 for(const channel of ['',artist,'Bob Marley','BobMarleyVEVO','Bob Marley - Topic']){
  for(const name of [title+'.mp4','download.mp3']){
   const result=identity(name,{artist:channel,title});
   assert.equal(result.artist,artist);
   assert.equal(result.title,'Natural Mystic')
  }
 }
 assert.equal(identity('original.mp4',{artist:'Grupo',title:'Canção (Ao Vivo) [Official Lyric Video]'}).title,'Canção (Ao Vivo)')
});
