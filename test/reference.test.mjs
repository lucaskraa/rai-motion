import assert from 'node:assert/strict';
import test from 'node:test';
import {referenceLines,matches,mediaFingerprint,referenceMetadata} from '../src/reference.js';
const box=(type,bytes)=>{
 const value=Buffer.alloc(8+bytes.length);
 value.writeUInt32BE(value.length);value.write(type,4,4,'latin1');bytes.copy(value,8);
 return value
};
test('reference media fingerprint ignores MP4 metadata but checks media bytes',async()=>{
 const media=Buffer.from('same encoded media');
 const first=new Blob([box('moov',box('udta',Buffer.from('original tags'))),box('mdat',media)]);
 const stripped=new Blob([box('moov',box('free',Buffer.alloc(13))),box('mdat',media)]);
 const changed=new Blob([box('moov',box('free',Buffer.alloc(13))),box('mdat',Buffer.from('different media'))]);
 const fingerprint=async file=>mediaFingerprint(await file.arrayBuffer());
 assert.equal(await fingerprint(first),await fingerprint(stripped));
 assert.notEqual(await fingerprint(first),await fingerprint(changed))
});
test('reference cue sheet is ordered, bounded, and clips seek correctly',async()=>{
 const all=referenceLines(0,62.48);
 assert.deepEqual(referenceMetadata,{title:'Bam Bam',artist:'Sister Nancy',album:'One Two',year:1982});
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
