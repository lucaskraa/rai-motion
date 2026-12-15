import {test} from 'node:test';
import assert from 'node:assert/strict';
import {identity,matchStore} from '../src/identify.js';
import {lookup} from '../src/lyrics.js';
test('Preserva a versão ao limpar o nome do arquivo',()=>{
 assert.equal(identity('Banda - Faixa (Ao Vivo) [Official Video].mp3',{title:'Unknown Title'}).title,'Faixa (Ao Vivo)');
});
test('Evita outra gravação do mesmo álbum se existe uma duração compatível',()=>{
 const items=[200000,151000].map((trackTimeMillis,i)=>({artistName:'A',trackName:'B',collectionName:'C',trackTimeMillis,artworkUrl100:'cover'+i}));
 assert.equal(matchStore(items,{artist:'A',title:'B',album:'C'},151).images[0],'cover1');
});
test('Tenta a segunda pesquisa quando a letra veio sem marcações válidas',async t=>{
 let n=0;
 t.mock.method(globalThis,'fetch',async()=>({ok:true,json:async()=>[{artistName:'Grupo X',trackName:'Som Y',duration:180,syncedLyrics:++n===1?'sem tempo':'[00:01.00]Sol'}]}));
 assert.equal((await lookup({title:'Som Y',artist:'Grupo X'},180))[0]?.text,'Sol');
});
import {direct} from '../src/director.js';
import {initial} from '../src/model.js';
test('A direção segue o ajuste vocal sem deslocar a música',()=>{
 const lines=[{time:2,end:2.2,text:'mar'}];
 const plan=direct({...initial,offset:.8,lines});
 assert.equal(plan[0].end,2.8);
 assert.equal(lines[0].time,2)
});
