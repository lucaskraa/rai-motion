import {test} from 'node:test';
import assert from 'node:assert/strict';
import {opening} from '../src/opening.js';
import {samplePositions,signature,similarity} from '../src/recordings.js';
test('Vinil permanece até o primeiro verso com antecipação',()=>{
 const o=opening({lines:[{time:7}],fps:30,offset:-.1,duration:60,start:0});
 assert.equal(o.cut,6.9);assert.equal(o.frames,1800)
});
test('Trecho deslocado continua identificável e silêncio é descartado',()=>{
 const levels=Array.from({length:1200},(_,i)=>Array.from({length:27},(_,j)=>i<400?0:.5+.4*Math.sin(i*i*.03+j*i)));
 const a={rate:30,levels};
 assert.ok(samplePositions(a,40)[0]>=13);
 assert.equal(similarity(signature(a),signature({...a,levels:levels.slice(530,1040)})),1)
});
