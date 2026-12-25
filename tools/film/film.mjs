// the introduction page's films, picture by picture into /tmp/s/c: node tools/film/film.mjs fly|build|claim wide|tall, or eyes|along wide 1 0 0 man|baby|dog|elder|chair (along: the same walk from beside them), or pet|sun|looks wide. After the shape: every nth picture for a quick look, from, to. Then tools/film/save.py
import {studio} from './lib.mjs';import fs from 'fs';
const [,,job,shape,nth,from=0,to=1e9]=process.argv,tall=shape==='tall',out=`/tmp/s/c/${shape}`;fs.mkdirSync(out,{recursive:true});
const x=await studio(job==='along'?960:tall?800:1360,job==='along'?1040:tall?1280:850,{ctx:true,view:['eyes','along','pet'].includes(job)?'first':'third'}),{ev,p}=x,t0=Date.now();
const lerp=(ks,f)=>{for(let i=1;i<ks.length;i++)if(f<=ks[i][0]){const[a,b]=[ks[i-1],ks[i]],k=(f-a[0])/(b[0]-a[0]);return a[1]+(b[1]-a[1])*k}return ks.at(-1)[1]};
const spl=(ks,f)=>{const s=k=>k*k*(3-2*k);for(let i=1;i<ks.length;i++)if(f<=ks[i][0]){const[a,b]=[ks[i-1],ks[i]],k=s((f-a[0])/(b[0]-a[0]));return a[1].map((v,j)=>v+(b[1][j]-v)*k)}return ks.at(-1)[1]};
const town=async()=>{await ev(`setView('free');buildTown(true)`);await p.waitForLoadState('networkidle');await p.waitForTimeout(5000)};
await ev(`running=false;loadDesign(presetDesign(0),'p0');${job==='fly'||job==='claim'?'':''}`);await x.run(20);await p.waitForTimeout(2500);
// one move from the first picture to the last. Each key: when, then yaw, pitch, distance (its logarithm), and what is looked at from the middle of the home
const FLY=480,BUILD=240,LIVE=150,TURN=655,FOLD=[136,264];
const KEYS=tall?[[0,-2.6,.36,Math.log(330),2,34,16],[.4,-1.9,.42,Math.log(200),8,26,6],[.62,-1.5,.52,Math.log(110),10,10,2],[.82,-.95,.68,Math.log(36),4,2,0],[1,.3,.8,Math.log(15.5),-4.2,0,.4],[1.12,.42,.74,Math.log(13),2.6,0,1]]
 :[[0,-2.6,.36,Math.log(270),18,34,0],[.4,-1.9,.42,Math.log(165),14,26,4],[.62,-1.5,.52,Math.log(92),12,10,2],[.82,-.95,.68,Math.log(33),5,2,0],[1,.42,.84,Math.log(15.2),-.1,0,.2],[1.12,.3,.72,Math.log(11.4),1.6,0,1]];
// a curve through the keys that never swings past one (Fritsch and Carlson), then walked at an even pace as the eye sees it: slow to start, slower over the home, and never standing still between
const curve=j=>{const n=KEYS.length,h=[],d=[],m=[];for(let i=0;i<n-1;i++){h.push(KEYS[i+1][0]-KEYS[i][0]);d.push((KEYS[i+1][j]-KEYS[i][j])/h[i])}m[0]=d[0];m[n-1]=d[n-2];for(let i=1;i<n-1;i++)m[i]=d[i-1]*d[i]<=0?0:3*(h[i-1]+h[i])/((2*h[i]+h[i-1])/d[i-1]+(h[i]+2*h[i-1])/d[i]);
 return t=>{let i=0;while(i<n-2&&t>KEYS[i+1][0])i++;const u=(t-KEYS[i][0])/h[i],v=u*u,w=v*u;return KEYS[i][j]*(2*w-3*v+1)+h[i]*m[i]*(w-2*v+u)+KEYS[i+1][j]*(3*v-2*w)+h[i]*m[i+1]*(w-v)}};
const C=[1,2,3,4,5,6].map(curve),spot=t=>C.map(f=>f(t)),far=[[0,0]];
for(let i=1,p=spot(0),s=0;i<=6000;i++){const t=i/6000*1.12,q=spot(t),r=Math.exp(q[2]);s+=Math.hypot(.8*(q[0]-p[0]),q[1]-p[1],.6*(q[2]-p[2]),(q[3]-p[3])/r,(q[4]-p[4])/r,(q[5]-p[5])/r);far.push([t,s]);p=q}
const homeAt=far.find(q=>q[0]>=1)[1],all=far.at(-1)[1],soft=(f,a,b)=>{const k=Math.max(0,Math.min(1,(f-a)/(b-a)));return k*k*(3-2*k)};
const slow=(all-homeAt)/(BUILD-30),pace=[];{const w=f=>.25+.75*soft(f,0,60),dn=f=>soft(f,370,FLY);let a=0,b=0;for(let f=0;f<FLY;f++){a+=w(f)*(1-dn(f));b+=slow*dn(f)}const v=(homeAt-b)/a;for(let f=0;f<FLY+BUILD;f++)pace.push(f<FLY?v*w(f)*(1-dn(f))+slow*dn(f):slow*(1-soft(f,FLY+BUILD-60,FLY+BUILD)))}
const gone=[0];for(const v of pace)gone.push(gone.at(-1)+v);
const cam0=f=>{const s=Math.min(all,gone[f]);let i=far.findIndex(q=>q[1]>=s);i=Math.max(1,i<0?far.length-1:i);const[a,b]=[far[i-1],far[i]];return spot(a[0]+(b[0]-a[0])*(s-a[1])/((b[1]-a[1])||1))};
// from picture TURN on the camera leaves that curve, without a jerk, and comes down to the people who move in
const NEAR=process.argv[7]?.split(',').map(Number)||(tall?[.36,.6,Math.log(9.4),4.2,.3,.2]:[.3,.56,Math.log(6.3),4.3,.5,.3]);
const cam=f=>{if(f<=TURN)return cam0(f);const a=cam0(TURN),b=cam0(TURN-1),n=FLY+BUILD+LIVE-1-TURN,u=Math.min(1,(f-TURN)/n),v=u*u,w=v*u;return a.map((q,i)=>q*(2*w-3*v+1)+(q-b[i])*n*(w-2*v+u)+NEAR[i]*(3*v-2*w))};
const put=async([yaw,pitch,ld,dx,y,dz])=>ev(`Object.assign(topCam,{yaw:${yaw},pitch:${pitch},dist:${Math.exp(ld)},x:CEN.x+${dx},y:${y},z:CEN.z+${dz}});Object.assign(arm,{yaw:topCam.yaw,pitch:topCam.pitch,dist:topCam.dist});glide.x=topCam.x;glide.z=topCam.z;free.y=topCam.y;free.fly=0`);
// the storeys above the home sink away as the camera comes closer
const fold=f=>ev(`free.whole=${1-soft(f,...FOLD)};over.scale.y=Math.max(.001,free.whole);over.visible=free.whole>.004`);
const name=f=>String(f).padStart(3,'0');
// far streets fade into a sky of the very colour of the haze, so no edge shows
const haze=c=>ev(`{sky.material=new THREE.MeshBasicMaterial({color:'${c}',side:THREE.BackSide,fog:false,toneMapped:false,depthWrite:false});scene.fog.color.set('${c}');scene.fog.near=150;scene.fog.far=720}`);
const save=(n)=>x.shot().then(b=>fs.writeFileSync(`${out}/${n}.png`,b));
const FIXED='/^(kbase|ktop|counter|kwall|fridge|sprout|washer|laundry|basin|bmirror|toilet|screen|shower|bmat|srack|condenser)$/',step=+nth||1;
if(job==='fly'){await town();await x.at(980);await ev(`state.items=state.items.filter(o=>o.t==='lit'||${FIXED}.test(o.t));rebuildAll();player.x=9.9;player.z=4.6;player.face=0`);await fold(+from);await put(cam(+from));await x.run(60,.05);
 for(let f=+from;f<Math.min(FLY,to);f+=step){await fold(f);await put(cam(f));await x.run(step>1?12:1,.02);await put(cam(f));await x.run(1,.001);await fold(f);await haze('#cfe3f2');await save(name(f))}}
// a film that starts midway first goes the way there, so that the walls stand as they would have. From picture 668 on, walls that sank a while ago may stand again
const CALM='clearWay=()=>{};0',RISE=`for(const l of[wallMeshes,glassMeshes,doorFrames,ctxCut])for(const m of l){const u=m.userData.cut||m.userData;if(u.lowS)u.lowS=false}`,before=async f=>{for(let g=FLY;g<f;g+=4){if(g===668)await ev(RISE);await put(cam(g));await x.run(1,.08)}};
// each piece falls for FALL pictures and settles; its shade and its light arrive with it
if(job==='build'){const FALL=30;await town();await x.at(980);
 await ev(`{const zone=o=>o.t==='curtain'?9:o.t==='lit'||${FIXED}.test(o.t)?0:${tall?'o.x>9?5:o.x>6&&o.z<5?4:o.x>6?3:o.x>3?2:1':'o.x>9?1:o.x>6&&o.z<5?2:o.x>6?3:o.x>3?4:5'},size=o=>o.t==='rug'?0:/sofa|bed|dining|desk|tv|wardrobe/.test(o.t)?1:2,all=state.items.map(o=>({...o}));globalThis.qQ=all.filter(o=>zone(o)>0).sort((a,b)=>zone(a)-zone(b)||size(a)-size(b));state.items=all.filter(o=>!zone(o))}rebuildAll();player.x=9.9;player.z=4.6;player.face=0`);
 const total=await ev('qQ.length'),born=i=>6+i/total*(BUILD-FALL-32);let n=0,down=0;await fold(FLY);await put(cam(FLY));await x.run(90,.05);
 if(+from){await ev(CALM);await before(FLY+ +from)}
 for(let f=+from;f<Math.min(BUILD,to);f+=step){if(FLY+f===668)await ev(RISE);while(n<total&&born(n)<=f){await ev(`putIn({...qQ[${n}],id:'q${n}'});objById.get('q${n}').userData.off=1`);n++}
  let d=down;while(d<n&&born(d)+FALL<=f)d++;if(d>down){await ev(`for(let i=${down};i<${d};i++)objById.get('q'+i).userData.off=undefined;refreshColliders();refreshLights()`);down=d}
  const c=cam(FLY+f);await put(c);await x.run(step>1?12:1,.02);await put(c);await x.run(1,.001);await fold(FLY);
  const drop=[];for(let i=down;i<n;i++){const u=(f-born(i))/FALL,v=u<.72?1-(u/.72)**2:.045*Math.sin((u-.72)/.28*Math.PI);drop.push([i,v*2.6,Math.min(1,u*6)])}
  await ev(`globalThis.qLift=${JSON.stringify(drop)}.map(([i,y,k])=>{const g=objById.get('q'+i);g.userData.y0=g.position.y;g.position.y+=y;g.visible=true;g.scale.setScalar(k);return g})`);await save(name(FLY+f));await ev(`qLift.forEach(g=>{g.position.y=g.userData.y0;g.scale.setScalar(1)})`)}}
// the people who move in: they come through the door and go about their evening, STEP seconds from picture to picture
if(job==='home'){const STEP=.085;await town();await x.at(980);await ev(`player.x=-30;player.z=-30;player.face=0`);await fold(FLY);await put(cam(FLY));await x.run(40,.05);await ev(CALM);await before(FLY+BUILD);await put(cam(FLY+BUILD));await x.run(1,.02);
 await ev(`globalThis.qNow=1e5;playing=true;performance.now=()=>qNow;cast=['child','woman','man'];castLook=0`);for(let i=0;i<80&&!await ev(`castIn.size===3&&[...castIn.values()].every(f=>f.b)`);i++){await x.run(1,.01);await p.waitForTimeout(300)}
 await ev(`{const so=state.items.find(o=>o.t==='sofa'),tv=state.items.find(isTV),w=castIn.get('woman'),m=castIn.get('man'),c=castIn.get('child');for(const f of[w,c,m]){f.x=10.55;f.z=2.2;f.way=null}
  const L=seatsOf(so).map(s=>toSeat(w,s)).filter(Boolean);begin(w,'tv',L[0],{set:tv.id});const M=seatsOf(so).map(s=>toSeat(c,s)).filter(Boolean);begin(c,'sit',M.at(-1));DO.cook(m);[c,w,m].forEach((f,i)=>{f.left=1e3;f.x=11+i*.75;f.z=.25;f.face=-1.57;f.way.unshift([10.6,.25],[10.6,2.1])})}`);
 for(let f=0;f<LIVE;f++){await ev(`qNow+=${STEP*1000}`);await put(cam(FLY+BUILD+f));await x.run(1,STEP);await put(cam(FLY+BUILD+f));if(f%step)continue;await x.run(1,.0001);await fold(FLY);await save(name(FLY+BUILD+f))}
 console.log(JSON.stringify(await ev(`[...castIn.values()].map(f=>[f.k,f.stage,f.act,f.x,f.z])`)))}
const EYE=`globalThis.qEye=(x,y,z,a,b,c,fov,roll=0)=>{camera.near=.04;camera.far=1500;camera.fov=fov;camera.position.set(x,y,z);camera.lookAt(a,b,c);camera.rotateZ(roll);camera.updateProjectionMatrix();camera.updateMatrixWorld()};`;
/* what each of them sees, each on a way of their own. A stop: seconds, where the eyes are (x, z), what they look at (x, y, z).
   eye: height in metres. bob: how far the head goes up and down, how often a second, how far it tips */
const WAYS={man:{eye:1.63,fov:72,bob:[.018,1.8,.003],at:[[0,10.45,1.75,10.7,1.25,6],[2.2,10.4,3.6,10.8,1.05,6.6],[3.9,10.0,5.0,10.9,.95,8],[6,10.02,6.75,11.3,1.1,9]]},
 baby:{eye:.34,fov:84,bob:[.014,1.5,.02],at:[[0,10.35,4.75,10.8,.42,7],[2.4,10.72,5.85,10.8,.34,7.3],[4.4,10.8,6.75,10.8,.55,8.2],[6,10.9,7.2,11.7,1.25,7.9]]},
 dog:{eye:.38,fov:90,bob:[.045,2.9,.012],ball:1,at:[[0,3.6,5.25,6,.25,5.15],[2,7.0,5.3,9,.2,4.95],[3.4,9.2,4.75,11,.15,5.1],[4.6,10.6,4.95,11.7,.12,5.1],[5.4,10.95,5,11.75,.08,5.1]]},
 elder:{eye:1.48,fov:74,min:1290,bob:[.012,1.1,.009],at:[[0,2.95,7.6,2.7,.7,5],[3,2.75,5.9,2.35,.75,4],[5.6,2.4,4.75,2.6,.7,3.2],[7.4,2.35,4.15,2.85,.65,3.2]]},
 chair:{eye:1.2,fov:76,bob:[0,1,0],at:[[0,9.7,4.75,8.6,1,2.6],[2.4,8.62,3.7,8.3,.95,1.6],[4.4,8.5,2.45,7.5,.85,.7],[6.4,8.15,1.75,7,.85,.6]]}};
/* the same moments from beside them. back: how far the middle of the body is behind the eyes. cam: seconds, where the camera is (x, height, z); to: the height it looks at */
const SIDE={man:{back:.06,fov:56,to:1.02,cam:[[0,10.45,1.35,5.6],[1.4,10.6,1.35,6.1],[2.4,11.2,1.35,6.0],[3.2,11.85,1.37,5.4],[4,12.1,1.4,4.7],[6,11.5,1.45,4.1]]},
 baby:{back:.12,fov:48,to:.24,cam:[[0,11.75,.62,4.6],[2.4,11.75,.56,4.75],[4.4,11.55,.5,5.15],[6,11.45,.46,5.7]]},
 dog:{who:'jack',back:.3,fov:46,to:.3,cam:[[0,2.25,.75,5.2],[2,5.5,.72,5.25],[3.4,7.6,.7,5.3],[4.6,8.75,.68,4.9],[5.4,9.25,.64,4.6]]},
 elder:{back:.05,room:.55,fov:52,to:.95,cam:[[0,1.75,1.5,8.85],[3,1.7,1.45,7.9],[5.6,1.8,1.42,6.9],[7.4,1.9,1.4,6.4]]},
 chair:{back:0,fov:48,to:.75,cam:[[0,11.2,1.5,6.2],[2.4,10.3,1.45,5.7],[4.4,9.5,1.4,4.9],[6.4,9.1,1.4,4.4]]}};
const BLEND=12;
if(job==='eyes'||job==='along'){const k=process.argv[7]||'man',W=WAYS[k],S=job==='along'&&SIDE[k],T=W.at.at(-1)[0],N=Math.round(T*24)+BLEND,dir=`/tmp/s/c/${k}${S?'2':''}`;fs.mkdirSync(dir,{recursive:true});await ev(`setView('first');${EYE}player.x=${k==='elder'?2.4:9.5};player.z=${k==='elder'?5.4:4.8}`);await x.at(W.min||980);
 if(W.ball)await ev(`state.items.push({id:'qy',t:'pettoy',st:'ball',x:5,z:5.2,r:0});rebuildAll()`);await x.run(40);
 // a smooth way through the stops: Catmull-Rom, with even time between
 const way=(at,t)=>{const T=at.at(-1)[0];t=Math.max(0,Math.min(t,T-1e-4));let i=0;while(at[i+1][0]<=t)i++;const a=at[Math.max(0,i-1)],b=at[i],c=at[i+1],d=at[Math.min(at.length-1,i+2)],h=c[0]-b[0],u=(t-b[0])/h;return b.slice(1).map((_,n)=>{const j=n+1,m=(c[j]-a[j])/((c[0]-a[0])||h)*h,n1=(d[j]-b[j])/((d[0]-b[0])||h)*h;return b[j]*(2*u**3-3*u*u+1)+m*(u**3-2*u*u+u)+c[j]*(3*u*u-2*u**3)+n1*(u**3-u*u)})},go=t=>way(W.at,t);
 // the figure itself: it faces where it goes, and where it looks once it stands
 let face=null,cx=null;if(S){const who=S.who||k;await ev(`globalThis.qNow=1e5;playing=true;performance.now=()=>qNow;globalThis.qB=null;makePerson('${who}',lookOf('${who}')).then(b=>{dress(b,lookOf('${who}'));const g=new THREE.Group();g.add(b.g);scene.add(g);globalThis.qB={b,g,t:0}});0`);for(let i=0;i<60&&!await ev('!!qB');i++)await p.waitForTimeout(250);await p.waitForLoadState('networkidle')}
 const body=t=>{const a=go(t-.05),b=go(t+.05),v=[(b[0]-a[0])*10,(b[1]-a[1])*10],q=go(t),sp=t>T-.05?0:Math.hypot(...v),look=Math.atan2(q[2]-q[0],q[4]-q[1]),w=Math.min(1,sp/.35),m=Math.atan2(v[0]*w+Math.sin(look)*(1-w),v[1]*w+Math.cos(look)*(1-w));return[q,m,sp]};
 const stepOn=async(t,dt)=>{const[q,m,sp]=body(t);if(face===null)face=m;face+=Math.atan2(Math.sin(m-face),Math.cos(m-face))*Math.min(1,dt*6);const X1=q[0]-Math.sin(face)*S.back,Z1=q[1]-Math.cos(face)*S.back;await ev(`{const f=qB;qNow+=${dt*1000};f.b.room=${S.room||1};f.t+=${dt*sp*3.6/(S.room||1)**.7};stride(${dt},${sp},f.b,f.t);f.g.position.set(${X1},0,${Z1});f.g.rotation.y=${face}}`);return[X1,Z1]};
 if(S)for(let i=0;i<30;i++)await stepOn(0,1/24);
 for(let f=0;f<N;f++){const t=f/24,[X1,Z1,a,b,c]=go(t),[up,often,tip]=W.bob,w=t*often*Math.PI*2,near1=Math.min(1,Math.max(0,(T-t)*1.5));let at;
  if(S)at=await stepOn(t,1/24);if(f%step)continue;
  if(W.ball){const q=go(Math.min(T,t+.42)),far1=Math.max(0,1-t/T)*.5;await ev(`{const g=objById.get('qy');g.position.set(${q[0]+.5+far1},${Math.abs(Math.sin(t*4.4))*.32*Math.max(0,1-t/4.6)},${q[1]+.02});g.rotation.set(0,0,${-t*14*Math.max(.2,1-t/5.4)})}`)}
  if(S){const c=way(S.cam,t);cx=cx?cx.map((v,i)=>v+(at[i]-v)*(step>1?1:.22)):at;await ev(`qEye(${c},${cx[0]},${S.to},${cx[1]},${S.fov})`)}
  else await ev(`qEye(${X1},${W.eye+Math.abs(Math.sin(w/2))*up*2*near1-up},${Z1},${a},${b},${c},${W.fov},${Math.sin(w/2)*tip*near1})`);await x.shot().then(b=>fs.writeFileSync(`${dir}/${name(f)}.png`,b))}}
/* the cat chases its yarn, pounces, and climbs its tower. Every step is drawn twice: from beside it, and from its own eyes */
if(job==='pet'){await p.setViewportSize({width:720,height:900});for(const k of['near','cat'])fs.mkdirSync(`/tmp/s/c/${k}`,{recursive:true});await ev(`setView('first');${EYE}`);await x.at(980);
 await ev(`state.items.push({id:'qc',t:'petcat',x:2.2,z:6.9,r:0},{id:'qt',t:'pettree',st:'oak',x:12.2,z:4.65,r:-60},{id:'qy',t:'pettoy',st:'yarn',x:8.9,z:4.95,r:0});rebuildAll();player.x=6.6;player.z=5.3`);for(let i=0;i<8;i++){await x.run(12);await p.waitForTimeout(400)}
 await ev(`{globalThis.qP=[...pals4.values()][0];Object.assign(qP,{x:7.85,z:5.05,y:0,lie:0,sit:0,face:1.57,do:'play',act:'',left:99,way:null,hops:null,jump:null,ae:0});goFor(qP,toyOf(state.items.find(o=>o.id==='qy')));globalThis.qT=qP.toy;qP.bats=2;globalThis.qC=null;globalThis.qS=null;globalThis.qN=0;globalThis.qUp=0;globalThis.qR=0}
 globalThis.qStep=()=>{const dt=1/24,p1=qP;qN++;p1.left=Math.max(p1.left,5);p1.sayT=0;if(p1.stage==='crouch'&&p1.toy)p1.wait=Math.min(p1.wait,.08);
  const g0=qT.go;update(dt);if(qT.go&&!g0&&p1.toy){const a=qN<60?1.5:1.3;qT.v=[Math.sin(a)*2.3,.9,Math.cos(a)*2.3]}
  if((!p1.toy||qN>112)&&!qUp){qUp=qN;const o=state.items.find(o=>o.id==='qt');globalThis.qH=PERCH.oak.map(q=>onPiece(o,q));Object.assign(p1,{toy:null,act:'',do:'nap',spin:0,curl:0,pad:0,aim:Math.atan2(10.6-qH.at(-1)[0],7-qH.at(-1)[2]),hops:qH.slice()});p1.way=wayTo(p1,nearest(qH[0][0]-.5,qH[0][2]+.25))}
  const e=p1.b.eye,T=[p1.x,p1.y+e*.62,p1.z],up=Math.min(1,qUp?(qN-qUp)/40:0),s=up*up*(3-2*up),f=p1.face+.62,m=(a,b,k)=>a?a.map((v,i)=>v+(b[i]-v)*k):b;
  const side=[p1.x+Math.sin(f)*1.3,p1.y*.8+.34,p1.z+Math.cos(f)*1.3],room=[11.05,.4+p1.y*.92,5.5],c=[Math.min(side[0],11.15),side[1],Math.max(4.3,Math.min(5.6,side[2]))].map((v,i)=>v+(room[i]-v)*s);qC=m(qC,[...c,...T],.16);for(let i=0;i<3;i++)qC[3+i]=qC[3+i]*.4+T[i]*.6;
  const d=[Math.sin(p1.face),0,Math.cos(p1.face)];let L=[p1.x+d[0]*1.2,p1.y+e-.22,p1.z+d[2]*1.2];if(p1.toy){const w=.55;L=L.map((v,i)=>v*(1-w)+[qT.x,Math.max(.12,qT.y),qT.z][i]*w)}
  // on the way up it looks at the next step, then out over the room
  if(qUp){const h=p1.jump?p1.jump.b:p1.hops?.[0];if(h)L=[h[0],h[1]+.12,h[2]];if(!p1.hops?.length&&!p1.jump){qR=Math.min(1,qR+.03);L=[10.6,.75,7]}}
  const E=[p1.x+d[0]*e*.62,p1.y+e*1.04+Math.abs(Math.sin(p1.t))*.012,p1.z+d[2]*e*.62];const E1=m(qS?.slice(0,3),E,.45),L1=m(qS?.slice(3),L,qUp?.13:.36);qS=[...E1,...L1]}`);
 for(let f=0;f<164+BLEND;f++){await ev('qStep()');if(f%step)continue;await ev(`qP.g.visible=true;qEye(...qC,46)`);await x.shot().then(b=>fs.writeFileSync(`/tmp/s/c/near/${name(f)}.png`,b));await ev(`qP.g.visible=false;qEye(...qS,92)`);await x.shot().then(b=>fs.writeFileSync(`/tmp/s/c/cat/${name(f)}.png`,b));await ev(`qP.g.visible=true`)}}
// the ready-made looks, all from one spot. And evening over the living room: from half past five, a picture every minute
const over1=[tall?.36:.3,.8,Math.log(tall?16:12.6),tall?.4:.3,0,.5],over2=(process.argv[7]?.split(',').map(Number))||[-.62,.66,Math.log(9.2),3,0,.4];
if(job==='sun'){await town();await ev(`rsDate=new Date(2026,11,21)`);await fold(FLY);await put(over2);await x.at(1050);await x.run(90,.05);fs.mkdirSync('/tmp/s/c/sun',{recursive:true});
 for(let f=0;f<126;f+=step){await x.at(1050+f);await put(over2);await x.run(f?1:10,.03);await put(over2);await x.run(1,.001);await fold(FLY);await x.shot().then(b=>fs.writeFileSync(`/tmp/s/c/sun/${name(f)}.png`,b))}}
if(job==='looks'){await town();await x.at(980);for(let i=0;i<6;i++){await ev(`loadDesign(presetDesign(${i}),'p${i}')`);await fold(FLY);await put(over1);await x.run(60,.05);await p.waitForLoadState('networkidle');await p.waitForTimeout(2500);await x.run(10,.05);await fold(FLY);await save('look'+i)}}
if(job==='claim'){await town();await x.at(1152);const c=tall?[-2.2,.3,Math.log(250),0,24,20]:[-2.2,.3,Math.log(225),14,32,6];await put(c);await x.run(80,.05);await p.waitForTimeout(3000);await x.at(1152);await x.run(30,.03);await put(c);await x.run(1,.001);await haze('#9a7f96');await save('claim');
 const d=await ev(`(()=>{const L=[[0,2.5],[4.1,2.5],[4.1,0],[9,0],[9,2],[10.7,2],[10.7,1.2],[12.4,1.2],[12.4,7.5],[9.3,7.5],[9.3,9.1],[0,9.1]],L3=[[0,2.9],[3.4,2.9],[3.4,.2],[6.6,.2],[6.6,1.9],[8.1,1.9],[8.1,1.2],[9.8,1.2],[9.8,7.5],[6.6,7.5],[6.6,8.8],[0,8.8]];ctx.updateMatrixWorld(true);const o={};for(const b of[0,1])for(const u in UNITS[b])o[u]=(three(+u)?L3:L).flatMap(q=>{const[X1,Z1]=onStorey(+u,...q),v=new THREE.Vector3(X1,0,Z1);if(b)v.applyMatrix4(otherBase());v.applyMatrix4(ctx.matrixWorld);return[+v.x.toFixed(1),+v.z.toFixed(1)]});return JSON.stringify({storey,m:new THREE.Matrix4().multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse).elements.map(v=>+v.toFixed(6)),u:o})})()`);fs.writeFileSync(`${out}/claim.json`,d);console.log(d.length)}
console.log(job,shape,(Date.now()-t0)/1000,x.err);await x.close();
