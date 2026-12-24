/* ---------- out in the corridor: walk along it, take the lift, knock on a door. A door is marked only when its owner accepted you as a friend and has it open now (GET doors); every other door gets the same answer, made up here, so the server is never asked about it ---------- */
const doorSpots=new Map();let doorsFor='';
// the middle of a door, and a free place to stand in front of it
function doorSpot(u){const k=storey+'|'+unit+'|'+mir;if(doorsFor!==k){doorsFor=k;doorSpots.clear()}let q=doorSpots.get(u);if(!q){const d=atDoor(u,0,0,0),l=[[.3,-1.2],[-.3,-1.2],[0,-1.25],[0,-1.5],[0,-1]].map(([x,z])=>atDoor(u,x,0,z)),p=l.find(p=>inWalk(p.x,p.z)&&!colliders.some(c=>inBox(p.x,p.z,c)))||l[0];doorSpots.set(u,q={x:d.x,z:d.z,at:[p.x,p.z]})}return q}
const liftAt=()=>toHome(LOB.x,LOB.z),strideAlong=w=>{player.target=null;stroll=w.filter((_,i)=>i%4===3||i===w.length-1)},houseNo=(n,u)=>'#'+String(n).padStart(2,'0')+'-'+u;
// can this storey of this block be shown from the home on screen, and is it not that very home
const walkable2=d=>READY.includes(d.unit)&&d.storey<=topOf(unit)&&!(d.unit===unit&&d.storey===(liftHome||storey));
const fadeTo=t=>{const v=$('fade');v.hidden=false;v.textContent=t;requestAnimationFrame(()=>v.classList.add('on'))},fadeOff=()=>whenBuilt(()=>{$('fade').classList.remove('on');setTimeout(()=>{if(!$('fade').classList.contains('on'))$('fade').hidden=true},500)});
const faceIt=(x,z)=>{player.face=Math.atan2(x-player.x,z-player.z)+(view==='first'?Math.PI:0)};
// where the camera has room behind somebody, so that no home comes between: it tries a few turns around yaw and gives [yaw, distance]
let blocks=[],blocksFor='';
function roomBehind(x,z,yaw,want,turns=[0,.3,-.3,.6,-.6,.9,-.9,1.2,-1.2,1.6,-1.6],see){const k=storey+'|'+unit+'|'+mir+'|'+!!liftHome;if(blocksFor!==k){blocksFor=k;const t=UNIT[unit][2]*D2R;blocks=solids().map(o=>{const[a,b]=toHome(o.x,o.z);return{x:a,z:b,a:(o.a-t)*mir,hl:o.hl*FIT,hw:o.hw*FIT}})}
 let best=[yaw,1.5],top=-9;for(const o of turns){const u=Math.sin(yaw+o),v=Math.cos(yaw+o);let d=.3;while(d<want&&!blocks.some(q=>inObb(q,x+u*(d+.3),z+v*(d+.3),.12)))d+=.15;let n=d-Math.abs(o-turns[0])*.9;
  // and the door itself has to be in sight from there
  if(see){const X0=x+u*d,Z0=z+v*d;for(let i=0;i<=8;i++){const t=i/8;if(blocks.some(q=>inObb(q,X0+(see[0]-X0)*t,Z0+(see[1]-Z0)*t,.05))){n-=4;break}}}if(n>top){top=n;best=[yaw+o,Math.max(1.3,d)]}}return best}
// at: come back out beside this door, after a visit
function stepOut(at){if(!inPlay()||calling||duel||eventOn)return false;if(!showCtx||!ctxBuilt){toast(showCtx?'One moment, the corridor is still being built':'Turn on Surroundings first');return false}
 if(roam||view==='top')setView('third');setDrawer(false);openToday(false);if(measuring)setMeasure(false);const cam0=[player.pitch,player.dist],home0=unit,E=eventOn={hall:true,far:innerWidth<innerHeight?5.4:4.6,list:[],marks:[],pins:[],n:0,ask:0,then:0,floor:storey,out:false};player.pitch=.36;
 const near=addPin('🔔',0,1.35,0,()=>knockOn(E.near),'Knock');near.show=()=>!!E.near&&!E.busy;E.pins.push(near);
 const lift=addPin('🛗',0,1.5,0,()=>openLift(true),'Take the lift');lift.show=()=>Math.hypot(lift.x-player.x,lift.z-player.z)<9;E.pins.push(lift);
 E.friendAt=u=>E.list.find(d=>d.unit===u&&d.storey===storey&&walkable2(d));
 // names over the doors that are open to you on this storey
 E.mark=()=>{for(const m of E.marks){dropPin(m.pin);m.el.remove()}E.marks=E.list.filter(d=>d.storey===storey&&walkable2(d)).map(d=>{const q=doorSpot(d.unit),el=tagFor((awake.includes(d.id)?'🟢 ':'')+d.name),pin=addPin('🔔',q.x+(q.at[0]-q.x)*.3,1.35,q.z+(q.at[1]-q.z)*.3,()=>knockOn(d.unit),'Knock on '+d.name+'’s door');pin.show=()=>!E.busy;return{d,q,el,pin}});[lift.x,lift.z]=liftAt();drawHall()};
 E.look=async()=>{try{const l=(await home('doors')).doors;if(eventOn!==E||E.busy)return;const k=JSON.stringify(l)+awake;if(k!==E.key){E.key=k;E.list=l;E.mark();if(!$('liftp').hidden)drawLift()}}catch(e){}};
 // beside a door: seen over the shoulder, with the door in the middle of the picture
 E.face=u=>{const q=doorSpot(u);faceIt(q.x,q.z);if(view!=='third')return;const mx=(player.x*.45+q.x*.55),mz=(player.z*.45+q.z*.55),a=Math.atan2(player.x-q.x,player.z-q.z);E.cam=roomBehind(player.x,player.z,a+.5,E.far*.8,[0,-1,.35,-1.35,-.25,-.75,-.5],[q.x+(q.at[0]-q.x)*.12,q.z+(q.at[1]-q.z)*.12]);look3={x:mx,z:mz,px:player.x,pz:player.z,free:true}};
 E.draw=()=>{for(const m of E.marks)pin(m.el,!E.busy&&view!=='top',m.pin.x,1.66,m.pin.z)};
 E.end=()=>{[player.pitch,player.dist]=cam0;for(const m of E.marks){dropPin(m.pin);m.el.remove()}E.pins.forEach(dropPin);E.shutDoor?.();$('hallbar').hidden=$('liftp').hidden=true;step.visible=true;stroll=[];player.target=look3=null;
  if(unit!==home0||storey!==E.floor){if(liftHome){liftHome=0;setWalk();rebuildOutside()}persistUI();return}
  // called home from far away: in through your own door
  if(liftHome||!indoors(player.x,player.z)){fadeTo('🏠');const n=liftHome;liftHome=0;if(n)setStorey(n);const[x,z]=doorAt();Object.assign(player,{x,z:z+.6,face:0,yaw:Math.PI-.5});Object.assign(glide,{x:player.x,z:player.z,t:0});standClear();setTimeout(fadeOff,350)}};
 E.tick=dt=>{E.n+=dt;if(!canPlay()||!playing||editing||roam||duel||unit!==home0||storey!==E.floor)return stopEvent();
  step.visible=!liftHome;const inn=!liftHome&&indoors(player.x,player.z);if(!inn){if(!E.out)E.cam=roomBehind(player.x,player.z,player.face,E.far*.85,[0,.5,-.5,.9,-.9]);E.out=true}else if(E.out)return stopEvent();
  if((E.ask-=dt)<0){E.ask=30;E.look()}
  if(press.walked){stroll=[];E.then=E.to=0}
  // round each bend without stopping, with the camera coming round behind
  if(stroll.length&&player.target&&Math.hypot(player.target.x-player.x,player.target.z-player.z)<.55){const[x,z]=stroll.shift();player.target={x,z}}
  if(player.target&&view==='first'){const a=Math.atan2(player.x-player.target.x,player.z-player.target.z)-player.face;player.face+=Math.atan2(Math.sin(a),Math.cos(a))*Math.min(1,dt*4)}
  else if(view==='third'&&E.out){if(stroll.length&&(E.eye=(E.eye||0)-dt)<0){E.eye=.35;E.cam=roomBehind(player.x,player.z,player.face+Math.PI,E.far)}
   if(drag||press.walked)E.cam=null;if(press.walked)player.dist+=(Math.min(E.far,roomBehind(player.x,player.z,player.yaw,E.far,[0])[1])-player.dist)*Math.min(1,dt*3);
   if(E.cam){const a=E.cam[0]-player.yaw,k=Math.min(1,dt*2.6);player.yaw+=Math.atan2(Math.sin(a),Math.cos(a))*k;player.dist+=(E.cam[1]-player.dist)*k}}
  if(E.then&&!stroll.length&&!player.target){const u=E.then,q=doorSpot(u);E.then=0;if(Math.hypot(q.at[0]-player.x,q.at[1]-player.z)<.9)knockOn(u)}
  // arrived where a name was picked in the lift
  if(E.to&&!stroll.length&&!player.target){const u=E.to,q=doorSpot(u);E.to=0;if(Math.hypot(q.at[0]-player.x,q.at[1]-player.z)<.9)E.face(u)}
  if((E.f=(E.f||0)+1)%10===1){let b=2.2,u=0;if(E.out)for(const g of PORCH){const k=g.userData.u;if(k===unit&&!liftHome||E.friendAt(k))continue;const q=doorSpot(k),d=Math.hypot(q.at[0]-player.x,q.at[1]-player.z);if(d<b){b=d;u=k}}E.near=u;if(u){const q=doorSpot(u);near.x=q.x+(q.at[0]-q.x)*.3;near.z=q.z+(q.at[1]-q.z)*.3}}
  E.swing?.(dt)};
 if(at){if(at.storey!==storey&&at.storey<=topOf(unit)){liftHome=storey;setStorey(at.storey);E.floor=storey}E.out=true;const q=doorSpot(READY.includes(at.unit)&&porchOf(at.unit)?at.unit:unit);[player.x,player.z]=q.at;player.target=null;E.face(at.unit===unit||porchOf(at.unit)?at.unit:unit);avatar.rotation.y=player.face;if(E.cam)[player.yaw,player.dist]=E.cam;Object.assign(glide,{x:player.x,z:player.z,t:0})}
 else{const q=doorSpot(unit),w=pathTo([player.x,player.z],q.at,.4);if(w)strideAlong(w);else{[player.x,player.z]=q.at}}
 E.mark();redraw=true;return true}
/* knocking. Someone who may come in sees the door open, everybody else hears nothing */
async function knockOn(u){const E=eventOn;if(!E?.hall||!u||E.busy||leaving)return;wakeBand();band.off=bandOff;const q=doorSpot(u);
 if(Math.hypot(q.at[0]-player.x,q.at[1]-player.z)>.9){const w=pathTo([player.x,player.z],q.at,.4);if(w?.length){strideAlong(w);E.then=u}return}
 E.busy=true;stroll=[];player.target=null;E.face(u);knocks();if(person&&!person.cat)person.wave=.7;navigator.vibrate?.([30,120,30]);const d=E.friendAt(u),wait=pause(1500);let v=null;if(d)try{v=await home('visit',{id:d.id})}catch(e){E.ask=0}await wait;if(eventOn!==E)return;
 if(!v){E.busy=false;toast('Nobody answers');return}
 toast(awake.includes(d.id)?'🟢 '+d.name+' is home':d.name+'’s door is open');openGate(E,u);await pause(1300);if(eventOn!==E)return;fadeTo('🚪');await pause(450);if(eventOn===E)goIn(d.id,v,{unit:u,storey})}
// the gate swings out on its hinges, and the hall behind it is lit
function openGate(E,u){const o=atDoor(u,0,0,0),f=atDoor(u,0,0,-3).sub(o),ga=porchOf(u)?.userData.gate,m=new THREE.Mesh(new THREE.PlaneGeometry(1,2.11),new THREE.MeshBasicMaterial({map:texCanvas(200,422,hallway)})),g=new THREE.Group();g.position.copy(o);g.rotation.y=Math.atan2(f.x,f.z);g.scale.set(1/FIT,1,1/FIT);m.position.set(0,1.055,.045);g.add(m);scene.add(g);let t=0;
 E.swing=dt=>{redraw=true;t=Math.min(1,t+dt/1.1);const a=1.8*t*t*(3-2*t),c=Math.cos(a),n=Math.sin(a);if(ga){ga.rotation.y=a;ga.position.set(-.5+.5*c-.075*n,0,-.075-.5*n+.075*c)}};
 E.shutDoor=()=>{E.swing=E.shutDoor=null;ga?.position.set(0,0,0);ga?.rotation.set(0,0,0);m.geometry.dispose();m.material.map.dispose();m.material.dispose();g.removeFromParent()}}
/* the lift: friends by storey, and homes open to everyone, whose number stays unknown */
function drawHall(){$('hallbar').hidden=false;$('hallbar').innerHTML=`<button data-h="lift" aria-label="Take the lift. You are on storey ${storey}">🛗 ${String(storey).padStart(2,'0')}</button><button data-h="home" aria-label="Go home">🏠</button>`}
function openLift(on){$('liftp').hidden=!on;if(on)drawLift()}
function drawLift(){const E=eventOn;if(!E?.hall)return;const look=id=>hood.find(n=>n.id===id)?.look,row=(id,name,no,b)=>`<div class="who">${faceOf(look(id))}<div><b>${esc(name)}</b><small>${awake.includes(id)?'🟢 ':''}${no}</small></div><button data-h="go" data-id="${id}" class="on">${b}</button></div>`,open=hood.filter(n=>n.open&&!E.list.some(d=>d.id===n.id));
 $('liftp').innerHTML=`<div class="row"><h3>🛗 Storey ${storey}</h3><button data-h="x" aria-label="Close">✕</button></div>`+[...E.list].sort((a,b)=>b.storey-a.storey||a.unit-b.unit).map(d=>row(d.id,d.name,houseNo(d.storey,d.unit),walkable2(d)&&d.storey===storey?'🚶 Walk':'🛗 '+String(d.storey).padStart(2,'0'))).join('')
 +(open.length?'<h2>Open to everyone</h2>'+open.map(n=>row(n.id,n.name,'','🚪 Visit')).join(''):'')+(E.list.length||open.length?'':'<p class="none">No open homes yet</p>')+`<div class="grp">${liftHome?`<button data-h="home">🏠 ${String(liftHome).padStart(2,'0')}</button>`:''}<button data-h="ask">👋 Neighbours</button></div>`;fillFaces($('liftp'))}
async function goTo(id){const E=eventOn,d=E.list.find(q=>q.id===id);openLift(false);if(E.busy)return;
 if(d&&walkable2(d)){const u=d.unit;if(d.storey===storey){const w=pathTo([player.x,player.z],doorSpot(u).at,.4);E.to=u;if(w?.length)strideAlong(w);return}
  E.busy=true;ride(d.storey,()=>{if(eventOn!==E)return;E.floor=storey;E.busy=false;E.out=true;const to=doorSpot(u).at,w=pathTo(liftAt(),to,.4)||[to],i=Math.max(0,w.length-20);[player.x,player.z]=w[i];strideAlong(w.slice(i+1));E.to=u;const n=w[i+2]||to;faceIt(...n);avatar.rotation.y=player.face;[player.yaw,player.dist]=E.cam=roomBehind(player.x,player.z,Math.atan2(player.x-n[0],player.z-n[1]),E.far);Object.assign(glide,{x:player.x,z:player.z,t:0});E.mark()});return}
 // the other block, or a storey above the top of this one: the lift opens at their door
 E.busy=true;try{const v=await home('visit',{id});if(eventOn!==E)return;fadeTo('🛗');await pause(700);if(eventOn===E)goIn(id,v,{unit,storey:liftHome||storey})}catch(e){E.busy=false;E.ask=0;toast(e.message)}}
const hallTap=e=>{const b=e.target.closest('button'),E=eventOn;if(!b||!E?.hall)return;const h=b.dataset.h;if(h==='x')openLift(false);else if(h==='lift')openLift($('liftp').hidden);else if(h==='go')goTo(b.dataset.id);else if(h==='ask'){openLift(false);setDrawer(true,'hood')}
 else if(h==='home'){openLift(false);if(E.busy)return;const[x,z]=doorAt(),w=liftHome?null:pathTo([player.x,player.z],[x,z+.9],.4);if(w&&w.length<40)strideAlong(w);else stopEvent()}};
$('hallbar').onclick=$('liftp').onclick=hallTap;
{const[x,z]=doorAt();addPin('🚪',x,1.3,z+.2,()=>stepOut(),'Out to the corridor').show=()=>!eventOn&&showCtx&&ctxBuilt}
// back from a visit: out in front of the door that was knocked on
if(!VISIT){let at=null;try{at=JSON.parse(sessionStorage.getItem('hall'));sessionStorage.removeItem('hall')}catch(e){}
 if(at){fadeTo('🚪');const t0=Date.now(),wait=setInterval(()=>{const late=Date.now()-t0>20000;if(!late&&!(drawn&&inPlay()&&ctxBuilt&&PORCH.length&&built()))return;clearInterval(wait);if(!late&&!eventOn)stepOut(at);fadeOff()},200)}}
