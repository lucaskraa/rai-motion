import assert from 'node:assert/strict';
import test from 'node:test';
import {referenceLines,matches} from '../src/reference.js';
test('reference cue sheet is ordered, bounded, and clips seek correctly',async()=>{
 const all=referenceLines(0,62.48);
 assert.equal(all.length,43);
 assert.equal(await matches(new Blob(['test'])),false);
 for(const [i,line] of all.entries()){
 assert.ok(line.end>line.time&&line.end<=62.48);
 assert.ok(!i||all[i-1].end<=line.time);
 assert.ok(line.rows.every(r=>r.at>=line.time&&r.at<line.end));
 }
 const clip=referenceLines(34.13,24);
 assert.equal(clip[0].time,0);assert.ok(clip.at(-1).end<=24);
});
