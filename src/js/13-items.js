/* ---------- build items ---------- */
let objById=new Map();
// how far off the floor a piece is: wall pieces hang by their middle, everything else stands on its base, which can be the top of another piece
const baseY=o=>CAT[o.t].wall?(o.y||1.5):o.y||0;
// small pieces that go on top of whatever they are dropped on
const SMALL=new Set(SMALL_MORE);
const canHold=q=>{const d=CAT[q.t];return !d.flat&&!d.soft&&!d.ceil&&(q.t!=='fwall'||fwSize(q).h<1.4)&&(!d.wall||q.t==='wshelf')&&!SMALL.has(q.t)};
const holders=()=>furn.children.filter(g=>canHold(g.userData.item)&&!g.userData.off);
const dropRay=new THREE.Raycaster(),flatHit=h=>h.face&&Math.abs(v3.copy(h.face.normal).transformDirection(h.object.matrixWorld).y)>.7;
// the height of the surface around a spot, looking down from `top`; five feelers, so that a book or a vase doesn't count as the table
function levelAt(x,z,list,top){const seen=[];for(const[a,b]of[[0,0],[.1,0],[-.1,0],[0,.1],[0,-.1]]){dropRay.set(v3.set(x+a,top,z+b).clone(),DOWN);dropRay.far=top;const h=dropRay.intersectObjects(list,true).find(flatHit);if(h&&h.point.y>.08)seen.push(h.point.y);else if(!a&&!b)return 0}
 let best=0,n=0;for(const y of seen){const k=seen.filter(q=>Math.abs(q-y)<.025).length;if(k>n||k===n&&y>best){best=y;n=k}}return+best.toFixed(3)}
// the pieces standing on this one, and moving, turning or lifting them along with it
function ridersOf(o){const g=objById.get(o.id);if(!g)return[];const c=Math.cos((o.r||0)*D2R),n=Math.sin((o.r||0)*D2R),hung=fwHolds(o)?state.items.filter(q=>CAT[q.t].wall&&fwOn(o,q)).map(q=>{const x=q.x-o.x,z=q.z-o.z;return{q,x:x*c-z*n,z:x*n+z*c,y:q.y,r:(q.r||0)-(o.r||0),fw:o}}):[];if(!canHold(o))return hung;g.updateMatrixWorld(true);return hung.concat(state.items.filter(q=>q!==o&&q.y>.05&&SMALL.has(q.t)&&Math.hypot(q.x-o.x,q.z-o.z)<3).filter(q=>{const y=levelAt(q.x,q.z,[g],q.y+.04);return y&&Math.abs(y-q.y)<.07}).map(q=>{const x=q.x-o.x,z=q.z-o.z;return{q,x:x*c-z*n,z:x*n+z*c,y:q.y-baseY(o),r:(q.r||0)-(o.r||0)}}))}
function carryAlong(o,l){const c=Math.cos((o.r||0)*D2R),n=Math.sin((o.r||0)*D2R);for(const{q,x,z,y,r}of l){q.x=+(o.x+x*c+z*n).toFixed(3);q.z=+(o.z-x*n+z*c).toFixed(3);q.y=+(baseY(o)+y).toFixed(3);q.r=((r+(o.r||0)+180)%360+360)%360-180;place(q)}}
const place=o=>{const g=objById.get(o.id);if(!g)return;g.position.set(o.x,baseY(o),o.z);g.rotation.y=(o.r||0)*D2R};
const setY=(o,y)=>{if(y>.01)o.y=+y.toFixed(3);else delete o.y};
// what they stood on changed or went away: they come down to the next surface
function settle(l,top){const list=holders();list.forEach(g=>g.updateMatrixWorld(true));for(const{q,x,z,fw}of l){// what hung on a feature wall stays on it, or goes with it
  if(fw){if(state.items.includes(fw)&&fwHolds(fw)){fwHang({f:fw,u:x,side:z<0?-1:1},q);if(q.t==='paint'||q.t==='slats')rebuildOne(q);else place(q)}else takeOut(q);continue}setY(q,levelAt(q.x,q.z,list,top||q.y+.04));place(q)}}
// the vase or the books that belong to a table make room for what is put there
const cleared=o=>canHold(o)&&!['desk','gdesk','tv','kbase','basin'].includes(o.t)?state.items.filter(q=>q.y>.05&&SMALL.has(q.t)&&q!==o&&Math.hypot(q.x-o.x,q.z-o.z)<2):[];
const clearKey=o=>cleared(o).map(q=>[q.id,q.x-o.x,q.z-o.z,q.y].join()).join(';');
function clearFor(g,o){const l=cleared(o);g.userData.clear=clearKey(o);if(!l.length)return;g.updateMatrixWorld(true);const c=Math.cos((o.r||0)*D2R),n=Math.sin((o.r||0)*D2R),out=[],b=new THREE.Box3();g.traverse(m=>{if(!m.isMesh)return;b.setFromObject(m);const w=b.max.x-b.min.x,d=b.max.z-b.min.z;if(Math.max(w,d)>.4||b.max.y-b.min.y>.5)return;for(const q of l){const x=q.x-o.x,z=q.z-o.z,u=x*c-z*n,v=x*n+z*c,R=(CAT[q.t].d||.4)*.45,y=q.y-baseY(o);if(b.min.y>y-.03&&b.min.y<y+.5&&u>b.min.x-R&&u<b.max.x+R&&v>b.min.z-R&&v<b.max.z+R){out.push(m);break}}});out.forEach(m=>m.removeFromParent())}
function makeRoom(){for(const g of[...furn.children]){const o=g.userData.item;if(clearKey(o)===(g.userData.clear||''))continue;const off=g.userData.off;unbuild(o.id);const n=buildItem(o);n.userData.off=off;}}
function buildItem(o){const d=CAT[o.t];if(!d)return null;const g=new THREE.Group();const p=PAL();d.b(g,o,p,catColor(o.t,o,p));if(o.t==='plant'||o.t==='tall')g.userData.foot=[[-.2,-.2,.2,.2]];// only the pot stands in the way, leaves don't
 stretch(g,o);clearFor(g,o);bake(g);if(o.ra)aura(g,o.ra);g.userData.item=o;g.position.set(o.x,baseY(o),o.z);g.rotation.y=(o.r||0)*D2R;g.traverse(m=>{if(m.isMesh){m.userData.root=g;if(d.flat)m.castShadow=false}});
 furn.add(g);objById.set(o.id,g);return g}
// joins the parts of a piece that share a material, so each piece costs the phone a few draws instead of dozens. The outline of each part is kept for the soft shadows
// the room a part takes up, for the soft shadows
function noteParts(g){g.updateMatrixWorld(true);const B=new THREE.Box3(),out=[];g.traverse(m=>{if(m.isMesh){B.setFromObject(m);out.push([...B.min.toArray(),...B.max.toArray()])}});g.userData.parts=out;g.userData.partsAt=g.matrixWorld.clone()}
const fuses=m=>m.isMesh&&!(m.userData.mirror||m.userData.own||m.isInstancedMesh||m.isSkinnedMesh||Array.isArray(m.material)||m.material.transparent);
// a small part with nothing special about it joins the rest even when its material is the only one of its kind
const loose=m=>m.geometry.attributes.position.count<600&&m.receiveShadow&&Object.keys(m.userData).every(k=>k==='root');
function bake(g){noteParts(g);const inv=new THREE.Matrix4().copy(g.matrixWorld).invert(),by=new Map(),mt=new THREE.Matrix4(),pads=[];g.traverse(m=>{if(m.isMesh&&m.userData.pad)pads.push({m,at:new THREE.Matrix4().multiplyMatrices(inv,m.matrixWorld)});if(!fuses(m))return;const k=m.material.uuid+m.castShadow;(by.get(k)||by.set(k,[]).get(k)).push(m)});g.userData.pads=pads;// loose cushions: where each one is, so that they can be moved aside (27c)
 const made=[],list=[...by.values()].filter(l=>l.length>1||loose(l[0])).sort((a,b)=>b[0].castShadow-a[0].castShadow);if(!list.length){g.userData.baked=made;return}
 // everything goes into one set of numbers and each material draws its own stretch of it. What throws a shadow comes first, so that the whole piece throws it in a single draw
 let nv=0,ni=0;// a part that was joined before draws a stretch of a larger set: v is where its corners are, drawRange which triangles
 const cut=a=>{const[v0,v1]=a.userData.v||[0,a.attributes.position.count],n=a.index?a.index.count:v1-v0,i0=a.drawRange.start;return[v0,v1-v0,i0,Math.min(n-i0,a.drawRange.count)]};
 for(const l of list)for(const m of l){const[,c,,k]=cut(m.geometry);nv+=c;ni+=k}
 const P=new Float32Array(nv*3),N=new Float32Array(nv*3),U=new Float32Array(nv*2),I=nv>65535?new Uint32Array(ni):new Uint16Array(ni),nm=new THREE.Matrix3(),plain=a=>a&&!a.isInterleavedBufferAttribute&&!a.normalized?a.array:null;let o=0,q=0;
 const at={position:new THREE.BufferAttribute(P,3),normal:new THREE.BufferAttribute(N,3),uv:new THREE.BufferAttribute(U,2)},ix=new THREE.BufferAttribute(I,1),all=new THREE.Box3();let casts=0,caster=null;
 for(const l of list){const o0=o,q0=q;for(const m of l){const a=m.geometry,p=a.attributes.position,n=a.attributes.normal,u=a.attributes.uv,pa=plain(p),na=plain(n),ua=plain(u),[v0,c,i0,k]=cut(a),pad=m.userData.pad&&pads.find(q=>q.m===m);if(pad){pad.m=null;pad.v=[o,c];pad.set=at}mt.multiplyMatrices(inv,m.matrixWorld);nm.getNormalMatrix(mt);const flip=mt.determinant()<0,e=mt.elements,f=nm.elements;
   for(let i=v0,j=o*3;i<v0+c;i++,j+=3){const x=pa?pa[i*3]:p.getX(i),y=pa?pa[i*3+1]:p.getY(i),z=pa?pa[i*3+2]:p.getZ(i);P[j]=e[0]*x+e[4]*y+e[8]*z+e[12];P[j+1]=e[1]*x+e[5]*y+e[9]*z+e[13];P[j+2]=e[2]*x+e[6]*y+e[10]*z+e[14];
    const r=na?na[i*3]:n.getX(i),s=na?na[i*3+1]:n.getY(i),t=na?na[i*3+2]:n.getZ(i),X=f[0]*r+f[3]*s+f[6]*t,Y=f[1]*r+f[4]*s+f[7]*t,Z=f[2]*r+f[5]*s+f[8]*t,L=1/(Math.sqrt(X*X+Y*Y+Z*Z)||1);N[j]=X*L;N[j+1]=Y*L;N[j+2]=Z*L}
   if(u)for(let i=v0,j=o*2;i<v0+c;i++,j+=2){U[j]=ua?ua[i*2]:u.getX(i);U[j+1]=ua?ua[i*2+1]:u.getY(i)}
   const x=a.index&&a.index.array,b1=flip?2:1,b2=flip?1:2,to=o-v0;for(let i=i0;i<i0+k;i+=3){I[q++]=to+(x?x[i]:i);I[q++]=to+(x?x[i+b1]:i+b1);I[q++]=to+(x?x[i+b2]:i+b2)}o+=c}
  const ge=new THREE.BufferGeometry();for(const k in at)ge.setAttribute(k,at[k]);ge.setIndex(ix);ge.setDrawRange(q0,q-q0);ge.userData.v=[o0,o];const bx=ge.boundingBox=new THREE.Box3(),v=new THREE.Vector3();for(let i=o0*3;i<o*3;i+=3)bx.expandByPoint(v.set(P[i],P[i+1],P[i+2]));ge.boundingSphere=bx.getBoundingSphere(new THREE.Sphere());
  const m=new THREE.Mesh(ge,l[0].material);m.receiveShadow=true;m.castShadow=false;m.userData.casts=l[0].castShadow;if(l[0].castShadow){casts=q;all.union(bx);caster||=m}made.push(m);for(const x of l)x.removeFromParent()}
 if(caster){const ge=caster.geometry,own=ge.drawRange.count;caster.castShadow=true;all.getBoundingSphere(ge.boundingSphere);caster.onBeforeShadow=()=>ge.setDrawRange(0,casts);caster.onAfterShadow=()=>ge.setDrawRange(0,own)}
 g.userData.baked=made;g.add(...made)}
const unbake=g=>{for(const m of g?.userData.baked||[])m.geometry.dispose()};
// takes a piece off the scene, in one place so that nothing it held is left behind
const unbuild=id=>{const g=objById.get(id);if(g){unbake(g);furn.remove(g);objById.delete(id)}};
/* how full the home is. A phone slows down with the number of parts it draws and the triangles in them, and gives up when the pictures on them take too much memory, so the meter follows whichever is closest to its end.
   Measured at phone size: a mixed home reaches the end at about 200 pieces, ten copies of a chair cost far less than ten different sofas. The same for every device, because homes are shared */
// the first pieces a kitchen and bathrooms need (GIVEN) don't count
const GIVEN=30,FULL={n:300,parts:1000,tris:1.3e6,mb:300},countable=o=>o.t!=='lit'&&o.t!=='floor';
function homeLoad(){let parts=0,tris=0,mb=0;const seen=new Set(),half=coarse?1:4,add=(t,k)=>{if(t?.image&&!seen.has(t)){seen.add(t);mb+=t.image.width*t.image.height*4*1.33/1e6/k}};
 let given=GIVEN;for(const g of furn.children){if(!state.items.includes(g.userData.item)||FIXT.has(g.userData.item.t)&&given-->0)continue;g.traverse(m=>{if(!m.isMesh||m.material===gripM)return;parts++;tris+=Math.min(m.geometry.drawRange.count,m.geometry.index?.count||0)/3;for(const q of[m.material].flat()){add(q.map,1);add(q.normalMap,half);add(q.roughnessMap,half)}})}
 return Math.max((state.items.filter(countable).length-GIVEN+Math.max(0,given))/FULL.n,parts/FULL.parts,tris/FULL.tris,mb/FULL.mb)}
let homeFull=0;function drawMeter(){homeFull=homeLoad();const v=Math.min(1,homeFull);document.querySelectorAll('.meter').forEach(m=>{m.dataset.at=v<.7?'ok':v<1?'near':'full';m.querySelector('i').style.width=Math.max(3,v*100)+'%';m.setAttribute('aria-valuenow',Math.round(v*100));m.title='Home '+Math.round(v*100)+'% full';m.onclick=()=>toast(m.title)})}
// every way of adding a piece asks here first. What is already in a home always stays
function roomFor(t){if(CAT[t]?.pet&&!petOk(t))return false;drawMeter();if(homeFull<1)return true;toast('Your home is full. Remove a piece to add another.');return false}
function rebuildAll(){furn.children.forEach(unbake);furn.clear();objById.clear();state.items.forEach(o=>{if(!o.id)o.id=uid();buildItem(o);const g=objById.get(o.id);if(g)g.userData.off=unhung(o)});wallsSnapPending();layFloors();refreshColliders();refreshLights();if(selected&&!objById.has(selected))select(null);drawMeter()}
// one piece in, one piece out, and what every change ends with: where people can walk, the light, and saving
// of a piece from a parcel, the rarest copy that is left goes up first
function putIn(o){if(isFind(o.t)&&o.ra===undefined&&!VISIT){const n=raTop(raLeft(o.t,styleOf(o),state.items));if(n)o.ra=n}state.items.push(o);buildItem(o)}
function takeOut(o){state.items=state.items.filter(q=>q!==o);unbuild(o.id)}
function saveChange(){refreshColliders();refreshLights();persist()}
function rebuildOne(o){unbuild(o.id);buildItem(o);refreshColliders();refreshLights();if(selected===o.id)select(o.id)}
const ray=new THREE.Raycaster();
function wallsSnapPending(){scene.updateMatrixWorld(true);state.items.forEach(o=>{if(!o.snap)return;delete o.snap;const n=new THREE.Vector3(Math.sin(o.r*D2R),0,Math.cos(o.r*D2R));const org=new THREE.Vector3(o.x,o.y||1.5,o.z).addScaledVector(n,.6);ray.set(org,n.clone().negate());ray.far=2;const hit=ray.intersectObjects(wallMeshes,false)[0];if(hit){o.x=+(hit.point.x+n.x*.005).toFixed(3);o.z=+(hit.point.z+n.z*.005).toFixed(3);const g=objById.get(o.id);g&&g.position.set(o.x,o.y||1.5,o.z)}})}
// the floor a piece covers, as boxes along the room's axes; an L-shaped couch gives two so its inner corner stays open
function footBoxes(g){const f=g.userData.foot,bb=new THREE.Box3();if(!f){bb.setFromObject(g);return[[bb.min.x,bb.min.z,bb.max.x,bb.max.z]]}g.updateMatrixWorld();return f.map(([a,b,c,d])=>{bb.makeEmpty();for(const[x,z]of[[a,b],[c,b],[c,d],[a,d]])bb.expandByPoint(new THREE.Vector3(x,.1,z).applyMatrix4(g.matrixWorld));return[bb.min.x,bb.min.z,bb.max.x,bb.max.z]})}
function refreshColliders(){makeRoom();mirList=[];furn.updateMatrixWorld(true);furn.traverse(m=>{if(m.userData.mirror)mirList.push(m)});colliders=[];wallMeshes.forEach(m=>{if(m.userData.wall.a<1)colliders.push(m.userData.box)});
 const bb=new THREE.Box3();
 // the shelter door is drawn shut but lets people through
 doorLeaves.forEach(g=>{if(g.userData.pass)return;bb.setFromObject(g);colliders.push([bb.min.x,bb.min.z,bb.max.x,bb.max.z])});
 furn.children.forEach(g=>{const d=CAT[g.userData.item.t];if(d.wall||d.flat||d.soft||d.ceil||g.userData.item.y>.25)return;colliders.push(...footBoxes(g))});roomLight()}
// builds the soft light picture: walls and windows once for each set of walls, furniture whenever it moves
let roomKey='',roomWall=null,roomSky=null,roomIn=null;
function blur(a,W,D,n){const b=new Float32Array(a.length),k=2*n+1;for(let pass=0;pass<2;pass++){for(let j=0;j<D;j++){let t=0;const o=j*W;for(let i=-n;i<=n;i++)t+=a[o+Math.min(W-1,Math.max(0,i))];for(let i=0;i<W;i++){b[o+i]=t/k;t+=a[o+Math.min(W-1,i+n+1)]-a[o+Math.max(0,i-n)]}}for(let i=0;i<W;i++){let t=0;for(let j=-n;j<=n;j++)t+=b[Math.min(D-1,Math.max(0,j))*W+i];for(let j=0;j<D;j++){a[j*W+i]=t/k;t+=b[Math.min(D-1,j+n+1)*W+i]-b[Math.max(0,j-n)*W+i]}}}return a}
function roomLight(){const s=RL.s,W=Math.round(RL.w/s),D=Math.round(RL.d/s),paint=(a,x1,z1,x2,z2,v)=>{for(let j=Math.max(0,Math.round((z1-RL.z)/s));j<Math.min(D,Math.round((z2-RL.z)/s));j++)for(let i=Math.max(0,Math.round((x1-RL.x)/s));i<Math.min(W,Math.round((x2-RL.x)/s));i++)a[j*W+i]=Math.max(a[j*W+i],v)};
 const key=WALLS.map(w=>w.r.join()+w.a).join(';');if(key!==roomKey){roomKey=key;const wall=new Float32Array(W*D),solid=new Float32Array(W*D),inn=new Float32Array(W*D);
  WALLS.forEach(w=>{if(w.a>=1)return;const q=[X(w.r[0]),Z(w.r[1]),X(w.r[2]),Z(w.r[3])];paint(wall,...q,1)});solid.set(wall);WALK.forEach((q,i)=>{if(i<WALK.length-1)paint(inn,...q,1)});GLASS.forEach(g=>paint(solid,X(g.r[0]),Z(g.r[1]),X(g.r[2]),Z(g.r[3]),1));
  // daylight: straight lines from every window and from the front door, then passed on from spot to spot as it would bounce between walls
  const c=2,w2=W/c|0,d2=D/c|0,S2=s*c,blk=new Uint8Array(w2*d2),src=new Float32Array(w2*d2);for(let j=0;j<d2;j++)for(let i=0;i<w2;i++)blk[j*w2+i]=inn[j*c*W+i*c]?0:1;
  const P=[];GLASS.forEach(g=>{const[a,b,e,f]=[X(g.r[0]),Z(g.r[1]),X(g.r[2]),Z(g.r[3])],hz=e-a>f-b,L=hz?e-a:f-b,n=Math.max(1,Math.round(L/.45));for(const side of[-1,1]){const px=hz?(a+e)/2:side<0?a-.12:e+.12,pz=hz?(side<0?b-.12:f+.12):(b+f)/2,I=Math.round((px-RL.x)/s),J=Math.round((pz-RL.z)/s);if(!inn[J*W+I])continue;for(let k=0;k<n;k++){const t=(k+.5)/n;P.push([hz?a+L*t:px,hz?pz:b+L*t,hz?0:side,hz?side:0,L/n*(g.b-g.a)])}}});
  {const d=THRESH.find(t=>t.m==='main');if(d)P.push([X((d[0]+d[2])/2),Z(d[3])+.1,0,1,.9])}
  for(let j=0;j<d2;j++)for(let i=0;i<w2;i++){if(blk[j*w2+i])continue;const x=RL.x+(i+.5)*S2,z=RL.z+(j+.5)*S2;let v=0;for(const[a,b,nx,nz,A]of P){const dx=x-a,dz=z-b,out=dx*nx+dz*nz;if(out<=0)continue;const L=Math.sqrt(dx*dx+dz*dz)||.01,cs=out/L;let ok=1;const sx=dx/L,sz=dz/L;let u=(a-RL.x)/S2,w=(b-RL.z)/S2;for(let n=Math.ceil((L-S2)/S2)-1;n>0;n--){u+=sx;w+=sz;if(blk[(w|0)*w2+(u|0)]){ok=0;break}}if(ok)v+=A*(.35+.65*cs)/(L*L+.9)}src[j*w2+i]=v}
  let a=Float32Array.from(src),b=new Float32Array(a.length);const near=new Float32Array(a.length);for(let j=1;j<d2-1;j++)for(let i=1;i<w2-1;i++){const o=j*w2+i,m=4-!!blk[o-1]-!!blk[o+1]-!!blk[o-w2]-!!blk[o+w2];near[o]=blk[o]||!m?0:.985/m}
  // blocked cells hold no light, so all four neighbours can simply be added up
  for(let n=0;n<90;n++){for(let j=1;j<d2-1;j++)for(let o=j*w2+1,e=o+w2-2;o<e;o++)b[o]=blk[o]?0:src[o]*.12+(a[o-1]+a[o+1]+a[o-w2]+a[o+w2])*near[o];const t=a;a=b;b=t}
  // spread a little into the walls so that their faces read the light in front of them
  for(let n=0;n<3;n++){b.set(a);for(let j=1;j<d2-1;j++)for(let i=1;i<w2-1;i++){const o=j*w2+i;if(a[o])continue;let t=0,m=0;for(const q of[o-1,o+1,o-w2,o+w2])if(a[q]){t+=a[q];m++}if(m)b[o]=t/m}a.set(b)}
  roomSky=new Float32Array(W*D);for(let j=0;j<D;j++)for(let i=0;i<W;i++){const u=Math.max(0,Math.min(w2-1.001,(i+.5)/c-.5)),v=Math.max(0,Math.min(d2-1.001,(j+.5)/c-.5)),I=u|0,J=v|0,p=u-I,q=v-J,o=J*w2+I;roomSky[j*W+i]=1-Math.exp(-(a[o]*(1-p)*(1-q)+a[o+1]*p*(1-q)+a[o+w2]*(1-p)*q+a[o+w2+1]*p*q)*1.5)}
  roomWall=blur(wall,W,D,3);roomIn=blur(inn,W,D,2)}
 const f1=new Float32Array(W*D),f2=new Float32Array(W*D),bb=new THREE.Box3();
 for(const g of furn.children){const d=g.userData.item&&CAT[g.userData.item.t];if(d&&(d.wall||d.flat||d.ceil)||g.userData.off)continue;
  // each part near the floor casts its own shade; higher parts add only to the wide one
  if(g.userData.foot){if(!(g.userData.item?.y>.25))for(const q of footBoxes(g))paint(f1,...q,.8);continue}
  g.updateMatrixWorld();const mv=new THREE.Matrix4().copy(g.userData.partsAt||g.matrixWorld).invert().premultiply(g.matrixWorld);for(const q of g.userData.parts||[]){bb.min.fromArray(q);bb.max.fromArray(q,3);bb.applyMatrix4(mv);if(bb.min.y>1||bb.max.y<.02)continue;const k=bb.max.y-bb.min.y>.3?.9:.5;paint(f1,bb.min.x,bb.min.z,bb.max.x,bb.max.z,k*(1-Math.min(1,bb.min.y)*.7))}}
 f2.set(f1);blur(f1,W,D,2);blur(f2,W,D,8);const d=new Uint8Array(W*D*4),u=v=>Math.max(0,Math.min(255,v*255));for(let o=0;o<W*D;o++){const inside=roomIn[o]>.02||roomWall[o]>.35;d[o*4]=u(f1[o]);d[o*4+1]=inside?u(f2[o]*.8):255;d[o*4+2]=u(roomWall[o]);d[o*4+3]=u(roomSky[o])}
 lightPic(roomMap,d,W,D)}
let lampLights=[];
function refreshLights(){buildLit();shadeMs.clear();const old=lampLights;lampLights=[];
 furn.children.forEach(g=>{g.traverse(m=>{if(m.userData.shade){if(!m.userData.lamp){m.material=m.material.clone();m.userData.lamp=1}m.material.emissive=new THREE.Color('#ffcf8a');m.material.emissiveIntensity=.9*lampK;shadeMs.add(m.material)}})});
 if(!dark())return hangLamps(old);const lamps=furn.children.filter(g=>CAT[g.userData.item.t].light||g.userData.item.t==='night').slice(0,6);
 lamps.forEach(g=>{const d=CAT[g.userData.item.t];const l=new THREE.PointLight('#ffb765',(d.ceil?4:6)*lampK,5,2);l.userData.full=d.ceil?4:6;const off=d.wall?.28:0;l.position.set(g.position.x+Math.sin(g.rotation.y)*off,(d.light||.85)+(d.ceil?0:g.position.y),g.position.z+Math.cos(g.rotation.y)*off);lampLights.push(l)});
 // always six, so that one lamp more or less needs no new shaders
 while(lampLights.length%6){const l=new THREE.PointLight('#000',0,5,2);l.userData.full=0;lampLights.push(l)}hangLamps(old)}

