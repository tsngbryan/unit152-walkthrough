/* ---------- small events at home: smoke drifting in from a neighbour, and rain through an open window. One plays at a time, as eventOn; its tick() runs with the frame ---------- */
window.EVENTS_ON=true;
// the way over floors anyone can walk, corridor included: points about 25 cm apart, or null
function pathTo(a,b,near=.5){const s=.25,x0=Math.min(a[0],b[0])-14,z0=Math.min(a[1],b[1])-14,nx=Math.ceil((Math.abs(a[0]-b[0])+28)/s),nz=Math.ceil((Math.abs(a[1]-b[1])+28)/s),from=new Int32Array(nx*nz).fill(-1),ok=new Int8Array(nx*nz),at=(x,z)=>Math.round((z-z0)/s)*nx+Math.round((x-x0)/s),X1=i=>x0+i%nx*s,Z1=i=>z0+(i/nx|0)*s;
 // furniture right where it starts does not count
 const free=i=>ok[i]||(ok[i]=inWalk(X1(i),Z1(i))&&!colliders.some(q=>inBox(X1(i),Z1(i),q))||Math.hypot(X1(i)-a[0],Z1(i)-a[1])<1.4&&inHome(X1(i),Z1(i))?1:-1);const st=at(...a),q=[st];from[st]=st;let end=-1;
 for(let h=0;h<q.length&&end<0;h++){const i=q[h],x=i%nx,z=i/nx|0;if(Math.hypot(X1(i)-b[0],Z1(i)-b[1])<near){end=i;break}for(const[dx,dz]of[[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]]){const u=x+dx,v=z+dz,j=v*nx+u;if(u<0||v<0||u>=nx||v>=nz||from[j]>=0||free(j)<0||dx&&dz&&(free(i+dx)<0||free(i+dz*nx)<0))continue;from[j]=i;q.push(j)}}
 if(end<0)return null;const w=[];for(let i=end;i!==st;i=from[i])w.push([X1(i),Z1(i)]);return w.reverse()}
// the widest window of the living room: its middle, the way out of it, and its size
function bigWindow(){const R0=ROOMS[0].r;let b=null;for(const g of GLASS){const[x1,z1,x2,z2]=g.r,w=Math.max(x2-x1,z2-z1),across=x2-x1>z2-z1,cx=(x1+x2)/2,cz=(z1+z2)/2;for(const s of[-1,1]){const px=cx+(across?0:s*30),pz=cz+(across?s*30:0);if(R0.some(q=>px>q[0]&&px<q[2]&&pz>q[1]&&pz<q[3])&&(!b||w>b.w))b={w,x:X(cx),z:Z(cz),out:across?[0,-s]:[-s,0],len:w*S,sill:g.a,head:g.b,across}}}return b}
// a spot on the porch of a neighbour's door, in metres from the middle of the door; +z is into the home
// a lit hall seen through an open door: floor, walls, a lamp and a picture at the far end
function hallway(x){const q=(c,p)=>{x.fillStyle=c;x.beginPath();p.forEach(([a,b],i)=>i?x.lineTo(a,b):x.moveTo(a,b));x.fill()},g=(a,b,X0,Y0,X1,Y1)=>{const o=x.createLinearGradient(X0,Y0,X1,Y1);o.addColorStop(0,a);o.addColorStop(1,b);return o};
 q('#f3e6cf',[[0,0],[200,0],[200,422],[0,422]]);q(g('#9c7448','#c79a66',0,422,0,300),[[0,422],[200,422],[142,296],[58,296]]);q(g('#cdbb9d','#eadbc0',0,0,58,0),[[0,0],[58,96],[58,296],[0,422]]);q(g('#eadbc0','#c6b391',142,0,200,0),[[200,0],[142,96],[142,296],[200,422]]);q('#fbf3e2',[[0,0],[200,0],[142,96],[58,96]]);q('#efe1c6',[[58,96],[142,96],[142,296],[58,296]]);
 q('#6d5136',[[78,140],[122,140],[122,186],[78,186]]);q('#a9b89a',[[82,144],[118,144],[118,182],[82,182]]);q('#7a5a3c',[[70,262],[130,262],[130,296],[70,296]]);q('#fffbe9',[[84,40],[116,40],[110,54],[90,54]]);const r=x.createRadialGradient(100,48,4,100,48,130);r.addColorStop(0,'#fff6d8c0');r.addColorStop(1,'#fff6d800');x.fillStyle=r;x.fillRect(0,0,200,422);x.strokeStyle='#4b3828';x.lineWidth=6;x.strokeRect(0,0,200,428)}
// down on the knees (k, 0 to 1) and forehead to the floor (b, 0 to 1). The lengths are measured once, standing
function kowtow(p,k,b){const B=p.B,at=n=>B[n].getWorldPosition(new THREE.Vector3());const L=p.legs||=(()=>{const h=at('pelvis'),t=at('thigh_l'),c=at('calf_l'),f=at('foot_l');return{up:(h.y-t.y)/p.k,t:t.distanceTo(c)/p.k,c:c.distanceTo(f)/p.k,f:f.y/p.k}})();
 const s=v=>v*v*(3-2*v);k=s(k);b=s(b)*k;const fi=1.12*k,shin=1.5*k,lean=.12*k+.95*b;
 B.pelvis.position.y=L.up*Math.cos(lean)+L.t*Math.cos(fi)+Math.max(.055/p.k*k+L.f*(1-k)*0,L.c*Math.cos(shin)+L.f*(1-.45*k));B.pelvis.rotation.x=lean;B.spine_02.rotation.x=.12*b;B.spine_01.rotation.x=.3*b;B.spine_03.rotation.x=.3*b;B.neck_01.rotation.x=.12*k+.1*b;B.head.rotation.x=.15*k;
 for(const d of['l','r']){const h=p.hang[d];bend(B['thigh_'+d],h[2],-fi-lean);bend(B['calf_'+d],h[3],fi+shin);bend(B['foot_'+d],h[4],.95*k);bend(B['upperarm_'+d],h[0],-.55*k-2.15*b);elbow(p,d,-.12-.45*k*(1-b))}}
// the smoker's gate: a ribbed steel sheet that keeps a dent wherever it is hit. Its front is +z
const HITS=20;
function steelGate(){const g=new THREE.Group(),leaf=new THREE.Group(),m=new THREE.MeshStandardMaterial({color:'#8d9fa8',metalness:.4,roughness:.38,envMapIntensity:1,side:THREE.DoubleSide}),fr=M('#3b474e',{metalness:.45,roughness:.42,envMapIntensity:.7}),W=.94,T=2,q=new THREE.PlaneGeometry(W,T,60,64),P=q.attributes.position,base=new Float32Array(P.count),dents=[];
 for(let i=0;i<P.count;i++)base[i]=.007*Math.min(1,Math.max(-1,Math.sin(P.getX(i)*Math.PI*2/.117)*2.2));
 const sheet=new THREE.Mesh(q,m);sheet.position.set(0,1.05,0);sheet.castShadow=sheet.receiveShadow=true;leaf.position.z=.115;leaf.add(sheet);g.add(leaf);for(const x of[-.485,.485])box(g,.045,2.08,.05,fr,x,1.05,.115);for(const y of[.03,2.07])box(g,1.015,.045,.05,fr,0,y,.115);const lk=new THREE.Group();lk.position.set(.4,1.05,.025);leaf.add(lk);box(lk,.07,.2,.03,fr,0,0,0);box(lk,.018,.13,.03,M('#c9ced1',{metalness:.8,roughness:.25}),0,0,.03);
 // behind it: the home's own hall, lit, as a picture in the doorway
 const hall=new THREE.Mesh(new THREE.PlaneGeometry(1,2.11),new THREE.MeshBasicMaterial({map:texCanvas(200,422,hallway)}));hall.position.set(0,1.055,.045);hall.visible=false;g.add(hall);
 // each dent pushes the sheet in, with a small rim around it; together they stop short of the wooden door
 const shape=()=>{for(let i=0;i<P.count;i++){const x=P.getX(i),y=P.getY(i);let d=0;for(const e of dents){const r2=((x-e.x)**2+(y-e.y)**2)/(e.r*e.r);if(r2<9)d+=e.d*e.k*(Math.exp(-r2)-.22*Math.exp(-((Math.sqrt(r2)-1.7)**2)*3))}const edge=Math.min(1,(W/2-Math.abs(x))/.06,(T/2-Math.abs(y))/.06);P.setZ(i,base[i]*(1-Math.min(.6,Math.abs(d)*8))-edge*.095*Math.tanh(d/.095))}P.needsUpdate=true;q.computeVertexNormals()};
 shape();let jolt=0,t=0;Object.assign(g.userData,{sheet,dents,hit(x,y){dents.push({x:Math.max(-.42,Math.min(.42,x)),y:Math.max(-.94,Math.min(.94,y)),r:.1+Math.random()*.05,d:.055+Math.random()*.02,k:.2,t:0});jolt=1},
  tick(dt){t+=dt;let go=false;for(const e of dents)if(e.t<.3){e.t+=dt;go=true;e.k=e.t<.06?1.7*e.t/.06:1+.7*Math.exp(-(e.t-.06)*18)*Math.cos((e.t-.06)*50)}if(go)shape();jolt=Math.max(0,jolt-dt*3.5);g.position.x=g.userData.x+Math.sin(t*85)*.009*jolt;g.rotation.z=Math.sin(t*70)*.004*jolt},
  // the hinges go on the side s (-1 or 1), the lock on the other
  hang(s){leaf.position.x=s*.485;sheet.position.x=-s*.485;lk.position.x=-s*.885;g.userData.s=s},swing(a){hall.visible=a>0;leaf.rotation.y=g.userData.s*a},drop(){q.dispose();m.dispose();hall.geometry.dispose();hall.material.map.dispose();hall.material.dispose()}});return g}
// where the camera can stand behind somebody in a narrow corridor: straight back if nothing is there, else the side with the most room, never inside your own home
function openView(x,z,yaw,want,turns=[0,.35,-.35,.7,-.7,1,-1]){let best=[yaw,1.6],top=-9;for(const o of turns){const a=yaw+o,u=Math.sin(a),v=Math.cos(a);eyeAt.set(x,1.2,z);eyeTo.set(u,.2,v).normalize();eyeRay.set(eyeAt,eyeTo);eyeRay.far=want+.3;eyeRay.camera=camera;eyeHit.length=0;eyeRay.intersectObject(ctx,true,eyeHit);let d=eyeHit.length?Math.min(...eyeHit.map(h=>h.distance))-.3:want;for(let k=.4;k<d+.3;k+=.1){const X2=x+u*k,Z2=z+v*k;if(indoors(X2,Z2)||wallMeshes.some(({userData:{box:q}})=>X2>q[0]-.05&&X2<q[2]+.05&&Z2>q[1]-.05&&Z2<q[3]+.05)){d=k-.3;break}}
  const n=d-Math.abs(o)*.6;if(n>top){top=n;best=[a,Math.max(1.6,d)]}if(d>=want)break}return best}
const porchOf=u=>PORCH.find(g=>g.userData.u===u),atDoor=(u,x,y,z)=>{const t=three(u),g=porchOf(u);g.updateWorldMatrix(true,true);return g.localToWorld(new THREE.Vector3(X(t?705:906)+x,y,Z(t?262:268)+z))};
/* what the owner is asked to do, and what people say */
function task(icon,text){$('task').hidden=!text;if(text)$('task').firstElementChild.textContent=icon+' '+text}
function talk(name,text,choices){$('talk').hidden=!text;document.body.classList.toggle('talking',!!text);if(!text)return;$('talk').querySelector('b').textContent=name;$('talk').querySelector('p').textContent=text;const c=$('talkc');c.innerHTML='';for(const[t,f,go]of choices){const b=document.createElement('button');b.textContent=t;if(go)b.className='go';b.onclick=f;c.append(b)}}
const pickOf=l=>l[Math.random()*l.length|0];
startEvent=k=>{if(eventOn?.hall)stopEvent();if(eventOn||!inPlay()||roam)return;if(view!=='third')setView('third');stroll=[];k==='smoke'?smokeHunt():rainIn()};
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
 E.end=()=>{[player.pitch,player.dist]=cam0;if(E.gate){$('gatebar').hidden=$('skip').hidden=true;document.body.classList.remove('scene');E.tag?.remove();ring.visible=!person?.chair;turn.visible=!!person?.chair;selfTag?.querySelector('p')?.remove();look3=null;E.gate.userData.drop();const q=porchOf(E.hide)?.userData.gate;if(q)q.visible=true}E.pins.forEach(dropPin);E.g.traverse(o=>{if(o.material?.map&&o.userData.own2){o.material.map.dispose();o.material.dispose()}});freeOwn(E.g);scene.remove(E.g);if(E.man)scrap(E.man.g);if(!E.back&&storey!==from){ride(from,()=>{const h=lift();if(!inHome(player.x,player.z)){player.x=h[0];player.z=h[1]}})}};
 if(!goal){stopEvent();return}
 task('💨','Smoke is coming in. Follow it!');
 const guide=addPin('👣',0,1.2,0,()=>{stroll=E.path.slice(E.i||0,(E.i||0)+16).filter((_,i,a)=>i%4===3||i===a.length-1)},'Walk along the smoke');guide.show=()=>E.step==='follow';E.pins.push(guide);
 const plateAt=u=>{const p=atDoor(u,0,2.39,-.14),f=atDoor(u,0,2.39,-3).sub(p),r=redPlate();r.position.copy(p);r.rotation.y=Math.atan2(f.x,f.z);r.userData.own2=1;E.g.add(r);E.ry=r.rotation.y;const o=atDoor(u,0,0,0),sg=E.gate=steelGate();sg.position.copy(o);sg.userData.x=o.x;sg.rotation.y=E.ry;sg.scale.set(1/FIT,1,1/FIT);E.g.add(sg);E.hide=u;const b=atDoor(u,.3,1.35,-.5);const k=addPin('🔔',b.x,1.35,b.z,()=>bang(u),'Knock');k.show=()=>E.step==='door';E.pins.push(k)};
 if(!E.lift)plateAt(E.u);else{const k=addPin('🛗',goal[0],1.6,goal[1],()=>{const to=storey>=topOf(unit)?storey-1:storey+1;task('🛗',to>storey?'Going up…':'Going down…');E.step='ride';ride(to,()=>{if(eventOn!==E)return;const h=lift();player.x=h[0];player.z=h[1];dropPin(k);for(const q of doors().sort(()=>Math.random()-.5).slice(0,6))if(lay(h,[q.p.x,q.p.z])){E.u=q.u;goal=[q.p.x,q.p.z];plateAt(q.u);E.step='follow';E.lift=false;E.i=0;task('💨','It is on this floor!');return}stopEvent()})},'Take the lift');k.show=()=>E.step==='lift';E.pins.push(k)}
 // places measured from the middle of the smoker's doorway: x along the wall, z out into the corridor
 const out=(x,z)=>{const o=atDoor(E.u2,0,0,0),c=Math.cos(E.ry),n=Math.sin(E.ry);return[o.x+x*c+z*n,o.z-x*n+z*c]};
 const clear=([x,z])=>inWalk(x,z)&&!colliders.some(q=>inBox(x,z,q));
 // look at (x, z) in front of the door, from a side that is open; s is the side away from the camera
 const film=(z,want,turns)=>{const c=out(0,z);[player.yaw,player.dist]=openView(...c,E.ry,want,turns);look3={x:c[0],z:c[1],free:true,hold:true};return Math.sin(player.yaw-E.ry)>0?-1:1};
 const stand=(l,face)=>{const q=l.find(clear)||l[0];[player.x,player.z]=q;player.face=face;player.target=null;stroll=[]};
 // knocking: every tap on the gate counts, and the neighbour comes when the meter is full
 function bang(u){E.step='gate';E.n=0;E.u2=u;task('👊','Tap the gate!');$('gatebar').hidden=false;meter();player.pitch=.1;const s=E.side=film(.25,innerWidth<innerHeight?4.2:3.4);E.gate.userData.hang(s);stand([[s*.66,1.1],[-s*.66,1.1],[s*.5,1.3],[0,1.5]].map(q=>out(...q)),E.ry+Math.PI+s*.5);
  // the neighbour gets ready behind the door meanwhile
  const l=smokerLook(persona);E.coming=makePerson('me',l).then(p=>{if(eventOn!==E||!p){if(p)scrap(p.g);return}dress(p,l);uncleWear(p);return p}).catch(()=>{})}
 const meter=()=>{$('gatebar').querySelector('u').style.width=E.n/HITS*100+'%';$('gatebar').querySelector('b').textContent=Math.round(E.n/HITS*100)+'%'};
 E.hit=(x,y)=>{if(E.step!=='gate')return;E.gate.userData.hit(x,y);E.n++;meter();if(person&&!person.cat)person.wave=.35;navigator.vibrate?.(18);if(E.n>=HITS){E.step='wait';setTimeout(confront,450)}};
 // about 15 seconds: the gate opens, a ❗, a kowtow, and the owner walks off. Skip goes straight home
 async function confront(){const p=await E.coming;if(eventOn!==E)return;$('gatebar').hidden=true;task();E.line.visible=false;if(!p)return homeAgain();
  const g=new THREE.Group();g.add(p.g);p.room=1;E.man=p;E.manAt=g;g.rotation.y=E.ry;E.g.add(g);bringIn(g);const put=z=>{const q=out(0,z);g.position.set(q[0],0,q[1])};put(-.75);
  player.pitch=.16;const s=film(1.3,innerWidth<innerHeight?5.2:4,[.55,-.55,.4,-.4,.75,-.75,1,-1,0]);E.gate.userData.hang(s);stand([[s*.15,2],[0,1.9],[0,1.75],[0,1.6]].map(q=>out(...q)),E.ry+Math.PI);
  E.tag=tagFor('');E.head=()=>[g.position.x,E.up??headOf(p),g.position.z];selfTag||=tagFor('');const wide=[player.dist,look3.x,look3.z];E.scene=true;ring.visible=turn.visible=false;E.s=0;E.step='scene';document.body.classList.add('scene');$('skip').hidden=false;
  const ease=(a,b)=>{const v=Math.max(0,Math.min(1,(E.s-a)/(b-a)));return v*v*(3-2*v)};
  const cues=[[1.2,()=>mood(selfTag,'💢',2.6)],[2.7,()=>mood(E.tag,'!',2.2)],[3.3,drop],[5.6,()=>mood(E.tag,'🙇‍♂️',4.4)],[7.7,()=>mood(selfTag,'😠',1.9)],[9.8,()=>mood(selfTag,'😮‍💨',2.6)],
   [11.8,()=>{const o=out(0,0),w=[...E.path].reverse(),i=w.findIndex(([x,z])=>Math.hypot(x-o[0],z-o[1])>2.8);if(i>=0)stroll=w.slice(i).filter((_,n)=>n%4===0).slice(0,9)}],[14.6,homeAgain]];
  // the cigarette: its smoke follows it, then it falls in front of the right foot
  const up=E.own=puffs(Array.from({length:12},(_,i)=>[0,i*.09,0]),1,.2);E.g.add(up);const tipAt=()=>p.cig.localToWorld(new THREE.Vector3(0,.04,0));let fall=null;
  function drop(){const c=p.cig;fall={at:c.getWorldPosition(new THREE.Vector3()),t:0};E.g.attach(c);const q=p.B.foot_r.getWorldPosition(new THREE.Vector3()),n=.3;fall.to=new THREE.Vector3(q.x+Math.sin(E.ry)*n,.008,q.z+Math.cos(E.ry)*n)}
  E.play=dt=>{E.s+=dt;for(const t of[E.tag,selfTag])if(E.s>t.off)t.querySelector('p')?.remove();while(cues.length&&E.s>=cues[0][0])cues.shift()[1]();if(!E.scene)return;E.gate.userData.swing(1.75*ease(.1,1.3));
   const was=E.z??-.75,z=E.z=-.75+1.35*ease(.7,2);put(z);E.w=(E.w||0)+(z-was)*3.6;stride(dt,(z-was)/dt,p,E.w);
   if(E.s<3.5)smoking(p,1-ease(2.6,2.95));
   if(fall&&!fall.done){const f=Math.min(1,(fall.t+=dt)/.42),c=p.cig;c.position.lerpVectors(fall.at,fall.to,f);c.position.y=fall.at.y+(fall.to.y-fall.at.y)*f*f;c.rotation.set(Math.PI/2*f,f*5,0);if(f>=1){fall.done=true;c.rotation.set(Math.PI/2,E.ry+.6,0,'YXZ')}}
   // one foot on it, turned left and right until it is out
   const st=ease(3.8,4.15)*(1-ease(5.4,5.75));if(st>0)stubOut(p,st,Math.sin((E.s-4.15)*9.5)*ease(4.1,4.3)*(1-ease(5.2,5.4)));if(E.s>4.7&&p.cig.tip.visible){p.cig.tip.visible=false;p.cig.scale.set(1.5,.6,.5);up.visible=false}
   if(up.visible){up.position.copy(tipAt());drift(up,E.t*2)}
   // the camera leans in for the cigarette
   const n=ease(3.2,3.7)*(1-ease(5.5,6));player.dist=wide[0]+(Math.min(wide[0],2.7)-wide[0])*n;player.pitch=.16+.24*n;look3.x=wide[1]+(g.position.x-wide[1])*n;look3.z=wide[2]+(g.position.z-wide[2])*n;
   // down on the knees, then the forehead to the floor three times
   const k=ease(5.8,6.8),b=Math.max(0,...[6.9,8.9,10.9].map((a,i)=>ease(a,a+.7)*(1-ease(a+1.2,a+1.9)*(i<2?1:0))));if(k>0)kowtow(p,k,b);
   p.g.updateWorldMatrix(true,true);E.up=p.B.head.getWorldPosition(new THREE.Vector3()).y+.3;
   // the owner shakes a head, then lets it go with a sigh
   if(person&&!person.cat&&!person.crawl){const a=ease(7.8,8.1)*(1-ease(9.2,9.5)),c=ease(9.9,10.4)*(1-ease(11,11.7));person.B.head.rotation.y+=.35*Math.sin(E.s*7)*a;if(c){person.B.spine_03.rotation.x+=.16*c;person.B.head.rotation.x+=.25*c;person.nk=1}}}}
 // a bubble with one picture in it, for s seconds of the scene
 const mood=(el,t,s)=>{bubble(el,t);el.querySelector('p').className='mood';clearTimeout(el.soon);el.off=E.s+s};
 // back through your own front door, where the neighbour's parcel is waiting
 function homeAgain(){if(E.back)return;E.back=true;E.scene=E.play=null;const v=$('fade');v.hidden=false;v.textContent='🏠';$('skip').hidden=true;requestAnimationFrame(()=>v.classList.add('on'));setTimeout(()=>{stopEvent();liftHome=0;if(storey!==from)setStorey(from);player.x=X(mine[0]);player.z=Z(mine[1])+.45;player.face=avatar.rotation.y=0;player.yaw=Math.PI-.5;player.target=null;stroll=[[player.x,player.z+1.1]];Object.assign(glide,{x:player.x,z:player.z,t:0});
   whenBuilt(()=>{v.classList.remove('on');setTimeout(()=>{v.hidden=true},500);setTimeout(thanks,1100)})},550)}
 async function thanks(){try{const r=await doneJob('smoke','from your neighbour'),n=r.won?r.waiting.findLast(q=>q.sender==='smoke'):null;if(n)setTimeout(()=>openParcel(n.n),r.points&&!$('lvup').hidden?1800:500);else toast('The air is fresh again')}catch(e){toast(e.message)}}
 $('skip').onclick=homeAgain;
 E.tick=dt=>{E.t+=dt;redraw=true;if(E.gate){E.gate.userData.tick(dt);const q=porchOf(E.hide)?.userData.gate;if(q)q.visible=false}if(E.line?.visible)drift(E.line,E.t);
  E.play?.(dt);
  if(E.step==='follow'){let b=1e9,i0=0;E.path.forEach(([x,z],i)=>{const d=(x-player.x)**2+(z-player.z)**2;if(d<b){b=d;i0=i}});E.i=i0;const n=Math.min(E.path.length-1,i0+10),[x,z]=E.path[n];guide.x+=(x-guide.x)*Math.min(1,dt*4);guide.z+=(z-guide.z)*Math.min(1,dt*4);if(!E.set){guide.x=x;guide.z=z;E.set=1}
   // the camera comes round behind whoever is walking
   if(!drag&&(player.target||joy.x||joy.y)){const a=Math.atan2(player.x-guide.x,player.z-guide.z)-player.yaw;player.yaw+=Math.atan2(Math.sin(a),Math.cos(a))*Math.min(1,dt*1.4)}
   if(Math.hypot(goal[0]-player.x,goal[1]-player.z)<1.7){stroll=[];player.target=null;if(E.lift){E.step='lift';task('🛗','It goes to another floor')}else{E.step='door';task('🔔','Here it is. Knock!')}}}}}
// a tap on the gate itself dents it there; a tap on the meter lands anywhere on it
canvas.addEventListener('pointerdown',e=>{const E=eventOn;if(E?.scene){e.stopImmediatePropagation();e.preventDefault();return}if(E?.step!=='gate')return;setRay(e);const h=ray.intersectObject(E.gate.userData.sheet)[0];if(!h)return;e.stopImmediatePropagation();e.preventDefault();const q=E.gate.userData.sheet.worldToLocal(h.point);E.hit(q.x,q.y)},true);
$('gatebar').onpointerdown=()=>eventOn?.hit?.((Math.random()-.5)*.7,(Math.random()-.4)*.9);$('gatebar').onclick=e=>{if(!e.detail)eventOn?.hit?.((Math.random()-.5)*.7,(Math.random()-.4)*.9)};
// the lift: the picture fades while the storey outside is built again
function ride(n,then){const v=$('fade');v.hidden=false;v.textContent='🛗 '+String(n).padStart(2,'0');requestAnimationFrame(()=>v.classList.add('on'));setTimeout(()=>{liftHome=liftHome&&n===liftHome?0:liftHome||storey;setStorey(n);then?.();whenBuilt(()=>{v.classList.remove('on');setTimeout(()=>{v.hidden=true},500)})},700)}
/* rain */
// streaks falling in a box x0..x1, y 0..h, z0..z1 (metres, around the group); two storeys of them, so that sliding down by h never shows a gap
function streaks(n,x0,x1,z0,z1,h,lean){const P=[],r=Math.random;for(let i=0;i<n;i++){const x=x0+r()*(x1-x0),z=z0+r()*(z1-z0),y=r()*h,l=.1+r()*.16;for(const k of[0,h])P.push(x,y+k,z,x+lean[0]*l,y+k+l,z+lean[1]*l)}const q=new THREE.BufferGeometry();q.setAttribute('position',new THREE.Float32BufferAttribute(P,3));const o=new THREE.LineSegments(q,cg('rainM',()=>new THREE.LineBasicMaterial({color:'#cfdce4',transparent:true,opacity:.7})));o.frustumCulled=false;o.userData.h=h;return o}
const puddleM=()=>cg('puddleM',()=>new THREE.MeshStandardMaterial({color:'#8d8578',transparent:true,roughness:.22,envMapIntensity:.5,depthWrite:false,map:texCanvas(256,128,x=>{const r=rng(4);for(let i=0;i<60;i++){const X0=34+r()*188,Y0=30+r()*68,k=9+r()*20,q=x.createRadialGradient(X0,Y0,k*.2,X0,Y0,k);q.addColorStop(0,'rgba(90,84,76,.7)');q.addColorStop(.8,'rgba(80,74,66,.55)');q.addColorStop(1,'rgba(80,74,66,0)');x.fillStyle=q;x.beginPath();x.arc(X0,Y0,k,0,7);x.fill()}})}));
function dryer(){const g=new THREE.Group(),m=M(pickOf(['#c9566a','#4f8a86','#d9a441']),{roughness:.3,envMapIntensity:.8}),k=M('#2a2b2f',{roughness:.4});cyl(g,.036,.045,.13,m,0,0,0,24).rotation.x=Math.PI/2;cyl(g,.028,.033,.06,k,0,0,.09,24).rotation.x=Math.PI/2;cyl(g,.05,.05,.015,k,0,0,-.07,24).rotation.x=Math.PI/2;cyl(g,.017,.02,.13,m,0,-.075,-.02,16);return g}
// a wet piece: darker and shinier, with drops lying on it. dry(k) takes it back to how it was, k from 0 to 1
function soak(g){const was=[],col=new THREE.Color();g.traverse(m=>{if(!m.isMesh||!m.material.isMeshStandardMaterial||m.material.transparent)return;const c=m.material.clone();if(m.material.onBeforeCompile!==THREE.Material.prototype.onBeforeCompile)c.onBeforeCompile=m.material.onBeforeCompile;c.customProgramCacheKey=m.material.customProgramCacheKey;was.push([m,m.material,c]);m.material=c});
 const b=new THREE.Box3().setFromObject(g),d=[],c0=ray.far;for(let i=0;i<150&&d.length<70;i++){ray.set(v0.set(b.min.x+Math.random()*(b.max.x-b.min.x),b.max.y+.3,b.min.z+Math.random()*(b.max.z-b.min.z)),DOWN);ray.far=4;const h=ray.intersectObject(g,true)[0];if(h&&h.point.y>.02)d.push(h.point.clone())}ray.far=c0;
 const im=new THREE.InstancedMesh(cg('dropG',()=>new THREE.SphereGeometry(1,8,6)),M('#dcebf2',{roughness:.03,envMapIntensity:1.8,transparent:true,opacity:.8}),Math.max(1,d.length)),o=new THREE.Object3D(),R=d.map(()=>.006+Math.random()*.012);im.frustumCulled=false;
 const dry=k=>{for(const[,a,c]of was){c.color.copy(a.color).multiply(col.setScalar(.6+.4*k));c.roughness=a.roughness*(.45+.55*k)}d.forEach((p,i)=>{const s=R[i]*Math.max(.001,1-k*(1+i%5*.12));o.position.copy(p);o.scale.set(s,s*.55,s);o.updateMatrix();im.setMatrixAt(i,o.matrix)});im.instanceMatrix.needsUpdate=true};dry(0);
 return{im,dry,top:b.max.y,end(){for(const[m,a,c]of was){if(m.material===c)m.material=a;c.dispose()}im.dispose()}}}
function rainIn(){const W=bigWindow();if(!W)return;const cam0=[player.pitch,player.dist],E={t:0,g:new THREE.Group(),shut:0,wet:[],step:'window',air:null},o=W.out,side=[Math.abs(o[1]),Math.abs(o[0])];eventOn=E;scene.add(E.g);player.yaw=Math.atan2(-o[0],-o[1])+.25;player.pitch=.4;player.dist=Math.min(player.dist,innerWidth<innerHeight?5.4:4.6);
 // everything is laid out in the window's own frame: +z is out of the home
 const F=new THREE.Group();F.position.set(W.x,0,W.z);F.rotation.y=Math.atan2(o[0],o[1]);E.g.add(F);const L=W.len/2;
 E.out=streaks(coarse?500:900,-L-1.2,L+1.2,.25,2.6,3,[-.12,.35]);E.inn=streaks(90,-L*.9,L*.9,-.75,.1,2.1,[-.1,.55]);F.add(E.out,E.inn);
 const pud=new THREE.Mesh(cg('sheetUp',()=>{const p=new THREE.PlaneGeometry(1,1);p.rotateX(-Math.PI/2);return p}),puddleM().clone());pud.scale.set(Math.min(3,W.len*1.05),1,1.5);pud.position.set(0,.052,-.85);pud.renderOrder=2;F.add(pud);
 // two sashes stand open and swing shut
 const sash=[-1,1].map(s=>{const g=new THREE.Group(),w=W.len*.24,h=W.head-W.sill-.08,m=M('#3b3f43',{roughness:.45,metalness:.3});g.position.set(s*W.len*.25,(W.sill+W.head)/2,.05);const q=new THREE.Group();q.position.x=-s*w/2;g.add(q);for(const y of[-1,1])box(q,w,.035,.03,m,0,y*h/2,0,false);for(const x of[-1,1])box(q,.035,h,.03,m,x*w/2,0,0,false);const gl=new THREE.Mesh(new THREE.PlaneGeometry(w,h),cg('sashG',()=>new THREE.MeshStandardMaterial({color:'#bcd3dc',transparent:true,opacity:.28,roughness:.05,envMapIntensity:1.4,side:THREE.DoubleSide})));q.add(gl);g.rotation.y=s*1.15;F.add(g);return[g,s]});
 // up to three pieces near the window, and the floor
 const near=state.items.map(q=>[q,objById.get(q.id),(q.x-W.x)*-o[0]+(q.z-W.z)*-o[1],Math.abs((q.x-W.x)*side[0]+(q.z-W.z)*side[1])]).filter(([q,g,d,s])=>g&&!CAT[q.t].wall&&!CAT[q.t].ceil&&!CAT[q.t].flat&&!CAT[q.t].e&&!CAT[q.t].pet&&!CAT[q.t].bi&&d>-.1&&d<3.4&&s<L+.6).sort((a,b)=>a[2]-b[2]).slice(0,3);
 for(const[q,g]of near){const s=soak(g);E.g.add(s.im);E.wet.push({...s,g,x:q.x,z:q.z,y:s.top+.25,k:0,n:CAT[q.t].n})}
 const fx=W.x-o[0]*.85,fz=W.z-o[1]*.85;E.wet.push({x:fx,z:fz,y:.35,k:0,n:'Floor',dry:k=>{pud.material.opacity=1-k},end(){pud.material.dispose()}});bringIn(E.g);
 E.end=()=>{[player.pitch,player.dist]=cam0;for(const w of E.wet){if(w.p)dropPin(w.p);w.end()}if(E.pin)dropPin(E.pin);E.hd?.removeFromParent();freeOwn(E.g);scene.remove(E.g);removeEventListener('pointerup',up);removeEventListener('pointercancel',up)};
 task('🌧️','Rain is coming in! Close the windows');stroll=[];
 E.pin=addPin('🪟',W.x-o[0]*.1,1.6,W.z-o[1]*.1,()=>{if(E.step!=='window')return;E.step='closing';dropPin(E.pin);E.pin=null;walkBy(W.x-o[0]*.7,W.z-o[1]*.7);task('🪟','Closing…')},'Close the windows');
 const up=()=>{E.hold=null};addEventListener('pointerup',up);addEventListener('pointercancel',up);
 const reach=w=>Math.hypot(w.x-player.x,w.z-player.z)<(w.n==='Floor'?1.6:2.1);
 const dryAll=()=>{E.step='dry';task('💨','Hold a 💧 to dry it');for(const w of E.wet){w.p=addPin('💧',w.x,w.y,w.z,null,'Dry: '+w.n);w.p.el.addEventListener('pointerdown',e=>{e.preventDefault();E.hold=w;if(!reach(w))walkBy(w.x,w.z)});w.p.el.addEventListener('contextmenu',e=>e.preventDefault())}};
 const v=new THREE.Vector3(),q=new THREE.Vector3();
 E.tick=dt=>{E.t+=dt;redraw=true;E.out.position.y=-(E.t*7%E.out.userData.h);E.inn.position.y=-(E.t*5%E.inn.userData.h);
  if(E.step==='closing'&&(!stroll.length&&!player.target||E.t>(E.late||=E.t+5))){if(!E.shut)player.face=Math.atan2(o[0],o[1]);E.shut=Math.min(1,E.shut+dt/.8);const e=1-(1-E.shut)**3;for(const[g,s]of sash)g.rotation.y=s*1.15*(1-e);if(E.shut===1){E.inn.visible=false;for(const[g]of sash)g.visible=false;dryAll()}}
  const w=E.hold,on=w&&w.k<1&&reach(w)&&!player.target;if(on){stroll=[];player.face=Math.atan2(w.x-player.x,w.z-player.z);w.k=Math.min(1,w.k+dt/(w.n==='Floor'?2.4:2));w.dry(w.k);fillPin(w.p,w.k);
   if(!E.hd){E.hd=dryer();E.air=new THREE.Points(new THREE.BufferGeometry().setAttribute('position',new THREE.BufferAttribute(new Float32Array(90),3)),cg('airM',()=>new THREE.PointsMaterial({color:'#fff6e6',size:.035,transparent:true,opacity:.6,depthWrite:false})));E.air.frustumCulled=false;E.g.add(E.hd,E.air)}
   // the hand with the dryer, for whoever has hands
   const B=person?.B,hand=B?.hand_r;if(hand&&!person.crawl){bend(B.upperarm_r,person.hang.r[0],-.8);elbow(person,'r',-.7);avatar.updateMatrixWorld(true);hand.getWorldPosition(v)}else v.set(player.x+Math.sin(player.face)*.3,eyeY()*.8,player.z+Math.cos(player.face)*.3);
   v.x+=Math.sin(player.face)*.07;v.z+=Math.cos(player.face)*.07;E.hd.position.copy(v);q.set(w.x,Math.max(.1,w.y-.3),w.z);E.hd.lookAt(q);const p=E.air.geometry.attributes.position;for(let i=0;i<30;i++){const t=(i/30+E.t*1.7)%1,s=.03+t*.16;p.setXYZ(i,v.x+(q.x-v.x)*t+Math.sin(i*7.3)*s,v.y+(q.y-v.y)*t+Math.sin(i*3.1)*s,v.z+(q.z-v.z)*t+Math.cos(i*5.7)*s)}p.needsUpdate=true;
   if(w.k>=1){navigator.vibrate?.(20);w.p.el.firstChild.textContent='✓';const z=w.p;w.p=null;setTimeout(()=>dropPin(z),700);E.hold=null;if(E.wet.every(w=>w.k>=1)){E.step='done';task('☀️','All dry!');doneJob('rain','Everything is dry').catch(e=>toast(e.message));setTimeout(()=>{if(eventOn===E)stopEvent()},2600)}}}
  if(E.hd)E.hd.visible=E.air.visible=!!on}}
/* the day's event begins by itself a little after Experience opens, once */
let begun=0,settled=0;
function maybeEvent(dt){if(!inPlay()||eventOn||begun===today8()||!post.event||didToday(post.event)||!ctxBuilt||!$('today').hidden||!$('lvup').hidden||post.waiting.length){settled=0;return}settled+=dt;if(settled>12){begun=today8();startEvent(post.event)}}
