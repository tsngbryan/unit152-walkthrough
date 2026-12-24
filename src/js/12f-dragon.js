/* ---------- the dragon: a head, a long body of sewn scales and a pearl, all carried on poles ---------- */
const DRAGON={skin:'#b8151f',scale:'#e9b13c',mane:'#1f8a6a',fur:'#f0b02c',belly:'#f6e3b4'};
// a closed loft along z: [z, middle, half width, up, down] at each station
function loft(st,n,m,uv=1){const P=new Float32Array(n*m*3),U=new Float32Array(n*m*2);for(let i=0;i<n;i++){const[z,y,w,a,b]=along(st,i/(n-1));for(let j=0;j<m;j++){const t=j/(m-1)*PI2-Math.PI/2,c=Math.cos(t),s=Math.sin(t),o=i*m+j;P.set([Math.sign(c)*Math.abs(c)**.85*w,y+(s>0?a:b)*Math.sign(s)*Math.abs(s)**.9,z],o*3);U.set([j/(m-1)*2,i/(n-1)*uv],o*2)}}return grid(n,m,P,U)}
const horn=(pts,r,mt,n=24)=>{const c=new THREE.CatmullRomCurve3(pts.map(p=>V3(...p))),q=new THREE.Mesh(new THREE.TubeGeometry(c,n,r,8),mt),a=q.geometry.attributes.position;for(let i=0;i<=n;i++){const e=c.getPointAt(i/n),k=1-.8*(i/n)**1.4;for(let j=0;j<9;j++){const o=i*9+j;a.setXYZ(o,lerp(e.x,a.getX(o),k),lerp(e.y,a.getY(o),k),lerp(e.z,a.getZ(o),k))}}return q};
const dragonCloth=()=>cg('dragonCloth',()=>{const t=texCanvas(512,512,x=>{const q=sequins(DRAGON.skin,DRAGON.scale).image;for(let i=0;i<4;i++)x.drawImage(q,(i&1)*256,(i>>1)*256,256,256)});return new THREE.MeshStandardMaterial({map:t,roughness:.32,metalness:.35,envMapIntensity:1.1})});
function dragonHead(){const D=DRAGON,h=new THREE.Group(),lac=(c,r=.3)=>new THREE.MeshPhysicalMaterial({color:c,roughness:r,clearcoat:.5,clearcoatRoughness:.25,envMapIntensity:.9}),red=lac(D.skin),gold=new THREE.MeshStandardMaterial({color:'#e8b040',metalness:.75,roughness:.3}),ivory=lac('#fbf3dd',.35),dark=new THREE.MeshStandardMaterial({color:'#4a0a10',roughness:.8,side:THREE.DoubleSide}),black=lac('#0d0808',.08),add=(p,ge,m,x=0,y=0,z=0)=>{const o=new THREE.Mesh(ge,m);o.position.set(x,y,z);o.castShadow=true;p.add(o);return o},B=(p,m,x,y,z,a,b=a,c=a)=>{const o=add(p,cg('ball32',()=>new THREE.SphereGeometry(1,32,22)),m,x,y,z);o.scale.set(a,b,c);return o};
 // skull and snout, scales over the brow, a gold muzzle
 const skull=[[.562,.02,.001,.001,.001],[.558,.02,.045,.03,.02],[.545,.02,.085,.06,.035],[.50,.035,.125,.095,.045],[.42,.035,.13,.075,.05],[.32,.04,.12,.075,.055],[.22,.05,.13,.10,.06],[.12,.075,.165,.14,.07],[.0,.09,.19,.165,.10],[-.14,.07,.19,.16,.14],[-.28,.03,.17,.15,.15],[-.42,0,.155,.15,.15]];
 add(h,loft(skull,64,36,3),cg('dragonFace',()=>new THREE.MeshPhysicalMaterial({map:texCanvas(1024,1024,(x,W)=>{x.drawImage(sequins(D.skin,'#f0c050').image,0,0,W,W);x.strokeStyle='#f4cf6a';x.lineWidth=5;for(const y of[180,420,700]){x.beginPath();for(let i=0;i<=W;i+=16)x.lineTo(i,y+22*Math.sin(i/W*PI2*4));x.stroke()}}),roughness:.35,metalness:.15,clearcoat:.45,envMapIntensity:.9})));
 B(h,gold,0,.10,.50,.075,.05,.055);for(const s of[-1,1]){B(h,gold,s*.075,.10,.49,.048,.044,.055);B(h,dark,s*.082,.103,.532,.02,.02,.014)}
 for(const s of[-1,1])add(h,new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[.04,-.005,.55],[.115,-.01,.49],[.138,.0,.38],[.135,-.02,.26],[.165,-.05,.12]].map(p=>V3(s*p[0],p[1],p[2]))),30,.014,8),gold);
 // jaw
 const jaw=new THREE.Group();jaw.position.set(0,-.05,.06);h.add(jaw);add(jaw,loft([[.425,-.01,.001,.001,.001],[.42,-.01,.03,.01,.018],[.40,-.01,.07,.015,.035],[.32,-.02,.10,.016,.045],[.18,-.03,.112,.018,.05],[.04,-.02,.125,.02,.06],[-.06,0,.10,.02,.05]],24,24),red);{const o=B(jaw,lac('#e8606e',.35),0,.012,.22,.05,.016,.17);o.rotation.x=-.14}
 const tooth=(p,x,y,z,k,up)=>{const o=add(p,cg('fang',()=>new THREE.ConeGeometry(.5,1,10)),ivory,x,y,z);o.scale.set(.02*k,.05*k,.02*k);if(!up)o.rotation.x=Math.PI};
 for(const s of[-1,1]){tooth(h,s*.07,-.045,.505,1.3);for(let i=0;i<6;i++)tooth(h,s*(.105+.012*Math.sin(i)),-.035-.003*i,.45-i*.048,.62);tooth(jaw,s*.062,.02,.375,1.15,1);for(let i=0;i<5;i++)tooth(jaw,s*(.082+i*.004),.01,.32-i*.05,.55,1)}
 // eyes under gold brows
 const eyes=[];for(const s of[-1,1]){const e=new THREE.Group();e.position.set(s*.103,.148,.172);e.rotation.set(-.12,s*.55,0);h.add(e);add(e,cg('dsock',()=>new THREE.TorusGeometry(.052,.013,12,32)),gold,0,0,.004);B(e,ivory,0,0,0,.05,.048,.045);B(e,lac('#d8481a',.1),0,-.002,.03,.027,.027,.019);B(e,black,0,-.002,.041,.012,.02,.011);const w=add(e,cg('spark',()=>new THREE.SphereGeometry(.004,8,6)),new THREE.MeshBasicMaterial({color:'#fff'}),.008,.01,.053);eyes.push(e);
  fur(h,Array.from({length:18},(_,i)=>{const k=i/17;return[s*(.05+k*.14),.212+.035*Math.sin(k*2.6),.215-k*.15,s*(.35+k*.6),.9,.35-k]}),.10,D.fur,3,.2);
  // antlers with two tines, the ears, and a fan of flame-shaped fins on the cheek
  h.add(horn([[s*.09,.22,-.02],[s*.13,.34,-.10],[s*.16,.44,-.24],[s*.14,.55,-.34],[s*.19,.62,-.44]],.022,gold),horn([[s*.13,.35,-.11],[s*.20,.43,-.10],[s*.23,.52,-.13]],.015,gold,12),horn([[s*.155,.46,-.26],[s*.22,.53,-.30],[s*.24,.60,-.30]],.013,gold,12));
  const ear=B(h,red,s*.21,.13,-.10,.03,.05,.11);ear.rotation.set(.5,s*.7,0);
  for(let i=0;i<5;i++){const a=-.9+i*.42;h.add(horn([[s*.165,.03,.02],[s*(.23+.02*i),.03+Math.sin(a)*.10,-.08],[s*.25,.03+Math.sin(a)*.24,-.22]],.022-.002*i,i&1?gold:red,10))}
  fur(h,Array.from({length:22},(_,i)=>{const k=i/21;return[s*(.135+.05*k),-.03-.05*k,.10-.32*k,s*.7,-.5,-.7]}),.17,D.mane,4,.25)}
 // mane round the neck, beard under the chin
 for(const[z,l,c]of[[-.12,.2,D.mane],[-.24,.24,D.fur],[-.36,.26,D.mane]])fur(h,Array.from({length:40},(_,i)=>{const a=-.35+i/39*(Math.PI+.7),q=along(skull,(.56-z)/.98);return[Math.cos(a)*.18,.05+Math.sin(a)*.17,z,Math.cos(a)*.7,Math.sin(a)*.7+.15,-.9]}),l,c,3,.2);
 fur(jaw,Array.from({length:24},(_,i)=>{const a=(i/23*2-1)*1.3;return[Math.sin(a)*.095,-.045,.12+Math.cos(a)*.24,Math.sin(a)*.3,-1,.1]}),.2,D.mane,4,.2);
 // whiskers
 const wh=[];for(const s of[-1,1]){const w=new THREE.Group();w.position.set(s*.10,.05,.50);w.add(horn([[0,0,0],[s*.10,.05,.06],[s*.20,.0,.03],[s*.28,-.12,-.05],[s*.36,-.14,-.2]],.012,gold,30));h.add(w);wh.push(w)}
 for(const q of[jaw,...wh])still1(q);bake(h);h.userData.set=(j,t)=>{jaw.rotation.x=.08+j*.5;wh.forEach((w,i)=>w.rotation.set(.12*Math.sin(t*3+i),.16*Math.sin(t*2.3+i*2),0))};return h}
/* the body follows the head along the same path: d metres behind the nose of the dragon */
const DBODY=4.7,DROW=96,DCOL=17,DHANDS=[-1.25,.1,1.55,3,4.45];
function dragonBody(){const D=DRAGON,g=new THREE.Group(),P=new Float32Array(DROW*DCOL*3),U=new Float32Array(DROW*DCOL*2);for(let i=0;i<DROW;i++)for(let j=0;j<DCOL;j++)U.set([j/(DCOL-1)*2,i/(DROW-1)*9],(i*DCOL+j)*2);
 const ge=grid(DROW,DCOL,P,U),m=new THREE.Mesh(ge,dragonCloth());m.castShadow=true;m.frustumCulled=false;g.add(m);
 const strips=[],strip=(c,len,ang,sp)=>{const n=DROW,q=new THREE.BufferGeometry(),u=new Float32Array(n*6),I=[];for(let i=0;i<n;i++)for(let k=0;k<3;k++){u.set([i*.16+sp,1-k/2],(i*3+k)*2);if(i<n-1&&k<2){const w=i*3+k;I.push(w,w+3,w+1,w+1,w+3,w+4)}}q.setAttribute('position',new THREE.BufferAttribute(new Float32Array(n*9),3));q.setAttribute('normal',new THREE.BufferAttribute(new Float32Array(n*9),3));q.setAttribute('uv',new THREE.BufferAttribute(u,2));q.setIndex(I);const o=new THREE.Mesh(q,furM(c));o.frustumCulled=false;g.add(o);strips.push({q,len,ang,sp})};
 for(const k of[-.22,0,.22])strip(D.fur,.17,k,k);strip(D.mane,.12,-.5,.4);strip(D.mane,.12,.5,.7);for(const s of[-1,1])for(const k of[0,.12])strip(D.fur,.09,s*(2.2+k),k);
 const T=V3(),R=V3(),N=V3(),UP=V3(0,1,0);
 // at(d) gives the middle of the body: [x, y, z]
 g.userData.lay=at=>{const c=[];for(let i=0;i<DROW;i++)c.push(at(.3+i/(DROW-1)*DBODY));for(let i=0;i<DROW;i++){const a=c[Math.max(0,i-1)],b=c[Math.min(DROW-1,i+1)],k=i/(DROW-1),r=.15*Math.min(1,(1-k)*7+.12)*(1-.25*k);T.set(a[0]-b[0],a[1]-b[1],a[2]-b[2]).normalize();R.crossVectors(UP,T).normalize();N.crossVectors(T,R);
   for(let j=0;j<DCOL;j++){const t=j/(DCOL-1)*PI2-Math.PI/2,x=Math.cos(t)*r,y=Math.sin(t)*r*1.08,o=(i*DCOL+j)*3;for(let e=0;e<3;e++)P[o+e]=c[i][e]+R.getComponent(e)*x+N.getComponent(e)*y}
   for(const S of strips){const sx=Math.sin(S.ang),cy=Math.cos(S.ang),p=S.q.attributes.position,n=S.q.attributes.normal,l=S.len*(.8+.2*Math.sin(i*.9))*Math.min(1,(1-k)*9+.3);for(let h=0;h<3;h++){const f=h/2*l,w=i*3+h;let v=[0,0,0];for(let e=0;e<3;e++)v[e]=c[i][e]+(R.getComponent(e)*sx+N.getComponent(e)*cy*1.06)*(r+f)-T.getComponent(e)*f*(S.ang<1&&S.ang>-1?.7:.4);p.setXYZ(w,...v);n.setXYZ(w,R.x*sx+N.x*cy,R.y*sx+N.y*cy+.5,R.z*sx+N.z*cy)}}}
  for(const S of strips)S.q.attributes.position.needsUpdate=S.q.attributes.normal.needsUpdate=true;ge.attributes.position.needsUpdate=true;ge.computeVertexNormals()};return g}
async function makeDragon(){const D=DRAGON,g=new THREE.Group(),h=dragonHead(),body=dragonBody(),men=await Promise.all(DHANDS.map(async(d,i)=>{const l=[166+(i*7)%13,-10+(i*13)%30,-1,-1,0,-1],p=await makePerson('man',l);dress(p,l);return p}));h.rotation.order='YXZ';h.scale.setScalar(1.25);
 // the troupe: gold shirts, red trousers, a sash
 const poles=men.map(p=>{for(const m of p.soft)if(m.part==='top')m.material.color.set('#d99a1c');else if(m.part==='legs')m.material.color.set('#8e1018');p.body.traverse(o=>{o.frustumCulled=false});shoe(p,'#1b1512');const o=cyl(g,.016,.016,1,M('#8a1a1c',.5),0,0,0);o.userData.own=1;return o});
 // the pearl in its cage of flames
 const pearl=new THREE.Group(),glow=new THREE.Mesh(cg('ball32',()=>new THREE.SphereGeometry(1,32,22)),new THREE.MeshPhysicalMaterial({color:'#fff4d8',emissive:'#ffb648',emissiveIntensity:.35,roughness:.12,clearcoat:1}));glow.scale.setScalar(.1);pearl.add(glow);for(let i=0;i<6;i++){const a=i/6*PI2;pearl.add(horn([[Math.cos(a)*.10,-.08,Math.sin(a)*.10],[Math.cos(a+.3)*.15,.02,Math.sin(a+.3)*.15],[Math.cos(a+.8)*.12,.14,Math.sin(a+.8)*.12],[Math.cos(a+1.4)*.15,.24,Math.sin(a+1.4)*.15]],.014,M(i&1?'#c21f26':'#e8b040',.4),14))}bake(pearl);
 g.add(h,body,pearl,...men.map(p=>p.g));
 const o={speed:1,high:1.98,wave:.2,jaw:.3},st={t:0,w:0};g.userData={o,men,head:h};
 // at(d): where on the floor the path is, d metres behind the head
 g.userData.tick=(dt,at)=>{st.t+=dt;st.w+=dt*o.speed*4.4;const y=d=>o.high+o.wave*Math.sin(st.t*3.1-d*1.9)*(d<0?.6:1),pt=d=>{const q=at(d);return[q[0],y(d),q[1]]};body.userData.lay(pt);
  const a=pt(0),b=pt(.5),f=pt(-.4);h.position.set(...a);h.rotation.set(Math.atan2(b[1]-a[1],.5)*.5+.12,Math.atan2(f[0]-a[0],f[2]-a[2])+.22*Math.sin(st.t*2.1),.12*Math.sin(st.t*1.7));h.userData.set(o.jaw+.25*Math.sin(st.t*4),st.t);
  men.forEach((p,i)=>{const d=DHANDS[i],q=pt(d),n=at(d+.3),c=at(d-.2),yaw=Math.atan2(c[0]-n[0],c[1]-n[1]);p.g.position.set(q[0]-Math.sin(yaw)*.4,0,q[2]-Math.cos(yaw)*.4);p.g.rotation.y=yaw;p.room=1;stride(dt,o.speed,p,st.w+i*1.3);const up=(q[1]-1.95)*.9;for(const s of['l','r']){turnX(p.B['upperarm_'+s].quaternion,s==='r'?-1.75-up:-1.05-up*.6);p.B['upperarm_'+s].quaternion.premultiply(qx.setFromAxisAngle(v0.set(0,1,0),s==='r'?.42:-.42));elbow(p,s,s==='r'?-.75:-1.15)}
   const top=i?q[1]-(i===1?.05:.1):q[1]-.08,low=.95+up*.4;poles[i].position.set(q[0],(top+low)/2,q[2]);poles[i].scale.y=top-low});
  const q=pt(DHANDS[0]);pearl.position.set(...q);pearl.rotation.y=st.t*2.4};return g}
const dropDragon=g=>{for(const p of g.userData.men)scrap(p.g);g.removeFromParent()};
