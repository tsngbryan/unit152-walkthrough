/* ---------- camera and render loop ---------- */
const indoors=(x,z)=>!liftHome&&inHome(x,z)&&!CORRIDOR.some(q=>x>X(q[0])&&x<X(q[2])&&z>Z(q[1])&&z<Z(q[3]));
// out in the corridor the neighbours' walls stay whole, so the camera climbs until it can see over them
let outside=false,climb=0;const eyeRay=new THREE.Raycaster(),eyeAt=new THREE.Vector3(),eyeTo=new THREE.Vector3(),eyeHit=[];
// the stairs, lifts and refuse rooms are drawn as copies the ray does not meet: how steep the camera has to look to clear the first of them
function overCores(c,x,z){const u=Math.sin(c.yaw),v=Math.cos(c.yaw);for(let r=.15;r<c.dist*Math.cos(c.pitch);r+=.15)for(let i=0;i<STAND.length-PROPS.length;i++)if(inObb(STAND[i],x+u*r,z+v*r,.05)){const p=Math.atan((H+.3-.4)/r);return c.dist*Math.cos(p)<r?Math.acos(Math.min(1,r/c.dist)):p}return 0}
function climbFor(c,x,z){if(!outside||view!=='third')return 0;for(let p=Math.min(1.46,Math.max(c.pitch,overCores(c,x,z)));p<1.46;p+=.06){eyeAt.set(x,.4,z);eyeTo.set(Math.sin(c.yaw)*Math.cos(p),Math.sin(p),Math.cos(c.yaw)*Math.cos(p));eyeRay.set(eyeAt,eyeTo);eyeRay.far=c.dist+.4;eyeHit.length=0;eyeRay.intersectObjects(ctxCut,false,eyeHit);if(!eyeHit.length)return p-c.pitch}return Math.max(0,1.46-c.pitch)}
let last=performance.now(),stuck=0;
// an outer wall seen from its inner side can't hide any of the home, so it stays up wherever you stand. u.far holds the ways out through it with no home beyond; n is the way a piece on the wall faces
// what belongs to the neighbours only stays up while the camera and the home are both on one side of it
let homeHull=null;const besideIt=b=>{homeHull??=[0,1,2,3].map(i=>Math[i<2?'min':'max'](...WALK.slice(0,-1).map(q=>q[i])));const[a,c,d,e]=homeHull,p=camera.position,g=.3;return p.x>b[2]&&a>b[2]-g||p.x<b[0]&&d<b[0]+g||p.z>b[3]&&c>b[3]-g||p.z<b[1]&&e<b[1]+g};
function farWall(b,u,n){const cx=(b[0]+b[2])/2,cz=(b[1]+b[3])/2,k=b.join();if(u.farK!==k){u.farK=k;const w=b[2]-b[0],d=b[3]-b[1],L=Math.max(w,d)/2-.05,F=WALK.slice(0,-1);u.far=(n?[[-n[0],-n[1]]]:w<d?[[1,0],[-1,0]]:[[0,1],[0,-1]]).filter(([x,z])=>{for(const t of L>.1?[-.9,-.45,0,.45,.9]:[0]){const X0=cx+Math.abs(z)*t*L,Z0=cz+Math.abs(x)*t*L;for(let e=.25;e<14;e+=.25){const X1=X0+x*e,Z1=Z0+z*e;if(F.some(([a,c,f,g])=>X1>a&&X1<f&&Z1>c&&Z1<g))return false}}return true})}
 return u.far.some(([x,z])=>(camera.position.x-cx)*x+(camera.position.z-cz)*z<0)}
function update(dt){if(!still.matches)raT.value=(raT.value+dt)%3600;if(making)return pose(dt);if(unboxing)return boxPose(dt);keyWatch(dt);
 let ix=(keys.KeyD||keys.ArrowRight?1:0)-(keys.KeyA||keys.ArrowLeft?1:0)+joy.x,iz=(keys.KeyS||keys.ArrowDown?1:0)-(keys.KeyW||keys.ArrowUp?1:0)+joy.y;
 if(calling||eventOn?.scene||isText(document.activeElement))ix=iz=0;if(hand.hold){if(ix||iz)ix=iz=0;else hand.hold=false}press.walked=ix||iz?.35:Math.max(0,press.walked-dt);ix*=mir;
 const yaw=view==='first'?player.face:view==='top'?topCam.yaw:player.yaw;
 const run=(keys.ShiftLeft||keys.ShiftRight?2:1)*(WHO[who].v||1);let speed=0;liveDoors(dt);const dm=doorMe(dt,ix,iz,yaw);if(dm!==null){if(view!=='top')ix=iz=0;speed=Math.abs(dm)}
 if(view==='top'&&(ix||iz)){const sp=(roam?Math.max(6,topCam.dist*.6):6)*dt;hand.shoved=true;topCam.x+=(Math.cos(yaw)*ix+Math.sin(yaw)*iz)*sp;topCam.z+=(-Math.sin(yaw)*ix+Math.cos(yaw)*iz)*sp}
 else if(dm!==null);
 else if(ix||iz){player.target=null;marker.visible=false;const l=Math.min(1,Math.hypot(ix,iz));const fx=-Math.sin(yaw),fz=-Math.cos(yaw),rx=Math.cos(yaw),rz=-Math.sin(yaw);let mx=(rx*ix-fx*iz),mz=(rz*ix-fz*iz);const n=Math.hypot(mx,mz)||1;mx/=n;mz/=n;speed=2.2*run*l;speed*=tryMove(mx*speed*dt,mz*speed*dt);if(view!=='first')player.face=Math.atan2(mx,mz)+0}
 else if(player.target){const dx=player.target.x-player.x,dz=player.target.z-player.z,dd=Math.hypot(dx,dz);if(dd<.08){player.target=null;marker.visible=false}else{speed=Math.min(2.4*(WHO[who].v||1),dd*4);const st=Math.min(dd,speed*dt);const ox=player.x,oz=player.z;tryMove(dx/dd*st,dz/dd*st);
  // on the way to a piece the route is known to be free: a corner that catches the shoulder does not end it
  if(self1.stage==='go'&&Math.hypot(player.x-ox,player.z-oz)<st*.2&&inHome(ox+dx/dd*st,oz+dz/dd*st)){player.x=ox+dx/dd*st;player.z=oz+dz/dd*st}
  if(view!=='first')player.face=Math.atan2(dx,dz);const went=Math.hypot(player.x-ox,player.z-oz)/(st||1);speed*=Math.min(1,went);if(went<.2){if((stuck+=dt)>.3){player.target=null;marker.visible=false;stuck=0}}else stuck=0}}
 // avatar
 const nd=nudge();lean[0]+=(nd[0]-lean[0])*Math.min(1,dt*10);lean[1]+=(nd[1]-lean[1])*Math.min(1,dt*10);avatar.position.set(player.x+lean[0],0,player.z+lean[1]);const cur=avatar.rotation.y;let df=player.face-cur;df=Math.atan2(Math.sin(df),Math.cos(df));avatar.rotation.y=cur+df*Math.min(1,dt*12);
 player.walkT+=dt*(dm??speed)*3.6;if(person)person.room=speed>.05&&dm===null?roomAhead():1;thaw(person);stride(dt,speed);eventOn?.pose?.(dt);liveUse(dt,ix||iz);walkMate(dt);livePets(dt);liveCast(dt);playFrame(dt);if(!still.matches)wind.value=(wind.value+dt)%6283;
 avatar.visible=view!=='first'||!!eventOn?.film;if(turn.visible)room();const eye=eyeY();
 // camera
 keepNear();handBack();hand.t=Math.max(0,hand.t-dt);if(eventOn?.film)eventOn.cam();else if(view==='first'){camera.fov=camera.aspect<1?Math.min(100,wideFov+14):wideFov;const E=eyesAt(eye),p=player.fpPitch;camera.position.copy(E);camera.lookAt(E.x-Math.sin(player.face)*Math.cos(p),E.y+Math.sin(p),E.z-Math.cos(player.face)*Math.cos(p))}
 else if(roam)freeCam(dt);
 else{const c=view==='top'?topCam:player;if(look3&&(view!=='third'||!editing&&!look3.free||!look3.hold&&Math.hypot(player.x-look3.px,player.z-look3.pz)>.05))look3=null;const F=view==='top'?topCam:look3||player,gl=easing(dt,look3||glide.t>0?Math.min(1,dt*7):1),tx=glide.x+=(F.x-glide.x)*gl,tz=glide.z+=(F.z-glide.z)*gl,ty=view==='top'?0:eye*.62;glide.t=look3?.6:Math.max(0,glide.t-dt);camera.fov=50+rise.lens*(hand.t/GLIDE)**2;outside=view==='third'&&(!look3||look3.free)&&showCtx&&!indoors(player.x,player.z);climb+=(climbFor(c,look3?.hold?look3.x:player.x,look3?.hold?look3.z:player.z)-climb)*Math.min(1,dt*6);const pitch=c.pitch+(view==='third'?climb:0);
  // the camera hangs on an arm from what it looks at: turning and zooming ease the arm, so its length only changes when zooming
  const u=easing(dt,view==='top'?1:Math.min(1,dt*12)),turned=c.yaw-arm.yaw;arm.yaw+=Math.atan2(Math.sin(turned),Math.cos(turned))*u;arm.pitch+=(pitch-arm.pitch)*u;arm.dist+=(c.dist-arm.dist)*u;
  camera.position.set(tx+Math.sin(arm.yaw)*Math.cos(arm.pitch)*arm.dist,ty+Math.sin(arm.pitch)*arm.dist,tz+Math.cos(arm.yaw)*Math.cos(arm.pitch)*arm.dist);camera.lookAt(tx,ty,tz)}
 camera.near=view==='first'?Math.max(.1,(eventOn?.film?eventOn.far1:0)*.04):roam?Math.max(.5,Math.min(1.5,arm.dist*.04)):view==='top'?Math.max(.5,topCam.dist*.04):.25;camera.far=view==='top'?Math.max(1500,topCam.dist*12):1500;
 frameLift(dt);camera.updateProjectionMatrix();
 tickLight(dt);cutaway(dt);if(!roam&&!eventOn?.film){bringBack();over.scale.y=1;sky.position.copy(CEN)}for(const q of spins)q.rotation.y+=dt*3.2;sunIn.value+=(sunTo-sunIn.value)*Math.min(1,dt*7);
 if(selBox){const g=objById.get(selected);if(g&&selBox.object!==g)selBox.setFromObject(g);else selBox.update()}
 camera.updateMatrixWorld();drawLabels();drawPins();drawMini();drawMeasure();placeArcs();
}
// what the camera needs out of its way: walls sink, and pieces and lights show or hide with them
function cutaway(dt){
 const fp=view==='first';const whole=roam&&free.whole>.02,mode=fp||whole?'up':wallMode;const at3=view==='top'?topCam:look3||player,focus=new THREE.Vector3(at3.x,0,at3.z);
 // panning just past the edge of the home must not raise the walls in front of it
 if(view==='top'||look3?.free){const W=WALK.slice(0,-1),in1=(v,i,j)=>Math.max(Math.min(...W.map(q=>q[i]))+.6,Math.min(Math.max(...W.map(q=>q[j]))-.6,v)),x=in1(at3.x,0,2),z=in1(at3.z,1,3);if(Math.hypot(x-at3.x,z-at3.z)<10)focus.set(x,0,z)}
 const cdx=camera.position.x-focus.x,cdz=camera.position.z-focus.z,cl=Math.hypot(cdx,cdz)||1;
 // hysteresis: a wall drops once it is clearly between the camera and the player, and only comes back once it is clearly behind, so nothing pops on and off at the boundary
 const low=(b,u,n,next)=>{if(mode==='cut'&&u&&(next?besideIt(b):farWall(b,u,n))){u.lowS=false;return false}if(mode==='up'){if(u)u.lowS=false;return false}if(mode==='down'){if(u)u.lowS=true;return true}const qx=Math.max(b[0],Math.min(focus.x,b[2])),qz=Math.max(b[1],Math.min(focus.z,b[3]));const v=((qx-focus.x)*cdx+(qz-focus.z)*cdz)/cl;if(!u)return v>.3;u.lowS=u.lowS?v>-.15:v>.6;return u.lowS};
 // the underside of a wall over a window sits a hair above the window's frame, or the two would flicker through each other
 wallMeshes.forEach(m=>{const u=m.userData,w=u.wall;const tgt=low(u.box,u)?Math.min(w.b,.3):w.b;u.cur+=(tgt-u.cur)*Math.min(1,dt*10);const h=u.cur-w.a;if(h<.01){m.visible=false}else{m.visible=true;m.scale.y=h;m.position.y=w.a+h/2+(w.a?.002:0)}});
 ctxCut.forEach(m=>{const u=m.userData.cut;const tgt=!outside&&low(u.box,u,null,true)?(u.cap?0:Math.min(u.h,.3)):u.h;u.cur+=(tgt-u.cur)*Math.min(1,dt*10);if(u.cur<.01){m.visible=false}else{m.visible=true;if(!u.cap){m.scale.y=u.cur;m.position.y=u.y0+u.cur/2}}});
 glassMeshes.forEach(g=>{g.visible=!low(g.userData.box,g.userData)});
 // door frames sink with their walls instead of blinking out, but a door that somebody is using stays up, so that you see it move
 doorFrames.forEach(g=>{const u=g.userData,D=u.dr||u.leaf,t=low(u.box,u)&&!(D&&(D.by||D.k!==D.rest))?0:1;u.k=u.k===undefined?t:u.k+(t-u.k)*Math.min(1,dt*10);g.visible=u.k>.03;g.scale.y=Math.max(.03,u.k)});
 const wire=showWire||editing&&curCat==='Wiring';
 // feature walls sink like the others, with what hangs on them, except the one being placed
 const FW=furn.children.filter(g=>g.userData.item.t==='fwall');for(const g of FW){const o=g.userData.item,u=g.userData,h=fwSize(o).h;if(h<1.4)continue;const b=footBoxes(g),B=[0,1].map(i=>Math.min(...b.map(q=>q[i]))).concat([2,3].map(i=>Math.max(...b.map(q=>q[i])))),s=low(B,u.cw||={})&&selected!==o.id&&carry?.o!==o;u.sunk=s;g.scale.y+=((s?.3/h:1)-g.scale.y)*Math.min(1,dt*10);if(Math.abs(g.scale.y-1)<.002)g.scale.y=1}
 furn.children.forEach(g=>{const o=g.userData.item,d=CAT[o.t];if(d.wall){const on=FW.find(f=>fwHolds(f.userData.item)&&fwOn(f.userData.item,o));if(on){g.visible=!g.userData.off&&!on.userData.sunk;return}const n=[Math.sin(o.r*D2R),Math.cos(o.r*D2R)];const b=[o.x-n[0]*.15,o.z-n[1]*.15,o.x-n[0]*.15,o.z-n[1]*.15];g.userData.cw=g.userData.cw||{};g.visible=!g.userData.off&&!low(b,g.userData.cw,n)}else if(d.ceil&&!d.hang)g.visible=!!(fp||lampLayer||mode==='up'&&!d.lk||d.e&&wire);if(d.e)g.children.forEach(m=>{if(m.userData.badge){m.visible=wire;g.visible=g.visible||wire}})});
 ceiling.visible=lits.visible=fp;{const afar=roam&&free.whole>.98&&arm.dist>90||!!eventOn?.film&&eventOn.far1>80;furn.visible=!afar&&!liftHome;shell.visible=!liftHome;for(const g of PORCH)g.visible=!afar}tickLit(fp);over.visible=fp||whole;
}
let running=true;
/* mirrors: the nearest one in view shows the room for real, drawn into a small picture just before the main frame */
const mirT=new THREE.WebGLRenderTarget(coarse?384:768,coarse?384:768,{type:THREE.HalfFloatType,samples:coarse?0:4}),mirU={map:{value:mirT.texture},tm:{value:new THREE.Matrix4()},on:{value:0}},mirCam=new THREE.PerspectiveCamera();let mirList=[];
// marked as a screen, so that three.js draws it with the very shaders of the main picture instead of building a second set the first time a mirror comes into view. What it holds is finished colour
mirT.isXRRenderTarget=true;mirT.texture.colorSpace=THREE.SRGBColorSpace;
const mirM=()=>new THREE.ShaderMaterial({uniforms:{map:mirU.map,tm:mirU.tm,on:{value:0}},vertexShader:'uniform mat4 tm;varying vec4 u;varying vec3 n;void main(){vec4 w=modelMatrix*vec4(position,1.);u=tm*w;n=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',fragmentShader:'uniform sampler2D map;uniform float on;varying vec4 u;varying vec3 n;void main(){if(on>.5){gl_FragColor=vec4(texture2DProj(map,u).rgb*.968,1.);return;}vec3 c=mix(vec3(.38,.41,.42),vec3(.62,.64,.63),smoothstep(-.6,.6,sin((n.x+n.y+n.z)*2.2)));gl_FragColor=vec4(c,1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}'});
const roomOf=(x,z)=>ROOMS.findIndex(r=>r.r.some(q=>x>=X(q[0])-.12&&x<=X(q[2])+.12&&z>=Z(q[1])-.12&&z<=Z(q[3])+.12));
const mP=new THREE.Vector3(),mN=new THREE.Vector3(),mC=new THREE.Vector3(),mF=new THREE.Frustum(),mM=new THREE.Matrix4(),mPl=new THREE.Plane(),mQ=new THREE.Vector4(),mV=new THREE.Vector4();
function reflect(){for(const m of mirList)m.material.uniforms.on.value=0;if(!mirList.length||view==='top')return;camera.updateMatrixWorld();mC.setFromMatrixPosition(camera.matrixWorld);mF.setFromProjectionMatrix(mM.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));let b=null,bd=5;const cr=roomOf(mC.x,mC.z);
 for(const m of mirList){mP.setFromMatrixPosition(m.matrixWorld);const D=mP.distanceTo(mC);if(D>bd)continue;mN.set(0,0,1).transformDirection(m.matrixWorld);if(mN.dot(mC.clone().sub(mP))<=.02||!mF.intersectsObject(m)||D>1.6&&roomOf(mP.x+mN.x*.2,mP.z+mN.z*.2)!==cr)continue;b=m;bd=D}
 if(!b)return;mP.setFromMatrixPosition(b.matrixWorld);mN.set(0,0,1).transformDirection(b.matrixWorld);
 mPl.setFromNormalAndCoplanarPoint(mN,mP);const R=new THREE.Matrix4().set(1-2*mN.x*mN.x,-2*mN.x*mN.y,-2*mN.x*mN.z,-2*mPl.constant*mN.x,-2*mN.x*mN.y,1-2*mN.y*mN.y,-2*mN.y*mN.z,-2*mPl.constant*mN.y,-2*mN.x*mN.z,-2*mN.y*mN.z,1-2*mN.z*mN.z,-2*mPl.constant*mN.z,0,0,0,1);
 // the picture is taken from behind the glass, looking back the way the light came
 const e=new THREE.Vector3().setFromMatrixPosition(camera.matrixWorld).applyMatrix4(R),dir=new THREE.Vector3(0,0,-1).transformDirection(camera.matrixWorld),up=new THREE.Vector3(0,1,0).transformDirection(camera.matrixWorld);dir.addScaledVector(mN,-2*dir.dot(mN));up.addScaledVector(mN,-2*up.dot(mN));
 mirCam.position.copy(e);mirCam.up.copy(up);mirCam.lookAt(e.clone().add(dir));mirCam.far=camera.far;mirCam.updateMatrixWorld();mirCam.projectionMatrix.copy(camera.projectionMatrix);
 mirU.tm.value.set(.5,0,0,.5,0,.5,0,.5,0,0,.5,.5,0,0,0,1).multiply(mirCam.projectionMatrix).multiply(mirCam.matrixWorldInverse);
 mPl.applyMatrix4(mirCam.matrixWorldInverse);mV.set(mPl.normal.x,mPl.normal.y,mPl.normal.z,mPl.constant);const P=mirCam.projectionMatrix;mQ.set((Math.sign(mV.x)+P.elements[8])/P.elements[0],(Math.sign(mV.y)+P.elements[9])/P.elements[5],-1,(1+P.elements[10])/P.elements[14]);mV.multiplyScalar(2/mV.dot(mQ));P.elements[2]=mV.x;P.elements[6]=mV.y;P.elements[10]=mV.z+1-.003;P.elements[14]=mV.w;mirCam.projectionMatrixInverse.copy(P).invert();
 const av=avatar.visible,au=renderer.shadowMap.autoUpdate;b.visible=false;avatar.visible=true;renderer.shadowMap.autoUpdate=false;renderer.setRenderTarget(mirT);renderer.clear();renderer.render(scene,mirCam);renderer.setRenderTarget(null);renderer.shadowMap.autoUpdate=au;avatar.visible=av;b.visible=true;b.material.uniforms.on.value=1}
// phones redraw the sun's shadows at most every third frame, and only when something that throws one has moved, with a slow beat for breathing
let shN=0,shWas=0,shAt=-99;const shadowMark=()=>{let h=sun.position.x*3+sun.position.y*5+sun.position.z*7;const w=o=>{if(!o.visible||o.isBone)return;if(o.castShadow){const e=o.matrixWorld.elements;h=(h*1.3+e[0]+e[2]*1.7+e[5]*2.3+e[12]*3.1+e[13]*5.3+e[14]*7.7+o.id)%1e6}for(const c of o.children)w(c)};w(scene);return h};
function shadowsDue(){if(!lit3.sun||sun.intensity<.001||eventOn?.film&&eventOn.far1>40)return false;if(!coarse)return true;if(shN++%3)return false;const h=shadowMark();if(h===shWas&&shN-shAt<30)return false;shWas=h;shAt=shN;return true}
renderer.shadowMap.autoUpdate=false;
function draw(){if(making||unboxing){const x=renderer.toneMappingExposure;renderer.toneMappingExposure=1.1;const k=envK.value;envK.value=1;making?renderer.render(stage,stageCam):renderer.render(boxStage,boxCam);envK.value=k;renderer.toneMappingExposure=x;return}if(duel)return drawDuel();reflect();renderer.shadowMap.needsUpdate=shadowsDue();const calm=tremble();renderer.render(scene,camera);calm?.()}
// Phones: at most about 90 pictures a second, and 30 while nothing but breathing and pets moves, which keeps the phone cool. Any touch, key or camera movement brings back full speed at once
let drawn=false,busyAt=0;const camWas=new THREE.Matrix4(),busy=()=>{busyAt=performance.now()};if(coarse)for(const e of['pointerdown','pointermove','pointerup','wheel','keydown','input'])addEventListener(e,busy,{capture:true,passive:true});
// and when pictures still come slowly, they are drawn a little smaller. If that doesn't help (a phone saving battery caps the rate by itself) the size goes back
let sizeN=0,sizeT=0,sizeWas=0,sizeLock=false;const SIZES=[1,.85,.72];let sizeI=0;
function fitSize(ms){if(sizeLock||eventOn?.film||ms>250||performance.now()-busyAt>300){return}sizeT+=ms;if(++sizeN<45)return;const a=sizeT/sizeN;sizeN=sizeT=0;
 if(sizeWas){if(a>sizeWas*.92){sizeI--;sizeLock=true;renderer.setPixelRatio(SIZES[sizeI]);return}sizeWas=0}
 if(a>26&&sizeI<SIZES.length-1){sizeWas=a;renderer.setPixelRatio(SIZES[++sizeI])}}
let redraw=false;// a small picture was drawn on the canvas, so the next frame can't be skipped
function loop(t){if(running)requestAnimationFrame(loop);const ms=t-last;if(coarse&&!redraw&&ms<(performance.now()-busyAt>1500?30:9.5))return;redraw=false;last=t;resize();update(Math.min(.05,ms/1000));if(coarse){if(!camWas.equals(camera.matrixWorld)){camWas.copy(camera.matrixWorld);busy()}fitSize(ms)}draw()}
let lastSize='';
function resize(){const w=innerWidth,h=innerHeight,k=w+'x'+h;if(k!==lastSize){lastSize=k;renderer.setSize(w,h,false);camera.aspect=duelAspect(w,h)||w/h;document.body.classList.toggle('narrow',w<760||h<500)}}

