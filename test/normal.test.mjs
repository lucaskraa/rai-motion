import {test} from 'node:test';
import assert from 'node:assert/strict';
import {lrc,timed,subtitleRows} from '../src/lyrics.js';
import {phraseState} from '../src/caption.js';
import {opening} from '../src/opening.js';
import {normal} from '../src/normal.js';

test('LRC detalhado mantém as entradas e o fim ao recortar',()=>{
 const cues=lrc('[00:10.00]<00:10.00>Quando <00:10.70>a <00:11.10>noite <00:12.00>cai<00:13.00>');
 const lines=timed(cues,10.8,5);
 assert.equal(lines[0].text,'a noite cai');
 const state=phraseState({lines,fps:30,offset:.1},12);
 assert.deepEqual(state.words.map(w=>Math.round(w.at*1000)),[0,300,1200]);
 assert.equal(Math.round(state.end*1000),2200)
});
test('SRT conserva o fim explícito em notas longas',()=>{
 const rows=subtitleRows('1\n00:00:01,000 --> 00:00:07,000\nVem');
 assert.equal(timed(rows,0,8)[0].end,7)
});
test('Ajustar a legenda não muda a posição do áudio',()=>{
 const p={fps:30,start:20,duration:8,lines:[{time:0,text:'Vem'}]};
 const base=opening(p);
 for(const offset of [-.3,.45]){
  const open=opening({...p,offset});
  assert.equal(open.rawStart,base.rawStart);
  assert.equal(open.first,base.first+offset)
 }
});
test('Os três efeitos já desenham texto na entrada e respeitam a pausa',()=>{
 const seen=[],gradient={addColorStop(){}};
 const ctx={canvas:{width:1080,height:1920},save(){},restore(){},translate(){},scale(){},fillRect(){},
 createLinearGradient:()=>gradient,createRadialGradient:()=>gradient,measureText:s=>({width:s.length*50}),
 fillText(text){seen.push([text,this.globalAlpha])}};
 for(const captionEffect of ['flow','soft','lift']){
  const p={captionEffect,fps:30,lines:[{time:1,text:'Vem',end:2}]};
  seen.length=0;
  for(const frame of [29,30,60])normal(ctx,p,phraseState(p,frame),frame/30);
  assert.equal(seen.length,1);
  assert.ok(seen[0][1]>=.5)
 }
});

import {fragment} from '../src/normal.js';
import {highlight} from '../src/lyrics.js';

test('Troca de trecho de legenda acontece na palavra e respeita a leitura',()=>{
 const words='quando a noite cai eu penso em você'.split(' ').map((value,i)=>({value,at:i*.4}));
 const state={words,start:0,end:3.2};
 const a=fragment({...state,t:1.59}),b=fragment({...state,t:1.6});
 assert.equal(a.end,1.6);assert.equal(b.start,1.6);
 assert.deepEqual([...a.words,...b.words],words);
 assert.equal(fragment({...state,t:0,end:.9}).words.length,8)
});
test('O refrão repetido vence um trecho só mais alto e pode ser trocado',()=>{
 const levels=Array.from({length:1200},(_,i)=>[i<300?.93:.48,.3,0]);
 const rows=Array.from({length:40},(_,i)=>({time:i*3,text:'frase '+i}));
 for(const i of [12,27]){
  rows[i].text='<00:00.00>Quando a noite cai';
  rows[i+1].text='Nada fica igual';
  rows[i+2].text='Até o sol voltar'
 }
 const track={rate:10,levels,beats:[]};
 const one=highlight(track,120,rows,15),two=highlight(track,120,rows,15,[one.start]);
 assert.deepEqual([one.start,two.start],[36,81]);
 assert.match(one.reason,/refrão/)
});
