import test from 'node:test';
import assert from 'node:assert/strict';
import {direct} from '../src/director.js';
import {analyze} from '../server/analysis.mjs';
test('real audio features change cut times and photos',()=>{
 const sr=22050;
 const plans=[.85,.37].map((period,j)=>{
 const data=Float32Array.from({length:sr*12},(_,i)=>Math.sin(i/sr*2*Math.PI*(j?88:430))*Math.exp(-(i/sr%period)/(j?.16:.07)));
 const analysis=analyze(data),p={analysis,start:0,duration:12},plan=direct(p);
 console.log(plan.map(s=>[s.at.toFixed(2),s.photo]));
 assert.deepEqual(direct(p),plan);assert.equal(plan.at(-1).end,12);assert.ok(plan.slice(1).some(s=>analysis.beats.includes(s.at)));
 assert.ok(plan.every((s,i)=>s.end>s.at&&(!i||s.at===plan[i-1].end)));
 return plan});
 for(const k of ['photo','at'])assert.notDeepEqual(...plans.map(q=>q.map(s=>s[k])));
});
