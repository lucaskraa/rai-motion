import {test} from 'node:test';
import assert from 'node:assert/strict';
import {typePlan,typeFrame} from '../src/typeEdit.js';
import {referenceLines} from '../src/reference.js';

function draw(typeCards,time,mode='type'){
 const seen=[];
 const ctx={canvas:{width:1920,height:1080},save(){},restore(){},translate(){},scale(){},fillRect(){},
  measureText:text=>({width:text.length*48}),fillText(text){seen.push([text,this.fillStyle])},
  strokeText(text){seen.push([text,'outline'])}};
 typeFrame(ctx,{typeCards,captionEffect:mode,theme:'normal'},time);
 return seen
}
test('A composição mantém a primeira linha e só revela as próximas na voz',()=>{
 const cards=typePlan(referenceLines(8.65,5),5,true);
 assert.equal(draw(cards,.25).length,1);
 assert.equal(draw(cards,.42).length,2);
 assert.equal(draw(cards,1.18).length,3);
 assert.equal(draw(cards,2.41).length,1);
 assert.equal(draw(cards,.25).length,1)
});
test('O trecho colorido da referência usa as três cores na ordem certa',()=>{
 const cards=typePlan(referenceLines(36.16,1.55),1.55,true);
 assert.deepEqual(draw(cards,.85).map(x=>x[1]),['#10bc36','#ffca00','#ef2635']);
 assert.ok(draw(cards,.85,'mono').every(x=>x[1]==='#fffefa'))
});
test('Outra faixa também tem alternância de preenchimento e recorte por palavra',()=>{
 const lines=[{time:.2,end:2,text:'Noite azul',words:[{value:'Noite',at:.2},{value:'azul',at:.9}]},
  {time:3,end:4,text:'Vai vai'}];
 const cards=typePlan(lines,5,true);
 assert.equal(cards.length,3);
 assert.deepEqual(draw(cards,.19),[]);
 assert.equal(draw(cards,.3).length,1);
 assert.equal(draw(cards,.95).length,2);
 assert.deepEqual(draw(cards,2.1),[]);
 assert.deepEqual(draw(cards,3.5).map(x=>x[0]),['VAI'])
});
test('Contorno segue cada palavra sem mostrar as seguintes',()=>{
 const cards=typePlan([{time:0,end:3,text:'Eu quero sentir o som'}],3,false);
 assert.equal(draw(cards,0,'outline').length,1);
 assert.ok(draw(cards,1.2,'outline').some(x=>x[1]==='outline'));
 assert.equal(draw(cards,3,'outline').length,0)
});
