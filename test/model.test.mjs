import test from 'node:test';
import assert from 'node:assert/strict';
import {analyze} from '../server/analysis.mjs';
import {signals,parseCaptions,dimensions} from '../src/model.js';
test('frequency and rhythmic onset analysis',()=>{
 const sr=22050,samples=Float32Array.from({length:sr*6},(_,i)=>Math.sin(i/sr*2*Math.PI*80)*.7*Math.exp(-(i%Math.floor(sr*.5))/(sr*.05)));
 const a=analyze(samples,sr);assert.equal(a.levels.length,180);assert.ok(a.beats.length>=8);assert.ok(Math.abs(a.bpm-120)<5);assert.ok(a.levels.every(row=>row.length===27&&row.every(n=>n>=0&&n<=1)));assert.ok(signals(a,1).bands.length===24);
});
test('caption ordering and dimensions',()=>{assert.deepEqual(parseCaptions('2 | second\n0 | first\ninvalid'),[{time:0,text:'first'},{time:2,text:'second'}]);assert.deepEqual(dimensions('vertical'),[1080,1920]);assert.equal(signals(null,0).beat,0)});
