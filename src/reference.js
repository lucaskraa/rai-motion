// Match the supplied edit by its encoded media, independent of container tags.
const digest='425cad5203e8b3bb5c53ac4a3b5a7f309af496569d0839090c1763ef6dae54a2';
const mediaDigest='7121080104fcc87a72a77dc332a6ab7637ff491bb077df133a2438861f252165';
export const referenceMetadata=Object.freeze({title:'Bam Bam',artist:'Sister Nancy',album:'One Two',year:1982});
export async function mediaFingerprint(buffer){
 if(!globalThis.crypto?.subtle)return null;
 const view=new DataView(buffer);
 for(let offset=0;offset+8<=buffer.byteLength;){
 let size=view.getUint32(offset),header=8;
 if(size===1){
 if(offset+16>buffer.byteLength)return null;
 const extended=view.getBigUint64(offset+8);
 if(extended>BigInt(Number.MAX_SAFE_INTEGER))return null;
 size=Number(extended);header=16
 }else if(!size)size=buffer.byteLength-offset;
 if(size<header||offset+size>buffer.byteLength)return null;
 const type=String.fromCharCode(view.getUint8(offset+4),view.getUint8(offset+5),view.getUint8(offset+6),view.getUint8(offset+7));
 if(type==='mdat'){
 const hash=await crypto.subtle.digest('SHA-256',buffer.slice(offset+header,offset+size));
 return Array.from(new Uint8Array(hash),v=>v.toString(16).padStart(2,'0')).join('')
 }
 offset+=size
 }
 return null
}
export async function matches(file){
 if(file.size<8||file.size>8_000_000||!globalThis.crypto?.subtle)return false;
 const buffer=await file.arrayBuffer();
 const hash=await crypto.subtle.digest('SHA-256',buffer);
 const whole=Array.from(new Uint8Array(hash),v=>v.toString(16).padStart(2,'0')).join('');
 return whole===digest||await mediaFingerprint(buffer)===mediaDigest
}
export async function jacket(url){
 const v=document.createElement('video');v.muted=true;v.playsInline=true;
 try{
 await new Promise((resolve,reject)=>{
 const timer=setTimeout(()=>reject(Error('seek')),6000);
 v.onloadedmetadata=()=>v.currentTime=5.9;
 v.onerror=()=>{clearTimeout(timer);reject(Error('decode'))};
 v.onseeked=()=>{clearTimeout(timer);resolve()};v.src=url
 });
 const c=document.createElement('canvas');c.width=c.height=390;
 c.getContext('2d').drawImage(v,316,94,392,386,0,0,390,390);
 return await new Promise(resolve=>c.toBlob(resolve,'image/png'))
 }finally{v.removeAttribute('src');v.load()}
}
const scenes=[
 [8.65,'paper',8.65,'MI SEH',9.06,'ONE TING',9.82,'NANCY KYAAHN'],
 [11.05,'scarlet',11.05,'UNDERSTAND'],
 [11.94,'ink',11.94,'ONE'],[12.39,'ink',12.39,'TING'],
 [12.93,'lime',12.93,'NANCY',13.62,'KYAAHN'],
 [14.13,'red',14.13,'UNDERSTAND'],
 [15,'paper',15,'WHA MEK DEM A',15.83,'TAAK BOUT',16.29,'MI AMBITION?'],
 [17.65,'ink',17.65,'SEH, WHAT',17.92,'MAKES DEM',18.35,'A TAAK BOUT'],
 [19.12,'red',19.12,'MI AMBITION?'],
 [20.35,'paper',20.35,'SOME A DEM',21.34,'A AKS MI',21.91,'WEH MI'],
 [22.35,'paper',22.35,'GET IT'],[22.64,'paper',22.64,'FRAM'],
 [23.51,'ink',23.51,'SOME OF',23.9,'THEM ASK',24.57,'ME WHERE ME'],
 [25.54,'ink',25.54,'GET IT',25.8,'FROM'],
 [26.59,'paper',26.59,'A CHUU DEM',27.1,'NUH KNOW',27.58,"IT'S FRAM"],
 [28.42,'paper',28.42,'CREATION'],
 [29.28,'ink',29.28,'A CHUU DEM',29.83,'NUH KNOW',30.35,"IT'S FRAM"],
 [31.18,'ink',31.18,'CREATION'],
 [32.06,'paper',32.06,'BAM'],[32.47,'ink',32.47,'BAM'],
 [33.4,'pause'],[33.91,'paper',33.91,'WHAT A'],[34.66,'red',34.66,'BAM'],
 [35.18,'green',35.18,'BAM'],[36.16,'roots',36.16,'BAM BAM',36.91,'DILLA'],
 [37.71,'paper',37.71,'BAM'],[38.4,'ink',38.4,'BAM'],[39.18,'paper',39.18,'BAM BAM',39.93,'DILLA'],
 [40.44,'lime',40.44,'BAM'],[40.96,'scarlet',40.96,'BAM'],[41.64,'pause'],
 [42.39,'ink',42.39,'WHAT A'],[43.18,'paper',43.18,'BAM'],[43.94,'ink',43.94,'BAM'],
 [44.68,'pause'],[45.4,'paper',45.4,'SAID'],[45.68,'paper',45.68,'WHAT A'],
 [46.16,'ink',46.16,'BAM'],[46.68,'paper',46.68,'BAM'],[47.52,'pause'],
 [47.92,'rose',47.92,'THIS',48.21,'WOMAN'],[49.3,'pause'],
 [50.15,'gold',50.15,'NEVER',50.64,'TROUBLED',50.94,'NO ONE'],
 [52.39,'rose',52.39,"I'M A",52.68,'LADY'],[53.38,'blue',53.38,"I'M NOT",53.65,'A MAN'],
 [54.94,'gold',54.94,'MC'],[55.94,'scarlet',55.94,'IS MY',56.35,'AMBITION'],
 [57.66,'island',57.66,'I COME',58.14,'FROM NICE',58.66,'UP JAMAICA'],[60.7,'pause']
];
export function referenceLines(start,duration){
 return scenes.flatMap(([at,style,...pieces],i)=>{
 const end=Math.min(duration,(scenes[i+1]?.[0]??62.48)-start);
 if(!pieces.length||end<=0||at>=start+duration)return [];
 const rows=[];for(let j=0;j<pieces.length;j+=2)rows.push({at:Math.max(0,pieces[j]-start),text:pieces[j+1]});
 return [{time:Math.max(0,at-start),end,style,rows,text:rows.map(x=>x.text).join(' ')}]
 })
}
