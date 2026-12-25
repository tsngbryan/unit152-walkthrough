/* ---------- people who live here besides you: up to four, added in the People tab. They walk about, use the furniture (27c), and come over now and then. They belong to this browser, like your avatar, and stay when the design changes ---------- */
const MOST=4,castIn=new Map(),sightF=new THREE.Frustum(),sightM=new THREE.Matrix4(),sightB=new THREE.Sphere(new THREE.Vector3(),1.5);let cast=[],chosen='',houseKey='',castLook=0;
// up to two cats, or one dog. `but` is a pet about to give up its place
const petRoom=(t,but)=>{const l=state.items.filter(o=>CAT[o.t]?.pet&&o!==but);return t==='petdog'?!l.length:l.length<2&&!l.some(o=>o.t==='petdog')};
const petOk=(t,but)=>petRoom(t,but)||(toast('Up to 2 cats or 1 dog'),false);
const petOf=k=>state.items.find(o=>CAT[o.t]?.pet&&breed(o)===k),livesHere=k=>WHO[k].p?!!petOf(k):cast.includes(k);
function addWho(k){if(WHO[k].p){const n=state.items.length;addPet(k);if(state.items.length===n)return}else{if(cast.length>=MOST)return toast('Up to '+MOST+' characters');cast.push(k);castLook=0;persistUI();toast(WHO[k].n+' has moved in')}chosen=k;drawWho()}
function dropWho(k){if(chosen===k)chosen='';if(WHO[k].p){const o=petOf(k);if(o){if(stand?.pet.item===o)beHuman();if(selected===o.id)select(null);pushUndo(snapshot());takeOut(o);saveChange();petLook=0}}else{cast=cast.filter(q=>q!==k);castLook=0;persistUI()}drawWho()}
// the free place nearest to a point, a step away from everybody else
const apart=(f,x,z)=>[...castIn.values(),player].every(q=>q===f||Math.hypot(q.x-x,q.z-z)>.65),roomy=(f,pickOne)=>(m,q)=>pickOne(m,q.filter(i=>apart(f,...spotOf(m,i))));
function liveCast(dt){if(VISIT)return;castLook-=dt;if(castLook<=0){castLook=.5;
  for(const[k,f]of castIn)if(!cast.includes(k)){scene.remove(f.g);if(f.b)scrap(f.b.g);f.gone=true;castIn.delete(k)}
  for(const k of cast)if(!castIn.has(k)){const f={k,g:new THREE.Group(),x:player.x,z:player.z,face:Math.random()*6,t:0,left:2+Math.random()*4,way:null,wait:0,shy:0,fat:WHO[k].r};castIn.set(k,f);
   const near=drawn&&performance.now()>2e4&&indoors(player.x,player.z),c=near?[player.x-Math.sin(player.yaw)*1.1,player.z-Math.cos(player.yaw)*1.1]:null,w=wayTo(f,roomy(f,near?nearest(...c):anywhere))?.at(-1);if(w){[f.x,f.z]=w;f.face=Math.atan2(player.x-f.x,player.z-f.z)}
   makePerson(k,lookOf(k)).then(b=>{if(f.gone){scrap(b.g);return}dress(b,lookOf(k));f.b=b;f.g.add(b.g);scene.add(f.g);bringIn(b.g);drawWho()}).catch(()=>{if(!f.gone){castIn.delete(k);castLook=20}})}
  // furniture was put where somebody stands: they step out of it
  for(const f of castIn.values()){const m=floorMap(f.fat);if(!f.way&&!f.stage&&!m.ok[cellOf(m,f.x,f.z)])f.way=wayTo(f,roomy(f,(_,q)=>q[0]))}}
 if(!castIn.size)return;const hide=!!(liftHome||eventOn?.scene);sightF.setFromProjectionMatrix(sightM.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
 for(const f of castIn.values()){if(!f.b)continue;thaw(f.b);f.shy-=dt;let sp=0;const at=f.way?.[0],me=Math.hypot(player.x-f.x,player.z-f.z);
  const held=!f.dr&&doorWait(f);if(f.dr)sp=doorStep(f,dt);else if(held);
  else if(f.stage)sp=liveOne(f,dt);
  else if(at){const dx=at[0]-f.x,dz=at[1]-f.z,d=Math.hypot(dx,dz),ux=dx/(d||1),uz=dz/(d||1);
   // someone right in front: wait a moment, then choose another way
   const ahead=[...castIn.values(),...indoors(player.x,player.z)?[player]:[]].some(q=>{if(q===f)return false;const a=q.x-f.x,b=q.z-f.z,l=Math.hypot(a,b);return l<.6&&l>.01&&(a*ux+b*uz)/l>.6});
   if(d<.05){f.way.shift();if(!f.way.length){f.way=null;f.left=5+Math.random()*12}}
   else if(ahead&&f.shy<=0){if((f.wait+=dt)>1.2){f.wait=0;f.shy=2.5;f.way=wayTo(f,roomy(f,anywhere))}}
   else{f.wait=0;const want=Math.atan2(dx,dz),off=Math.abs(Math.atan2(Math.sin(want-f.face),Math.cos(want-f.face)));turnTo(f,want,dt*7);sp=.85*(WHO[f.k].v||1)*(off>.9?.1:1);const st=Math.min(d,sp*dt);f.x+=ux*st;f.z+=uz*st}}
  else{if(me<2&&f.near)turnTo(f,Math.atan2(player.x-f.x,player.z-f.z),dt*4);
   // you walk up close: they make room. While you furnish, everybody stays put
   if(me<.42&&f.shy<=0){f.shy=3;f.way=wayTo(f,roomy(f,nearest(f.x,f.z)))}
   else if(!editing&&(f.left-=dt)<=0){if(Math.random()<.8&&canUse(f)&&choose(f)){flow(f.b,f.g,dt);continue}f.near=Math.random()<.3&&indoors(player.x,player.z);const a=Math.random()*6.3;f.way=wayTo(f,roomy(f,f.near?nearest(player.x+Math.sin(a)*1.1,player.z+Math.cos(a)*1.1):anywhere));f.left=4}}
  sightB.center.set(f.x,.9,f.z);f.g.visible=!hide&&sightF.intersectsSphere(sightB);f.t+=dt*sp*3.6;if(f.g.visible){stride(dt,Math.abs(sp),f.b,f.t);if(f.stage)figure(f,dt)}f.g.position.set(f.gx??f.x,0,f.gz??f.z);f.g.rotation.y=f.yaw??f.face;if(f.dr&&f.g.visible)doorHand(f,f.g,dt);flow(f.b,f.g,dt)}}
// the People tab follows pets that come and go elsewhere: the shop, undo, another design
function drawHouse(){const k=state.items.filter(o=>CAT[o.t]?.pet).map(breed).join()+'|'+cast;if(k===houseKey)return;houseKey=k;if(chosen&&!livesHere(chosen))chosen='';drawWho()}
