import {test} from 'node:test';
import assert from 'node:assert/strict';
import {repairText,decodeAiff,pcmWave,mediaType} from '../src/media.js';
import {looks,look} from '../src/looks.js';
test('Recupera acentos e mantém UTF-8 correto',()=>{
 assert.equal(repairText('MarÃ©'),'Maré');
 assert.equal(repairText('JOÃO'),'JOÃO');
 assert.equal(repairText('東京'),'東京')
});
test('Decodifica PCM AIFF e produz WAV sem depender do nome',async()=>{
 const bytes=Uint8Array.from(Buffer.from('464f524d0000003241494646434f4d4d000000120001000000020010400eac4400000000000053534e440000000c00000000000000004000c000','hex'));
 const a=decodeAiff({createBuffer(numberOfChannels,length,sampleRate){
 const data=new Float32Array(length);return {length,sampleRate,numberOfChannels,getChannelData:()=>data}
 }},bytes.buffer);
 assert.deepEqual([...a.getChannelData(0)],[.5,-.5]);
 assert.equal(a.sampleRate,44100);
 assert.equal(mediaType(await pcmWave(a).arrayBuffer()),'audio/wav')
});
test('Reconhece contêineres renomeados sem confiar na extensão',()=>{
 for(const [str,type] of [['OggS','ogg'],['fLaC','flac'],['ID3','mpeg'],['0000ftyp','mp4'],['RIFF0000WAVE','wav']])assert.equal(mediaType(new TextEncoder().encode(str).buffer),'audio/'+type);
 assert.equal(mediaType(new ArrayBuffer(0)),'')
});
test('Estilos independem do modelo e preservam ajuste manual',()=>{
 assert.equal(looks.length,12);
 for(const layout of ['motion','record','type','kinetic'])assert.equal(look({layout,look:11,custom:{ink:'#ffffff'}}).ink,'#ffffff')
});
