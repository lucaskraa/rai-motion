export const urls=["./photos/1470229722913-7c0e2dbbafd3.jpg", "./photos/1473116763249-2faaef81ccda.jpg", "./photos/1500375592092-40eb2168fd21.jpg", "./photos/1502680390469-be75c86b636f.jpg", "./photos/1507525428034-b723cf961d3e.jpg", "./photos/1514525253161-7a46d19cd819.jpg", "./photos/1518837695005-2083093ee35b.jpg", "./photos/1519046904884-53103b34b206.jpg"];
export const photos=[];
export const ready=Promise.all(urls.map(async(url,i)=>{
 const img=new Image();img.src=url;
 try{await img.decode();photos[i]=img}catch{}
}));
