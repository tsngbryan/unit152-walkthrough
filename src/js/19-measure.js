/* ---------- measuring: one thing at a time, sizes drawn along its edges. Traced parts of the flat are marked as about ---------- */
let measuring=false,held=null,looked=0;
const mMat=new THREE.MeshBasicMaterial({color:'#c0532b',depthTest:false,transparent:true}),mBars=[0,1,2,3].map(()=>{const m=new THREE.Mesh(BOX,mMat);m.renderOrder=9;m.visible=false;scene.add(m);return m}),mDir=new THREE.Vector3();
const mEls=[0,1,2,3].map(()=>{const d=document.createElement('div');d.className='cm';d.style.display='none';$('labels').append(d);return d});
// the thing's own box: where it stands, how it is turned, and its size in that turn
function boxOf(g,o,only){const q=g.rotation.y,b=new THREE.Box3();g.rotation.y=0;g.updateMatrixWorld(true);const all=[];g.traverse(m=>{if(m.isMesh)all.push(new THREE.Box3().setFromObject(m))});all.forEach(k=>b.union(k));
 // a vase on a table does not make the table taller
 if(!only){const area=k=>(k.max.x-k.min.x)*(k.max.z-k.min.z),big=all.filter(k=>area(k)>area(b)*.09);if(big.length){const low=b.min.y;b.makeEmpty();big.forEach(k=>b.union(k));b.min.y=low}}
 else{const w=new THREE.Box3().setFromObject(only),near=k=>['x','z'].every(v=>Math.abs(k.max[v]-w.max[v])<.1&&Math.abs(k.min[v]-w.min[v])<.1)&&k.min.y<w.max.y+.03&&k.max.y>w.min.y-.03;b.makeEmpty();all.filter(near).forEach(k=>b.union(k))}
g.rotation.y=q;g.updateMatrixWorld(true);if(b.isEmpty())return null;
 const c=g.position,t={x:c.x,z:c.z,q,a:[b.min.x-c.x,b.min.y,b.min.z-c.z],b:[b.max.x-c.x,b.max.y,b.max.z-c.z]};if(o&&CAT[o.t].bi){const z=size(o);t.real=[z.w,z.h,z.d]}return t}
const flatBox=([x1,z1,x2,z2],y1,y2,skip)=>({x:0,z:0,q:0,a:[x1,y1,z1],b:[x2,y2,z2],about:1,skip});
function lookAt(e){setRay(e);const seen=o=>{for(;o&&o!==scene;o=o.parent)if(!o.visible)return false;return true},all=ray.intersectObjects([furn,fixtures,...doorFrames,...glassMeshes,...wallMeshes,...floorMeshes],true).filter(h=>seen(h.object)),of=h=>{let o=h.object;while(o&&!o.userData.item&&!o.userData.glass)o=o.parent;return o?.userData},
  // a window behind its curtain is what people mean
  hit=of(all[0]||{})?.item?.t==='curtain'&&all.find(h=>of(h)?.glass&&h.distance<all[0].distance+1)||all[0];if(!hit)return null;
 for(let o=hit.object;o;o=o.parent){const u=o.userData;if(u.item)return()=>objById.has(u.item.id)&&boxOf(objById.get(u.item.id),u.item);if(o.parent===fixtures)return()=>o.parent===fixtures&&Object.assign(boxOf(o,null,hit.object)||{},{about:1});
  const thin=b=>b[2]-b[0]>b[3]-b[1]?2:0;if(u.glass)return()=>flatBox(u.box,u.glass.a,u.glass.b,thin(u.box));if(u.wall)return()=>flatBox(u.box,u.wall.a,u.wall.b,-1);if(doorFrames.includes(o))return()=>flatBox(u.box,0,2.1,thin(u.box));
  if(u.floor){const r=ROOMS.flatMap(q=>q.r).map(([a,b,c,d])=>[X(a),Z(b),X(c),Z(d)]).find(([a,b,c,d])=>hit.point.x>a&&hit.point.x<c&&hit.point.z>b&&hit.point.z<d);return r?()=>flatBox(r,.01,.01,1):null}}return null}
// walls mode: colours show what can go, a tap takes a wall out or puts it back
function setWalling(on){if(VISIT||on===walling)return;walling=on;if(on&&measuring)setMeasure(false);$('wallb').classList.toggle('on',on);$('wallb').setAttribute('aria-pressed',on);$('wallbar').hidden=!on;buildShell();refreshColliders()}
$('wallb').onclick=()=>setWalling(!walling);
function tapWall(e){setRay(e);const hit=ray.intersectObjects([...wallMeshes.filter(m=>m.visible),...floorMeshes],false)[0];if(!hit)return;const p=hit.point,px=p.x/S+OX,pz=p.z/S+OY,far=q=>Math.hypot(Math.max(q[0]-px,0,px-q[2]),Math.max(q[1]-pz,0,pz-q[3]))*S,direct=hit.object.userData.wall,all=[...BASE.w,...WALLS.filter(w=>w.g==='k')].filter(w=>w.a<1||w.g).map(w=>[direct===w?-1:far(w.r),w]).sort((a,b)=>a[0]-b[0]),near=all.find(q=>q[1].g&&q[0]<(view==='top'?Math.max(.3,topCam.dist*.022):.3)),w=(direct?.g?all[0]:near||all[0])[1],d=(near||all[0])[0];
 if(d>.6&&!direct)return;
 if(!w.g){const[a,b,c,z]=w.r,sh=ROOMS.find(r=>r.f==='conc').r[0];toast(w.k==='p'?'Shared with next door: stays':a>=sh[0]-32&&c<=sh[2]+32&&b>=sh[1]-32&&z<=sh[3]+32?'Household shelter: stays':'Structural: stays');return}
 pushUndo(snapshot());if(w.g==='k'){state.kitchen='open';toast('Kitchen opened')}else{const back=state.out.includes(w.g);state.out=back?state.out.filter(g=>g!==w.g):[...state.out,w.g];if(!back&&WET.includes(w.g))toast('Bathroom tiles stay for the first 3 years')}
 rewall();applyLighting();standClear();persist();drawSide()}
function setMeasure(on){if(on)setWalling(false);measuring=on;held=null;$('rule').classList.toggle('on',on);$('rule').setAttribute('aria-pressed',on);if(on)toast(view==='first'?'Look at anything, or tap it':'Tap anything')}
$('rule').onclick=()=>setMeasure(!measuring);
function drawMeasure(){const hide=()=>{mBars.forEach(m=>m.visible=false);mEls.forEach(d=>d.style.display='none')};$('aim').classList.toggle('on',measuring&&view==='first');if(!measuring){if(mBars.some(m=>m.visible))hide();return}
 const now=performance.now();if(editing&&selected){const id=selected;held=()=>objById.has(id)&&boxOf(objById.get(id),findItem(id))}else if(view==='first'&&now-looked>300){looked=now;const r=canvas.getBoundingClientRect();held=lookAt({clientX:r.left+r.width/2,clientY:r.top+r.height/2})}
 const t=held&&held();if(!t||!t.a){hide();return}
 const c=Math.cos(t.q),s=Math.sin(t.q),wx=camera.position.x-t.x,wz=camera.position.z-t.z,lx=wx*c-wz*s,lz=wx*s+wz*c,[x1,y1,z1]=t.a,[x2,y2,z2]=t.b,fx=lx>(x1+x2)/2?x2:x1,fz=lz>(z1+z2)/2?z2:z1,y=camera.position.y>y2?y2:y1,P=(a,b,d)=>[t.x+a*c+d*s,b,t.z-a*s+d*c],
  L=[[P(x1,y,fz),P(x2,y,fz),t.real?.[0]??x2-x1,0],[P(fx,y,z1),P(fx,y,z2),t.real?.[2]??z2-z1,2],[P(fx===x1?x2:x1,y1,fz),P(fx===x1?x2:x1,y2,fz),t.real?.[1]??y2-y1,1],[P(fx,0,fz),P(fx,y1,fz),y1,3]],thin=t.skip===-1?(x2-x1>z2-z1?2:0):t.skip;
 const said=[];L.forEach(([a,b,m,k],i)=>{const ok=k===3?m>.12&&t.skip!==1:k!==thin&&m>.015,d=mEls[i],bar=mBars[i];bar.visible=ok;if(!ok){d.style.display='none';return}
  mDir.set(b[0]-a[0],b[1]-a[1],b[2]-a[2]);const len=mDir.length();bar.position.set((a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2);const th=.0035*Math.max(.8,Math.min(camera.position.distanceTo(bar.position),30));bar.scale.set(len,th,th);bar.quaternion.setFromUnitVectors(AX,mDir.normalize());
  if(view==='first'){d.style.display='none';said.push('↔↕⤢↥'[thin===0&&k===2?0:k]+' '+Math.round(m*100));return}
  // the label sits in the middle of the part of the line that is on screen
  let n=0,px=0,py=0;for(let f=0;f<=16;f++){v3.set(...a).addScaledVector(mDir,len*f/16).project(camera);if(v3.z<1&&Math.abs(v3.x)<.95&&Math.abs(v3.y)<.85){n++;px+=v3.x;py+=v3.y}}if(!n){d.style.display='none';return}v3.set(px/n,py/n,0);
  d.style.display='block';d.textContent=(k===3?'↥ ':'')+(t.about||k===3?'≈ ':'')+Math.round(m*100)+' cm';d.style.left=Math.max(40,Math.min(innerWidth-40,(v3.x*mir+1)/2*innerWidth))+'px';d.style.top=Math.max(76,Math.min(innerHeight-20,(1-v3.y)/2*innerHeight+(k===3?0:k===1?0:k===2?-12:12)))+'px'});
 if(view==='first'&&said.length){const d=mEls[0];d.style.display='block';d.textContent=(t.about?'≈ ':'')+said.join('   ')+' cm';d.style.left='50%';d.style.top=innerHeight/2+30+'px'}}
canvas.addEventListener('contextmenu',e=>e.preventDefault());
// two fingers zoom, turn and pan; holding a finger on furniture picks it up for editing
const fingers=new Map();let two=null,hold=0;
const pinch=()=>{const[a,b]=[...fingers.values()];return{d:Math.hypot(a.x-b.x,a.y-b.y)||1,x:(a.x+b.x)/2,y:(a.y+b.y)/2,a:Math.atan2(b.y-a.y,b.x-a.x)}};
const pan=(dx,dy)=>{const s=topCam.dist*.0016;topCam.x-=(Math.cos(topCam.yaw)*dx+Math.sin(topCam.yaw)*dy)*s;topCam.z-=(-Math.sin(topCam.yaw)*dx+Math.cos(topCam.yaw)*dy)*s};
// overhead: the right button turns the view, and the wheel zooms it, around the point that was last clicked, which stays put on screen
// third person and overhead stay close to the home; only the free view may leave it for the estate
let roam=false,homeBox=null;const maxDist=()=>roam?160:view==='top'?Math.max(18,Math.min(40,8.5/(.466*innerWidth/innerHeight))):innerWidth<innerHeight?12:9.5;
function keepNear(){if(view==='first')return;const c=view==='top'?topCam:player;c.dist=Math.min(c.dist,maxDist());if(view!=='top')return;const lim=(v,a,b)=>Math.max(a,Math.min(b,v));if(roam){topCam.x=lim(topCam.x,-300,300);topCam.z=lim(topCam.z,-300,300);return}
 topCam.pitch=Math.max(.45,topCam.pitch);if(!homeBox){const W=WALK.slice(0,-1);homeBox=[0,1,2,3].map(i=>Math[i<2?'min':'max'](...W.map(q=>q[i])))}const[a,b,d,e]=homeBox;topCam.x=lim(topCam.x,Math.min(a-1.5,player.x),Math.max(d+1.5,player.x));topCam.z=lim(topCam.z,Math.min(b-1.5,player.z),Math.max(e+1.5,player.z))}
let pivot=null;const PV=new THREE.Vector3(),atOf=c=>new THREE.Vector3(c.x+Math.sin(c.yaw)*Math.cos(c.pitch)*c.dist,Math.sin(c.pitch)*c.dist,c.z+Math.cos(c.yaw)*Math.cos(c.pitch)*c.dist);
function pivotAt(e){setRay(e);const h=ray.intersectObjects([...floorMeshes,...wallMeshes.filter(m=>m.visible),...furn.children.filter(g=>g.visible)],true)[0];if(h)return pivot=h.point.clone();const p=new THREE.Vector3();if(!ray.ray.intersectPlane(floorPlane,p))return pivot=null;
 if(showCtx&&!onFloor(p.x,p.z)&&!STAND.some(o=>inObb(o,p.x,p.z)))ray.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0,1,0),-GY),p);pivot=p}
const pivotNow=()=>{if(pivot){PV.copy(pivot).project(camera);if(PV.z<1&&Math.abs(PV.x)<1&&Math.abs(PV.y)<1)return pivot}return new THREE.Vector3(topCam.x,0,topCam.z)};
// put the overhead camera at a spot, looking down at the storey's floor
function topAt(C,yaw,pitch){const d=C.y/Math.sin(pitch);if(!(d>=3.99&&d<=maxDist()+.01))return false;topCam.yaw=yaw;topCam.pitch=pitch;topCam.dist=d;topCam.x=C.x-Math.sin(yaw)*Math.cos(pitch)*d;topCam.z=C.z-Math.cos(yaw)*Math.cos(pitch)*d;return true}
function orbitTop(dy,dp){const P=pivotNow(),r=atOf(topCam).sub(P),yaw=topCam.yaw+dy,c=Math.cos(dy),n=Math.sin(dy),x=r.x*c+r.z*n,z=r.z*c-r.x*n,p=Math.max(roam?.12:.45,Math.min(1.5,topCam.pitch+dp)),q=p-topCam.pitch,hx=Math.sin(yaw),hz=Math.cos(yaw),a=x*hx+z*hz,a2=a*Math.cos(q)-r.y*Math.sin(q),y2=a*Math.sin(q)+r.y*Math.cos(q);
 if(!topAt(new THREE.Vector3(P.x+x+hx*(a2-a),P.y+y2,P.z+z+hz*(a2-a)),yaw,p))topAt(new THREE.Vector3(P.x+x,P.y+r.y,P.z+z),yaw,topCam.pitch)}
function zoomTop(k){const P=pivotNow(),C=atOf(topCam),n=Math.sin(topCam.pitch),d=Math.max(4,Math.min(maxDist(),(P.y+(C.y-P.y)*k)/n));k=(d*n-P.y)/(C.y-P.y);if(k>0)topAt(C.sub(P).multiplyScalar(k).add(P),topCam.yaw,topCam.pitch)}
// third person: the left button slides the view off the character; turning, zooming, walking or the button brings it back
function slide3(dx,dy){const k=player.dist*.0016,c=Math.cos(player.yaw),n=Math.sin(player.yaw),f=look3||player,far=v=>Math.max(-6,Math.min(6,v));look3={x:player.x+far(f.x-(c*dx+n*dy)*k-player.x),z:player.z+far(f.z-(c*dy-n*dx)*k-player.z),px:player.x,pz:player.z,free:1};glide.x=look3.x;glide.z=look3.z}
const backTo=()=>{if(look3?.free){look3=null;glide.t=.6}};
function recenter(){if(view==='first')return;look3=null;if(view==='top'){topCam.x=player.x;topCam.z=player.z;pivot=null}glide.t=.6}
const zoomBy=k=>{const c=view==='top'?topCam:player;c.dist=Math.max(view==='top'?4:1.6,Math.min(maxDist(),c.dist*k))};
// where a floor piece lands for this pointer: small ones on top of what is pointed at, the rest on the floor
function landing(o,e,off){setRay(e);if(off){ndc.x+=off[0];ndc.y+=off[1];ray.setFromCamera(ndc,camera)}const s=e.shiftKey?.001:.05,snap=v=>+(Math.round(v/s)*s).toFixed(3),d=ray.ray.direction;
 if(SMALL.has(o.t)){const list=holders(),h=ray.intersectObjects([...list,...wallMeshes.filter(m=>m.visible)],true).find(h=>!h.object.userData.badge);if(h&&!h.object.userData.wall){const top=flatHit(h),k=.12/(Math.hypot(d.x,d.z)||1),x=snap(h.point.x+(top?0:d.x*k)),z=snap(h.point.z+(top?0:d.z*k)),y=levelAt(x,z,list,top?h.point.y+.03:2)||(top?h.point.y:0);if(y>.08&&y<=2){o.x=x;o.z=z;setY(o,y);return true}}
  setY(o,0)}
 const p=new THREE.Vector3();floorPlane.constant=-(o.y||0);const ok=ray.ray.intersectPlane(floorPlane,p)&&p.distanceTo(camera.position)<60;floorPlane.constant=0;if(ok){o.x=snap(p.x);o.z=snap(p.z)}return!!ok}
// take hold of a piece: select it and let the pointer carry it, with whatever stands on it
function grab(g,e){const o=g.userData.item;select(o.id);drag.item=o;drag.before=snapshot();drag.on=ridersOf(o);if(!CAT[o.t].wall){setRay(e);const x=ndc.x,y=ndc.y;v3.set(o.x,baseY(o),o.z).project(camera);drag.off=[v3.x-x,v3.y-y]}}
// a double click, a double tap, or holding still on a piece picks it up from any view
const liftable=e=>!editing&&!placing&&!VISIT&&!walling&&!measuring&&pickItem(e);
function pickUp(e){const g=liftable(e);if(!g)return false;navigator.vibrate?.(15);player.target=null;marker.visible=false;setEdit(true);if(drag)grab(g,e);else select(g.userData.item.id);return true}
let tapped=null;
// the piece in hand trembles a little. Only the drawn frame moves, so sizes, shadows and the saved spot stay exact
const still=matchMedia('(prefers-reduced-motion:reduce)');let shakeAt=0,shakeId=null;
function tremble(){const id=editing&&!still.matches?selected:null;if(id!==shakeId){shakeId=id;shakeAt=performance.now()}const g=id&&objById.get(id);if(!g)return null;const o=g.userData.item,d=CAT[o.t],q=size(o),t=(performance.now()-shakeAt)/1000,a=Math.min(.055,.028/Math.max(.4,q.w||1,q.h||0))*(.5+Math.exp(-t*1.4)),y=g.rotation.y;
 g.rotation.z=Math.sin(t*34)*a;if(!d.wall)g.rotation.y=y+Math.cos(t*29)*a;return()=>{g.rotation.z=0;g.rotation.y=y;g.updateMatrixWorld(true)}}
function endDrag(d){clearTimeout(hold);if(d?.item&&d.moved){if(CAT[d.item.t].bi)snapToWall(d.item);place(d.item);carryAlong(d.item,d.on);drawDims(d.item);pushUndo(d.before);refreshColliders();persist()}}
canvas.addEventListener('pointerdown',e=>{if(e.pointerType==='touch'){document.body.classList.add('touch');fingers.set(e.pointerId,{x:px(e),y:e.clientY});if(fingers.size===2){endDrag(drag);drag=null;two=pinch();return}if(fingers.size>2)return}canvas.focus();canvas.setPointerCapture(e.pointerId);
 clearTimeout(hold);if(!e.button&&!editing&&!placing){const at={clientX:e.clientX,clientY:e.clientY};hold=setTimeout(()=>{if(drag&&!drag.moved)pickUp(at)},450)}
 drag={x:px(e),y:e.clientY,sx:px(e),sy:e.clientY,btn:e.button,moved:false,item:null,mouse:e.pointerType==='mouse'};if(view==='top'&&drag.mouse)pivotAt(e);
 if(placing){return}
 if(editing&&e.button===0){const g=pickItem(e);if(g)grab(g,e)}});
canvas.addEventListener('pointermove',e=>{if(fingers.has(e.pointerId))fingers.set(e.pointerId,{x:px(e),y:e.clientY});
 if(two&&fingers.size===2){const n=pinch(),dx=n.x-two.x,dy=n.y-two.y;if(view==='first'){player.face-=dx*.005}else{zoomBy(two.d/n.d);if(view==='top'){pan(dx,dy);let t=n.a-two.a;t=Math.atan2(Math.sin(t),Math.cos(t));topCam.yaw+=t}else{player.yaw-=dx*.006;player.pitch=Math.max(.12,Math.min(1.5,player.pitch+dy*.005))}}two=n;return}
 if(!drag)return;const dx=px(e)-drag.x,dy=e.clientY-drag.y;drag.x=px(e);drag.y=e.clientY;if(Math.hypot(px(e)-drag.sx,e.clientY-drag.sy)>(drag.mouse?5:8))drag.moved=true;
 if(drag.item){if(!drag.moved)return;const o=drag.item,g=objById.get(o.id);if(CAT[o.t].wall){const h=pickWall(e);if(h){const n=h.face.normal.clone();{const y=o.y;placeWall(o,h.point,n,!e.shiftKey);if(CAT[o.t].y0){o.y=y}}}}else landing(o,e,drag.off);place(o);carryAlong(o,drag.on);return}
 const panning=drag.mouse?drag.btn!==2&&!e.shiftKey:view==='top';
 if(view==='first'){player.face-=dx*.005;player.fpPitch=Math.max(-1.2,Math.min(1.2,player.fpPitch-dy*.004))}
 else if(panning){if(drag.moved)view==='top'?pan(dx,dy):press.walked||player.target||slide3(dx,dy)}
 else if(view==='top'&&drag.mouse)orbitTop(-dx*.006,dy*.005)
 else{backTo();const c=view==='top'?topCam:player;c.yaw-=dx*.006;c.pitch=Math.max(.12,Math.min(1.5,c.pitch+dy*.005))}});
canvas.addEventListener('pointercancel',e=>{fingers.delete(e.pointerId);two=null;endDrag(drag);drag=null});
canvas.addEventListener('pointerup',e=>{fingers.delete(e.pointerId);clearTimeout(hold);if(two){if(!fingers.size)two=null;return}const d=drag;drag=null;if(!d)return;
 if(placing){if(!d.moved)finishPlace(e);return}
 if(d.item){endDrag(d);return}
 if(d.moved)return;
 const now=e.timeStamp,twice=tapped&&now-tapped.t<500&&Math.hypot(e.clientX-tapped.x,e.clientY-tapped.y)<(d.mouse?8:24);tapped=d.btn||twice?null:{t:now,x:e.clientX,y:e.clientY};if(twice&&pickUp(e))return;
 if(walling&&!editing){tapWall(e);return}
 if(measuring&&!editing){held=lookAt(e);looked=view==='first'?performance.now()+4000:0;return}
 if(editing){select(null);return}
 setRay(e);if(!editing&&strokePet(ray.ray))return;
 if(view!=='first'){const p=new THREE.Vector3();const fh=ray.intersectObjects(floorMeshes,false)[0];if(fh||ray.ray.intersectPlane(floorPlane,p)&&onFloor(p.x,p.z)){if(fh)p.copy(fh.point);if(!press.walked&&onFloor(p.x,p.z)){player.target={x:p.x,z:p.z};marker.position.set(p.x,.02,p.z);marker.visible=true}}}});
canvas.addEventListener('wheel',e=>{e.preventDefault();const c=view==='top'?topCam:player;if(view==='first')return;const k=1+Math.sign(e.deltaY)*.1;if(view==='top')return zoomTop(k);backTo();c.dist=Math.max(1.6,Math.min(maxDist(),c.dist*k))},{passive:false});
// joystick
{const j=$('joy'),k=j.querySelector('b');let id=null;const mv=e=>{const r=j.getBoundingClientRect();let x=(e.clientX-r.left-60)/45,y=(e.clientY-r.top-60)/45;const l=Math.hypot(x,y);if(l>1){x/=l;y/=l}joy.x=x;joy.y=y;k.style.transform=`translate(${x*35}px,${y*35}px)`};
 j.addEventListener('pointerdown',e=>{id=e.pointerId;j.setPointerCapture(id);mv(e)});j.addEventListener('pointermove',e=>{if(e.pointerId===id)mv(e)});
 const up=()=>{id=null;joy.x=joy.y=0;k.style.transform=''};for(const n of['pointerup','pointercancel','lostpointercapture'])j.addEventListener(n,up);addEventListener('blur',up)}
if(matchMedia('(pointer:coarse)').matches)document.body.classList.add('touch');

