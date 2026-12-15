// Detect containers even when the file picker supplies an empty or incorrect MIME.
export function mediaType(bytes){
 const b=new Uint8Array(bytes,0,Math.min(bytes.byteLength,64));
 const str=String.fromCharCode(...b);
 if(str.startsWith('RIFF')&&str.slice(8,12)==='WAVE')return 'audio/wav';
 if(str.startsWith('OggS'))return 'audio/ogg';
 if(str.startsWith('fLaC'))return 'audio/flac';
 if(str.startsWith('FORM')&&/^AIF[FC]/.test(str.slice(8)))return 'audio/aiff';
 if(str.slice(4,8)==='ftyp')return 'audio/mp4';
 if(b[0]===26&&b[1]===69&&b[2]===223&&b[3]===163)return 'audio/webm';
 if(b[0]===255&&(b[1]&246)===240)return 'audio/aac';
 if(str.startsWith('ID3')||(b[0]===255&&(b[1]&224)===224))return 'audio/mpeg';
 return ''
}
export function decodeAiff(ctx,buf){
 const v=new DataView(buf);
 let rate,channels,bits,frames,start,end;
 for(let i=12;i+8<=v.byteLength;){
 const tag=v.getUint32(i),size=v.getUint32(i+4),body=i+8;
 if(body+size>v.byteLength)throw Error('AIFF incompleto.');
 if(tag===0x434f4d4d&&size>=18){
 channels=v.getUint16(body);frames=v.getUint32(body+2);bits=v.getUint16(body+6);
 rate=Math.round(v.getUint32(body+10)*2**(v.getUint16(body+8)-16383-31));
 if(size>=22&&v.getUint32(body+18)!==0x4e4f4e45)throw Error('AIFF comprimido. Use PCM.');
 }
 if(tag===0x53534e44&&size>=8){start=body+8+v.getUint32(body);end=body+size}
 i=body+size+(size%2)
 }
 if(!start||!frames||!channels||channels>8||![8,16,24,32].includes(bits)||!(rate>=8000&&rate<=96000)||start+frames*channels*bits/8>end)throw Error('AIFF inválido ou incompatível.');
 const out=ctx.createBuffer(channels,frames,rate);
 for(let j=0;j<channels;j++){
 const data=out.getChannelData(j);
 for(let n=0;n<frames;n++){
 const k=start+(n*channels+j)*bits/8;
 data[n]=(bits===8?v.getInt8(k):bits===16?v.getInt16(k):bits===24?v.getInt16(k)*256+v.getUint8(k+2):v.getInt32(k))/2**(bits-1)
 }
 }
 return out
}
export function pcmWave(audio){
 const channels=Math.min(2,audio.numberOfChannels),rate=audio.sampleRate,n=audio.length;
 const bytes=new ArrayBuffer(44+2*n*channels),v=new DataView(bytes);
 for(const [k,s] of [[0,'RIFF'],[8,'WAVEfmt '],[36,'data']])for(let j=0;j<s.length;j++)v.setUint8(k+j,s.charCodeAt(j));
 for(const [k,x] of [[4,bytes.byteLength-8],[16,16],[24,rate],[28,2*channels*rate],[40,bytes.byteLength-44]])v.setUint32(k,x,true);
 for(const [k,x] of [[20,1],[22,channels],[32,channels*2],[34,16]])v.setUint16(k,x,true);
 for(let j=0;j<channels;j++){
 const a=audio.getChannelData(j);
 for(let i=0;i<n;i++)v.setInt16(44+2*(i*channels+j),Math.round(Math.max(-1,Math.min(1,a[i]))*32767),true)
 }
 return new Blob([bytes],{type:'audio/wav'})
}

export function repairText(value){
 if(!value||!/[ÃÂ]/.test(value)||Array.from(value).some(c=>c.codePointAt(0)>255))return value;
 try{return new TextDecoder('utf-8',{fatal:true}).decode(Uint8Array.from(value,c=>c.charCodeAt(0)))}
 catch{return value}
}
export function aiffFields(buf){
 const v=new DataView(buf),result={};
 if(mediaType(buf)!=='audio/aiff')return result;
 for(let i=12;i+8<=v.byteLength;){
 const tag=v.getUint32(i),size=v.getUint32(i+4),a=i+8;
 if(a+size>v.byteLength)break;
 if((tag===0x4e414d45||tag===0x41555448)&&size>0&&size<4096){
 try{
 const text=new TextDecoder('utf-8',{fatal:true}).decode(new Uint8Array(buf,a,size)).replaceAll('\0','').trim();
 if(text)result[tag===0x4e414d45?'title':'artist']=text
 }catch{}
 }
 i=a+size+(size%2)
 }
 return result
}
