export const looks=[
 ['Roots Reggae','Display, Georgia, serif','#ffcf78','#153c32','rise',-.035],
 ['Dub Reggae','Condensed, sans-serif','#c7ff78','#261844','echo',0],
 ['Reggae Brasileiro','Sleeve, sans-serif','#ffda76','#075655','sway',.03],
 ['Surf Reggae Y2K','Condensed, sans-serif','#ffefae','#105079','surf',-.09],
 ['Reggae Vintage','Georgia, serif','#ffd99b','#7c3020','press',-.055],
 ['Cinematográfico','Display, Georgia, serif','#f1eee5','#101319','focus',0],
 ['Rap Underground','Impact, Condensed, sans-serif','#ff673e','#19191c','slam',-.045],
 ['VHS Analógico','monospace','#b6f6ff','#281e41','tape',0],
 ['Minimalista','Sleeve, sans-serif','#f6f4ea','#172727','soft',0],
 ['Psicodélico','Georgia, serif','#ff9de7','#35205c','wave',.045],
 ['Editorial','Display, Georgia, serif','#fff7dd','#602c39','column',0],
 ['Personalizado','Condensed, sans-serif','#fef0b6','#202926','rise',0]
];
export function look(p){
 const index=p.look??0;
 const [name,font,ink,bg,move,tilt]=looks[index]||looks[0];
 const base={name,font,ink,bg,move,tilt,size:1,y:.5,outline:0,space:0,align:'center',shadow:true};
 return index===11?{...base,...p.custom}:base
}
export function styleLayer(c,p,t,w,h,beat){
 const {bg,move,ink}=look(p);
 c.save();
 c.globalAlpha=p.layout==='kinetic'?(move==='soft'?.97:.51):.29;
 c.fillStyle=bg;c.fillRect(0,0,w,h);
 if(move==='tape'){
 c.globalAlpha=.18;c.fillStyle='black';
 for(let y=0;y<h;y+=Math.max(3,h/240))c.fillRect(0,y,w,1.5);
 c.globalAlpha=.075;c.fillStyle=ink;c.fillRect(0,h*((t*.42)%1),w,h*.03)
 }
 if(['press','rise','slam','surf'].includes(move)&&p.grain){
 c.fillStyle=ink;c.globalAlpha=.12;
 for(let j=1;j<=330;j++){
 const x=((j*.618034+t*.004)%1)*w,y=((j*j*.00741+Math.floor(t*8)*.043)%1)*h;
 c.fillRect(x,y,Math.max(1,w*.0016),move==='slam'?h*.008:1.5)
 }
 }
 if(move==='focus'&&beat>.4){
 c.fillStyle='black';c.globalAlpha=Math.min(.65,(beat-.4)*.85*(p.intensity??1));c.fillRect(0,0,w,h)
 }
 c.restore()
}
export function letterPose(style,t,age,n,drive){
 const m=style.move,k=Math.exp(-age*9),wave=Math.sin(t*3+n*.8);
 let dx=0,dy=0,angle=style.tilt,zoom=1;
 if(m==='echo')zoom+=.16*k;
 if(m==='rise')dy=.6*k;
 if(m==='sway'){angle+=.035*wave;dy=.12*wave}
 if(m==='surf'){dx=-.8*k;dy=.09*wave}
 if(m==='press')zoom-=.22*k;
 if(m==='focus')zoom-=.16*Math.exp(-age*1.5);
 if(m==='slam'){zoom+=.19*k;dx=.13*Math.sin(age*66)*k}
 if(m==='tape')dx=.026*Math.sin(t*78)*Math.max(0,Math.cos(t*4))**12;
 if(m==='soft')dy=.08*Math.exp(-age*4);
 if(m==='wave'){dy=.18*wave;angle+=.07*wave}
 if(m==='column')dx=(n%2?-1:1)*.55*k;
 return {dx:dx*drive,dy:dy*drive,angle:angle*drive,zoom:1+(zoom-1)*drive}
}
