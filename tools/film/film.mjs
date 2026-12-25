// the introduction page's film: node tools/film/film.mjs fly|build wide|tall [every nth], node tools/film/film.mjs pov wide|tall, node tools/film/film.mjs claim wide|tall, then tools/film/save.py
import {studio} from './lib.mjs';import fs from 'fs';
const [,,job,shape,nth]=process.argv,tall=shape==='tall',out=`/tmp/s/c/${shape}`;fs.mkdirSync(out,{recursive:true});
const x=await studio(tall?800:1360,tall?1280:850,{ctx:true,view:job==='pov'?'first':'third'}),{ev,p}=x,t0=Date.now();
const lerp=(ks,f)=>{for(let i=1;i<ks.length;i++)if(f<=ks[i][0]){const[a,b]=[ks[i-1],ks[i]],k=(f-a[0])/(b[0]-a[0]);return a[1]+(b[1]-a[1])*k}return ks.at(-1)[1]};
const spl=(ks,f)=>{const s=k=>k*k*(3-2*k);for(let i=1;i<ks.length;i++)if(f<=ks[i][0]){const[a,b]=[ks[i-1],ks[i]],k=s((f-a[0])/(b[0]-a[0]));return a[1].map((v,j)=>v+(b[1][j]-v)*k)}return ks.at(-1)[1]};
const town=async()=>{await ev(`setView('free');buildTown(true)`);await p.waitForLoadState('networkidle');await p.waitForTimeout(5000)};
await ev(`running=false;loadDesign(presetDesign(0),'p0');${job==='fly'||job==='claim'?'':''}`);await x.run(20);await p.waitForTimeout(2500);
const FLY=34,BUILD=22;
// yaw, pitch, distance (its logarithm, so that the fall feels even), and what is looked at from the middle of the home
const near=tall?[.3,.8,Math.log(15.5),-4.2,0,.4]:[.42,.84,Math.log(15.2),-.1,0,.2];
const cam=(f)=>{const a=[-2.5,.4,Math.log(tall?330:262),tall?2:20,34,tall?16:0],b=[-.95,.5,Math.log(tall?190:150),14,20,0];const k=f/(FLY-1),q=k*k*(3-2*k),m=k<.62?spl([[0,a],[.62,b]],k):spl([[.62,b],[1,near]],k);const yaw=a[0]+(near[0]-a[0])*(k*.35+q*.65);m[0]=yaw;return m};
const put=async([yaw,pitch,ld,dx,y,dz])=>ev(`Object.assign(topCam,{yaw:${yaw},pitch:${pitch},dist:${Math.exp(ld)},x:CEN.x+${dx},y:${y},z:CEN.z+${dz}});Object.assign(arm,{yaw:topCam.yaw,pitch:topCam.pitch,dist:topCam.dist});glide.x=topCam.x;glide.z=topCam.z;free.y=topCam.y;free.fly=0`);
// far streets fade into a sky of the very colour of the haze, so no edge shows
const haze=c=>ev(`{sky.material=new THREE.MeshBasicMaterial({color:'${c}',side:THREE.BackSide,fog:false,toneMapped:false,depthWrite:false});scene.fog.color.set('${c}');scene.fog.near=150;scene.fog.far=720}`);
const save=(n)=>x.shot().then(b=>fs.writeFileSync(`${out}/${n}.png`,b));
if(job==='fly'){await town();await x.at(980);await ev(`state.items=state.items.filter(o=>/^(kbase|ktop|counter|kwall|fridge|sprout|washer|laundry|basin|bmirror|toilet|screen|shower|bmat|srack|condenser|lit)$/.test(o.t));rebuildAll();player.x=9.9;player.z=4.6;player.face=0`);await put(cam(0));await x.run(60,.05);
 for(let f=0;f<FLY;f++){if(nth&&f%nth&&f!==FLY-1)continue;await put(cam(f));await x.run(nth?60:5,.04);await put(cam(f));await x.run(1,.001);await haze('#cfe3f2');await save(`${String(f).padStart(2,'0')}`)}}
if(job==='build'){await town();await x.at(980);
 await ev(`{const zone=o=>o.t==='curtain'?9:o.t==='lit'?0:/^(kbase|ktop|counter|kwall|fridge|sprout|washer|laundry|basin|bmirror|toilet|screen|shower|bmat|srack|condenser)$/.test(o.t)?0:${tall?'o.x>9?5:o.x>6&&o.z<5?4:o.x>6?3:o.x>3?2:1':'o.x>9?1:o.x>6&&o.z<5?2:o.x>6?3:o.x>3?4:5'},size=o=>o.t==='rug'?0:/sofa|bed|dining|desk|tv|wardrobe/.test(o.t)?1:2,all=state.items.map(o=>({...o}));globalThis.qQ=all.filter(o=>zone(o)>0).sort((a,b)=>zone(a)-zone(b)||size(a)-size(b));state.items=all.filter(o=>!zone(o))}rebuildAll();player.x=9.9;player.z=4.6;player.face=0`);
 const total=await ev('qQ.length');let n=0;const born=new Map();await put(near);await x.run(80,.05);
 for(let f=1;f<=BUILD;f++){const want=Math.min(total,Math.ceil(f/(BUILD-4)*total));if(want>n){for(let i=n;i<want;i++)born.set(i,f+(i-n)/(want-n));await ev(`for(let i=${n};i<${want};i++)putIn({...qQ[i],id:'q'+i});refreshColliders();refreshLights()`);n=want}
  if(nth&&f%nth&&f!==BUILD)continue;
  const k=f/BUILD,s=k*k*(3-2*k),end=tall?[.42,.74,Math.log(13),2.6,0,1]:[.3,.7,Math.log(11.2),1.6,0,1.1],c=near.map((v,j)=>v+(end[j]-v)*s);await put(c);
  await ev(`{const w=castIn.get('woman');player.x=${lerp([[1,9.9],[12,9.9],[18,10.25]],f)};player.z=${lerp([[1,4.6],[18,5.15]],f)};player.face=${f<18?.4:1.4};if(w){w.way=null;w.left=99;w.x=11.05;w.z=5;w.face=-1.4}}`);await x.run(5,.04);await put(c);await x.run(1,.001);
  await ev(`{const w=castIn.get('woman');if(w)w.g.visible=${f>=14}}`);
  const drop=[];for(const[i,b]of born){const q=Math.min(1,(f-b+.35)/2.2);if(q<1)drop.push([i,(1-q)*(1-q)*2.4])}
  await ev(`globalThis.qLift=${JSON.stringify(drop)}.map(([i,y])=>{const g=objById.get('q'+i);g.userData.y0=g.position.y;g.position.y+=y;return g})`);await save(String(FLY-1+f).padStart(2,'0'));await ev(`qLift.forEach(g=>g.position.y=g.userData.y0)`)}}
if(job==='pov'){await p.waitForTimeout(2500);await x.at(980);
 for(const w of ['man','baby','cat','elder','chair']){await ev(`loadPerson('${w}')`);await p.waitForTimeout(1800);const at=w==='cat'?[11.1,4.95]:[10.5,4.2],pl=`player.x=${at[0]};player.z=${at[1]};player.face=Math.atan2(-(10.95-${at[0]}),-(7.5-${at[1]}));player.fpPitch=${({baby:.12,cat:.06})[w]??-.1};{const f=castIn.get('woman');if(f){f.way=null;f.left=99;f.x=10.15;f.z=6.95;f.face=1.75}}`;await ev(`setView('first');wideFov=${tall?70:74};${pl}`);for(let i=0;i<6;i++){await x.run(5);await ev(pl)}await x.run(1,.001);await save('pov-'+w);console.log(w,await ev('eyeY()'))}}
if(job==='claim'){await town();await x.at(1152);const c=tall?[-2.2,.3,Math.log(250),0,24,20]:[-2.2,.3,Math.log(225),14,32,6];await put(c);await x.run(80,.05);await p.waitForTimeout(3000);await x.at(1152);await x.run(30,.03);await put(c);await x.run(1,.001);await haze('#9a7f96');await save('claim');
 const d=await ev(`(()=>{const L=[[0,2.5],[4.1,2.5],[4.1,0],[9,0],[9,2],[10.7,2],[10.7,1.2],[12.4,1.2],[12.4,7.5],[9.3,7.5],[9.3,9.1],[0,9.1]],L3=[[0,2.9],[3.4,2.9],[3.4,.2],[6.6,.2],[6.6,1.9],[8.1,1.9],[8.1,1.2],[9.8,1.2],[9.8,7.5],[6.6,7.5],[6.6,8.8],[0,8.8]];ctx.updateMatrixWorld(true);const o={};for(const b of[0,1])for(const u in UNITS[b])o[u]=(three(+u)?L3:L).flatMap(q=>{const[X1,Z1]=onStorey(+u,...q),v=new THREE.Vector3(X1,0,Z1);if(b)v.applyMatrix4(otherBase());v.applyMatrix4(ctx.matrixWorld);return[+v.x.toFixed(1),+v.z.toFixed(1)]});return JSON.stringify({storey,m:new THREE.Matrix4().multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse).elements.map(v=>+v.toFixed(6)),u:o})})()`);fs.writeFileSync(`${out}/claim.json`,d);console.log(d.length)}
console.log(job,shape,(Date.now()-t0)/1000,x.err);await x.close();
