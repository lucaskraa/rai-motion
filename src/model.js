export const palettes={
  roots:{name:'Roots',bg:'#14251e',accent:'#e4b75a',light:'#f0e2b5',warm:'#bd513a'},
  surf:{name:'Surf 2000',bg:'#12333b',accent:'#eaca7d',light:'#e7f0d7',warm:'#f16d59'},
  dub:{name:'Dub night',bg:'#241b33',accent:'#a9eb77',light:'#f4dbfa',warm:'#e051a6'}
};
export const initial={title:'Late Tide',artist:'RAI MOTION',theme:'roots',layout:'record',format:'vertical',duration:15,fps:30,start:0,intensity:0.8,grain:true,captionText:'',audioId:'',coverId:'',audioUrl:'',coverUrl:'',analysis:null};
export function dimensions(format){return format==='wide'?[1920,1080]:format==='square'?[1080,1080]:[1080,1920]}
export function parseCaptions(text){return String(text||'').split('\n').map(line=>{const m=line.match(/^\s*(\d+(?:\.\d+)?)\s*\|\s*(.+)$/);return m?{time:Number(m[1]),text:m[2].trim()}:null}).filter(Boolean).sort((a,b)=>a.time-b.time)}
export function signals(analysis,time){
 if(!analysis?.levels?.length) return {energy:.22+.12*Math.sin(time*2.5),bass:.24,beat:0,bands:Array.from({length:24},(_,i)=>.15+.12*Math.sin(time*3+i*.5)**2)};
 const p=Math.max(0,Math.min(analysis.levels.length-1,time*analysis.rate)),i=Math.floor(p),f=p-i;
 const a=analysis.levels[i],b=analysis.levels[Math.min(i+1,analysis.levels.length-1)];
 const lerp=(x,y)=>x+(y-x)*f;
 let beat=0;
 for(let k=i;k>=Math.max(0,i-Math.ceil(analysis.rate*.45));k--) if(analysis.levels[k][2]){beat=Math.exp(-(p-k)/analysis.rate*10);break}
 return {energy:lerp(a[0],b[0]),bass:lerp(a[1],b[1]),beat,bands:Array.from({length:24},(_,j)=>lerp(a[3+j]||0,b[3+j]||0))};
}
