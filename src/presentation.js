// AAC packets may end a fraction of a frame after the picture. Keep the
// original samples and trim only the presentation of our single-edit MP4.
export function trimPadding(buffer,seconds){
 const data=new DataView(buffer);
 function boxes(start,end,name){
  const result=[];
  for(let pos=start;pos+8<=end;){
   const size=data.getUint32(pos);
   if(size<8||size>end-pos)break;
   if(String.fromCharCode(...new Uint8Array(buffer,pos+4,4))===name)
    result.push([pos+8,pos+size]);
   pos+=size
  }
  return result
 }
 function child(parent,name,min=0){
  if(!parent)return;
  const box=boxes(...parent,name)[0];
  if(box&&box[1]-box[0]>=min&&(!min||data.getUint8(box[0])===0))return box
 }
 const movie=child([0,buffer.byteLength],'moov');
 const header=child(movie,'mvhd',20);
 if(!header)return buffer;
 const rate=data.getUint32(header[0]+12),duration=Math.round(seconds*rate);
 const original=data.getUint32(header[0]+16);
 if(!(duration>0&&original>duration&&original-duration<rate*.04))return buffer;
 const fields=[header[0]+16];
 for(const track of boxes(...movie,'trak')){
  const tk=child(track,'tkhd',24);
  if(!tk)return buffer;
  if(data.getUint32(tk[0]+20)<=duration)continue;
  const edit=child(child(track,'edts'),'elst',20);
  if(!edit||data.getUint32(edit[0]+4)!==1||data.getUint32(edit[0]+8)!==original)return buffer;
  fields.push(tk[0]+20,edit[0]+8)
 }
 if(fields.length>1)for(const offset of fields)data.setUint32(offset,duration);
 return buffer
}
