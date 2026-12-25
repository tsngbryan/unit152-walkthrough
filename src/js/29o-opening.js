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
const FLY=6.6,HELLO=4.2;
function playOpening(S){const[ox,oz]=S.W.out,E=eventOn={scene:true,film:true,t:0,dog:0,at:S};stroll=[];player.target=null;marker.visible=false;quit(self1,true);view='first';ring.visible=turn.visible=false;
 player.x=S.x;player.z=S.z;player.face=Math.atan2(S.c[0]-S.x,S.c[2]-S.z);avatar.rotation.y=player.face;player.yaw=player.face;
 if(scene.fog){scene.fog.near=190;scene.fog.far=640}
 const end={yaw:Math.atan2(S.c[0]-S.x,S.c[2]-S.z),dist:Math.hypot(S.c[0]-S.x,S.c[2]-S.z),y:S.c[1]},far=still.matches?0:1,tall=innerWidth<innerHeight,
  from=skyWay(S,end),dog=()=>[...pals4.values()].find(p=>p.b?.dog&&!p.me),ball=()=>{const o=petThings('pettoy')[0];return o&&toyOf(o)},soft=(a,b,t)=>smooth(Math.max(0,Math.min(1,(t-a)/(b-a))));
 // the dog waits at one side, and runs when the camera is about to come in
 const p=dog();if(p&&S.run){drop1(p);Object.assign(p,{x:S.run[0][0],z:S.run[0][1],y:0,way:null,hops:null,jump:null,act:'',aim:null,do:'sit',left:99,lie:0,sit:1,ae:0});p.face=Math.atan2(S.run[1][0]-p.x,S.run[1][1]-p.z)}
 const roll1=()=>{const p=dog(),t=ball();if(!p||!t||!S.run||p.do==='play')return;const near=S.run.map(q=>Math.hypot(q[0]-p.x,q[1]-p.z)),to=S.run[near[0]>near[1]?0:1],a=Math.atan2(to[0]-p.x,to[1]-p.z),d=Math.hypot(to[0]-p.x,to[1]-p.z);t.by=null;t.x=p.x+Math.sin(a)*.4;t.z=p.z+Math.cos(a)*.4;t.y=.1;shove(t,a,Math.min(2.6,.7+d*.75),1.1);goFor(p,t)};
 E.pose=dt=>{const t=E.t-FLY*.86*far;if(!person||person.cat||person.crawl)return;E.me||={stage:'on',act:'hello',down:1,lay:0,spot:{a:player.face},side:'l'};Object.assign(E.me,{b:person,g:avatar,x:player.x,z:player.z,face:player.face,at:t});figure(E.me,dt)};
 E.tick=dt=>{E.t+=dt;ring.visible=turn.visible=false;player.x=S.x;player.z=S.z;const p=dog();// it drops the ball where it caught it and is after it again
  if(p?.toy&&p.stage==='back'&&p.left<8.6){p.toy.by=null;p.toy=null;p.do='sit';p.sit=0;p.way=null;roll1()}else if(E.t>E.dog+FLY*.7*far){roll1();E.dog+=1}if(E.t>FLY*far+HELLO)E.stop()};
 E.cam=()=>{const t=Math.min(1,E.t/FLY),k=far?t*t*t*(t*(6*t-15)+10)*.55+soft(0,1,t)*.45:1,turned1=soft(0,.8,k),near1=smooth(Math.max(0,Math.min(1,(E.t-FLY*far)/HELLO)))*.25,dist=-near1+Math.exp(Math.log(from.dist)*(1-k)+Math.log(end.dist)*k),yaw=from.yaw+(end.yaw-from.yaw)*turned1,aim=soft(.15,.85,k);
  // it aims at the block first, then at whoever waits inside; from the window on it flies level
  const fx=S.x,fz=S.z,fy=mixN(Math.min(tall?34:30,from.dist*.2),1,aim),up=mixN(from.up,end.y,soft(0,.84,k)),hang=E.t>FLY?.02*Math.sin((E.t-FLY)*.7):0;
  camera.position.set(fx+Math.sin(yaw+hang)*dist,up,fz+Math.cos(yaw+hang)*dist);camera.lookAt(fx,fy,fz);camera.fov=mixN(50,tall?62:56,soft(.6,1,k));E.far1=dist;sky.position.copy(CEN);
  mapSolids();if(dist>14)clearWay(camera.position.x,up,camera.position.z);else bringBack()};
 E.end=()=>{bringBack();ring.visible=!person?.chair;turn.visible=!!person?.chair;if(E.me){melt(person,.7);self1.of=person}reach();$('skip').hidden=true};
 E.stop=()=>{if(eventOn!==E)return;const c=camera.position.clone(),wide=camera.fov;stopEvent();view='first';setView('third');const ty=eyeY()*.62,dx=c.x-player.x,dz=c.z-player.z,h=Math.hypot(dx,dz);
  if(h<9){Object.assign(arm,{yaw:Math.atan2(dx,dz),pitch:Math.atan2(c.y-ty,h),dist:Math.hypot(h,c.y-ty)});glide.x=player.x;glide.z=player.z;hand.t=still.matches?0:GLIDE;rise.lens=wide-50}openLooks(end.yaw)};
 $('skip').hidden=false;$('skip').onclick=E.stop;redraw=true;const v=$('fade');v.classList.remove('on');setTimeout(()=>{if(!v.classList.contains('on'))v.hidden=true},500)}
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
