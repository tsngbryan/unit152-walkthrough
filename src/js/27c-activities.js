/* ---------- people use the home: they sit, lie down, watch TV, look at art, pour a drink, cook, read, type and look out. You do it by tapping a piece or by standing still for a while; the others in the home choose for themselves ---------- */
// whoever does things is {b: figure, g: group it stands in, x, z, face, t: steps taken}. `self1` is you; the others are in castIn (27b)
const self1={ME:true,x:0,z:0,face:0,t:0},doers=()=>[self1,...castIn.values()];
/* limbs reach for a place: the upper part and the lower part turn so that the wrist or ankle gets there, with the elbow or knee towards `pole`. Everything is in metres from the feet, before the figure turns */
const uV=()=>new THREE.Vector3(),[a1,a2,a3,a4,a5,a6]=[0,0,0,0,0,0].map(uV),[q1,q2,q3,q4]=[0,0,0,0].map(()=>new THREE.Quaternion()),mB=new THREE.Matrix4(),ONE=new THREE.Quaternion();
function frameOf(p,b,pos,q){const l=[];for(let o=b;o&&o!==p.body;o=o.parent)l.push(o);pos.set(0,0,0);q.identity();for(let i=l.length;i--;){pos.add(a6.copy(l[i].position).applyQuaternion(q));q.multiply(l[i].quaternion)}return pos}
// the turn that takes one bone direction and its hinge to another
const turnOf=(d,h,q)=>{const z=a6.crossVectors(d,h).normalize(),y=h.clone().crossVectors(z,d);mB.makeBasis(d,y,z);return q.setFromRotationMatrix(mB)};
function bones(p,s,leg){p.limb||={};const k=s+(leg?1:0);if(p.limb[k])return p.limb[k];const B=p.B,U=B[(leg?'thigh_':'upperarm_')+s],L=B[(leg?'calf_':'lowerarm_')+s],E=B[(leg?'foot_':'hand_')+s],a=L.position.length(),b=E.position.length(),u=L.position.clone().normalize(),l=E.position.clone().normalize(),h=leg?new THREE.Vector3(1,0,0):new THREE.Vector3().crossVectors(u,l),sq=d=>h.clone().addScaledVector(d,-h.dot(d)).normalize();
 return p.limb[k]={U,L,E,a,b,qu:turnOf(u,sq(u),new THREE.Quaternion()).clone().invert(),ql:turnOf(l,sq(l),new THREE.Quaternion()).clone().invert()}}
function reachFor(p,s,leg,to,pole,k,twist=0){const J=bones(p,s,leg);frameOf(p,J.U.parent,a1,q1);a1.add(a2.copy(J.U.position).applyQuaternion(q1));
 const d=a2.set(to[0],to[1],to[2]).divideScalar(p.k).sub(a1),far=d.length()||.01,n=Math.max(Math.abs(J.a-J.b)+.03,Math.min((J.a+J.b)*.995,far));d.divideScalar(far);
 const c=Math.max(-1,Math.min(1,(J.a*J.a+n*n-J.b*J.b)/(2*J.a*n))),w=a3.set(...pole);w.addScaledVector(d,-w.dot(d)).normalize();
 const u=a4.copy(d).multiplyScalar(c).addScaledVector(w,Math.sqrt(1-c*c)),l=a5.copy(d).multiplyScalar(n).addScaledVector(u,-J.a).normalize(),h=new THREE.Vector3().crossVectors(u,l).normalize();
 turnOf(u,h,q2).multiply(J.qu);turnOf(l,h,q3).multiply(J.ql);if(twist)q3.premultiply(qx.setFromAxisAngle(l,twist));
 J.U.quaternion.slerp(q4.copy(q1).invert().multiply(q2),k);J.L.quaternion.slerp(q4.copy(q2).invert().multiply(q3),k);return q3}
// the foot stays level whatever the shin does; tip lifts the toes
function footAt(p,s,to,pole,k,tip=0,yaw=0){const q=reachFor(p,s,1,to,pole,k).clone();bones(p,s,1).E.quaternion.slerp(q4.copy(q).invert().multiply(q2.setFromEuler(new THREE.Euler(tip,yaw,0,'YXZ'))),k)}
const tallOf=p=>p.tall*p.k/1.72,smooth=k=>k*k*(3-2*k),mixN=(a,b,k)=>a+(b-a)*k;
// a place measured from the chest, so that it follows when the body leans
const chestAt=(p,x,y,z)=>{const u=p.tall/1.72;frameOf(p,p.B.spine_03,a1,q1);return a1.add(a2.set(x,y,z).multiplyScalar(u).applyQuaternion(q1)).multiplyScalar(p.k).toArray()},crownAt=(p,x,y,z)=>{const u=p.tall/1.72;frameOf(p,p.B.head,a1,q1);return a1.add(a2.set(x,y,z).multiplyScalar(u).applyQuaternion(q1)).multiplyScalar(p.k).toArray()};
const OUT={l:[.7,-.6,-.5],r:[-.7,-.6,-.5]},sideOf=s=>s==='l'?1:-1;
/* things in their hands */
const HANDS={glass:()=>{const g=new THREE.Group(),m=new THREE.MeshStandardMaterial({color:'#dfeef2',transparent:true,opacity:.38,roughness:.08,envMapIntensity:1.3,side:THREE.DoubleSide,depthWrite:false}),c=new THREE.Mesh(new THREE.CylinderGeometry(.034,.029,.115,20,1,true),m),b=new THREE.Mesh(new THREE.CylinderGeometry(.029,.029,.006,20),m),w=new THREE.Mesh(new THREE.CylinderGeometry(.0305,.0275,.085,20),new THREE.MeshStandardMaterial({color:'#e2a24a',roughness:.15}));b.position.y=-.055;w.position.y=-.01;g.add(c,b,w);g.water=w;return g},
 jug:()=>{const g=new THREE.Group(),m=new THREE.MeshStandardMaterial({color:'#e9e4da',roughness:.35}),b=new THREE.Mesh(new THREE.LatheGeometry([[0,-.1],[.055,-.1],[.062,-.06],[.058,.03],[.04,.08],[.046,.1]].map(q=>new THREE.Vector2(...q)),24),m),h=new THREE.Mesh(new THREE.TorusGeometry(.045,.008,8,20,Math.PI),m);m.side=THREE.DoubleSide;h.rotation.z=-Math.PI/2;h.position.set(.055,.01,0);b.castShadow=true;g.add(b,h);g.children.forEach(o=>o.position.x-=.09);return g},
 stream:()=>new THREE.Mesh(new THREE.CylinderGeometry(.004,.003,1,8),new THREE.MeshStandardMaterial({color:'#e2a24a',roughness:.15})),
 remote:()=>{const g=new THREE.Group(),o=new THREE.Mesh(new RoundedBoxGeometry(.04,.016,.15,2,.006),new THREE.MeshStandardMaterial({color:'#17181b',roughness:.5})),r=new THREE.Mesh(new THREE.CylinderGeometry(.006,.006,.004,10),new THREE.MeshStandardMaterial({color:'#5fb0ff',roughness:.4}));r.position.set(0,.009,.05);g.add(o,r);return g},
 book:()=>{const g=new THREE.Group(),c=new THREE.MeshStandardMaterial({color:'#7a5a44',roughness:.8}),w=new THREE.MeshStandardMaterial({color:'#f5f0e4',roughness:1});for(const s of[-1,1]){const h=new THREE.Group();for(const[W,t,y,m]of[[.125,.004,0,c],[.118,.012,.008,w]]){const q=new THREE.Mesh(new THREE.BoxGeometry(W,t,.19),m);q.position.set(s*W/2,y,0);h.add(q)}h.rotation.z=s*.16;g.add(h)}const leaf=new THREE.Mesh(new THREE.PlaneGeometry(.115,.185),Object.assign(w.clone(),{side:THREE.DoubleSide}));leaf.geometry.rotateX(-Math.PI/2);leaf.geometry.translate(.058,0,0);leaf.position.y=.017;g.add(leaf);g.leaf=leaf;return g},
 spoon:()=>{const g=new THREE.Group(),m=new THREE.MeshStandardMaterial({color:'#9c6b3f',roughness:.7}),a=new THREE.Mesh(new THREE.CylinderGeometry(.006,.007,.28,10),m),b=new THREE.Mesh(new THREE.SphereGeometry(.024,12,8),m);b.scale.set(1,1.3,.4);b.position.y=-.15;g.add(a,b);return g}};
function inHand(d,n){d.hands||={};let o=d.hands[n];if(!o||o.parent!==d.b.g){if(o)scrap(o);o=d.hands[n]=HANDS[n]();d.b.g.add(o)}o.visible=true;return o}
const gripOf=(p,s,out)=>{const E=p.B['hand_'+s];frameOf(p,E,a1,q1);a2.copy(E.position).normalize().multiplyScalar(.09*p.tall/1.72).applyQuaternion(q1);return out.copy(a1).add(a2).multiplyScalar(p.k)};
const emptyHands=d=>{for(const n in d.hands||{})d.hands[n].visible=false};
/* what is on TV: small moving pictures, drawn a few times a second while somebody watches */
const TELE=new Map(),SHOWS=[
 (x,t)=>{x.fillStyle='#1d4f8f';x.fillRect(0,0,128,72);x.fillStyle='#2f6db5';for(let i=0;i<5;i++)x.fillRect((i*34+t*6)%170-34,0,14,50);x.fillStyle='#22262e';x.fillRect(48,38,32,26);x.fillStyle='#e3b48f';x.beginPath();x.arc(64,28+Math.sin(t*5)*.6,9,0,7);x.fill();x.fillStyle='#2b2019';x.fillRect(55,18,18,6);x.fillStyle='#fff';x.fillRect(0,58,128,14);x.fillStyle='#c33';x.fillRect(0,58,22,14);x.fillStyle='#555';for(let i=0;i<7;i++)x.fillRect((i*30-t*18%210+420)%210-30+24,63,20,3)},
 (x,t)=>{x.fillStyle='#3f9a4a';x.fillRect(0,0,128,72);x.fillStyle='#48a854';for(let i=0;i<4;i++)x.fillRect(i*32-t*3%32,0,16,72);x.strokeStyle='#e8f5e8';x.strokeRect(-6,16,24,40);x.beginPath();x.arc(74-t*3%8,36,13,0,7);x.stroke();const bx=64+Math.sin(t*1.1)*42,by=36+Math.cos(t*1.7)*22;for(let i=0;i<9;i++){x.fillStyle=i%2?'#f2f2f2':'#e2473a';const u=.35+i%3*.16;x.fillRect(mixN(18+i*47%100,bx,u*.6),mixN(10+i*31%54,by,u),4,7)}x.fillStyle='#fff';x.fillRect(bx,by,3,3)},
 (x,t)=>{const g=x.createLinearGradient(0,0,0,72);g.addColorStop(0,'#f7b267');g.addColorStop(.55,'#f4845f');g.addColorStop(.56,'#27647b');g.addColorStop(1,'#123845');x.fillStyle=g;x.fillRect(0,0,128,72);x.fillStyle='#ffe9b8';x.beginPath();x.arc(88,34,9,0,7);x.fill();x.fillStyle='#ffe9b855';for(let i=0;i<6;i++)x.fillRect(80+Math.sin(t*2+i)*4,43+i*5,16-i,1.6);x.strokeStyle='#3a2a2a';for(let i=0;i<3;i++){const a=(i*40+t*9)%150-10,b=14+i*6+Math.sin(t+i)*3,w=Math.sin(t*7+i)*3;x.beginPath();x.moveTo(a-6,b-w);x.lineTo(a,b);x.lineTo(a+6,b-w);x.stroke()}},
 (x,t)=>{x.fillStyle='#ffd86b';x.fillRect(0,0,128,72);x.fillStyle='#7bd0c4';x.fillRect(0,52,128,20);const b=Math.abs(Math.sin(t*4))*16,u=64+Math.sin(t*.9)*36;x.fillStyle='#f28c38';x.beginPath();x.arc(u,44-b,13,0,7);x.fill();for(const s of[-1,1]){x.beginPath();x.moveTo(u+s*12,38-b);x.lineTo(u+s*10,24-b);x.lineTo(u+s*3,33-b);x.fill()}x.fillStyle='#231a14';for(const s of[-1,1]){x.beginPath();x.arc(u+s*5,42-b,2,0,7);x.fill()}x.fillRect(u-2,47-b,4,1.5)},
 (x,t)=>{x.fillStyle='#efe6d8';x.fillRect(0,0,128,72);x.fillStyle='#b98a5a';x.fillRect(0,54,128,18);x.fillStyle='#2d2f33';x.beginPath();x.ellipse(60,50,28,8,0,0,7);x.fill();x.fillRect(86,47,30,4);['#e2473a','#6fae4a','#f0b63c','#e2473a','#6fae4a'].forEach((c,i)=>{x.fillStyle=c;const j=Math.max(0,Math.sin(t*3+i*.4))*18;x.fillRect(42+i*8+Math.sin(t*2+i)*3,44-j,5,5)});x.strokeStyle='#ffffffaa';for(let i=0;i<3;i++){x.beginPath();for(let y=0;y<18;y+=3)x.lineTo(48+i*12+Math.sin(y*.4+t*4+i)*2.5,34-y-t*8%6);x.stroke()}},
 (x,t)=>{x.fillStyle='#131a33';x.fillRect(0,0,128,72);for(let i=0;i<9;i++){const u=(i*22-t*12%198+198)%198-24,h=20+i*37%30;x.fillStyle='#232d52';x.fillRect(u,54-h,18,h);x.fillStyle='#ffd98a';for(let j=0;j<h/7-1;j++)x.fillRect(u+3+(i+j)%3*5,57-h+j*7,2.5,3)}x.fillStyle='#0a0d18';x.fillRect(0,54,128,18);x.fillStyle='#d9483b';x.fillRect(48,52+Math.sin(t*9)*.5,30,7);x.fillRect(54,47,17,6);x.fillStyle='#ffe9a8';x.fillRect(78,54,10,2)}];
// where the picture is on each set, from the middle of the piece: [height, how far forward, width]
function screenOf(o){const st=styOf(o),w=size(o).w;if(o.t==='tvw')return st==='artframe'?null:[0,.049,w-.014];const z=sizeOf(o);if(z&&st!=='console'){const s=Math.min(1.45,w-.1);return[z.h+.13+s*.29,-.077,s-.02]}return[1.2,-.117,Math.min(1.45,w-.2)-.02]}
function tvOn(id,by){let v=TELE.get(id);const o=state.items.find(q=>q.id===id),g=objById.get(id);if(!o||!g||!screenOf(o))return null;if(!v){const c=document.createElement('canvas');c.width=128;c.height=72;const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;const m=new THREE.Mesh(new THREE.PlaneGeometry(1,.5625),new THREE.MeshBasicMaterial({map:t,color:'#dcdcdc'}));m.userData.own=1;scene.add(m);v={m,t,x:c.getContext('2d'),n:Math.random()*SHOWS.length|0,at:0,since:0,by:new Set()};TELE.set(id,v)}if(by)v.by.add(by);return v}
const zap=v=>{v.n=(v.n+1)%SHOWS.length;v.since=0};
function liveTele(dt){for(const[id,v]of TELE){const o=state.items.find(q=>q.id===id),g=objById.get(id);for(const d of v.by)if(d.tv!==id)v.by.delete(d);if(!o||!g||!v.by.size){scene.remove(v.m);v.t.dispose();v.m.geometry.dispose();v.m.material.dispose();TELE.delete(id);redraw=true;continue}
 const[h,z,w]=screenOf(o),[x,,q]=onAt(o,0,z);v.m.position.set(x,g.position.y+h*(sizeOf(o)&&o.h&&o.t==='tv'?o.h/sizeOf(o).h:1),q);v.m.rotation.y=g.rotation.y;v.m.scale.set(w,w,1);v.m.visible=g.visible&&furn.visible;v.since+=dt;v.at+=dt;if(v.at<(v.drawn||0))continue;v.drawn=v.at+.12;const c=v.x;if(v.since<.28)for(let i=0;i<36;i++)for(let j=0;j<20;j++){const n=Math.random()*200|0;c.fillStyle=`rgb(${n},${n},${n})`;c.fillRect(i*3.6,j*3.6,3.6,3.6)}else SHOWS[v.n](c,v.at);v.t.needsUpdate=true}}
/* where to do it. Places are measured on the built piece by feeling downwards, so that they fit every style and size */
const onAt=(o,x,z)=>{const c=Math.cos((o.r||0)*D2R),s=Math.sin((o.r||0)*D2R);return[o.x+x*c+z*s,0,o.z-x*s+z*c]};
const feltAt=(g,x,z,from=1.6)=>{dropRay.set(v3.set(x,from,z).clone(),DOWN);dropRay.far=from;const h=dropRay.intersectObject(g,true)[0];return h?h.point.y:0};
const SEATS=new Set('sofa arm lounge bean pouf bench bench2 seat chair gchair stool dining'.split(' '));
function seatsOf(o){const g=objById.get(o.id);if(!g||o.y>.05)return[];const key=[o.x,o.z,o.r].join();if(g.userData.seatsAt===key)return g.userData.seats;g.updateMatrixWorld(true);const w=size(o).w,L=[],n=o.t==='sofa'?w>1.9?3:w>1.3?2:1:['bench','bench2'].includes(o.t)?Math.max(1,Math.round(w/.6)):1;
 if(o.t==='dining'){const T=tableOf(o);for(let i=0;i<T.n/2;i++)for(const s of[-1,1])L.push([-T.w/2+T.w*(i+.5)/(T.n/2),s*(T.d/2+.17),s>0?Math.PI:0])}
 else for(let i=0;i<n;i++)L.push([(i-(n-1)/2)*(w-(o.t==='sofa'?.42:0))/n,o.t==='sofa'?.12:.03,0]);
 const out=L.map(([x,z,f],i)=>{const a=(o.r||0)*D2R+f,[X0,,Z0]=onAt(o,x,z),fx=Math.sin(a),fz=Math.cos(a),y=feltAt(g,X0,Z0),at=t=>feltAt(g,X0+fx*t,Z0+fz*t);if(y<.2||y>1)return null;let b=0,e=0;while(b>-.6&&Math.abs(at(b-.06)-y)<.13)b-=.06;while(e<.9&&Math.abs(at(e+.06)-y)<.13)e+=.06;const back=at(b-.06)>y+.12;return{o,i,key:o.id+'/'+i,a,y,back,X0,Z0,b,e,fx,fz}}).filter(Boolean);
 g.userData.seatsAt=key;return g.userData.seats=out}
// how a figure of this size sits there
function sitOn(s,p){const u=tallOf(p),t=Math.min(s.e-.1,Math.max(s.back?s.b+.13*u:(s.b+s.e)/2-.12,s.e-.33*u));return{...s,t,x:s.X0+s.fx*t,z:s.Z0+s.fz*t,edge:s.e-t}}
const taken=(k,d)=>doers().some(q=>q!==d&&q.spot?.key===k&&q.stage);
const wayTill=(d,x,z,far=.8)=>{const m=floorMap(d.fat),w=wayTo(d,nearest(x,z));if(!w)return null;const e=w.at(-1)||[d.x,d.z];return Math.hypot(e[0]-x,e[1]-z)<=far?w:null};
const clearAt=(x,z)=>!colliders.some(([a,b,c,e])=>x>a&&x<c&&z>b&&z<e);
// finds the way to a seat: from the front, or from the side when a table is in front
function toSeat(d,s0){for(const q of['pouf','stool'].includes(s0.o.t)?[0,1,2,3]:[0]){const a=s0.a+q*Math.PI/2,w=toSeat1(d,q?{...s0,a,fx:Math.sin(a),fz:Math.cos(a)}:s0);if(w)return w}return null}
function toSeat1(d,s0){const s=sitOn(s0,d.b),u=tallOf(d.b),f=s.edge+.2*u,front=[s.x+s.fx*f,s.z+s.fz*f];if(clearAt(...front)){const w=wayTill(d,...front,.5);if(w)return{...s,stance:front,way:w};const n=squeeze(d,...front);if(n)return{...s,stance:front,...n}}
 let way=null;const stance=[s.x+s.fx*.05,s.z+s.fz*.05];for(const q of[1,-1]){const x=s.x+s.fz*.5*q,z=s.z-s.fx*.5*q;if(way=clearAt(x,z)&&wayTill(d,x,z,.35))break}way||=s0.o.t!=='sofa'&&wayTill(d,s.x,s.z,1);return way&&{...s,stance,way}}
// a gap too narrow to walk through, as between a sofa and its table: they shuffle along it. `thin` is that last stretch
function squeeze(d,x,z){const fat=d.fat;d.fat=.1;const w=wayTo(d,nearest(x,z)),m=floorMap(fat);d.fat=fat;const e=w?.at(-1);if(!e||Math.hypot(e[0]-x,e[1]-z)>.3)return null;let a=[d.x,d.z];const way=[];for(let i=0;i<w.length;i++){const b=w[i],n=Math.max(1,Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/.05));let ok=null;for(let j=0;j<=n;j++){const q=[a[0]+(b[0]-a[0])*j/n,a[1]+(b[1]-a[1])*j/n];if(m.ok[cellOf(m,...q)])ok=q;else if(Math.hypot(q[0]-x,q[1]-z)<2.2){if(ok)way.push(ok);return{way,thin:w.slice(i)}}}way.push(b);a=b}return{way}}
const isTV=o=>(o.t==='tv'||o.t==='tvw')&&objById.has(o.id)&&!!screenOf(o);
const off=(a,b)=>Math.abs(Math.atan2(Math.sin(a-b),Math.cos(a-b)));
// a TV that can be watched from a seat
const tvFrom=s=>state.items.find(o=>isTV(o)&&roomIn1(...inFront(o,.4))===roomIn1(s.X0+s.fx*.3,s.Z0+s.fz*.3)&&off(Math.atan2(o.x-s.X0,o.z-s.Z0),s.a)<1&&off(Math.atan2(s.X0-o.x,s.Z0-o.z),(o.r||0)*D2R)<1.15);
const inFront=(o,k)=>{const[x,,z]=onAt(o,0,k);return[x,z]};
// feeling out a scanned sofa takes a moment, so it is done for one piece at a time (feelOne) and the others only choose among what is ready
const feltOut=o=>objById.get(o.id)?.userData.seatsAt===[o.x,o.z,o.r].join(),allSeats=()=>state.items.filter(o=>SEATS.has(o.t)&&feltOut(o)).flatMap(seatsOf);
let feelT=0;function feelOne(dt){if((feelT-=dt)>0||scanWait||editing)return;feelT=.3;const o=state.items.find(o=>SEATS.has(o.t)&&objById.has(o.id)&&!(o.y>.05)&&!feltOut(o));if(o)seatsOf(o);else feelT=2}
// a place to stand in front of a piece, as near to `far` metres as the furniture allows
function standBy(d,o,x,near,far){const m=floorMap(d.fat),a=(o.r||0)*D2R,[X0,,Z0]=onAt(o,x,0),fx=Math.sin(a),fz=Math.cos(a),room=roomIn1(...inFront(o,.35+(CAT[o.t].wall?0:size(o).d/2)));let best=null,b=1e9;
 const w=wayTo(d,(m,q)=>{for(const i of q){const[x,z]=spotOf(m,i),u=(x-X0)*fx+(z-Z0)*fz,v=(x-X0)*fz-(z-Z0)*fx;if(u<near||u>far+1.4||Math.abs(v)>u*.7+.05)continue;const k=Math.abs(u-far)+Math.abs(v)*1.6;if(k<b&&roomIn1(x,z)===room){b=k;best=i}}return best??undefined});if(!w)return null;const e=w.at(-1)||[d.x,d.z];if(doers().some(q=>q!==d&&q.stage&&Math.hypot((q.spot?.stance?.[0]??q.x)-e[0],(q.spot?.stance?.[1]??q.z)-e[1])<.45))return null;return{o,key:o.id+'/s',way:w,stance:e,a:Math.atan2(X0-e[0],Z0-e[1]),dist:Math.hypot(X0-e[0],Z0-e[1])}}
// lying down: on a bed from its edge, on a sofa from the seat
function bedPlace(d,o){const g=objById.get(o.id),u=tallOf(d.b),z=size(o),W=z.w,D=z.d,a=(o.r||0)*D2R;if(!g)return null;g.updateMatrixWorld(true);const zz=Math.min(.12,-D/2+.16+.82*u),xs=W>1.3?[W*.24,-W*.24]:[0],l=[];for(const x of xs)for(const s of x?[Math.sign(x)]:[1,-1]){const key=o.id+'/'+(x>0?1:x<0?2:0);if(!taken(key,d))l.push({x,s,key})}
 for(const{x,s,key}of l){const[lx,,lz]=onAt(o,x,zz),y=feltAt(g,lx,lz),[hx,,hz]=onAt(o,x,zz-.62*u),yh=feltAt(g,hx,hz);if(y<.2||y>1.1)continue;const A=a+s*Math.PI/2,E=W/2-.16,[ex,,ez]=onAt(o,s*E,zz),[sx,,sz]=onAt(o,s*(E+.4),zz),way=wayTill(d,sx,sz,.55);if(!way)continue;const ye=feltAt(g,ex,ez)||y;return{o,key,way,stance:[sx,sz],x:ex,z:ez,y:ye<.2||ye>1?y:ye,a:A,edge:.16,back:false,bed:{x:lx,z:lz,y,a,pil:Math.max(0,Math.min(.25,(yh>y+.4?y+.1:yh)-y)),foot:Math.min(.86*u,D/2-zz-.08)}}}return null}
function sofaPlace(d,o,from){const l=seatsOf(o);if(!l.length||size(o).w<1.55||l.some(s=>taken(s.key,d)))return null;const s=from||toSeat(d,l[l.length>>1]);if(!s)return null;const u=tallOf(d.b),W=size(o).w,q=Math.random()<.5?1:-1,pel=-q*(W/2-.24-.74*u),[x,,z]=onAt(o,Math.sign(pel||1)*Math.min(Math.abs(pel),W/2-.4),0),mid=l[l.length>>1],t=Math.min(mid.e-.2,Math.max(mid.b+.2,(mid.b+mid.e)/2));
 // the head is at the q side, the feet at the other
 return{...s,all:true,bed:{x:x+mid.fx*(t+.12),z:z+mid.fz*(t+.12),y:mid.y,a:mid.a-q*Math.PI/2,pil:.16,foot:Math.min(.86*u,W/2-.22+.0+(pel*q))}}}
/* starting and stopping */
function begin(d,act,s,o={}){if(!s)return false;quit(d,true);Object.assign(d,{act,spot:s,stage:'go',way:s.way.slice(),at:0,down:0,lay:0,thin:0,wait:0,side:Math.random()<.5?'l':'r',tv:null,zapAt:1.2,left:1e9,look:0,...o});if(d.ME){player.target=null;stroll=[];marker.visible=false}return true}
// up again: slowly when they had enough, at once when you walk off
function quit(d,now){if(!d.stage)return;d.tv=null;if(!now){if(d.stage==='go')quit(d,true);else d.stage='off';return}emptyHands(d);d.hush=0;if(d.b&&!d.b.cat&&!d.b.crawl)loosen(d.b);const q=d.spot;if(d.ME)ring.visible=!d.b?.chair;d.stage=d.act='';d.down=d.lay=0;d.spot=d.way=null;if(!d.ME&&q?.way)[d.x,d.z]=q.end||[d.x,d.z]}
function loosen(p){if(!p.used)return;p.used=0;unfidget(p);const B=p.B;if(!p.chair){B.pelvis.position.x=B.pelvis.position.z=0;B.pelvis.rotation.set(0,0,0)}for(const k of['spine_01','spine_02','spine_03','neck_01','head'])B[k].rotation.set(0,0,0);for(const s of['l','r'])B['hand_'+s].quaternion.identity();if(p.elder)p.elder.visible=true}
const canUse=d=>d.b&&!d.b.cat&&!d.b.crawl;
const viewAt=(d,s)=>s&&begin(d,'view',{...s,fixed:true});
/* what a piece is good for. A tap asks for this; the same tap again asks for the other thing it can do */
const COOKS=o=>o.t==='kbase'&&['sinkhob','hob'].includes(styOf(o)),POURS=o=>o.t==='kbase'&&styOf(o)!=='hob'||['fridge','counter','basecab'].includes(o.t),PICS=o=>/^art/.test(o.t)||o.t==='wallp'||o.t==='collw';
const nearHob=o=>{const w=size(o).w;return styOf(o)==='hob'?0:Math.max(sinkOf('sinkhob',w)+.6,hobOf(w))},atSink=o=>/sink/.test(styOf(o))?sinkOf(styOf(o),size(o).w):0;
const deskBy=s=>state.items.find(o=>['desk','gdesk','wdesk','bidesk'].includes(o.t)&&Math.hypot(o.x-s.X0,o.z-s.Z0)<1.15&&off(Math.atan2(o.x-s.X0,o.z-s.Z0),s.a)<.8);
const DO={
 sit(d,o){if(d.b.chair)return false;const l=(o?seatsOf(o):allSeats()).filter(s=>!taken(s.key,d)&&!state.items.some(q=>q.y>.05&&SMALL.has(q.t)&&Math.hypot(q.x-s.X0,q.z-s.Z0)<.22)).sort((a,b)=>o?Math.hypot(a.X0-d.x,a.Z0-d.z)-Math.hypot(b.X0-d.x,b.Z0-d.z):Math.random()-.5);for(const s of l.slice(0,3)){const w=toSeat(d,s);if(!w)continue;const k=deskBy(s),v=!k&&tvFrom(s);return begin(d,k?'type':v&&!o&&Math.random()<.7?'tv':!o&&Math.random()<.4?'read':'sit',w,{desk:k,set:v?.id})}return false},
 tv(d,o){const v=o||oneOf(state.items.filter(isTV));if(!v)return false;if(!d.b.chair){const l=(d.ME?state.items.filter(q=>SEATS.has(q.t)&&Math.hypot(q.x-v.x,q.z-v.z)<5.5).flatMap(seatsOf):allSeats()).filter(s=>!taken(s.key,d)&&tvFrom(s)?.id===v.id).sort((a,b)=>Math.hypot(a.X0-v.x,a.Z0-v.z)-Math.hypot(b.X0-v.x,b.Z0-v.z)+(b.o.t==='sofa')-(a.o.t==='sofa'));for(const s of l.slice(0,4)){const w=toSeat(d,s);if(w)return begin(d,'tv',w,{set:v.id})}}return begin(d,'tvs',standBy(d,v,0,.9,2.2),{set:v.id})},
 lie(d,o){if(d.b.chair)return false;for(const q of o?[o]:state.items.filter(q=>q.t==='bed'||q.t==='sofa').sort(()=>Math.random()-.5)){if(!objById.has(q.id))continue;const s=q.t==='bed'?bedPlace(d,q):sofaPlace(d,q);if(s)return begin(d,'lie',s)}return false},
 art(d,o){const q=o||oneOf(state.items.filter(PICS));return!!q&&begin(d,'art',standBy(d,q,0,.75,size(q).w>1?1.7:1.35),{o:q})},
 mirror(d,o){const q=o||oneOf(state.items.filter(q=>q.t==='mirror'));return!!q&&begin(d,'mirror',standBy(d,q,0,.5,.95))},
 drink(d,o){const q=o||oneOf(state.items.filter(POURS));if(!q||!objById.has(q.id))return false;const x=q.t==='kbase'?atSink(q):0;return begin(d,'drink',standBy(d,q,x,size(q).d/2,size(q).d/2+.3))},
 cook(d,o){const q=o||oneOf(state.items.filter(COOKS));if(!q)return false;return begin(d,'cook',standBy(d,q,nearHob(q),size(q).d/2,size(q).d/2+.27),{o:q})},
 read(d,o){const q=o||oneOf(state.items.filter(q=>q.t==='shelf'));return!!q&&begin(d,'reads',standBy(d,q,0,size(q).d/2,size(q).d/2+.45))},
 view(d){const wet=new Set(state.items.filter(o=>o.t==='toilet').map(o=>roomIn1(...inFront(o,.3)))),l=glassMeshes.map(m=>m.userData.box).filter(b=>b&&!wet.has(roomIn1((b[0]+b[2])/2+(b[2]-b[0]>b[3]-b[1]?0:.5),(b[1]+b[3])/2+(b[2]-b[0]>b[3]-b[1]?.5:0)))&&!wet.has(roomIn1((b[0]+b[2])/2-(b[2]-b[0]>b[3]-b[1]?0:.5),(b[1]+b[3])/2-(b[2]-b[0]>b[3]-b[1]?.5:0))));if(!l.length)return false;const b=oneOf(l),x=(b[0]+b[2])/2,z=(b[1]+b[3])/2,w=b[2]-b[0]>b[3]-b[1],s=[1,-1].find(s=>indoors(x+(w?0:s*.5),z+(w?s*.5:0)));if(!s)return false;return viewAt(d,standBy(d,{id:'w'+x+z,t:'mirror',x,z,r:w?s>0?0:180:s*90},0,.35,.55))},};
// one tap: does the piece's thing, or the next one when you are already at it
function useTap(e){if(editing||eventOn||calling||duel||VISIT&&!person||!canUse(self1)||stand||!indoors(player.x,player.z))return false;const g=pickItem(e),o=g?.userData.item;if(!o){tellOnce();return false}self1.x=player.x;self1.z=player.z;const on=self1.stage==='on'&&self1.spot;
 if(isTV(o)){if(self1.tv===o.id){self1.zap=1;return true}if(on&&['sit','read','tv'].includes(self1.act)&&tvFrom(self1.spot)?.id===o.id){self1.act='tv';self1.set=o.id;self1.at=0;self1.zapAt=1.2;return true}return DO.tv(self1,o)}
 if(on&&self1.spot.o===o&&o.t==='sofa'){if(self1.act==='lie'){self1.act='sit';self1.at=0;return true}const s=sofaPlace(self1,o,self1.spot);if(s){self1.spot=s;self1.act='lie';self1.tv=null;emptyHands(self1);self1.at=0;return true}return true}
 const k=o.t==='bed'?'lie':SEATS.has(o.t)?'sit':PICS(o)?'art':o.t==='mirror'?'mirror':COOKS(o)&&(!POURS(o)||on&&self1.act==='drink'&&self1.spot.o===o)?'cook':POURS(o)?'drink':o.t==='shelf'?'read':'';
 if(['desk','gdesk','wdesk','bidesk'].includes(o.t)){const s=state.items.filter(q=>['chair','gchair','seat'].includes(q.t)&&Math.hypot(q.x-o.x,q.z-o.z)<1.5).flatMap(seatsOf).find(s=>deskBy(s)===o);return s?DO.sit(self1,s.o):false}
 return k?!!DO[k](self1,o):false}
// said once, the first time somebody taps the floor to walk
function tellOnce(){if(VISIT||view!=='third')return;try{if(localStorage.getItem('unit152.uses'))return;localStorage.setItem('unit152.uses','1')}catch(e){return}toast('Tap the sofa, bed or TV to use it')}
/* what the others feel like doing next, and for how long in seconds */
const FEEL={sit:[4,18,40],tv:[3,25,60],lie:[2,20,50],art:[3,9,18],mirror:[.7,5,8],drink:[2.2,12,13],cook:[1.6,12,24],read:[1.2,12,24],view:[1.4,8,16]};
function choose(d,only){let l=Object.keys(FEEL).filter(k=>k!==d.was&&(!only||only.includes(k)));for(let i=0;i<5&&l.length;i++){let r=Math.random()*l.reduce((a,k)=>a+FEEL[k][0],0),k=l[0];for(const q of l)if((r-=FEEL[q][0])<0){k=q;break}l=l.filter(q=>q!==k);if(DO[k](d)){const[,a,b]=FEEL[k];d.left=a+Math.random()*(b-a);d.was=k;return true}}return false}
/* every frame: go there, settle, do it, get up */
function carryOn(d,dt){if(!d.stage)return 0;const s=d.spot,p=d.b,v=WHO[d.ME?who:d.k]?.v||1;let sp=0;d.at+=dt;
 if(s.o&&!s.fixed&&(!objById.has(s.o.id)||s.was&&s.was!==s.o.x+','+s.o.z+','+s.o.r)){quit(d,true);return 0}if(s.o)s.was=s.o.x+','+s.o.z+','+s.o.r;
 const step=(x,z)=>{const dx=x-d.x,dz=z-d.z,n=Math.hypot(dx,dz);if(n<.02)return true;sp=1.05*v;const q=Math.min(n,sp*dt),want=Math.atan2(dx,dz),o=off(want,d.face);if(o>1.2)sp*=.25;d.x+=dx/n*Math.min(q,sp*dt);d.z+=dz/n*Math.min(q,sp*dt);turnTo(d,want,dt*8);return n-q<.02};
 if(d.stage==='go'){
  if(d.ME){d.x=player.x;d.z=player.z;d.face=avatar.rotation.y;if(!player.target){const w=d.way.shift();if(w)player.target={x:w[0],z:w[1]}}if(!player.target&&!d.way.length){const e=s.way.at(-1);if(e&&Math.hypot(e[0]-d.x,e[1]-d.z)>.6){quit(d,true);return 0}s.end=[d.x,d.z];d.stage=s.a==null?'':'in';if(!d.stage){quit(d,true)}}return 0}
  const ahead=d.way[0]&&doers().find(q=>q!==d&&(q.ME?!!person&&!liftHome:q.b)&&Math.hypot(((q.ME?player.x:q.x)-d.x),((q.ME?player.z:q.z)-d.z))<.5&&off(Math.atan2((q.ME?player.x:q.x)-d.x,(q.ME?player.z:q.z)-d.z),d.face)<.9);
  if(ahead&&(d.wait+=dt)<1.4)return 0;if(!ahead)d.wait=0;if(!d.way.length){s.end=[d.x,d.z];if(s.a==null){d.left-=dt;if(d.left<0)quit(d,true);return 0}d.stage='in'}else if(step(...d.way[0]))d.way.shift();return sp}
 if(d.stage==='in'){const to=s.thin?.[d.thin||=0];if(to){if(step(...to))d.thin++;return sp}const there=step(...s.stance);if(there){turnTo(d,s.a,dt*7);if(off(d.face,s.a)<.12){d.stage='on';d.at=0}}return sp}
 if(d.stage==='on'){d.left-=dt;const lying=d.act==='lie';d.down=Math.min(1,d.down+dt/1.1);if(d.down===1)d.lay=Math.max(0,Math.min(1,d.lay+(lying?1:-1)*dt/1.5));if(s.y===undefined)turnTo(d,s.a+(d.look||0),dt*5);if(d.left<0||d.done){d.done=0;quit(d)}}
 if(d.stage==='off'){emptyHands(d);if(d.lay>0)d.lay=Math.max(0,d.lay-dt/(d.hush||1.3));else if(d.down>0)d.down=Math.max(0,d.down-dt/(d.hush||1));else if(d.thin>0){if(step(...s.thin[d.thin-1]))d.thin--}else if(!s.end||step(...s.end))quit(d,true)}
 return sp}
/* the poses, laid over standing still */
function figure(d,dt){const p=d.b,s=d.spot;if(!d.stage||d.stage==='go'||!p||d.down<=0&&d.lay<=0&&s.y!==undefined)return;const B=p.B,u=tallOf(p),k=smooth(d.down),l=smooth(d.lay),t=d.at,n=performance.now()/1000+(d.seed??=Math.random()*9),br=Math.sin(n*1.7)*.012;p.used=1;p.idle=0;p.fid='';unfidget(p);p.nk=1;d.air=null;
 if(s.y!==undefined&&!p.chair)settleDown(d,p,u,k,l,n);else{d.gx=d.x;d.gz=d.z;d.yaw=d.face}
 const hand=(s,to,pole=OUT[s],q=k,tw=0)=>reachFor(p,s,0,to,pole,q,tw),A=d.act;
 if(d.stage==='off'&&A!=='lie'&&A!=='sit'){for(const s of['l','r'])if(s in(d.rest||{}))hand(s,d.rest[s],OUT[s],k*.999);if(s.y===undefined)return}
 (POSES[A]||POSES.sit)?.({d,p,B,u,k,l,t,n,br,hand,dt});
 // the walking stick leans beside them
 if(p.elder&&(s.y!==undefined||A!=='art')){const c=p.elder;c.visible=k<.4;}}
// sitting, and lying down from there: the hips travel, the feet stay on the floor until they swing up
function settleDown(d,p,u,k,l,n){const s=d.spot,B=p.B,b=s.bed,[x0,z0]=s.stance,ank=.074*p.k,hipS=s.y+.1*u,stand=p.y*p.k;
 // where the hips are, in the home
 let x=mixN(x0,s.x,k),z=mixN(z0,s.z,k),y=mixN(stand,hipS,smooth(k)),yaw=s.a,rx=0;if(l&&b){x=mixN(x,b.x,l);z=mixN(z,b.z,l);y=mixN(y,b.y+.105*u,l)+Math.sin(l*Math.PI)*.05;yaw=s.a+Math.atan2(Math.sin(b.a-s.a),Math.cos(b.a-s.a))*smooth(Math.min(1,l*1.25));rx=-Math.PI/2*l}
 d.gx=x;d.gz=z;d.yaw=yaw;const lean=Math.sin(Math.min(1,k)*Math.PI)*.55*(1-l),rec=(s.back?.2:.03)*k*(1-l);
 B.pelvis.position.set(0,y/p.k,0);B.pelvis.rotation.set(rx-rec*.8+lean*.5,0,0);B.spine_01.rotation.x=lean*.4-rec*.2+.1*k*(1-l);B.spine_02.rotation.x=.04*k*(1-l);B.spine_03.rotation.x=Math.sin(n*1.7)*.012+(b?b.pil*1.1:0)*l;B.neck_01.rotation.x=rec*.5-lean*.4+(b?.12+b.pil*.8:0)*l;B.head.rotation.x=rec*.3+(b?.1:0)*l;
 // feet: from where they stood to in front of the seat, then up onto the bed
 const c=Math.cos(yaw),q=Math.sin(yaw),thigh=.425*u,ahead=Math.max(thigh*.98,s.edge+.11),fy=Math.max(ank,hipS-.47*u),lz=b?b.foot:0;d.knee=[ahead,hipS];
 for(const e of['l','r']){const g=sideOf(e),w=.115*u*g,cr=d.cross&&e===d.side&&!l?d.crossK||0:0;
  const S=(f,r,a)=>[f[0]+Math.sin(a)*r+Math.cos(a)*w,f[1]+Math.cos(a)*r-Math.sin(a)*w],P=S([x0,z0],0,s.a),Q=S([s.x,s.z],ahead+(e===d.side?.06:-.04)*u,s.a);let fx=mixN(P[0],Q[0],k),fz=mixN(P[1],Q[1],k),h=mixN(ank,fy,k)+Math.sin(k*Math.PI)*.04;
  let pole=[g*.12,.25,1],tip=0;if(l&&b){const up=d.kneeUp&&e===d.side,r=up?Math.min(lz,.48*u):lz,T=S([b.x,b.z],r,b.a);fx=mixN(fx,T[0],l);fz=mixN(fz,T[1],l);h=mixN(h,b.y+(up?ank:.06*u),l)+Math.sin(l*Math.PI)*.16;pole=[g*.12,mixN(.25,1,l),mixN(1,.05,l)];tip=up?0:-1.15*l}
  const X=fx-x,Z=fz-z;let to=[X*c-Z*q,h,X*q+Z*c];if(cr){const v=smooth(cr);to=[mixN(to[0],-g*.12*u,v),mixN(to[1],hipS-.27*u,v),mixN(to[2],thigh+.12*u,v)];pole=[mixN(pole[0],-g*.1,v),mixN(pole[1],1,v),1];tip=mixN(tip,.35,v)}
  footAt(p,e,to,pole,Math.min(1,k*6),tip,g*.12)}
 if(l>.02||p.elder)B.head.rotation.z=0;d.air=[x,z]}
const lap=(d,p,u,s,out=0)=>[sideOf(s)*(.13+out)*u,(d.knee?.[1]||.55)+.1*u,.27*u];
const idly=(n,a,b)=>Math.sin(n*a)*.6+Math.sin(n*b+1.3)*.4;
const POSES={
 walk(){},
 sit({d,p,B,u,k,l,n,hand}){if(l>.01)return POSES.lie(arguments[0]);if(!p.chair){d.cross??=Math.random()<.5&&d.spot.y<.6;d.crossK=Math.max(0,Math.min(1,(d.crossK||0)+(d.down===1&&d.stage==='on'&&d.at>2?.012:-.05)))}
  B.head.rotation.y=.45*idly(n,.31,.17)*k;B.neck_01.rotation.y=.15*idly(n,.31,.17)*k;const c=d.crossK||0;hand('l',lap(d,p,u,'l',-.03),OUT.l,k);hand('r',lap(d,p,u,'r',-.03),OUT.r,k)},
 lie({d,p,B,u,k,l,n,hand}){d.kneeUp??=Math.random()<.6;d.cross=false;d.crossK=0;const m=smooth(l);B.head.rotation.y=.35*idly(n,.13,.07)*m;for(const s of['l','r'])if(m<1)hand(s,lap(d,p,u,s),OUT[s],k*(1-m));if(m>0){const s=d.side,o=s==='l'?'r':'l',g=sideOf(s);hand(o,chestAt(p,sideOf(o)*.03,-.1+Math.sin(n*1.7)*.004,.17),[sideOf(o)*1,.0,-.25],m);if(d.behind??=Math.random()<.6)hand(s,crownAt(p,g*.07,.05,-.11),[g,.5,-.3],m);else hand(s,chestAt(p,sideOf(s)*.05,-.02,.175),[g*1,0,-.25],m)}},
 tv(q){const{d,p,B,u,k,n,t,hand,dt}=q;d.cross??=Math.random()<.4;d.crossK=Math.max(0,Math.min(1,(d.crossK||0)+(d.down===1&&d.stage==='on'&&d.at>3?.012:-.05)));if(d.stage!=='on'){if(d.spot.y!==undefined)hand('l',lap(d,p,u,'l'));return}const on=viewing(d,dt),r=inHand(d,'remote'),f=on?.35:1;hand('l',lap(d,p,u,'l',-.02));const up=(d.press||0),h=d.spot.y===undefined?1.0*u:(d.knee?.[1]||.5)+.17*u;hand('r',[-.21*u,h+(.07+.1*up)*u,(.27+.1*up)*u],[-.8,-.7,-.4],k,.6);gripOf(p,'r',r.position);{const w=frameOf(p,B.hand_r,a1,q1).multiplyScalar(p.k),yaw=Math.atan2(r.position.x-w.x,r.position.z-w.z);r.rotation.set(-.1-.2*up,yaw,0,'YXZ');r.position.x+=Math.sin(yaw)*.035;r.position.z+=Math.cos(yaw)*.035;r.position.y+=.012};B.head.rotation.x+=.05-.1*up;B.head.rotation.y=.05*idly(n,.4,.23)},
 tvs(q){POSES.tv(q)},
 read(q){const{d,p,B,u,k,n,t,hand}=q;d.cross??=Math.random()<.5;d.crossK=Math.max(0,Math.min(1,(d.crossK||0)+(d.down===1&&d.stage==='on'&&d.at>2?.012:-.05)));if(d.stage!=='on')return;bookUp(q,.0,.36)},
 reads(q){const{d,t,hand,k,u,p}=q;if(t<1.1){const e=Math.sin(t/1.1*Math.PI);hand('r',chestAt(p,-.12,.2,.2+.3*e),OUT.r,Math.min(1,t*2)*k);d.look=0;return}d.look=t<2?0:2.4*Math.min(1,t-2)*.4;bookUp(q,.02,.33)},
 art({d,p,B,u,k,n,t,hand}){const f=smooth(Math.min(1,t/.9))*k,c=t%13,chin=smooth(Math.max(0,Math.min(1,(c-5.5)*1.3,(12-c)*1.3))),tilt=smooth(Math.max(0,Math.min(1,(t%9-3)*1.2,(8-t%9)*1.2)))*(Math.floor(t/9)%2?1:-1),sway=.03*Math.sin(t*.7);
  B.pelvis.rotation.z=sway;B.spine_01.rotation.z=-sway*1.6;B.spine_01.rotation.x=.03+.07*chin;B.head.rotation.z=.16*tilt*f;B.head.rotation.x=(.03-.05*tilt)*f;B.head.rotation.y=.12*idly(n,.5,.29)*f;
  // the arms: one tucked in, one over it, and now and then a hand goes up to the chin
  hand('l',chestAt(p,-.075,.05,.15),[.6,-1,.1],f,.5);const a=chestAt(p,.085,.085,.19),b=crownAt(p,-.02,-.175,.105);hand('r',a.map((v,i)=>mixN(v,b[i],chin)),[-.6,-1,mixN(.1,.5,chin)],f,-.5);B.hand_l.rotation.set(0,-.6*f,-.2*f);B.hand_r.rotation.set(0,.5*f*(1-chin),.3*f*(1-chin))},
 mirror({p,B,n,t,k,hand}){const f=smooth(Math.min(1,t/.8))*k,s=Math.floor(t/3.2)%2?'l':'r',g=sideOf(s),c=t%3.2,e=smooth(Math.max(0,Math.min(1,c*2,(3-c)*2)));B.head.rotation.y=-.35*g*e*f;B.head.rotation.z=.08*g*e;hand(s,crownAt(p,g*(.1+.01*Math.sin(t*5)),.12+.03*Math.sin(t*4),.03),[g,.1,.2],e*f)},
 view({p,B,n,t,k,hand}){const f=smooth(Math.min(1,t/1))*k;B.head.rotation.y=.5*idly(n,.33,.19)*f;B.spine_02.rotation.y=.1*idly(n,.33,.19)*f;for(const s of['l','r'])hand(s,chestAt(p,sideOf(s)*-.01,-.27+(s==='l'?.02:0),-.17),[sideOf(s),-.1,-.35],f)},
 drink({d,p,B,u,k,t,hand}){const e=(a,b)=>smooth(Math.max(0,Math.min(1,(t-a)/(b-a)))),T=1/(d.sipT||1);
  // reach out, pour, put the jug back, turn round, three sips, glass down
  const out=e(0,.7)*(1-e(.8,1.5)),jug=e(.75,1.4)*(1-e(4.1,4.8)),pour=e(1.6,2.1)*(1-e(3.6,4)),up=[5.8,7.8,9.8].reduce((a,q)=>Math.max(a,e(q,q+.6)*(1-e(q+1.1,q+1.7))),0),end=e(11.6,12.2);
  d.look=2.5*e(4.9,5.8)*(1-e(11,11.7))*(d.side==='l'?1:-1);if(t>12.6){d.done=1;return}
  const near=chestAt(p,.085,-.03,.3),far=chestAt(p,.16,-.1,.44),hp=crownAt(p,.035,-.105,.13),m=[0,1,2].map(i=>mixN(mixN(near[i],far[i],Math.max(out,end*(1-e(12.2,12.6)))),hp[i],up));hand('l',m,[.75,-.7,-.1],e(0,.6)*(1-e(12.2,12.6)));B.head.rotation.x=-.2*up+.16*pour;
  const g=t>.75&&t<12.15&&inHand(d,'glass');if(g){gripOf(p,'l',g.position);g.position.x-=.028*u;g.position.y+=.025;g.rotation.set(-.75*up,0,0);const full=e(1.9,3.7)*(1-.3*[6.6,8.6,10.6].reduce((a,q)=>a+e(q,q+.4),0));g.water.visible=full>.04;g.water.scale.y=Math.max(.05,full);g.water.position.y=-.052+.0425*full}else if(d.hands?.glass)d.hands.glass.visible=false;
  const back=Math.max(e(0,.7)*(1-jug)*(t<2?1:0),e(4,4.4)*(1-e(4.8,5.3)));if(t<5.3){const a=chestAt(p,-.17,-.12,.42),b=chestAt(p,-.13,.09+.03*pour,.27),r=[0,1,2].map(i=>mixN(a[i],b[i],jug));hand('r',r,[-.85,-.45,-.1],e(0,.6)*(1-e(4.8,5.3)))}
  const j=t>.75&&t<4.6&&inHand(d,'jug');if(j){gripOf(p,'r',j.position);j.scale.x=-1;j.rotation.set(0,0,-1.25*pour)}else if(d.hands?.jug)d.hands.jug.visible=false;
  const w=pour>.75&&inHand(d,'stream');if(w){const x=g.position.x,y=g.position.y,z=g.position.z,top=y+.17;w.position.set(x,(top+y-.03)/2,z);w.scale.set(1,top-y+.03,1)}else if(d.hands?.stream)d.hands.stream.visible=false},
 cook({d,p,B,u,k,t,n,hand}){const f=smooth(Math.min(1,t/.8))*k,a=t*3.2,top=size(d.o).h+.1,z=d.spot.dist;B.spine_01.rotation.x=.12*f;B.neck_01.rotation.x=.2*f;B.head.rotation.x=.16*f;hand('r',[(-.13+.03*Math.cos(a))*u,top+.24,Math.min(.52*u,z)-.04+.03*Math.sin(a)],[-.8,-.6,-.1],f);hand('l',[.2*u,1.0*u,.06*u],[1,-.1,-.6],f);if(d.stage==='on'&&t>.5){const s=inHand(d,'spoon');gripOf(p,'r',s.position);s.position.y-=.07;s.position.z+=.03;s.rotation.set(-.35+.12*Math.sin(a),0,.12*Math.cos(a))}},
 type({d,p,B,u,k,t,n,hand}){const h=(d.desk?size(d.desk).h:0)||.75,o=d.desk&&Math.hypot(d.desk.x-d.spot.x,d.desk.z-d.spot.z)-Math.min(size(d.desk).d,.8)/2,z=Math.max(.3*u,Math.min(.5*u,(o||.3)+.12)),busy=t%11<8;B.spine_01.rotation.x+=.14*k;B.head.rotation.y=busy?0:.4*idly(n,.6,.31);for(const s of['l','r']){const j=busy?Math.abs(Math.sin(n*(s==='l'?9:11)+(s==='l'?0:1)))*.014:0;hand(s,[sideOf(s)*.12*u,h+.055+j,z],[sideOf(s)*.8,-.7,-.3],k,sideOf(s)*.5)}}};
function bookUp({d,p,B,u,k,t,hand},y,z){const b=inHand(d,'book'),turn=t%7,e=Math.max(0,Math.min(1,(turn-6)/.8));for(const s of['l','r'])hand(s,chestAt(p,sideOf(s)*(.115-(s==='r'?.04*Math.sin(e*Math.PI):0)),y-.03,z-.03),[sideOf(s)*.8,-.8,-.2],k);const c=chestAt(p,0,y+.04,z+.03);b.position.set(...c);b.rotation.set(.75,0,0);b.leaf.rotation.z=.16+e*(Math.PI-.32);b.leaf.visible=e>0;B.neck_01.rotation.x+=.24*k;B.head.rotation.x+=.24*k}
// the set comes on after a moment, then channels are flipped until something is worth watching
function viewing(d,dt){if(d.at>.9&&!d.tv&&tvOn(d.set,d)){d.tv=d.set;TELE.get(d.tv).since=0;d.press=1;d.flips=2+Math.random()*3|0;d.zapAt=d.at+2.2}
 const v=TELE.get(d.tv);if(v&&(d.zap||d.at>d.zapAt)){zap(v);v.by.add(d);d.press=1;d.zapAt=d.zap?d.at+14:d.at+(--d.flips>0?1.6+Math.random()*1.4:14+Math.random()*16);if(d.flips<=0)d.flips=1+Math.random()*4|0;d.zap=0}d.press=Math.max(0,(d.press||0)-dt*1.3);return!!v}
/* in the frame loop, after you have taken your step */
let idleFor=0;
function liveUse(dt,moving){if(self1.of!==person)quit(self1,true);self1.b=person;self1.fat=R;self1.g=avatar;const ok=canUse(self1)&&!stand&&!eventOn&&!calling&&!duel&&!liftHome&&!editing;
 if(self1.stage&&(!ok||moving))quit(self1,true);if(self1.stage&&self1.stage!=='go'&&player.target)quit(self1,true);self1.of=person;
 if(self1.stage){idleFor=0;const s=carryOn(self1,dt);if(self1.stage&&self1.stage!=='go'){if(s){player.walkT+=dt*s*3.6;stride(0,s)}figure(self1,dt);if(self1.stage){ring.visible=false;avatar.position.set(self1.gx??self1.x,0,self1.gz??self1.z);avatar.rotation.y=self1.yaw??self1.face;if(view!=='first'){player.face=avatar.rotation.y;self1.faced=''}
   // first person starts by looking where the figure looks, and is free to turn from there
   else if(self1.stage==='on'&&self1.faced!==self1.act+self1.spot.key){self1.faced=self1.act+self1.spot.key;const b=self1.act==='lie'&&self1.spot.bed;player.face=(b?b.a:self1.spot.a)+Math.PI;player.fpPitch=b?.12:self1.act==='art'?0:REST}}}if(!self1.stage){self1.gx=self1.gz=self1.yaw=undefined}}
 // left alone for a while, you find something to do in the same room
 else if(ok&&view==='third'&&!moving&&!player.target&&!stroll.length&&!still.matches&&indoors(player.x,player.z)&&!VISIT&&!document.body.classList.contains('drawer')&&performance.now()-touched>25000){if((idleFor+=dt)>8){idleFor=0;self1.x=player.x;self1.z=player.z;const r=roomIn1(self1.x,self1.z),was=self1.was;if(choose(self1,['sit','tv','art','mirror','drink','read','view'])&&roomIn1(...self1.spot.stance)!==r){quit(self1,true);self1.was=was}}}
 if(TELE.size)liveTele(dt);if(!VISIT)feelOne(dt)}
let touched=performance.now();for(const e of['pointerdown','keydown','wheel'])addEventListener(e,()=>touched=performance.now(),{capture:true,passive:true});
// one step for somebody who lives here (27b); once they are done they stand about for a moment
function liveOne(f,dt){const sp=carryOn(f,dt);if(!f.stage)f.left=1.5+Math.random()*4;f.gx=f.gz=f.yaw=undefined;return sp}
// first person sees from where the head is
const headNow=new THREE.Vector3();function eyesAt(eye){if(self1.stage&&self1.stage!=='go'&&self1.spot.y!==undefined&&person&&!person.cat){avatar.updateWorldMatrix(true,false);frameOf(person,person.B.head,a1,q1);headNow.copy(a1.add(a2.set(0,.07,.08).applyQuaternion(q1)).multiplyScalar(person.k)).applyMatrix4(avatar.matrixWorld);headNow.y+=.24*self1.lay;return headNow}return headNow.set(player.x,eye,player.z)}
