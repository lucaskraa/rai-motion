import {test} from 'node:test';
import assert from 'node:assert/strict';
import {videoCut} from '../src/lyrics.js';
import {opening} from '../src/opening.js';
import {referenceLines} from '../src/reference.js';
import {typePlan} from '../src/typeEdit.js';
import {rootsFrame} from '../src/roots.js';

test('O minuto inclui a abertura e não ultrapassa o fim da faixa',()=>{
 const analysis={rate:1,levels:Array.from({length:180},(_,i)=>[i>129?.9:.2,0,0]),beats:[]};
 for(const total of [21,60,62.48,180]){
  const cut=videoCut(analysis,total,[]);
  for(const first of [0,1,4]){
   const open=opening({...cut,fixedSeconds:60,fps:30,lines:[{time:first}]});
   assert.equal(open.frames,Math.min(60,total)*30);
   assert.ok(open.rawStart+open.frames/30<=total+.00001)
  }
 }
});
test('Recorte de um minuto inclui a última cena da Jamaica',()=>{
 const total=62.48;
 const cut=videoCut({},total,referenceLines(0,total));
 const lines=referenceLines(cut.start,cut.duration);
 assert.equal(lines.length,43);
 assert.equal(lines.at(-1).style,'island');
 assert.equal(opening({...cut,lines,fixedSeconds:60,fps:30}).frames,1800)
});
test('Reggae gera letras tricolores sem bandeira, inclusive na abertura e no fim',()=>{
 const seen=[],fills=new Set();
 const ctx=new Proxy({canvas:{width:1920,height:1080},measureText:text=>({width:text.length*50}),
  fillRect(){fills.add(this.fillStyle)},fillText(text){seen.push(this.fillStyle)}},
  {get:(obj,k)=>obj[k]??(()=>{})});
 const lines=Array.from({length:6},(_,i)=>({time:i*3,end:i*3+3,text:'Um som da rua'}));
 const typeCards=typePlan(lines,18,true);
 rootsFrame(ctx,{typeCards},2.9);
 assert.ok(['#1ae23e','#ffdc18','#ef1e34'].every(color=>seen.includes(color)));
 rootsFrame(ctx,{typeCards},15.1);
 for(const t of [-1,0,1.7,2])rootsFrame(ctx,{typeCards:typePlan(referenceLines(57.66,2),2,true),artist:'A',title:'B'},t);
 assert.ok(fills.has('#070909')&&!fills.has('#07572f')&&!fills.has('#b69522'))
});

import {trimPadding} from '../src/presentation.js';
test('O fim da apresentação AAC acompanha os 1800 quadros sem alterar as amostras',()=>{
 function box(type,...parts){
  const payload=Buffer.concat(parts),header=Buffer.alloc(8);
  header.writeUInt32BE(8+payload.length);header.write(type,4);
  return Buffer.concat([header,payload])
 }
 const ints=(...values)=>{const b=Buffer.alloc(values.length*4);values.forEach((v,i)=>b.writeUInt32BE(v,i*4));return b};
 const data=box('moov',box('mvhd',ints(0,0,0,1000,60011)),
  box('trak',box('tkhd',ints(0,0,0,2,0,60011)),box('edts',box('elst',ints(0,1,60011,1024,65536)))));
 const input=Uint8Array.from(data).buffer;
 const out=Buffer.from(trimPadding(input,60));
 for(const [field,n] of [['mvhd',16],['tkhd',20],['elst',8]])assert.equal(out.readUInt32BE(out.indexOf(field)+4+n),60000);
 assert.equal(out.readUInt32BE(out.indexOf('elst')+16),1024);
 assert.deepEqual(Buffer.from(trimPadding(input,15)),out)
});
