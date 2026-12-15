// Independent, local onset and frequency analysis; this is DSP, not stem separation.
export function analyze(samples,sampleRate=22050,rate=30){
 const hop=Math.round(sampleRate/rate), size=1024, levels=[], re=new Float64Array(size),im=new Float64Array(size);
 const window=Float64Array.from({length:size},(_,i)=>.5-.5*Math.cos(2*Math.PI*i/(size-1)));
 let prevBass=0,prevEnergy=0,last=-100,history=[],maxRms=.001,maxBass=.001,maxBand=.001;
 const edges=Array.from({length:25},(_,i)=>Math.max(1,Math.round(45*Math.pow(9000/45,i/24)*size/sampleRate)));
 for(let at=0;at<samples.length;at+=hop){
  let sum=0;
  for(let i=0;i<size;i++){let x=samples[at+i]||0;sum+=x*x;re[i]=x*window[i];im[i]=0}
  for(let i=1,j=0;i<size;i++){let bit=size>>1;for(;j&bit;bit>>=1)j^=bit;j^=bit;if(i<j){[re[i],re[j]]=[re[j],re[i]]}}
  for(let len=2;len<=size;len*=2){let angle=-2*Math.PI/len;for(let i=0;i<size;i+=len)for(let j=0;j<len/2;j++){let c=Math.cos(angle*j),s=Math.sin(angle*j),k=i+j,l=k+len/2,r=re[l]*c-im[l]*s,q=re[l]*s+im[l]*c;re[l]=re[k]-r;im[l]=im[k]-q;re[k]+=r;im[k]+=q}}
  const mag=Array.from({length:size/2},(_,i)=>Math.hypot(re[i],im[i])/size);
  const rms=Math.sqrt(sum/size),bass=mag.slice(1,9).reduce((a,b)=>a+b,0)/8;
  const flux=Math.max(0,bass-prevBass)*2+Math.max(0,rms-prevEnergy)*.4;
  const avg=history.reduce((a,b)=>a+b,0)/Math.max(1,history.length);
  const beat=flux>Math.max(.009,avg*1.7)&&levels.length-last>rate*.22?1:0;
  if(beat)last=levels.length;
  history.push(flux);if(history.length>rate)history.shift();prevBass=bass;prevEnergy=rms;
  const bands=edges.slice(0,24).map((x,j)=>Math.max(...mag.slice(x,Math.max(x+1,edges[j+1]))));
  maxRms=Math.max(maxRms,rms);maxBass=Math.max(maxBass,bass);maxBand=Math.max(maxBand,...bands);
  levels.push([rms,bass,beat,...bands]);
 }
 const round=x=>Math.round(Math.min(1,x)*1000)/1000;
 const result=levels.map(([e,b,on,...bands])=>[round(e/maxRms),round(b/maxBass),on,...bands.map(x=>round(Math.sqrt(x/maxBand)))]);
 const beats=result.flatMap((v,i)=>v[2]?[i*hop/sampleRate]:[]);
 const gaps=beats.slice(1).map((t,i)=>t-beats[i]).filter(g=>g>.29&&g<1.2).sort((a,b)=>a-b);
 let bpm=gaps.length>=3?Math.round(60/gaps[Math.floor(gaps.length/2)]):null;
 return {rate:sampleRate/hop,levels:result,bpm,beats};
}
