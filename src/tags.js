import {parseBlob} from 'music-metadata';
export async function tags(file){
 try{
 const {common:m}=await parseBlob(file,{skipPostHeaders:false});
 const picture=m.picture?.[0],image=picture&&new Blob([picture.data],{type:picture.format});
 const synced=(m.lyrics||[]).flatMap(l=>l.syncText?.filter(x=>Number.isFinite(x.timestamp)).map(x=>({time:x.timestamp/1000,text:x.text}))||[]);
 return {title:m.title,album:m.album,artist:m.artists?.length>1?m.artists.join(' & '):m.artist,albumartist:m.albumartist,year:m.year,image,synced}
 }catch{return {}}
}
