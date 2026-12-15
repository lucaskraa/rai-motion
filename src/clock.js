export function clipClock(p,frame){
 const clipTime=frame/p.fps,offset=p.offset||0,start=p.start||0;
 return {clipTime,lyricTime:clipTime-offset,audioTime:start+clipTime,cueAudioTime:time=>start+time+offset}
}
export function projectClock(p,frame){
 const outputTime=frame/p.fps,clipFrame=frame-(p.open?.leadFrames||0);
 return {...clipClock(p,clipFrame),outputTime,clipFrame,sourceTime:(p.open?.rawStart??p.start??0)+outputTime}
}
export function outputFrameAtClipTime(p,time){
 return (p.open?.leadFrames||0)+Math.ceil(time*p.fps)
}
