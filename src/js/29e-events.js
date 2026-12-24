/* ---------- small events at home: smoke drifting in from a neighbour, and rain through an open window. One plays at a time, as eventOn; its tick() runs with the frame ---------- */
window.EVENTS_ON=true;
// the way over floors anyone can walk, corridor included: points about 25 cm apart, or null
function pathTo(a,b,near=.5){const s=.25,x0=Math.min(a[0],b[0])-14,z0=Math.min(a[1],b[1])-14,nx=Math.ceil((Math.abs(a[0]-b[0])+28)/s),nz=Math.ceil((Math.abs(a[1]-b[1])+28)/s),from=new Int32Array(nx*nz).fill(-1),ok=new Int8Array(nx*nz),at=(x,z)=>Math.round((z-z0)/s)*nx+Math.round((x-x0)/s),X1=i=>x0+i%nx*s,Z1=i=>z0+(i/nx|0)*s;
 const free=i=>ok[i]||(ok[i]=inWalk(X1(i),Z1(i))&&!colliders.some(q=>inBox(X1(i),Z1(i),q))?1:-1);const st=at(...a),q=[st];from[st]=st;let end=-1;
 for(let h=0;h<q.length&&end<0;h++){const i=q[h],x=i%nx,z=i/nx|0;if(Math.hypot(X1(i)-b[0],Z1(i)-b[1])<near){end=i;break}for(const[dx,dz]of[[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]]){const u=x+dx,v=z+dz,j=v*nx+u;if(u<0||v<0||u>=nx||v>=nz||from[j]>=0||free(j)<0||dx&&dz&&(free(i+dx)<0||free(i+dz*nx)<0))continue;from[j]=i;q.push(j)}}
 if(end<0)return null;const w=[];for(let i=end;i!==st;i=from[i])w.push([X1(i),Z1(i)]);return w.reverse()}
// the widest window of the living room: its middle, the way out of it, and its size
function bigWindow(){const R0=ROOMS[0].r;let b=null;for(const g of GLASS){const[x1,z1,x2,z2]=g.r,w=Math.max(x2-x1,z2-z1),across=x2-x1>z2-z1,cx=(x1+x2)/2,cz=(z1+z2)/2;for(const s of[-1,1]){const px=cx+(across?0:s*30),pz=cz+(across?s*30:0);if(R0.some(q=>px>q[0]&&px<q[2]&&pz>q[1]&&pz<q[3])&&(!b||w>b.w))b={w,x:X(cx),z:Z(cz),out:across?[0,-s]:[-s,0],len:w*S,sill:g.a,head:g.b,across}}}return b}
// a spot on the porch of a neighbour's door, in metres from the middle of the door; +z is into the home
const porchOf=u=>PORCH.find(g=>g.userData.u===u),atDoor=(u,x,y,z)=>{const t=three(u),g=porchOf(u);g.updateWorldMatrix(true,true);return g.localToWorld(new THREE.Vector3(X(t?705:906)+x,y,Z(t?262:268)+z))};
/* what the owner is asked to do, and what people say */
function task(icon,text){$('task').hidden=!text;if(text)$('task').firstElementChild.textContent=icon+' '+text}
function talk(name,text,choices){$('talk').hidden=!text;document.body.classList.toggle('talking',!!text);if(!text)return;$('talk').querySelector('b').textContent=name;$('talk').querySelector('p').textContent=text;const c=$('talkc');c.innerHTML='';for(const[t,f,go]of choices){const b=document.createElement('button');b.textContent=t;if(go)b.className='go';b.onclick=f;c.append(b)}}
const pickOf=l=>l[Math.random()*l.length|0];
startEvent=k=>{if(eventOn||!inPlay()||roam)return;if(view!=='third')setView('third');stroll=[];k==='smoke'?smokeHunt():rainIn()};
const stopEvent=()=>{const e=eventOn;eventOn=null;e?.end();task();talk();redraw=true};
$('taskx').onclick=stopEvent;
/* smoke */
const smokeTex=()=>cg('smokeT',()=>texCanvasRaw(128,128,x=>{const r=rng(5);for(let i=0;i<26;i++){const X0=64+(r()-.5)*56,Y0=64+(r()-.5)*56,k=10+r()*24,q=x.createRadialGradient(X0,Y0,0,X0,Y0,k);q.addColorStop(0,'rgba(255,255,255,.2)');q.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=q;x.fillRect(0,0,128,128)}}));
const smokeMs=()=>cg('smokeM',()=>Array.from({length:6},(_,i)=>new THREE.SpriteMaterial({map:smokeTex(),color:'#9ea4a8',transparent:true,opacity:.36+i%3*.09,depthWrite:false,rotation:i*1.05})));
// puffs along a line of [x, y, z]; they drift slowly the way the smoke came
function puffs(L,every,R){const g=new THREE.Group(),M0=smokeMs(),r=Math.random;for(let i=0;i<L.length;i+=every){const[x,y,z]=L[i],s=new THREE.Sprite(M0[i%6]),k=R*(.7+r()*.8);s.scale.set(k,k,1);s.position.set(x+(r()-.5)*R*.5,y+(r()-.5)*R*.6,z+(r()-.5)*R*.5);s.userData={p:s.position.clone(),a:r()*6,k};g.add(s)}return g}
function drift(g,t){for(const s of g.children){const u=s.userData,d=Math.hypot(u.p.x-player.x,u.p.z-player.z);s.visible=d<15&&(d>.9||view==='third');s.position.set(u.p.x+Math.sin(t*.5+u.a)*.13,u.p.y+Math.sin(t*.7+u.a*2)*.09,u.p.z+Math.cos(t*.45+u.a)*.13);const k=u.k*(1+.13*Math.sin(t*.6+u.a));s.scale.set(k,k,1)}}
const redPlate=()=>{const m=new THREE.Mesh(new THREE.PlaneGeometry(.7,.27),new THREE.MeshStandardMaterial({map:texCanvas(384,148,x=>{x.fillStyle='#b3202a';x.fillRect(0,0,384,148);x.strokeStyle='#fff';x.lineWidth=5;x.strokeRect(9,9,366,130);x.fillStyle='#fff';x.font='700 72px Helvetica,Arial,sans-serif';x.textAlign='center';x.fillText('#99-999',192,100)}),roughness:.4}));if(mir<0)m.scale.x=-1;return m};
// who opens the door: made-up people, [look, first words, sorry]
const SMOKERS=[[[1,{7:2,8:1,3:7}],'Yes? Oh… is it my smoke?','So sorry! I didn’t know it went into your home.'],[[1,{7:4,8:4,0:176,1:1}],'Hello! Everything okay?','Aiyo, paiseh! I’ll put it out now.'],[[0,{7:3,8:5,2:3}],'Hi neighbour, can I help?','Sorry ah! I’ll stop, I promise.']];
async function smokeHunt(){const W=bigWindow(),mine=three(unit)?[705,262]:[906,268],door=[X(mine[0]),Z(mine[1])-.7];
 const cam0=[player.pitch,player.dist];player.pitch=.3;player.dist=Math.min(player.dist,innerWidth<innerHeight?5:4.2);
 const E={t:0,step:'follow',g:new THREE.Group(),pins:[]};eventOn=E;scene.add(E.g);const from=storey,persona=pickOf(SMOKERS);
 // other homes on this storey that can be walked to, nearest first; one of the closest four
 const doors=()=>PORCH.map(g=>g.userData.u).filter(u=>u!==unit).map(u=>{const p=atDoor(u,0,0,-1.1);return{u,p,d:Math.hypot(p.x-door[0],p.z-door[1])}}).sort((a,b)=>a.d-b.d);
 const lay=(a,b,first)=>{const w=pathTo(a,b);if(!w)return null;const L=w.map(([x,z],i)=>[x,1.45+.25*Math.sin(i*.35),z]);if(first&&W){const o=W.out;L.unshift([W.x+o[0]*1.2,1.9,W.z+o[1]*1.2],[W.x+o[0]*.5,1.75,W.z+o[1]*.5],[W.x-o[0]*.2,1.75,W.z-o[1]*.2])}E.path=w;E.line&&E.g.remove(E.line);E.line=puffs(L,2,.6);E.g.add(E.line);return w};
 const start=W?[W.x-W.out[0]*.9,W.z-W.out[1]*.9]:[player.x,player.z];
 // by the lift: up or down one storey
 const lift=()=>{const h=toHome(LOB.x,LOB.z);return B5?h:toHome(LOB.x,LOB.z)};
 let goal=null;const l=doors().slice(0,4);const byLift=topOf(unit)>3&&Math.random()<.4;
 if(byLift&&lay(start,lift(),true)){E.lift=true;goal=lift()}else for(const q of l.sort(()=>Math.random()-.5))if(lay(start,[q.p.x,q.p.z],true)){goal=[q.p.x,q.p.z];E.u=q.u;break}
 E.end=()=>{[player.pitch,player.dist]=cam0;E.pins.forEach(dropPin);E.g.traverse(o=>{if(o.material?.map&&o.userData.own2)o.material.dispose()});scene.remove(E.g);if(E.man)scrap(E.man.g);if(storey!==from){ride(from,()=>{const h=lift();if(!inHome(player.x,player.z)){player.x=h[0];player.z=h[1]}})}};
 if(!goal){stopEvent();return}
 task('💨','Smoke is coming in. Follow it!');
 const guide=addPin('👣',0,1.2,0,()=>{stroll=E.path.slice(E.i||0,(E.i||0)+16).filter((_,i,a)=>i%4===3||i===a.length-1)},'Walk along the smoke');guide.show=()=>E.step==='follow';E.pins.push(guide);
 const plateAt=u=>{const p=atDoor(u,0,2.39,-.14),f=atDoor(u,0,2.39,-3).sub(p),r=redPlate();r.position.copy(p);r.rotation.y=Math.atan2(f.x,f.z);r.userData.own2=1;E.g.add(r);E.ry=r.rotation.y;const b=atDoor(u,.3,1.35,-.5);const k=addPin('🔔',b.x,1.35,b.z,()=>knock(u),'Knock');k.show=()=>E.step==='door';E.pins.push(k)};
 if(!E.lift)plateAt(E.u);else{const k=addPin('🛗',goal[0],1.6,goal[1],()=>{const to=storey>=topOf(unit)?storey-1:storey+1;task('🛗',to>storey?'Going up…':'Going down…');E.step='ride';ride(to,()=>{if(eventOn!==E)return;const h=lift();player.x=h[0];player.z=h[1];dropPin(k);for(const q of doors().sort(()=>Math.random()-.5).slice(0,6))if(lay(h,[q.p.x,q.p.z])){E.u=q.u;goal=[q.p.x,q.p.z];plateAt(q.u);E.step='follow';E.lift=false;E.i=0;task('💨','It is on this floor!');return}stopEvent()})},'Take the lift');k.show=()=>E.step==='lift';E.pins.push(k)}
 async function knock(u){E.step='wait';task();const l=newYou(persona[0][0]);for(const k in persona[0][1])l[k]=persona[0][1][k];const p=await makePerson('me',l);if(eventOn!==E||!p){if(p)scrap(p.g);return}dress(p,l);const n=atDoor(u,-.05,0,-.42),g=new THREE.Group();g.add(p.g);g.position.set(n.x,0,n.z);g.rotation.y=E.ry;E.g.add(g);p.room=1;E.man=p;bringIn(g);E.say='lit';E.line.visible=false;const a=atDoor(u,-.3,1.2,-.62),up=Array.from({length:12},(_,i)=>[a.x,1.2+i*.11,a.z]);E.own=puffs(up,1,.26);E.g.add(E.own);
  // stand in front of the door and look at each other
  const me=atDoor(u,.15,0,-1.45);player.x=me.x;player.z=me.z;player.target=null;stroll=[];player.face=E.ry+Math.PI;player.yaw=E.ry-.62;player.pitch=.13;player.dist=innerWidth<innerHeight?5.2:3.6;
  const sorry=()=>{E.say='sorry';E.g.remove(E.own);const box1=wrapped(.3,.2,.24),b=atDoor(u,-.05,.98,-.8);box1.position.copy(b);box1.rotation.y=E.ry;E.g.add(box1);talk('Neighbour',persona[2]+' Please take this.',[['📦 Thank you!',async()=>{talk();try{const r=await doneJob('smoke','from your neighbour'),n=r.won?r.waiting.findLast(q=>q.sender==='smoke'):null;E.g.remove(box1);stopEvent();if(n)setTimeout(()=>openParcel(n.n),r.points&&!$('lvup').hidden?1800:500);else toast('The air is fresh again')}catch(e){toast(e.message);stopEvent()}},1]])};
  talk('Neighbour',persona[1],[['🙏 Could you smoke somewhere else?',sorry,1],['💨 The smoke comes into my home',sorry]])}
 E.tick=dt=>{E.t+=dt;redraw=true;if(E.line?.visible)drift(E.line,E.t);if(E.own?.parent)drift(E.own,E.t*2);
  if(E.man){stride(dt,0,E.man,0);if(E.say)for(const s of E.say==='sorry'?['l','r']:['r']){if(E.man.B['upperarm_'+s]){bend(E.man.B['upperarm_'+s],E.man.hang[s][0],-.45);elbow(E.man,s,E.say==='sorry'?-1.15:-1.5)}}}
  if(E.step==='follow'){let b=1e9,i0=0;E.path.forEach(([x,z],i)=>{const d=(x-player.x)**2+(z-player.z)**2;if(d<b){b=d;i0=i}});E.i=i0;const n=Math.min(E.path.length-1,i0+10),[x,z]=E.path[n];guide.x+=(x-guide.x)*Math.min(1,dt*4);guide.z+=(z-guide.z)*Math.min(1,dt*4);if(!E.set){guide.x=x;guide.z=z;E.set=1}
   // the camera comes round behind whoever is walking
   if(!drag&&(player.target||joy.x||joy.y)){const a=Math.atan2(player.x-guide.x,player.z-guide.z)-player.yaw;player.yaw+=Math.atan2(Math.sin(a),Math.cos(a))*Math.min(1,dt*1.4)}
   if(Math.hypot(goal[0]-player.x,goal[1]-player.z)<1.7){stroll=[];player.target=null;if(E.lift){E.step='lift';task('🛗','It goes to another floor')}else{E.step='door';task('🔔','Here it is. Knock!')}}}}}
// the lift: the picture fades while the storey outside is built again
let liftHome=0;
function ride(n,then){const v=$('fade');v.hidden=false;v.textContent='🛗 '+String(n).padStart(2,'0');requestAnimationFrame(()=>v.classList.add('on'));setTimeout(()=>{liftHome=liftHome&&n===liftHome?0:liftHome||storey;setStorey(n);then?.();whenBuilt(()=>{v.classList.remove('on');setTimeout(()=>{v.hidden=true},500)})},700)}
function rainIn(){}
