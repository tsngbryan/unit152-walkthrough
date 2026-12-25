/* ---------- the opening scene, for somebody who has just picked a home for the first time: from outside the block in through the living room window, to the character waving and a dog after its ball. Then a strip of themes to choose from ---------- */
// a firstTime starts with a dog and a ball, and they stay through every ready-made theme until the dog is given away. They are put in after a theme is opened, so the themes themselves know nothing of them
let pup=false;try{pup=localStorage.getItem('unit152.pup')==='1'}catch(e){}
const setPup=on=>{pup=on;try{on?localStorage.setItem('unit152.pup','1'):localStorage.removeItem('unit152.pup')}catch(e){}};
const pupHere=()=>pup&&!VISIT&&/^p\d+$/.test(state.src)&&!work[state.src];
function bringPup(){if(!pupHere()||state.items.some(o=>CAT[o.t]?.pet))return;const L=ROOMS[0].r,mid=q=>[(X(q[0])+X(q[2]))/2,(Z(q[1])+Z(q[3]))/2],m=floorMap(.42),ring=(i,n)=>{let k=0;for(const j of[-n,n,-n*m.nx,n*m.nx])if(!m.ok[i+j])k++;return k};let bed=null,best=-1e9;const[cx,cz]=mid(L[0]);
 // the bed: a quiet place by a wall, out of the ways through the room
 for(let i=0;i<m.ok.length;i++){if(!m.ok[i])continue;const[x,z]=spotOf(m,i);if(roomIn1(x,z)!==0||THRESH.some(t=>Math.hypot(Math.max(X(t[0])-x,0,x-X(t[2])),Math.max(Z(t[1])-z,0,z-Z(t[3])))<.75)||GLASS.some(g=>Math.hypot(Math.max(X(g.r[0])-x,0,x-X(g.r[2])),Math.max(Z(g.r[1])-z,0,z-Z(g.r[3])))<1.1))continue;const v=ring(i,1)*2-Math.hypot(x-cx,z-cz)*.4;if(v>best){best=v;bed=[x,z]}}
 if(!bed)return;state.items.push({id:uid(),t:'petdog',st:'shihtzu',x:+bed[0].toFixed(2),z:+bed[1].toFixed(2),r:0});
 const b=floorSpot({t:'pettoy',st:'ball'},bed[0]+.5,bed[1]+.1);state.items.push({id:uid(),t:'pettoy',st:'ball',x:+b.x.toFixed(2),z:+b.z.toFixed(2),r:0});for(const o of state.items.slice(-2))buildItem(o);petLook=0}
/* the scene */
const firstTime={get on(){try{return sessionStorage.getItem('opening')==='1'}catch(e){return false}},set on(v){try{v?sessionStorage.setItem('opening','1'):sessionStorage.removeItem('opening')}catch(e){}}};
// what has to show of whoever waves: across, up
const bodyParts=[[0,1.55],[-.24,1.3],[.24,1.3],[-.2,.85],[.2,.85],[-.12,.3],[.12,.3]];
// can a point at x, y, z be seen from the camera spot c, past the furniture
function inSight(c,x,y,z){eyeAt.set(...c);eyeTo.set(x,y,z).sub(eyeAt);const d=eyeTo.length();eyeRay.set(eyeAt,eyeTo.normalize());eyeRay.far=d-.05;return!eyeRay.intersectObjects(furn.children.filter(g=>!CAT[g.userData.item.t].ceil&&!CAT[g.userData.item.t].flat&&g.userData.item.t!=='curtain'),true).length&&!eyeRay.intersectObjects(wallMeshes,false).length}
// where to stand, where the camera ends up, and the stretch of floor behind for the dog
function stageOf(){const W=bigWindow();if(!W)return null;const[ox,oz]=W.out,sx=-oz,sz=ox,m=floorMap(.24),L=[],fine=floorMap(.1),tall=innerWidth<innerHeight,half=Math.tan((tall?31:28)*D2R)*Math.min(1.5,innerWidth/innerHeight),FAR3=tall?3.4:3.1;
 for(let i=0;i<m.ok.length;i++){if(!m.ok[i])continue;const[x,z]=spotOf(m,i),d=-(x-W.x)*ox-(z-W.z)*oz,s=(x-W.x)*sx+(z-W.z)*sz;if(d<2||d>4.4||Math.abs(s)>W.len/2+.5||roomIn1(x,z)!==0)continue;
  // through the middle of a pane, a little to one side of whoever stands there
  const n=Math.max(1,Math.round(W.len/.6)),panes=Array.from({length:n},(_,k)=>-W.len/2+W.len*(k+.5)/n).filter(q=>Math.abs(q)<Math.max(.2,W.len/2-.65));for(const p of panes){const back=Math.max(d-FAR3,.2),k=back/d,px=p+(s-p)*k,c=[W.x-ox*back+sx*px,1.56,W.z-oz*back+sz*px],turn1=Math.atan2(p-s,d);if(Math.abs(turn1)>.5)continue;L.push({x,z,d,s,p,c,v:-Math.abs(d-back-FAR3)*1.5-Math.abs(turn1)*1.2-Math.abs(p)*.5})}}
 L.sort((a,b)=>b.v-a.v);let best=null;
 for(const q of L.slice(0,60)){const ax=q.x-q.c[0],az=q.z-q.c[2],al=Math.hypot(ax,az),fx=ax/al,fz=az/al,run=[],seen=bodyParts.filter(([w,y])=>inSight(q.c,q.x-fz*w,y,q.z+fx*w)).length;if(seen<4)continue;
  for(let i=0;i<fine.ok.length;i+=1){if(!fine.ok[i])continue;const[x,z]=spotOf(fine,i),f=(x-q.c[0])*fx+(z-q.c[2])*fz,l=(x-q.c[0])*-fz+(z-q.c[2])*fx;if(f<al+.45||f>al+3||Math.abs(l)>f*half*.92||(i+(i/fine.nx|0))%3||roomIn1(x,z)!==0||!inSight(q.c,x,.14,z))continue;run.push([x,z,f,l])}
  // the widest stretch it can run straight across
  run.sort((a,b)=>a[3]-b[3]);let pair=null,wide=.5;const n=run.length,lo=run.slice(0,12),hi=run.slice(-12);for(const a of lo)for(const b of hi)if(b[3]-a[3]>wide&&clearLine(fine,a,b)){wide=b[3]-a[3];pair=[a,b]}
  const v=q.v+seen*.9+(pair?Math.min(2.6,wide)*1.3:0);if(!best||v>best.v)best={...q,v,run:pair,seen}}
 return best&&{...best,W}}
// what the scene needs before it may start, and a dark cover with the home's number until then
const homeNo=()=>'#'+String(storey).padStart(2,'0')+'-'+unit;
const openReady=()=>drawn&&person&&!scanWait&&ctxBuilt&&siteBuilt&&built()&&(!pupHere()||[...pals4.values()].some(p=>p.b));
async function openScene(){firstTime.on=false;setPup(true);document.body.classList.add('opening');const v=$('fade');v.hidden=false;v.textContent=homeNo();v.classList.add('on');setDrawer(false);const t0=performance.now();
 if(state.src?.[0]==='p')bringPup();buildSurroundings();while(!openReady()&&performance.now()-t0<15000)await pause(120);await pause(Math.max(0,900-(performance.now()-t0)));
 const S=person&&stageOf();if(!S||!siteBuilt)return openLooks(S?Math.atan2(S.W.out[0],S.W.out[1]):player.yaw);playOpening(S)}
// where the flight begins: as far off as other blocks and this one's own wings leave the view open
function skyWay(S,end){mapSolids();const tall=innerWidth<innerHeight,[ox,oz]=S.W.out,open1=(x,y,z)=>{const tx=S.W.x+ox*3,ty=2,tz=S.W.z+oz*3,n=Math.ceil(Math.hypot(tx-x,tz-z)/2.5);for(let i=0;i<=n;i++){const k=i/n,a=x+(tx-x)*k,b=y+(ty-y)*k,c=z+(tz-z)*k;for(const o of solidsF)if(o.top>5&&b<o.top+1&&nearTo(o.P,a,c,.5))return false;if(i<n-1)for(const o of mineF)if(b<o.top&&nearTo(o.P,a,c,.5))return false}return true};
 let best=null;for(const dist of tall?[185,150,120,95,72,52,36]:[150,125,100,78,58,40])for(const t of[.62,-.62,.4,-.4,.2,-.2,0])for(const h of[.3,.55]){const a=end.yaw+t,up=Math.max(9,dist*h);if(!open1(S.x+Math.sin(a)*dist,up,S.z+Math.cos(a)*dist)||!open1(S.x+Math.sin(end.yaw+t*.6)*dist*.45,up*.5,S.z+Math.cos(end.yaw+t*.6)*dist*.45))continue;const v=dist+Math.abs(t)*45-(h>.4?18:0);if(!best||v>best.v)best={v,dist,yaw:a,up}}
 return best||{dist:30,yaw:end.yaw,up:9}}
/* the scene in seconds: the flight takes FLY. Just before it ends the ball is thrown (TOSS), and the dog is after it. Then whoever threw it notices the camera (SEES), turns with two steps, waves, and looks down at the dog that has come back */
const FLY=8,HELLO=5,TOSS=6.3,SEES=7.9,WAVES=8.5,WAVED=2.9,BACK=11.6;
const easeIn3=(t,a,b)=>smooth(Math.max(0,Math.min(1,(t-a)/(b-a)))),turnBy=a=>Math.atan2(Math.sin(a),Math.cos(a));
// an underarm throw, seconds from the moment of letting go: where the palm is, where the fingers point, where the palm looks, all seen from the chest
const THROW=[[-9,[-.17,-.13,.31],[.25,.05,1],[.1,1,-.1]],[-.95,[-.17,-.13,.31],[.25,.05,1],[.1,1,-.1]],[-.62,[-.27,-.4,.12],[0,-.6,.8],[.1,.8,.6]],[-.34,[-.29,-.42,-.24],[-.05,-.95,-.45],[.1,-.35,.9]],[-.14,[-.27,-.47,.06],[0,-.9,.3],[.1,.3,.95]],[0,[-.2,-.16,.46],[.05,.1,1],[.1,1,-.1]],[.22,[-.15,.13,.45],[.1,.75,.7],[.1,.6,-.8]],[.55,[-.17,.02,.42],[.1,.4,.9],[.1,.8,-.5]],[1.15,[-.25,-.42,.1],[0,-1,.15],[1,0,0]]];
function throwAt(t){let i=0;while(i<THROW.length-2&&t>THROW[i+1][0])i++;const A=THROW[i],B=THROW[i+1],k=Math.max(0,Math.min(1,(t-A[0])/(B[0]-A[0]))),P=THROW[Math.max(0,i-1)],N=THROW[Math.min(THROW.length-1,i+2)],w=B[0]-A[0];
 // smooth through every point: the speed at each one comes from its neighbours, as far apart in time as they are
 return[1,2,3].map(c=>A[c].map((a,j)=>{const b=B[c][j],m=i?(b-P[c][j])/(B[0]-P[0])*w:0,n=i+2<THROW.length?(N[c][j]-a)/(N[0]-A[0])*w:0,k2=k*k,k3=k2*k;return a*(2*k3-3*k2+1)+m*(k3-2*k2+k)+b*(3*k2-2*k3)+n*(k3-k2)}))}
POSES.fetch=q=>{const{d,p,B,u,n,t,dt}=q,g=t-WAVES;if(g>0)POSES.hello({...q,t:g});else atEase(d,p,u,1,n);
 // turning on the spot: one foot, then the other, each lifted on its way round
 if(!p.chair&&t>SEES&&t<SEES+1.6)['l','r'].forEach((s,i)=>{const a=SEES+.2+(i===(d.turn>0?0:1)?0:.38),e=easeIn3(t,a,a+.5),off=d.turn*(e-d.round),f=frameOf(p,B['foot_'+s],a1,q1).clone().multiplyScalar(p.k),c=Math.cos(off),w=Math.sin(off),o=sideOf(s);footAt(p,s,[f.x*c+f.z*w,f.y+.055*u*Math.sin(e*Math.PI),f.z*c-f.x*w],[o*.16+w,.1,c],1,0,o*.14+off)});
 const h=t-TOSS;if(!p.elder&&h<1.15){const[P,D,F]=throwAt(h),k=1-easeIn3(h,.55,1.15),swing=easeIn3(h,-.95,-.34)*(1-easeIn3(h,-.3,.1)),on=easeIn3(h,-.2,.1)*(1-easeIn3(h,.3,1));B.spine_02.rotation.x+=.07*swing+.1*on;B.spine_03.rotation.y+=-.16*swing+.14*on;handAt(p,'r',chestAt(p,...P),turned(p,'spine_03',D),turned(p,'spine_03',F),[-.5,-.6,-.8],k,h<0?.75:.3,h<0?.5:.2,.55,-.1)}
 // the head goes to what is looked at, some of it from the chest, and never further than a neck turns
 // It is eased as a direction in the room, so that the eyes stay on you while the body turns under them
 const cap=v=>Math.max(-1.15,Math.min(1.15,v)),to=[d.face+cap(d.see[0]),Math.max(-.3,Math.min(.62,d.see[1]))],e=1-Math.exp(-dt*8),G=d.gaze||=[...to],W=d.lag||=[...to];for(const i of[0,1]){W[i]+=(to[i]-W[i])*e;G[i]+=(W[i]-G[i])*e}const L=[cap(G[0]-d.face),G[1]]
 B.spine_03.rotation.y+=L[0]*.16;B.neck_01.rotation.y+=L[0]*.3;B.head.rotation.y+=L[0]*.54;B.neck_01.rotation.x+=L[1]*.35;B.head.rotation.x+=L[1]*.6};
// the pane and thin curtains, let through from 0 (gone) to 1 (as they are)
const paneOf=()=>{const l=new Set();for(const g of[...glassMeshes,...furn.children.filter(g=>g.userData.item.t==='curtain')])g.traverse(m=>{if(m.isMesh&&!Array.isArray(m.material)&&m.material.transparent)l.add(m.material)});return[...l].map(m=>[m,m.opacity])},clearPane=(l,k)=>{for(const[m,o]of l)m.opacity=o*Math.max(0,Math.min(1,k))};
function playOpening(S){const[ox,oz]=S.W.out,E=eventOn={scene:true,film:true,t:0,far1:0,at:S,warm:[0,2,4,5,5.8,6.4,7,FLY],calm:0,held:0,panes:paneOf()};stroll=[];player.target=null;marker.visible=false;quit(self1,true);view='first';ring.visible=turn.visible=false;
 player.x=S.x;player.z=S.z;if(scene.fog){scene.fog.near=190;scene.fog.far=640}
 const toC=Math.atan2(S.c[0]-S.x,S.c[2]-S.z),end={yaw:toC,dist:Math.hypot(S.c[0]-S.x,S.c[2]-S.z),y:S.c[1]},far=still.matches?0:1,tall=innerWidth<innerHeight,from=skyWay(S,end),dog=()=>[...pals4.values()].find(p=>p.b?.dog&&!p.me),ball=()=>{const o=petThings('pettoy')[0];return o&&toyOf(o)};
 // the dog waits at the near end of its run, and the ball goes to the other. Whoever throws stands sideways to the camera
 const run=S.run&&[...S.run].sort((a,b)=>Math.hypot(a[0]-S.x,a[1]-S.z)-Math.hypot(b[0]-S.x,b[1]-S.z)),aim0=run?Math.atan2(run[1][0]-S.x,run[1][1]-S.z):toC+1,side=Math.sign(turnBy(aim0-toC))||1,a0=toC+side*Math.max(.7,Math.min(1.35,Math.abs(turnBy(aim0-toC)))),a1c=toC+side*.22;
 player.face=player.yaw=avatar.rotation.y=a0;if(!far)E.t=TOSS-1.2;
 const p0=dog();if(p0&&run){drop1(p0);Object.assign(p0,{x:run[0][0],z:run[0][1],y:0,way:null,hops:null,jump:null,act:'',aim:()=>Math.atan2(player.x-p0.x,player.z-p0.z),do:'sit',left:99,lie:0,sit:1,ae:0});p0.face=p0.aim()}
 const fling=()=>{const p=dog(),t=ball();E.flung=true;if(!t)return;const to=run?.[1]||[player.x+Math.sin(a0)*2,player.z+Math.cos(a0)*2],d=Math.hypot(to[0]-t.x,to[1]-t.z);t.by=null;shove(t,Math.atan2(to[0]-t.x,to[1]-t.z),Math.min(2.9,.45+d*.72),1.3);if(p)goFor(p,t)};
 // back early with the ball: it pushes it off again by itself and is after it once more
 const again=dt=>{const p=dog(),t=ball();if(!p||!t||!run||!E.flung||p.do!=='near'||t.go){E.rest=0;return}if((E.rest=(E.rest||0)+dt)<.7||E.t>FLY+HELLO-2)return;const far1=q=>Math.hypot(q[0]-t.x,q[1]-t.z),to=far1(run[0])>far1(run[1])?run[0]:run[1],d=far1(to);if(d<.8)return;shove(t,Math.atan2(to[0]-t.x,to[1]-t.z),Math.min(2.4,.6+d*.75),.8);goFor(p,t)};
 const me={stage:'on',act:'fetch',down:1,lay:0,spot:{a:a0},side:side>0?'l':'r',long:WAVED,turn:turnBy(a1c-a0),see:[0,0]};
 E.pose=dt=>{const t=E.t,p=person;if(!p||p.cat||p.crawl)return;me.round=easeIn3(t,SEES+.15,SEES+1.15);player.face=avatar.rotation.y=a0+me.turn*me.round;
  // what they look at: the ball in the hand or the dog waiting, the ball as it flies, the dog, then you, and at last the dog again
  const D=dog(),b=ball(),o=t<TOSS-1||!b?D:t<TOSS+.7?b:D,cam3=t>SEES&&t<BACK,X=cam3?camera.position.x:o?.x??S.x,Z=cam3?camera.position.z:o?.z??S.z,Y=cam3?camera.position.y:o===b&&b?b.y:.25,l=Math.max(.5,Math.hypot(X-S.x,Z-S.z));me.see=[turnBy(Math.atan2(X-S.x,Z-S.z)-player.face),Math.atan2(p.eye-Y,l)*(cam3?1:.8)];
  Object.assign(me,{b:p,g:avatar,x:player.x,z:player.z,face:player.face,at:t});E.me=me;figure(me,dt);
  // the ball lies in the hand until it is let go
  if(b&&!E.flung){const H=heldBy(p,'r'),s=Math.sin(player.face),c=Math.cos(player.face);if(H){const q=H.at.addScaledVector(H.face,b.r+.012*H.m);Object.assign(b,{x:avatar.position.x+q.x*c+q.z*s,y:Math.max(0,q.y-b.r),z:avatar.position.z-q.x*s+q.z*c,go:false,by:null,v:[0,0,0]})}}
  const shut=[1.2,4.4,6.9,8.15,10.1,11.75].reduce((a,q)=>Math.max(a,1-Math.abs(t-q)/.09),0);wearFace(p,.45+.65*easeIn3(t,SEES+.25,SEES+.9)-.25*easeIn3(t,BACK,BACK+.6),smooth(Math.max(0,shut))*.92)};
 E.tick=dt=>{ring.visible=turn.visible=false;player.x=S.x;player.z=S.z;
  // behind the cover every part of the way is drawn once, so that nothing has to be prepared during the flight. It starts when pictures come steadily
  if(E.warm){E.warm.shift();if(E.warm.length)return;E.warm.push(E.t);E.held+=dt;E.calm=dt<.04?E.calm+1:0;if(E.calm<10&&E.held<1.6)return;E.warm=null;const v=$('fade');v.classList.remove('on');setTimeout(()=>{if(!v.classList.contains('on'))v.hidden=true},500);return}
  E.t+=dt;if(E.t>=TOSS&&!E.flung)fling();again(dt);if(E.t>FLY+HELLO)E.stop()};
 E.cam=()=>{const s=E.warm?.length?E.warm[0]:E.t,t=Math.min(1,s/FLY),k=far?t*t*t*(t*(6*t-15)+10)*.55+easeIn3(t,0,1)*.45:1,near1=easeIn3(s,FLY-.8,FLY+HELLO),dist=Math.exp(Math.log(from.dist)*(1-k)+Math.log(end.dist)*k)-near1*.12,yaw=from.yaw+turnBy(end.yaw-from.yaw)*easeIn3(k,0,.8)-side*.05*near1,aim=easeIn3(k,.15,.85);
  // it aims at the block first, then at the room beside whoever waits inside, so that they stand to one side of the picture. From the window on it flies level
  const off=side*(tall?.16:.55)*easeIn3(k,.5,1),fx=S.x,fz=S.z,fy=mixN(Math.min(tall?34:30,from.dist*.2),1,aim),up=mixN(from.up,end.y,easeIn3(k,0,.84));
  camera.position.set(fx+Math.sin(yaw)*dist,up,fz+Math.cos(yaw)*dist);camera.lookAt(fx+Math.cos(yaw)*off,fy,fz-Math.sin(yaw)*off);camera.fov=mixN(50,tall?62:56,easeIn3(k,.6,1));E.far1=dist;sky.position.copy(CEN);// the pane clears as the camera comes up to it, so that going through it is no jump
  clearPane(E.panes,((camera.position.x-S.W.x)*ox+(camera.position.z-S.W.z)*oz-.25)/3.2);
  mapSolids();if(dist>14)clearWay(camera.position.x,up,camera.position.z);else bringBack()};
 E.end=()=>{bringBack();clearPane(E.panes,1);if(person)wearFace(person,0,0);ring.visible=!person?.chair;turn.visible=!!person?.chair;if(E.me){melt(person,.7);self1.of=person}reach();$('skip').hidden=true};
 E.stop=()=>{if(eventOn!==E)return;const c=camera.position.clone(),wide=camera.fov;stopEvent();view='first';setView('third');const ty=eyeY()*.62,dx=c.x-player.x,dz=c.z-player.z,h=Math.hypot(dx,dz);
  if(h<9){Object.assign(arm,{yaw:Math.atan2(dx,dz),pitch:Math.atan2(c.y-ty,h),dist:Math.hypot(h,c.y-ty)});glide.x=player.x;glide.z=player.z;hand.t=still.matches?0:GLIDE;rise.lens=wide-50}openLooks(end.yaw)};
 $('skip').hidden=false;$('skip').onclick=E.stop;redraw=true}
/* choosing a theme: the home stays in view above a strip of pictures, and every tap shows it at once */
const lookPic=i=>typeof themePic==='function'&&themePic(i)||(d=>planPic(d.pal,[...STANDARD(R3),...LAYOUTS[d.lay].items]))(PRESETS[i]);
function drawLooks(){$('lookl').innerHTML=THEMES.filter(i=>LAYOUTS[PRESETS[i].lay]?.items.length).sort((a,b)=>(b===0)-(a===0)).map(i=>{const d=PRESETS[i];return`<button class="plan ${state.src==='p'+i?'on':''}" data-i="${i}" aria-pressed="${state.src==='p'+i}"><img src="${lookPic(i)}" alt=""><strong>${esc(d.name)}</strong>${weight(needs(d.pal,[...STANDARD(R3),...LAYOUTS[d.lay].items]))}</button>`}).join('')}
// how far the picture is moved up, and how much wider than usual the scene's lens was: both ease back to nothing
const rise={k:0,to:0,lens:0};
function frameLift(dt){if(!hand.t)rise.lens=0;if(rise.k===rise.to&&!rise.to)return;rise.k+=(rise.to-rise.k)*(still.matches?1:Math.min(1,dt*3.5));if(Math.abs(rise.k-rise.to)<.001)rise.k=rise.to;if(rise.k){const a=camera.aspect;camera.setViewOffset(1,1,0,rise.k,1,1);camera.aspect=a}else camera.clearViewOffset()}
// the living room from above its window, high enough on the screen to clear the strip
function lookOver(yaw){const W=bigWindow(),q=ROOMS[0].r[0],c=W?[W.x,W.z]:[X((q[0]+q[2])/2),Z((q[1]+q[3])/2)],o=W?.out||[0,0],tall=innerWidth<innerHeight,k=2;// the picture moves up by a part of the screen, so that the strip covers none of the room
 rise.to=innerHeight<500?.24:tall?.17:.12;look3={x:c[0]-o[0]*k,z:c[1]-o[1]*k,px:player.x,pz:player.z,free:true,hold:true};Object.assign(player,{yaw,pitch:tall?.95:.9,dist:tall?10.5:8.5})}
function openLooks(yaw){const v=$('fade');v.classList.remove('on');setTimeout(()=>{if(!v.classList.contains('on'))v.hidden=true},500);document.body.classList.remove('opening');document.body.classList.add('looking');if(view!=='third')setView('third');lookOver(yaw);drawLooks();$('looks').hidden=false;persistUI()}
function closeLooks(){$('looks').hidden=true;document.body.classList.remove('looking');look3=null;rise.to=0;Object.assign(player,{pitch:.72,dist:innerWidth<innerHeight?8:6.5});hint();persistUI()}
$('lookl').onclick=e=>{const b=e.target.closest('[data-i]');if(!b)return;const at=$('lookl').scrollLeft,i=+b.dataset.i;if(state.src!=='p'+i){autoSave();openDesign('p'+i)}drawLooks();$('lookl').scrollLeft=at};
$('lookgo').onclick=closeLooks;
