import {test} from 'node:test';
import assert from 'node:assert/strict';
import {phrases,excerpt} from '../src/lyrics.js';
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
