/* ---------- free view: a camera that floats over the estate, glides to a stop and passes over roofs, never through them ---------- */
const PATCH=4,REACH_M=360,PATCHES=REACH_M*2/PATCH;
// how high the camera has to be above each spot. Others: every building except the storeys above this home, which are only in the way while they are shown
let roofs=null,roofKey='';
function stampRoofs(grid,pts,h){let x0=1e9,x1=-1e9,z0=1e9,z1=-1e9;for(const[x,z]of pts){x0=Math.min(x0,x);x1=Math.max(x1,x);z0=Math.min(z0,z);z1=Math.max(z1,z)}const at=v=>Math.floor((v+REACH_M)/PATCH),lim=v=>Math.max(0,Math.min(PATCHES-1,v));if(x1<-REACH_M||z1<-REACH_M||x0>REACH_M||z0>REACH_M)return;
 const put=(i,j)=>{const k=j*PATCHES+i;if(h>grid[k])grid[k]=h};
 for(let j=lim(at(z0));j<=lim(at(z1));j++)for(let i=lim(at(x0));i<=lim(at(x1));i++){const x=(i+.5)*PATCH-REACH_M,z=(j+.5)*PATCH-REACH_M;let o=false;for(let a=0,b=pts.length-1;a<pts.length;b=a++)if(pts[a][1]>z!==pts[b][1]>z&&x<(pts[b][0]-pts[a][0])*(z-pts[a][1])/(pts[b][1]-pts[a][1])+pts[a][0])o=!o;if(o)put(i,j)}
 // thin parts and edges that no cell centre falls in
 pts.forEach((p,a)=>{const q=pts[(a+1)%pts.length],n=Math.ceil(Math.hypot(q[0]-p[0],q[1]-p[1])/2)||1;for(let t=0;t<n;t++){const i=at(p[0]+(q[0]-p[0])*t/n),j=at(p[1]+(q[1]-p[1])*t/n);if(i>=0&&j>=0&&i<PATCHES&&j<PATCHES)put(i,j)}})}
// each roof keeps its height for 6 m around it and then falls away steeply, so the camera starts to rise before it gets there
function slopeRoofs(grid){const out=new Float32Array(grid.length).fill(GY+5),R=6,ring=[];for(let v=-R;v<=R;v++)for(let u=-R;u<=R;u++){const d=Math.hypot(u,v)*PATCH;if(d<=R*PATCH)ring.push([u,v,Math.max(0,d-8)*4.5])}
 for(let j=0;j<PATCHES;j++)for(let i=0;i<PATCHES;i++){const h=grid[j*PATCHES+i];if(h<GY+3)continue;for(const[u,v,f]of ring){const x=i+u,z=j+v;if(x<0||z<0||x>=PATCHES||z>=PATCHES)continue;const k=z*PATCHES+x;if(h+6-f>out[k])out[k]=h+6-f}}return out}
function mapRoofs(){const key=[unit,storey,TOWN.f.length,showCtx].join();if(key===roofKey)return;roofKey=key;const near=new Float32Array(PATCHES*PATCHES).fill(GY),mine=near.slice(),v=new THREE.Vector3();
 if(showCtx){for(const[g,b]of TOWN.f)for(const a of b){const P=[];for(let i=2;i<a.length;i+=2){v.set(a[i]/10,0,-a[i+1]/10).applyMatrix4(g.matrixWorld);P.push([v.x,v.z])}stampRoofs(near,P,GY+a[1])}
  const block=(k5,base,to,hall)=>{const M=new THREE.Matrix4(),up=n=>-groundAt(n+1)+GY,put=(R,T,h)=>stampRoofs(to,R.map(([x,z])=>{v.set(x,0,z).applyMatrix4(T);return[v.x,v.z]}),h),of=T=>base?M.copy(ctx.matrixWorld).multiply(base).multiply(T):M.copy(ctx.matrixWorld).multiply(T);
   for(const u in UNITS[+k5]){const[ox,oz,t,m]=UNITS[+k5][u],T=new THREE.Matrix4().compose(new THREE.Vector3(ox,0,oz),new THREE.Quaternion().setFromEuler(new THREE.Euler(0,-t*D2R,0)),new THREE.Vector3(1/FIT,1,m/FIT)),x0=X(118),x1=X(1120),z0=Z(100),z1=Z(832);put([[x0,z0],[x1,z0],[x1,z1],[x0,z1]],of(T),up(topOf(u))+3)}
   const w=WAYS[+k5];for(const o of[...w.HALL.map(q=>rectO(...q)),...w.DIAG?[w.DIAG]:[],w.LINK,w.LOB]){const T=new THREE.Matrix4().compose(new THREE.Vector3(o.x,0,o.z),new THREE.Quaternion().setFromEuler(new THREE.Euler(0,-o.a,0)),new THREE.Vector3(1,1,1));put([[-o.hl,-o.hw],[o.hl,-o.hw],[o.hl,o.hw],[-o.hl,o.hw]],of(T),up(hall))}};
  block(B5,null,mine,B5?40:28);block(!B5,otherBase(),near,40)}
 roofs={near:slopeRoofs(near),mine:slopeRoofs(mine)}}
// read between the cells, so the height changes smoothly along the way
function roofAt(grid,x,z){const u=Math.max(0,Math.min(PATCHES-1.001,(x+REACH_M)/PATCH-.5)),v=Math.max(0,Math.min(PATCHES-1.001,(z+REACH_M)/PATCH-.5)),i=u|0,j=v|0,a=u-i,b=v-j,k=j*PATCHES+i;return(grid[k]*(1-a)+grid[k+1]*a)*(1-b)+(grid[k+PATCHES]*(1-a)+grid[k+PATCHES+1]*a)*b}
// fly: seconds left of the way out from the home. whole: the storeys above stand (1) or are folded away to look into the home (0)
const free={fly:0,lift:0,whole:0,y:0,v:[0,0,0],at:0,rolled:0,gap:0,wall:false,deep:60,open:true};
// the whole block in one look, and the home alone with its rooms open
const BLOCK_VIEW=()=>({x:CEN.x+10,y:30,z:CEN.z,pitch:.4,dist:innerWidth<innerHeight?250:185}),HOME_VIEW=()=>({x:CEN.x,y:0,z:CEN.z,pitch:.85,dist:innerWidth<innerHeight?30:20});
function backFree(){Object.assign(topCam,arm.dist<60?BLOCK_VIEW():HOME_VIEW());pivot=null}
function enterFree(){free.fly=1.6;free.lift=free.gap=free.y=free.whole=0;free.open=true;free.v=[0,0,0];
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
function freeCam(dt){mapRoofs();free.fly=Math.max(0,free.fly-dt);
 // with a tall roof ahead the camera holds back until it has climbed
 const ease=still.matches?1:1-Math.exp(-dt*(9-4.6*free.fly)/(1+free.gap/2.5)),y=topCam.yaw-arm.yaw;glide.x+=(topCam.x-glide.x)*ease;glide.z+=(topCam.z-glide.z)*ease;free.y+=(topCam.y-free.y)*ease;arm.yaw+=y*ease;arm.pitch+=(topCam.pitch-arm.pitch)*ease;arm.dist+=(topCam.dist-arm.dist)*ease;
 const c=Math.cos(arm.pitch)*arm.dist,x=glide.x+Math.sin(arm.yaw)*c,z=glide.z+Math.cos(arm.yaw)*c,y0=free.y+Math.sin(arm.pitch)*arm.dist,above=roofAt(roofs.mine,x,z);
 // close to the home the storeys above it fold down; from further off the block stands complete, once the camera is clear of it
 const close=Math.hypot(glide.x-CEN.x,glide.z-CEN.z)<16&&free.y<9&&arm.dist<(free.open?50:42);free.open=close||y0+free.lift<above&&above>GY+6&&free.whole<.5;free.whole+=((free.open?0:1)-free.whole)*(1-Math.exp(-dt*5));if(Math.abs(free.whole-(free.open?0:1))<.004)free.whole=free.open?0:1;
 const need=Math.max(roofAt(roofs.near,x,z),free.whole>.02?Math.min(above,above*free.whole+4):above>4?4:above)-y0,to=Math.max(0,need);free.lift+=(to-free.lift)*(1-Math.exp(-dt*(to>free.lift?7:2.2)));
 free.gap=Math.max(0,to-free.lift);
 camera.position.set(x,y0+free.lift,z);camera.lookAt(glide.x,free.y,glide.z);camera.fov=50;
 sky.position.copy(camera.position);const k=free.whole;over.scale.y=Math.max(.001,k)}
