import {studio} from './lib.mjs';import fs from 'fs';
const [,,kind,test]=process.argv,tall=kind==='tall',out=`/tmp/s/${kind}`;fs.rmSync(out,{recursive:true,force:true});fs.mkdirSync(out,{recursive:true});
const x=await studio(tall?800:1200,tall?1040:800),{ev,p}=x,N=48,t0=Date.now();
const lerp=(ks,f)=>{for(let i=1;i<ks.length;i++)if(f<=ks[i][0]){const[a,b]=[ks[i-1],ks[i]],k=(f-a[0])/(b[0]-a[0]);return a[1]+(b[1]-a[1])*k}return ks.at(-1)[1]};
await ev(`running=false;loadDesign(presetDesign(0),'p0');cast=['woman'];setView('top');turn.visible=false;turn.material.visible=false`);await x.run(20);await p.waitForTimeout(6000);
// visit night once, so that its shaders and lamps are ready
await x.at(1260);await x.run(10);await x.cut();await p.waitForTimeout(3000);await x.at(1260);await x.run(10);await x.cut();
await ev(`globalThis.qAll=state.items.map(o=>({...o}));{const zone=o=>o.t==='curtain'?9:o.t==='lit'?0:/^(kbase|ktop|counter|kwall|fridge|sprout|washer|laundry|basin|bmirror|toilet|screen|shower|bmat|srack|condenser)$/.test(o.t)?0:o.x>9?1:o.x>6&&o.z<5?2:o.x>6?3:o.x>3?4:5,size=o=>o.t==='rug'?0:/sofa|bed|dining|desk|tv|wardrobe/.test(o.t)?1:2;globalThis.qQ=qAll.filter(o=>zone(o)>0).sort((a,b)=>zone(a)-zone(b)||size(a)-size(b));globalThis.qBase=qAll.filter(o=>!zone(o))}state.items=qBase.map(o=>({...o}));rebuildAll();player.x=9.9;player.z=3.9;player.face=0`);
const total=await ev('qQ.length'),A=6,B=25;let put=0;const born=new Map();
const walk=[[0,[9.9,3.7]],[4,[9.9,4.9]],[14,[10.0,4.9]],[20,[8.2,5.2]],[26,[9.95,5.0]],[34,[10.3,5.15]],[47,[10.3,5.15]]];
const pos=(ks,f)=>[lerp(ks.map(([a,b])=>[a,b[0]]),f),lerp(ks.map(([a,b])=>[a,b[1]]),f)];
for(let f=0;f<N;f++){
 const m=lerp([[0,435],[6,520],[25,750],[32,1040],[36,1110],[41,1165],[47,1350]],f),want=f<A?0:Math.min(total,Math.ceil((f-A+1)/(B-A-1)*total));
 if(put<want){for(let i=put;i<want;i++)born.set(i,f+(i-put)/(want-put));await ev(`for(let i=${put};i<${want};i++)putIn({...qQ[i],id:'q'+i});refreshColliders();refreshLights();furn.children.forEach(g=>g.userData.off=false)`);put=want;}
 const yaw=tall?lerp([[0,1.62],[47,1.95]],f):lerp([[0,.34],[47,.6]],f);
 const [mx,mz]=pos(walk,f),[nx,nz]=pos(walk,Math.min(N-1,f+1)),moving=Math.hypot(nx-mx,nz-mz)>.05;
 await ev(`topCam.yaw=${yaw};topCam.pitch=${tall?1.02:.86};topCam.dist=${tall?19.7:14.4};topCam.x=CEN.x+${tall?.3:-.25};topCam.z=CEN.z+${tall?-.45:.1};player.x=${mx};player.z=${mz};${moving?`player.face=Math.atan2(${nx-mx},${nz-mz})`:f>34?'player.face=1.5':''};player.target=null`);
 await x.at(m);await x.run(f?14:60,.05);
 await ev(`{const w=castIn.get('woman');if(w){w.way=null;w.left=99;const on=${f}>=27;w.x=${f}<33?${lerp([[27,7.2],[33,11.05]],f)}:11.05;w.z=${lerp([[27,5.3],[33,5.0]],f)};w.face=${f}<33?1.3:-1.4;w.g.position.set(w.x,0,w.z);w.g.rotation.y=w.face;w.g.visible=on;if(on&&w.b)stride(.05,${f}<33?.8:0,w.b,${f}*.9)}${moving?`stride(.05,1,person,${f}*.9)`:''}}`).catch(()=>{});
 const drop=[];for(const[i,b]of born){const k=Math.min(1,(f-b+.35)/2.2);if(k<1)drop.push([i,(1-k)*(1-k)*2.6])}
 await ev(`globalThis.qLift=${JSON.stringify(drop)}.map(([i,y])=>{const g=objById.get('q'+i);g.userData.y0=g.position.y;g.position.y+=y;return g})`);
 if(!test||f%+test===0)fs.writeFileSync(`${out}/${String(f).padStart(2,'0')}.png`,await x.cut());
 await ev(`qLift.forEach(g=>g.position.y=g.userData.y0)`);
}
console.log(kind,(Date.now()-t0)/1000,total,x.err);await x.close();
