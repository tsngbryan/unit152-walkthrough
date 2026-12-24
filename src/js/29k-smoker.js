/* ---------- the smoking neighbour: an uncle's red polo with chest bands, a belt, a watch, and a cigarette. All made up ---------- */
// the looks: hair, height and build differ, the outfit is the same
const SMOKERS=[{0:168,1:35,4:4,7:1,12:50},{0:171,1:20,4:0,7:2,10:2,12:45},{0:165,1:50,4:0,7:1,12:55}];
const smokerLook=q=>Object.assign(newYou(1),{8:5},q);
// the shirt is the loose tee, painted by where each point sits on the standing model (metres, arms held out): red, a white-black-white band
// across the chest that dips in the middle, the same trim at the sleeve ends, buttons, a belt, and trousers below it
const POLO=`float ax=abs(vAt.x),arm=dot(vec2(ax-.188,1.375-vAt.y),vec2(.658,.753));
 vec3 red=vec3(.62,.012,.02),wht=vec3(.86,.85,.82),blk=vec3(.012,.012,.014),leg=vec3(.02,.025,.042),c=red;
 float d=vAt.y-(1.262+ax*ax*2.6);bool sleeve=ax>.205&&arm>.02;
 if(!sleeve){if(abs(d)<.046)c=wht;if(abs(d)<.024)c=blk;}
 else{if(arm>.12)c=wht;if(arm>.136&&arm<.156)c=blk;}
 if(vAt.z>.03&&ax<.017&&vAt.y>1.335){c=red*.72;for(int i=0;i<3;i++)if(distance(vec2(vAt.x,vAt.y),vec2(0.,1.355+float(i)*.035))<.006)c=wht;}
 if(vAt.y<1.006&&!sleeve){c=blk;if(vAt.y<.974)c=leg;}
 float fold=dot(diffuseColor.rgb,vec3(.333));diffuseColor.rgb=c*mix(1.15,1.7,smoothstep(.02,.3,fold));`;
function uncleWear(p){const top=p.soft.find(m=>m.part==='top'),legs=p.soft.find(m=>m.part==='legs'),B=p.B,inv=p.soft[0].skeleton,rest=n=>new THREE.Vector3().setFromMatrixPosition(inv.boneInverses[inv.bones.indexOf(B[n])].clone().invert());
 legs.material.color.set('#272b36');top.material.color.set('#fff');top.material.onBeforeCompile=s=>{s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vAt;').replace('#include <begin_vertex>','#include <begin_vertex>\nvAt=position;');s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vAt;').replace('#include <color_fragment>','#include <color_fragment>\n'+POLO)};top.material.customProgramCacheKey=()=>'polo';
 const on=(bone,o,at)=>{o.position.copy(at).sub(rest(bone));o.traverse(m=>{if(m.isMesh)m.castShadow=true});B[bone].add(o);return o};
 // how far forward the shirt comes at the belt, belly and all
 const a=top.geometry.attributes.position;let z=.1;for(let i=0;i<a.count;i++)if(Math.abs(a.getX(i))<.05&&Math.abs(a.getY(i)-.99)<.03)z=Math.max(z,a.getZ(i));
 const steel=stuff('#c9ced1',.25,.8),bk=new THREE.Mesh(new RoundedBoxGeometry(.045,.032,.008,2,.003),steel);on('spine_01',bk,new THREE.Vector3(0,.99,z+.002));
 // a collar: a strip that stands round the neck and folds over, open at the front with two points
 {const n=36,P=[],I=[],row=[[.092,1.452],[.088,1.494],[.128,1.442]];for(let i=0;i<=n;i++){const t=i/n*2-1,w=t*(Math.PI-.33),s=Math.sin(w),c=-Math.cos(w),front=Math.max(0,(Math.abs(t)-.72)/.28);row.forEach(([r,y],j)=>P.push(s*r*1.08,y-.052*Math.max(0,c+.25)*1.0-(j===2?.03*front:0),.012+c*r*(c>0?1.02:.95)+(j===2?.022*front:0)))}for(let i=0;i<n;i++)for(let j=0;j<2;j++){const k=i*3+j;I.push(k,k+1,k+3,k+1,k+4,k+3)}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setIndex(I);g.computeVertexNormals();const m=stuff('#b3121b',.9);m.envMapIntensity=.35;m.side=THREE.DoubleSide;on('spine_03',new THREE.Mesh(g,m),new THREE.Vector3())}
 // the watch, above the left hand
 {const e=rest('lowerarm_l'),h=rest('hand_l'),d=h.clone().sub(e).normalize(),w=new THREE.Group(),band=new THREE.Mesh(new THREE.CylinderGeometry(.031,.031,.02,24,1,true),stuff('#1c1d20',.6));band.material.side=THREE.DoubleSide;const face=new THREE.Mesh(new THREE.CylinderGeometry(.018,.018,.009,24),steel),dial=new THREE.Mesh(new THREE.CylinderGeometry(.015,.015,.01,24),stuff('#101216',.2));for(const o of[face,dial]){o.rotation.x=Math.PI/2;o.position.z=-.033;w.add(o)}dial.position.z-=.001;w.add(band);w.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),d);on('lowerarm_l',w,e.lerp(h,.9))}
 // the cigarette sits between two fingers of the right hand
 const f=rest('hand_r').sub(rest('lowerarm_r')).normalize(),c=cigarette(),n=f.clone().cross(new THREE.Vector3(.35,.75,.55)).normalize();c.position.copy(f).multiplyScalar(.165).addScaledVector(n,.014);c.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),n);B.hand_r.add(c);p.cig=c}
// 8 cm along y, the lit end up
function cigarette(){const g=new THREE.Group(),c=(r,h,y,m)=>{const o=new THREE.Mesh(new THREE.CylinderGeometry(r,r,h,10),m);o.position.y=y;o.castShadow=true;g.add(o);return o};c(.0046,.055,.006,stuff('#f6f3ec',.8));c(.0047,.024,-.0335,stuff('#c98a45',.8));g.tip=c(.0044,.007,.037,new THREE.MeshBasicMaterial({color:'#ff7a2a'}));return g}
// raise, turn inwards, elbow, wrist: found by trying them until the filter met the mouth
const MOUTH=[-.6,1.1,-2.1,1.2];
// one hand at the mouth (a, 0 to 1)
function smoking(p,a){if(!p.B.upperarm_r)return;const B=p.B,f=p.fore||=B.hand_r.position.clone().normalize();const[r,y,e,t]=MOUTH;bend(B.upperarm_r,p.hang.r[0],-.3+(r+.3)*a);B.upperarm_r.quaternion.premultiply(qx.setFromAxisAngle(v0.set(0,1,0),y*a));elbow(p,'r',-1+(e+1)*a);B.hand_r.quaternion.setFromAxisAngle(f,t)}
// the right foot comes down on the cigarette and turns on it (k, 0 to 1; w is the turn)
function stubOut(p,k,w){const B=p.B;B.hand_r.quaternion.identity();const h=p.hang.r;bend(B.thigh_r,h[2],-.4*k);bend(B.calf_r,h[3],.42*k);bend(B.foot_r,h[4],.05*k);B.thigh_r.quaternion.premultiply(qx.setFromAxisAngle(v0.set(0,1,0),.5*w*k));B.pelvis.rotation.y=.22*w*k;B.spine_02.rotation.y=-.2*w*k;B.neck_01.rotation.x=.28*k;B.head.rotation.x=.3*k}
