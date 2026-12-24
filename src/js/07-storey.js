/* ---------- the storey around the unit and the estate around the block (built after the flat is showing) ---------- */
const ctx=new THREE.Group(),site=new THREE.Group(),town=new THREE.Group();scene.add(ctx,site,town);
let ctxBuilt=false,siteBuilt=false,showCtx=true;
// storeys are 2.8 m each above an open void deck; the 2nd storey is the first with homes
const VD=3.4,groundAt=n=>-(VD+.3)-(n-2)*2.8;let storey=7,GY=groundAt(storey);
// out on another storey by lift: the storey of your own home, else 0. Meanwhile the home on that storey is somebody else's, so it is closed like the others
let liftHome=0;
function setStorey(n){n=Math.min(topOf(unit),Math.max(2,Math.round(n)||7));if(n===storey)return;const y=groundAt(n)-GY;storey=n;GY+=y;setWalk();CTX_LABELS.forEach(l=>{if(l.site)l.y+=y});rebuildOutside()}
// leaving: the page is reloading into another home, so nothing may save the old one over it
let leaving=false;
function setUnit(n,at){if(n===unit||!(in125(n)&&n%2===0||[144,146,148,150,152,154,156].includes(n)))return;if(!READY.includes(n)||three(n)!==R3){const u=unit,f=storey;unit=n;storey=Math.min(at||f,topOf(n));persistUI();unit=u;storey=f;leaving=true;location.reload();return}unit=n;mir=UNIT[n][3];document.body.classList.toggle('mir',mir<0);if(storey>topOf(n))setStorey(topOf(n));setWalk();player.target=null;if(!WALK.some(q=>inBox(player.x,player.z,q))){player.x=X(START[0]);player.z=Z(START[1])}standClear();rebuildOutside()}
function placeOutside(){const[x,z]=toHome(0,0);for(const g of[ctx,site,town]){g.position.set(x,g===town?GY:0,z);g.rotation.y=UNIT[unit][2]*D2R*mir;g.scale.set(g===ctx?FIT:1,1,(g===ctx?FIT:1)*mir);g.updateMatrixWorld()}hallInv.value.copy(ctx.matrixWorld).invert()}
placeOutside();
function rebuildOutside(){placeOutside();paintClads();placeLabels();sunBlocks();if(!ctxBuilt&&!siteBuilt){applyLighting();return}for(const g of[ctx,site]){g.traverse(m=>{if(m.isInstancedMesh)m.dispose();if(m.geometry&&m.geometry!==BOX)m.geometry.dispose()});g.clear()}over.clear();signs.forEach(m=>m.map.dispose());signs.clear();
 ctxCut.length=VCOL.length=0;ctxBuilt=siteBuilt=false;if(showCtx){buildStorey();buildSite()}applyLighting()}
const VCOL=[];
// pillars under one home: spread around its outline, each pulled in until it stands wholly under the building. None close to a ground wall or another pillar, where only a slit would be left
function voidCols(u){const t3=three(u),F=FACE[+t3],w=t3?9.86:12.48,d=t3?8.8:9.36,r=.36,g=.85,m=([a,b,c,e])=>[X(a)/FIT,Z(b)/FIT,X(c)/FIT,Z(e)/FIT],body=F.body.map(m),solid=[...F.foot,...F.pier].map(m),nu=Math.round(w/6),nv=Math.round(d/6),clamp=(v,a,b)=>Math.min(b-r,Math.max(a+r,v));
 for(let i=0;i<=nu;i++)for(let j=0;j<=nv;j++){if(i>0&&i<nu&&j>0&&j<nv)continue;const u0=.4+(w-.8)*i/nu,v0=.4+(d-.8)*j/nv,[x,z]=body.map(([a,b,c,e])=>[clamp(u0,a,c),clamp(v0,b,e)]).sort((p,q)=>Math.hypot(p[0]-u0,p[1]-v0)-Math.hypot(q[0]-u0,q[1]-v0))[0];
  if(solid.some(([a,b,c,e])=>x>a-g&&x<c+g&&z>b-g&&z<e+g))continue;const p=onStorey(u,x,z);if(!VCOL.some(q=>Math.hypot(q[0]-p[0],q[1]-p[1])<1.6))VCOL.push([...p,UNIT[u][2]*D2R])}}
const rectO=(x1,z1,x2,z2)=>({x:(x1+x2)/2,z:(z1+z2)/2,a:0,hl:(x2-x1)/2,hw:(z2-z1)/2});
const segWall=(g,x1,z1,x2,z2,h,t,m,y0=0)=>{const L=Math.hypot(x2-x1,z2-z1);const b=box(g,L,h,t,m,(x1+x2)/2,y0+h/2,(z1+z2)/2,false);b.rotation.y=-Math.atan2(z2-z1,x2-x1);return b};
// small repeated parts of the storey are collected here and drawn as one instanced mesh for each material
let parts=null;const pe=new THREE.Euler();
// a mirrored home would turn a box inside out, so its box is flipped back
const pe3=new THREE.Vector3(-1,1,1);function part(m,w,h,d,x,y,z,ry=0,base,geo=BOX){const k=m.uuid+geo.type,a=new THREE.Matrix4().compose(new THREE.Vector3(x,y,z),new THREE.Quaternion().setFromEuler(pe.set(0,ry,0)),new THREE.Vector3(w,h,d));if(base){a.premultiply(base);if(a.determinant()<0)a.scale(pe3)}(parts[k]||(parts[k]={m,geo,l:[]})).l.push(a)}
function flushParts(to){for(const k in parts){const{m,l,geo}=parts[k],im=new THREE.InstancedMesh(geo,m,l.length);l.forEach((a,i)=>im.setMatrixAt(i,a));im.receiveShadow=true;im.computeBoundingSphere();to.add(im)}parts=null}
// where two parapets meet at an angle both stop on the corner itself, and a round post of the same section closes the outside of the bend
const ROUND=new THREE.CylinderGeometry(.5,.5,1,20),roundEnds=new WeakMap();
function joinUp(D){for(const s of D)roundEnds.set(s,[0,0]);const line=s=>{const l=Math.hypot(s[2]-s[0],s[3]-s[1]);return[(s[2]-s[0])/l,(s[3]-s[1])/l]},J=[];
 // how far an end has to move to reach the corner: past its end a little is fine, cutting back what sticks out may be more
 const move=(s,e,[dx,dz],x,z)=>{const t=((x-s[e])*dx+(z-s[e+1])*dz)*(e?1:-1);return t>.55||t<-1.3?null:t>0?t*1.5:-t};
 for(let i=0;i<D.length;i++)for(let j=i+1;j<D.length;j++){const a=D[i],b=D[j],A=line(a),B=line(b),k=A[0]*B[1]-A[1]*B[0];for(const e of[0,2])for(const f of[0,2]){const gap=Math.hypot(a[e]-b[f],a[e+1]-b[f+1]);let x=(a[e]+b[f])/2,z=(a[e+1]+b[f+1])/2;if(gap>1.4)continue;
   if(Math.abs(k)>.08){const t=((b[0]-a[0])*B[1]-(b[1]-a[1])*B[0])/k;x=a[0]+A[0]*t;z=a[1]+A[1]*t}else if(gap>.3)continue;const p=move(a,e,A,x,z),q=move(b,f,B,x,z);if(p!==null&&q!==null)J.push([p+q,a,e,b,f,x,z])}}
 for(const[,a,e,b,f,x,z]of J.sort((p,q)=>p[0]-q[0])){const p=roundEnds.get(a),q=roundEnds.get(b);if(p[e/2]||q[f/2])continue;a[e]=b[f]=x;a[e+1]=b[f+1]=z;p[e/2]=1;q[f/2]=2}return D}
// an open side of the corridor: a low white wall with a steel handrail
function parapet(g,x1,z1,x2,z2,[r1,r2]=[0,0]){const L=Math.hypot(x2-x1,z2-z1),ry=-Math.atan2(z2-z1,x2-x1),cx=(x1+x2)/2,cz=(z1+z2)/2,ux=(x2-x1)/L,uz=(z2-z1)/L;let base=null;if(g!==ctx){g.updateMatrixWorld();base=ctx.matrixWorld.clone().invert().multiply(g.matrixWorld)}
 const P=(m,w,h,d,x,y,z)=>part(m,w,h,d,x,y,z,ry,base);const steel=M('#a9b0b5',{metalness:.35,roughness:.35,envMapIntensity:.9});
 const o=((r1?0:.08)+(r2?0:.08)),q=((r2?0:.04)-(r1?0:.04)),B=(m,w,h,y,x=o)=>{P(m,L+x,h,w,cx+ux*q*(x?1:0),y,cz+uz*q*(x?1:0));for(const[r,a,b]of[[r1,x1,z1],[r2,x2,z2]])if(r===1)part(m,w,h,w,a,y,b,0,base,ROUND)};B(M('#f4f5f5',{roughness:.9}),.15,1.22,.31);B(M('#5b6066',{roughness:.6}),.19,.05,.94);B(M('#5b6066',{roughness:.6}),.17,.1,.05);B(steel,.045,.045,1.1,0);
 const n=Math.max(1,Math.round(L/1.3));for(let i=0;i<=n;i++){const t=-L/2+.05+(L-.1)*i/n;P(steel,.03,.14,.03,cx+ux*t,1.03,cz+uz*t)}}
const hallTile=()=>cg('hallTile',()=>{const r=rng(21),t=texCanvas(512,512,(x,w)=>{for(let i=0;i<4;i++)for(let j=0;j<4;j++){x.fillStyle=shade('#d3cfc7',.97+r()*.05);x.fillRect(i*128,j*128,128,128)}for(let i=0;i<9000;i++){x.fillStyle=r()>.5?'rgba(90,84,76,.16)':'rgba(255,255,255,.3)';x.fillRect(r()*w,r()*w,1.6,1.6)}x.fillStyle='#a8a39a';for(let i=0;i<4;i++){x.fillRect(i*128-1.5,0,3,w);x.fillRect(0,i*128-1.5,w,3)}x.fillRect(w-1.5,0,2,w);x.fillRect(0,w-1.5,w,2)});return new THREE.MeshStandardMaterial({map:t,roughness:.42,envMapIntensity:.45})});
// tiles are 60 cm whatever the size or turn of the floor; the slab under it closes the gaps along the edges
function obbFloor(g,o,m,y=-.02){const w=o.hl*2,d=o.hw*2,ge=new THREE.PlaneGeometry(w,d),uv=ge.attributes.uv;for(let i=0;i<4;i++)uv.setXY(i,(uv.getX(i)-.5)*w*FIT/2.4,(uv.getY(i)-.5)*d*FIT/2.4);const pl=new THREE.Mesh(ge,m);pl.rotation.set(-Math.PI/2,0,-o.a);pl.position.set(o.x,y,o.z);pl.receiveShadow=true;g.add(pl);part(M('#cfcac1',{roughness:.6}),w+.16,.22,d+.16,o.x,-.19,o.z,-o.a);return pl}
// lettering on a sign, drawn once for each text
const signs=new Map();function sign(txt,w,h,{bg='#fff',fg='#222',size=.62,glow=0}={}){const k=[txt,w,h,bg,fg].join('|');if(!signs.has(k)){const H0=128,W0=Math.max(32,Math.round(H0*w/h)),t=texCanvas(W0,H0,(x,a,b)=>{x.fillStyle=bg;x.fillRect(0,0,a,b);x.fillStyle=fg;const L=txt.split('\n');let f=b*size/L.length;x.font=`800 ${f}px Manrope,Arial,sans-serif`;const wide=Math.max(...L.map(q=>x.measureText(q).width));if(wide>a*.9){f*=a*.9/wide;x.font=`800 ${f}px Manrope,Arial,sans-serif`}x.textAlign='center';x.textBaseline='middle';L.forEach((q,i)=>x.fillText(q,a/2,b*(i+.54)/L.length))});signs.set(k,new THREE.MeshStandardMaterial({map:t,roughness:.6,envMapIntensity:.3,...(glow?{emissive:'#fff',emissiveMap:t,emissiveIntensity:glow}:{})}))}
 const m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),signs.get(k));return m}
const putSign=(g,m,x,y,z,ry=0)=>{m.position.set(x,y,z);m.rotation.y=ry;g.add(m);return m};
// every floor people can walk on outside the homes, as turned boxes: corridors, lobby and the space before each front door
function areas(){const o=HALL.filter((q,i)=>B5||(storey<29||i===2)).map(q=>rectO(...q));if(DIAG)o.push(DIAG);o.push({...LOB,hl:LOB.hl+.3,hw:LOB.hw+.05},LINK);for(const u of READY){if(storey>topOf(u))continue;const t=UNIT[u][2]*D2R,N=three(u)?[[6.57,.04,8.1,2.05],[8.1,.04,10,1.1]]:[[8.98,-.75,10.7,1.99],[10.7,-.75,12.7,1.15]];for(const[a,b,c,d]of N){const[x,z]=onStorey(u,(a+c)/2,(b+d)/2);o.push({x,z,a:t,hl:(c-a)/2,hw:(d-b)/2,home:u})}}return o}
// everything standing on this storey that closes a side of the corridor: homes, stairs, refuse rooms and lifts
const STAIRS=[[[20.8,-10.4,23.1,-4.2]],[[.9,-2.5,6.4,-.05],[40.95,-.45,43.35,5.8]]];
const CORES=STAIRS[+B5];
function solids(){const o=CORES.map(q=>rectO(...q));for(const u of READY){if(storey>topOf(u))continue;for(const[a,b,c,d]of[...footprint(three(u)),...three(u)?[]:[[815,262,860,300]]]){const hl=(c-a)*S/FIT/2,hw=(d-b)*S/FIT/2,[x,z]=onStorey(u,(X(a)+X(c))/2/FIT,(Z(b)+Z(d))/2/FIT);o.push({x,z,a:UNIT[u][2]*D2R,hl,hw,of:u})}}
 const c=Math.cos(LOB.a),n=Math.sin(LOB.a);for(const[t,v,w]of[[2.75,-2.9,2.76],[0,-2.9,2.76],[-2.75,-2.9,2.76],[-.4,2.9,2.52],[-2.9,2.9,2.52],[2.48,2.9,3.26]])o.push({x:LOB.x+c*t-n*v,z:LOB.z+n*t+c*v,a:LOB.a,hl:w/2,hw:1.15});
 for(const[a,b,x,z]of REFUSE)o.push(obb(a,b,x,z,.2));return o}
const inObb=(o,x,z,g=0)=>{const c=o.co??=Math.cos(o.a),n=o.si??=Math.sin(o.a),dx=x-o.x,dz=z-o.z;return Math.abs(dx*c+dz*n)<=o.hl+g&&Math.abs(dz*c-dx*n)<=o.hw+g};
// every side of the floor with no more floor and no wall beyond it is an open drop: these get a parapet, whatever the home and storey
function drops(){const A=areas(),W=solids(),out=[],st=.05;for(const o of A){const c=Math.cos(o.a),n=Math.sin(o.a),at=(u,v)=>[o.x+c*u-n*v,o.z+n*u+c*v];
 for(const[l,h,side,cross]of[[o.hl,o.hw,1,0],[o.hl,o.hw,-1,0],[o.hw,o.hl,1,1],[o.hw,o.hl,-1,1]]){const P=(t,e)=>cross?at(side*(h+e),t):at(t,side*(h+e)),N=Math.round(l*2/st);let run=null;const end=()=>{if(run!==null&&last-run>.12){const a=P(Math.max(-l,run)-.06,.07),b=P(Math.min(l,last)+.06,.07);out.push([...a,...b])}run=null};let last=0;
  for(let i=0;i<=N;i++){const t=-l+i*l*2/N,open=![.04,.14,.24,.34].some(e=>{const[x,z]=P(t,e);return A.some(q=>q!==o&&inObb(q,x,z))||W.some(q=>inObb(q,x,z))});if(open){if(run===null)run=t;last=t}else end()}end()}}return joinUp(out)}
const hallCeil=()=>M('#f4f3ef',{roughness:1,emissive:'#eef0f2'});
// ceiling, lamps and the storeys above: seen only from eye level
const over=new THREE.Group();
function lightHall(){const A=areas(),L=[];for(const o of A){const lng=o.hl>=o.hw,l=lng?o.hl:o.hw,n=Math.max(1,Math.round(l*2/6.2));if(o.home&&L.some(q=>Math.hypot(q[0]-o.x,q[1]-o.z)<4))continue;for(let i=0;i<n;i++){const t=-l+l*2*(i+.5)/n,c=Math.cos(o.a),s=Math.sin(o.a),x=o.x+(lng?c:-s)*t,z=o.z+(lng?s:c)*t;if(!L.some(q=>Math.hypot(q[0]-x,q[1]-z)<4))L.push([x,z,o.a+(lng?0:Math.PI/2)])}}
 const st=.2,nx=Math.round(HB[2]/st),nz=Math.round(HB[3]/st),d=new Uint8Array(nx*nz*4),homes=READY.filter(u=>storey<=topOf(u)).map(u=>{const[ox,oz,t,m]=UNIT[u];return{ox,oz,m,mine:u===unit,c:Math.cos(t*D2R),s:Math.sin(t*D2R),b:footprint(three(u)).map(([a,b,c,d])=>[X(a)/FIT+.1,Z(b)/FIT+.1,X(c)/FIT-.1,Z(d)/FIT-.1])}}),inOne=(h,x,z)=>{const dx=x-h.ox,dz=z-h.oz,u=dx*h.c+dz*h.s,v=(dz*h.c-dx*h.s)*h.m;return h.b.some(q=>u>q[0]&&u<q[2]&&v>q[1]&&v<q[3])},inHome=(x,z)=>homes.some(h=>inOne(h,x,z));
 for(let j=0;j<nz;j++)for(let i=0;i<nx;i++){const x=HB[0]+(i+.5)*st,z=HB[1]+(j+.5)*st;const at=(j*nx+i)*4;if(inHome(x,z)){if(homes.some(h=>h.mine&&inOne(h,x,z)))d[at+3]=255;continue}let v=0;for(const q of L){const e=(q[0]-x)**2+(q[1]-z)**2;if(e<100)v+=(4.6/(e+6.5))*(1-e/100)}d.fill(Math.min(255,v*150),at,at+3)}
 lightPic(hallMap,d,nx,nz);
 const cm=hallCeil(),lm=M('#fdfcf8',LAMP);
 parts={};A.forEach((o,i)=>part(cm,o.hl*2+.3,.2,o.hw*2+.3,o.x,H+.14,o.z,-o.a));L.forEach(([x,z,a])=>{part(M('#8d9398',{roughness:.5}),1.22,.035,.17,x,H+.022,z,-a);part(lm,1.16,.05,.12,x,H-.01,z,-a)});
 {const o=newStack(),b=new THREE.Matrix4().makeTranslation(0,.14,0);for(const u of READY)stack(o,B5,u,storey+1,40,b,false);putStack(o,over);hallStack(B5,storey+1,B5?40:28,over,null,.42)}
 for(const u of READY)if(storey<=topOf(u))for(const[a,b,c,d]of footprint(three(u))){const[x,z]=onStorey(u,(X(a)+X(c))/2/FIT,(Z(b)+Z(d))/2/FIT);part(cm,(c-a)*S/FIT-.06,.2,(d-b)*S/FIT-.06,x,H+.26,z,-UNIT[u][2]*D2R)}
 flushParts(over);ctx.add(over);over.visible=view==='first'}
// a neighbouring flat at this storey: a closed white box with its front door, plus the floors below it
const ctxCut=[];const cutable=(m,cap)=>{m.updateMatrixWorld();const b=new THREE.Box3().setFromObject(m);m.userData.cut={box:[b.min.x,b.min.z,b.max.x,b.max.z],h:m.scale.y,y0:m.position.y-m.scale.y/2,cur:m.scale.y,cap};ctxCut.push(m);return m};
// what each home covers on the plan
const footprint=t3=>t3?shift([[0,214,525,690],[275,0,525,214],[645,80,783,273],[525,233,788,587],[525,155,645,233]]):[[120,300,860,830],[450,103,838,300],[975,195,1115,420],[860,275,975,700],[975,420,1118,700]];
setWalk();
