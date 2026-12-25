/* ---------- free view: a camera that floats over the estate and glides to a stop. It passes straight through buildings and trees: whatever it is inside of is taken away until it is out again. Only the ground stops it ---------- */
// one entry for each thing the camera can enter: P its outlines as flat lists [x, z, x, z …], top and low its heights, off whether it is away now, and hide(bool)
let solidsF=[],mineF=[],solidKey='',crowns=[];const ZERO=new THREE.Matrix4().makeScale(0,0,0);
// how far a spot is outside an outline, 0 inside
function outsideBy(p,x,z){let o=false,m=1e9;for(let a=0,b=p.length-2;a<p.length;b=a,a+=2){const x1=p[a],z1=p[a+1],x2=p[b],z2=p[b+1];if(z1>z!==z2>z&&x<(x2-x1)*(z-z1)/(z2-z1)+x1)o=!o;const dx=x2-x1,dz=z2-z1,t=Math.max(0,Math.min(1,((x-x1)*dx+(z-z1)*dz)/(dx*dx+dz*dz||1))),u=x-x1-dx*t,v=z-z1-dz*t;m=Math.min(m,u*u+v*v)}return o?0:Math.sqrt(m)}
const boxed=P=>P.map(p=>{let b=[1e9,1e9,-1e9,-1e9];for(let i=0;i<p.length;i+=2)b=[Math.min(b[0],p[i]),Math.min(b[1],p[i+1]),Math.max(b[2],p[i]),Math.max(b[3],p[i+1])];return{p,b}}),nearTo=(P,x,z,g)=>P.some(({p,b})=>x>b[0]-g&&x<b[2]+g&&z>b[1]-g&&z<b[3]+g&&outsideBy(p,x,z)<=g);
// what stands inside the outlines: single copies out of instanced meshes, and whole meshes. Looked up the first time the camera comes in
function within3(root,P,skip,top){const one=[],all=[],m=new THREE.Matrix4(),v=new THREE.Vector3();root.updateMatrixWorld();root.traverse(q=>{if(!q.isMesh||skip?.(q))return;const g=q.geometry;if(!g.boundingBox)g.computeBoundingBox();const c=g.boundingBox.getCenter(new THREE.Vector3());
  if(q.isInstancedMesh)for(let i=0;i<q.count;i++){q.getMatrixAt(i,m);v.copy(c).applyMatrix4(m).applyMatrix4(q.matrixWorld);if(v.y<top&&nearTo(P,v.x,v.z,.9))one.push([q,i,m.clone()])}else{v.copy(c).applyMatrix4(q.matrixWorld);if(v.y<top&&nearTo(P,v.x,v.z,.3))all.push(q)}});
 return away=>{const used=new Set();for(const[q,i,m]of one){q.setMatrixAt(i,away?ZERO:m);used.add(q)}for(const q of used)q.instanceMatrix.needsUpdate=true;for(const q of all)q.layers.set(away?31:0)}}
function bringBack(){for(const o of[...solidsF,...crowns])if(o.off){o.off=false;o.hide(false)}}
function mapSolids(){const key=[unit,storey,TOWN.f.length,ctxBuilt,showCtx].join();if(key===solidKey)return;bringBack();solidKey=key;solidsF=[];mineF=[];crowns=[];const v=new THREE.Vector3();if(!showCtx||!ctxBuilt)return;
 const add=(P,low,top,make)=>{const o={P:boxed(P),low,top,off:false,hide:a=>{(o.do??=make(o.P))(a)}};solidsF.push(o);return o};
 for(const[g,L,cr]of TOWN.f){for(const q of L){const P=q.p.map(a=>{const o=[];for(let i=0;i+1<a.length;i+=2){v.set(a[i]/10,0,-a[i+1]/10).applyMatrix4(g.matrixWorld);o.push(v.x,v.z)}return o});
   add(P,GY+(q.low||-9),GY+q.h,B=>{const things=within3(g,B,m=>!m.isInstancedMesh||m.userData.tree,GY+q.h+12);return a=>{things(a);q.cut?.(a)}})}
  for(const[tr,cm,i,x,y,z,r]of cr){v.set(x,y,z).applyMatrix4(g.matrixWorld);const m=[new THREE.Matrix4(),new THREE.Matrix4()];tr.getMatrixAt(i,m[0]);cm.getMatrixAt(i,m[1]);crowns.push({x:v.x,y:v.y,z:v.z,r,off:false,hide(a){[tr,cm].forEach((q,k)=>{q.setMatrixAt(i,a?ZERO:m[k]);q.instanceMatrix.needsUpdate=true})}})}}
 const M=new THREE.Matrix4(),up=n=>-groundAt(n+1)+GY,skip=q=>{for(let e=q;e;e=e.parent)if(e===over)return true;return false},of=(R,T,base)=>{M.copy(ctx.matrixWorld);if(base)M.multiply(base);M.multiply(T);return R.flatMap(([x,z])=>{v.set(x,0,z).applyMatrix4(M);return[v.x,v.z]})};
 // the other block goes as a whole. In this home's own block only the home or corridor that the camera is in goes, up to this storey: the storeys above fold away by themselves
 for(const k5 of[B5,!B5]){const own=k5===B5,base=own?null:otherBase(),P=[],T=new THREE.Matrix4(),S1=new THREE.Vector3(1,1,1),turn=a=>new THREE.Quaternion().setFromEuler(new THREE.Euler(0,-a,0));
  for(const u in UNITS[+k5]){const[ox,oz,t,m]=UNITS[+k5][u];T.compose(new THREE.Vector3(ox,0,oz),turn(t*D2R),new THREE.Vector3(1/FIT,1,m/FIT));const x0=X(118),x1=X(1120),z0=Z(100),z1=Z(832);P.push([of([[x0,z0],[x1,z0],[x1,z1],[x0,z1]],T,base),up(topOf(u))+3,+u===unit])}
  const w=WAYS[+k5];for(const o of[...w.HALL.map(q=>({...rectO(...q),end:!k5&&!HIGH.includes(q)})),...k5?[]:[rectO(...HIGH[0])],...w.DIAG?[w.DIAG]:[],w.LINK,{...w.LOB,hw:w.LOB.hw+2.3}]){T.compose(new THREE.Vector3(o.x,0,o.z),turn(o.a),S1);P.push([of([[-o.hl,-o.hw],[o.hl,-o.hw],[o.hl,o.hw],[-o.hl,o.hw]],T,base),up(o.end?28:40)])}
  if(!own)add(P.map(q=>q[0]),GY-9,Math.max(...P.map(q=>q[1])),B=>within3(ctx,B,skip,1e4));
  else for(const[p,h,mine]of P){mineF.push({P:boxed([p]),top:h});add([p],GY-9,mine?-.6:2.4,B=>within3(ctx,B,skip,mine?-.4:3.4))}}}
// takes away what the camera is in, a little before it gets there so that nothing is ever seen from inside, and puts it back once it is well clear
function clearWay(x,y,z){for(const o of solidsF){const g=o.off?4:2.4,on=y<o.top+g&&y>o.low-g&&nearTo(o.P,x,z,g);if(on!==o.off){o.off=on;o.hide(on)}}
 for(const o of crowns){const r=o.r+(o.off?2.5:1.2),a=x-o.x,b=y-o.y,c=z-o.z,on=a*a+b*b+c*c<r*r;if(on!==o.off){o.off=on;o.hide(on)}}}
// fly: seconds left of the way out from the home. whole: the storeys above stand (1) or are folded away to look into the home (0)
const free={fly:0,whole:0,y:0,v:[0,0,0],at:0,rolled:0,wall:false,deep:60,open:true};
// the whole block in one look, and the home alone with its rooms open
const BLOCK_VIEW=()=>({x:CEN.x+10,y:30,z:CEN.z,pitch:.4,dist:innerWidth<innerHeight?250:185}),HOME_VIEW=()=>({x:CEN.x,y:0,z:CEN.z,pitch:.85,dist:innerWidth<innerHeight?30:20});
function backFree(){Object.assign(topCam,arm.dist<60?BLOCK_VIEW():HOME_VIEW());pivot=null}
function enterFree(){free.fly=1.6;free.y=free.whole=0;free.open=true;free.v=[0,0,0];
 arm.yaw=view==='first'?player.face:view==='top'?topCam.yaw:arm.yaw;Object.assign(arm,{pitch:Math.max(.35,view==='top'?topCam.pitch:arm.pitch),dist:view==='first'?4:view==='top'?topCam.dist:arm.dist});if(view==='top'){glide.x=topCam.x;glide.z=topCam.z}else{glide.x=player.x;glide.z=player.z}
 const y=arm.yaw+Math.atan2(Math.sin(.6-arm.yaw),Math.cos(.6-arm.yaw));return{...BLOCK_VIEW(),yaw:y}}
// what the pointer took hold of: the walls, roofs or ground under it. Turning and zooming then happen around that spot
function grabFree(e){setRay(e);const M=[];town.traverseVisible(m=>{if(m.isMesh&&!m.isInstancedMesh)M.push(m)});for(const m of ctx.children)if(m.isInstancedMesh)M.push(m);if(over.visible)over.traverse(m=>{if(m.isInstancedMesh)M.push(m)});const h=ray.intersectObjects(M,false)[0],g=h&&h.distance<900?h.point:ray.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0,1,0),-GY),new THREE.Vector3());
 pivot=g&&g.distanceTo(camera.position)<900?g.clone():null;free.wall=false;if(h?.face&&pivot){const n=h.face.normal.clone(),m=new THREE.Matrix4().copy(h.object.matrixWorld);if(h.instanceId!==undefined){const k=new THREE.Matrix4();h.object.getMatrixAt(h.instanceId,k);m.multiply(k)}n.transformDirection(m);free.wall=Math.abs(n.y)<.6}
 // the depth of that spot straight ahead: how far a pixel is there
 free.deep=pivot?Math.max(6,pivot.clone().sub(camera.position).dot(camera.getWorldDirection(new THREE.Vector3()))):topCam.dist}
// a drag carries that spot along: a wall slides up and down as well, up to the roofs, and the ground slides away or closer. Letting go lets it run on a little
function panFree(dx,dy){const k=2*Math.tan(25*D2R)*free.deep/innerHeight,f=free.wall?0:k/Math.max(.45,Math.sin(topCam.pitch)),c=Math.cos(topCam.yaw),n=Math.sin(topCam.yaw),x=-(c*dx*k+n*dy*f),z=n*dx*k-c*dy*f,y=free.wall?dy*k/Math.max(.5,Math.cos(topCam.pitch)):0,t=performance.now(),dt=Math.max(8,t-free.at)/1000,v=free.v;
 topCam.x+=x;topCam.z+=z;topCam.y+=y;[x,y,z].forEach((q,i)=>v[i]=v[i]*.6+q/dt*.4);free.at=t}
function turnFree(dy,dp){const P=pivotNow(),c=Math.cos(dy),n=Math.sin(dy),x=topCam.x-P.x,z=topCam.z-P.z;topCam.x=P.x+x*c+z*n;topCam.z=P.z+z*c-x*n;topCam.yaw+=dy;topCam.pitch=Math.max(-.55,Math.min(1.5,topCam.pitch+dp))}
function zoomFree(k){const P=pivotNow(),d=Math.max(6,Math.min(maxDist(),topCam.dist*k));k=d/topCam.dist;topCam.dist=d;topCam.x=P.x+(topCam.x-P.x)*k;topCam.y=P.y+(topCam.y-P.y)*k;topCam.z=P.z+(topCam.z-P.z)*k}
function throwFree(){const v=free.v;if(!still.matches&&performance.now()-free.at<60){const l=.22*Math.min(1,topCam.dist*.35/(Math.hypot(...v)*.22||1));topCam.x+=v[0]*l;topCam.y+=v[1]*l;topCam.z+=v[2]*l}free.v=[0,0,0]}
function freeCam(dt){mapSolids();free.fly=Math.max(0,free.fly-dt);
 const ease=still.matches?1:1-Math.exp(-dt*(9-4.6*free.fly)),y=topCam.yaw-arm.yaw;glide.x+=(topCam.x-glide.x)*ease;glide.z+=(topCam.z-glide.z)*ease;free.y+=(topCam.y-free.y)*ease;arm.yaw+=y*ease;arm.pitch+=(topCam.pitch-arm.pitch)*ease;arm.dist+=(topCam.dist-arm.dist)*ease;
 const c=Math.cos(arm.pitch)*arm.dist,x=glide.x+Math.sin(arm.yaw)*c,z=glide.z+Math.cos(arm.yaw)*c,y0=free.y+Math.sin(arm.pitch)*arm.dist,low=GY+3.5,cy=y0<low?GY+1.7+1.8*Math.exp((y0-low)/1.8):y0;
 // close to the home, or inside its block, the storeys above fold down; from further off the block stands complete
 const g=free.open?10:6;free.open=!eventOn?.deck&&(Math.hypot(glide.x-CEN.x,glide.z-CEN.z)<16&&free.y<9&&arm.dist<(free.open?50:42)||mineF.some(o=>cy<o.top+g&&nearTo(o.P,x,z,g)));free.whole+=((free.open?0:1)-free.whole)*(1-Math.exp(-dt*(free.open?9:5)));if(Math.abs(free.whole-(free.open?0:1))<.004)free.whole=free.open?0:1;
 clearWay(x,cy,z);camera.position.set(x,cy,z);camera.lookAt(glide.x,free.y,glide.z);camera.fov=50;
 sky.position.copy(camera.position);over.scale.y=Math.max(.001,free.whole)}
