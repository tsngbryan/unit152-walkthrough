import {open} from '../check/open.mjs';
export async function studio(w,h,{ctx=false,who='man',view='top'}={}){
const x=await open(new URL('../..',import.meta.url).pathname,{ui:{unit:152,storey:7,view,nomini:1},w,h,init:`const raf=requestAnimationFrame;window.requestAnimationFrame=f=>raf(()=>setTimeout(()=>f(performance.now()),300))`});
const {p,ev}=x;await p.waitForTimeout(5000);await p.waitForLoadState('networkidle');await p.waitForTimeout(3000);
await p.addStyleTag({content:'body>*:not(canvas#c){visibility:hidden!important}'});
await ev(`real=true;rsDate=new Date(2026,11,21);globalThis.noArc=()=>{if(arcs)arcs.g.visible=false;marker.visible=false;avatar.visible=false;turn.visible=ring.visible=false;if(!showCtx)for(const g of PORCH)g.visible=false}`);
if(!ctx)await ev(`showCtx=false;ctx.visible=site.visible=town.visible=false`);
// see-through picture: drawn on black and on white, and the difference is how much shows through
x.cut=()=>ev(`(()=>{noArc();const c=renderer.domElement,W=c.width,H=c.height,k=document.createElement('canvas');k.width=W;k.height=H;const g=k.getContext('2d',{willReadFrequently:true});const b0=scene.background,f0=scene.fog;scene.fog=null;sky.visible=false;const one=c0=>{scene.background=new THREE.Color(c0);renderer.shadowMap.needsUpdate=true;renderer.render(scene,camera);g.drawImage(c,0,0);return g.getImageData(0,0,W,H)};const a=one('#000000'),b=one('#ffffff');scene.background=b0;scene.fog=f0;sky.visible=true;for(let i=0;i<a.data.length;i+=4){const al=255-Math.max(0,(b.data[i]-a.data[i]+b.data[i+1]-a.data[i+1]+b.data[i+2]-a.data[i+2])/3);for(let j=0;j<3;j++)a.data[i+j]=al?Math.min(255,a.data[i+j]*255/al):0;a.data[i+3]=al}g.putImageData(a,0,0);return k.toDataURL('image/png')})()`).then(s=>Buffer.from(s.split(',')[1],'base64'));
x.shot=()=>ev(`(()=>{noArc();renderer.shadowMap.needsUpdate=true;reflect();renderer.render(scene,camera);return renderer.domElement.toDataURL('image/png')})()`).then(s=>Buffer.from(s.split(',')[1],'base64'));
x.at=async(m)=>{await ev(`rsMin=${m};applyLighting();nightK=nightGoal();lampK=lampGoal();hallK=hallGoal();if(dark()!==wasDark){wasDark=dark();eachHome(refreshLights)}paintLight();sunIn.value=sunTo`)};
x.run=(n,dt=.04)=>ev(`for(let i=0;i<${n};i++)update(${dt})`);
return x}
