import {aiffFields,repairText} from './media.js';
import {parseBlob} from 'music-metadata';
export async function tags(file){
 try{
 const {common:m}=await parseBlob(file,{skipPostHeaders:false}).catch(()=>({common:{}}));
 Object.assign(m,aiffFields(await file.slice(0,65536).arrayBuffer()));
 const picture=m.picture?.[0],image=picture&&new Blob([picture.data],{type:picture.format});
 const synced=(m.lyrics||[]).flatMap(l=>l.syncText?.filter(x=>Number.isFinite(x.timestamp)).map(x=>({time:x.timestamp/1000,text:x.text}))||[]);
 return {isrc:m.isrc?.[0],musicbrainz:m.musicbrainz_recordingid,title:repairText(m.title),album:repairText(m.album),artist:repairText(m.artists?.length>1?m.artists.join(' & '):m.artist),albumartist:repairText(m.albumartist),year:m.year,image,synced}
 }catch{return {}}
}
