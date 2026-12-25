/* ---------- pets that live here: each has a bed, and spends the day as it likes. Also their toys, the button that swaps you with your pet, and how people fidget ---------- */
const pals4=new Map(),CELL=.14;const petMaps=new Map();let petLook=0,wasIn=true;
// how each kind likes to spend its time: walking, napping, sitting, company, running about; then pace
const NATURE={cat:[4,4,3,2,1,.65],british:[2,7,4,1,0,.5],siamese:[5,2,2,5,1,.75],ragdoll:[2,5,3,5,0,.5],singapura:[6,2,2,2,3,.8],calico:[4,4,3,1,1,.65],poodle:[4,2,2,5,2,.9],shihtzu:[2,6,3,3,0,.6],pug:[2,7,3,3,1,.6],chihuahua:[5,2,3,5,2,.95],jack:[6,1,1,3,6,1.1],pom:[4,2,3,4,3,.85],schnauzer:[4,3,4,3,1,.9],special:[5,3,3,4,3,1.1]};
// the floor that is free for someone g metres wide on each side
function floorMap(g=.1){const had=petMaps.get(g);if(had?.of===colliders)return had;const nx=Math.ceil(1010*S/CELL),nz=Math.ceil(740*S/CELL),ok=new Uint8Array(nx*nz),W=WALK.slice(0,-1);for(let i=0;i<ok.length;i++){const x=(i%nx+.5)*CELL,z=((i/nx|0)+.5)*CELL;ok[i]=W.some(([a,b,c,d])=>x>a-.02&&x<c+.02&&z>b-.02&&z<d+.02)&&!colliders.some(([a,b,c,d])=>x>a-g&&x<c+g&&z>b-g&&z<d+g)?1:0}const m={of:colliders,nx,nz,ok};petMaps.set(g,m);return m}
const cellOf=(m,x,z)=>Math.max(0,Math.min(m.nz-1,z/CELL|0))*m.nx+Math.max(0,Math.min(m.nx-1,x/CELL|0)),spotOf=(m,i)=>[(i%m.nx+.5)*CELL,((i/m.nx|0)+.5)*CELL];
const clearLine=(m,[a,b],[c,d])=>{const n=Math.ceil(Math.hypot(c-a,d-b)/.06);for(let i=0;i<=n;i++)if(!m.ok[cellOf(m,a+(c-a)*i/n,b+(d-b)*i/n)])return false;return true};
// floods outward from the pet; `pick` chooses among everywhere it can reach
function wayTo(p,pick){const m=floorMap(p.fat);let s=cellOf(m,p.x,p.z),from,q,lead=[];
 // boxed into a small gap between pieces: the way starts on the nearest floor that leads somewhere
 for(let n=0,no=null;n<4;n++){if(!m.ok[s]||no){let d=1e9,t=-1;
   // squeezing out between two pieces, not through them
   if(p.fat>.06){for(const thin of[.1,.05]){if(p.fat<=thin||t>=0)continue;let to;const l=wayTo({x:p.x,z:p.z,fat:thin},(o,q)=>to=q.find(i=>m.ok[i]&&!no?.has(i)));if(l&&to!==undefined){lead=l;t=to}}}
   if(t<0)for(let i=0;i<m.ok.length;i++)if(m.ok[i]&&!no?.has(i)){const[x,z]=spotOf(m,i),e=(x-p.x)**2+(z-p.z)**2;if(e<d){d=e;t=i}}if(t<0){if(!q)return null;break}s=t}
  from=new Int32Array(m.ok.length).fill(-1);q=[s];from[s]=s;for(let h=0;h<q.length;h++){const i=q[h],x=i%m.nx,go=(j,ok)=>{if(ok&&from[j]<0&&m.ok[j]){from[j]=i;q.push(j)}};go(i-1,x>0);go(i+1,x<m.nx-1);go(i-m.nx,i>=m.nx);go(i+m.nx,i+m.nx<m.ok.length)}
  if(q.length>40)break;no||=new Set();for(const i of q)no.add(i)}
 let i=pick(m,q);if(i===undefined)return null;const w=[];while(i!==s){w.push(spotOf(m,i));i=from[i]}w.push(spotOf(m,s));w.reverse();const out=lead;let a=lead.at(-1)||[p.x,p.z],k=lead.length?1:0;while(k<w.length){let j=k;while(j+1<w.length&&clearLine(m,a,w[j+1]))j++;a=w[j];out.push(a);k=j+1}return out}
const nearest=(x,z)=>(m,q)=>{let d=1e9,b;for(const i of q){const[a,c]=spotOf(m,i),e=(a-x)**2+(c-z)**2;if(e<d){d=e;b=i}}return b},anywhere=(m,q)=>q[Math.random()*q.length|0];
const petSay=(p,t)=>{p.say=t;p.sayT=1.8;p.tag.textContent=t};
/* what they get up to between walks. Each act fades in and out over the pose below it: how often a dog and a cat do it, and for how long */
const ACTS={scratch:[3,1.5,3.2],stretch:[1.5,1.5,3],chase:[1.5,.25,3.6],shake:[1.2,.2,1.3],groom:[0,3.5,6],claw:[0,2.5,4],eat:[1,1,5],play:[3,3,0]};
const petThings=t=>state.items.filter(o=>o.t===t&&!(o.y>.3)&&objById.has(o.id)&&indoors(o.x,o.z)),oneOf=l=>l[Math.random()*l.length|0];
const bodyOf=p=>p.b.eye*.42,sleeping=q=>q.b&&!q.me&&q.do==='nap'&&q.lie>.6&&q.y<.2;
// on the move it swings round with some weight: the turning itself speeds up and slows down
const swing=(p,a,dt)=>{const d=Math.atan2(Math.sin(a-p.face),Math.cos(a-p.face)),v=p.tv=(p.tv||0)+(Math.max(-7,Math.min(7,d*8))-(p.tv||0))*Math.min(1,dt*16);p.face+=Math.abs(v*dt)>Math.abs(d)?d:v*dt};
const turnTo=(p,a,k)=>{p.face+=Math.atan2(Math.sin(a-p.face),Math.cos(a-p.face))*Math.min(1,k)};
// a point of a piece, given from its middle, after it was turned and resized
const onPiece=(o,[x,y,z])=>{const n=size({t:o.t,st:o.st}),q=size(o),c=Math.cos((o.r||0)*D2R),s=Math.sin((o.r||0)*D2R),u=x*q.w/n.w,v=z*q.d/n.d;return[o.x+u*c+v*s,y*(o.h?o.h/(sizeOf(o)?.h||o.h):1),o.z-u*s+v*c]};
// the first n steps up a tower: the way to where it takes off, and the jumps, turned with the piece
function climbUp(p,o,n){const st=styOf(o),a=(o.r||0)*D2R,c=Math.cos(a),s=Math.sin(a),[fx,,fz]=onPiece(o,[FROM[st][0],0,FROM[st][1]]),w=wayTo(p,nearest(fx,fz)),t=w?.at(-1),m=floorMap(p.fat);if(!t||Math.hypot(t[0]-fx,t[1]-fz)>.9)return false;if(m.ok[cellOf(m,fx,fz)])w.push([fx,fz]);p.way=w;p.tree=o.id;p.foot=w.at(-1);
 p.hops=PERCH[st].slice(0,n).map(q=>Object.assign(onPiece(o,q),{face:q[3]+a,out:[q[4]*c+q[5]*s,q[5]*c-q[4]*s],arc:q[6]}));return true}
const styOf=o=>KINDS[o.t].includes(o.st)?o.st:BASEMIX[o.t];
function plan(p){const N=NATURE[p.k],dog=p.b.dog,was=p.do;p.perch=p.hops=p.aim=p.toy=null;p.runs=0;p.curl=0;p.at=0;p.act='';
 // waking up starts with a stretch
 if(was==='nap'&&Math.random()<.75)return doAct(p,'stretch');
 if(Math.random()<.42){const l=Object.entries(ACTS).map(([k,v])=>[k,v[dog?0:1]*(k==='chase'?.4+N[4]*.35:k==='claw'?+!!petThings('pettree').length:k==='eat'?+!!petThings('petbowl').length:k==='play'?+!!petThings('pettoy').length:1)]);let r=Math.random()*l.reduce((a,q)=>a+q[1],0);for(const[k,v]of l)if((r-=v)<0)return doAct(p,k)}
 const r=Math.random()*(N[0]+N[1]+N[2]+N[3]+N[4]);let a=0,i=0;while(i<4&&(a+=N[i])<r)i++;if(i===3&&!indoors(player.x,player.z))i=0;p.do=['walk','nap','sit','near','run'][i];p.runs=i===4?3+Math.random()*3|0:0;p.left=[2,20,7,6,.2][i]*(.6+Math.random()*.9);
 if(i===1)bedDown(p);else p.way=i===2?null:wayTo(p,i===3?nearest(player.x+Math.sin(player.face+.8)*.6,player.z+Math.cos(player.face+.8)*.6):anywhere)}
// where to sleep: against a friend, up on a tower or the sofa, in a free pet bed, or in its own
function bedDown(p){const dog=p.b.dog,m=floorMap(),pals=[...pals4.values()].filter(q=>q!==p&&q.b),free=o=>!pals.some(q=>q.do==='nap'&&Math.hypot(q.x-o.x,q.z-o.z)<.35);p.spin=Math.PI*2*(dog?1.4:.8);p.curl=Math.random()<.75?Math.random()<.5?1:-1:0;p.pad=0;
 const f=pals.filter(sleeping);if(f.length&&Math.random()<.6){const q=oneOf(f),d=bodyOf(p)+bodyOf(q);for(const s of Math.random()<.5?[1,-1]:[-1,1]){const x=q.x+Math.cos(q.face)*d*s,z=q.z-Math.sin(q.face)*d*s;if(!m.ok[cellOf(m,x,z)]||pals.some(o=>o!==q&&Math.hypot(o.x-x,o.z-z)<d*.8))continue;p.way=wayTo(p,nearest(x,z));if(!p.way)continue;p.way.push([x,z]);p.aim=q.face;p.curl=0;p.pad=q.pad?q.pad+.05:0;p.love=q;return}}
 if(!dog){const t=petThings('pettree').filter(o=>PERCH[styOf(o)].length&&free(o));if(t.length&&Math.random()<.6){const o=oneOf(t),n=1+Math.random()*PERCH[styOf(o)].length|0;if(climbUp(p,o,n)){if(n<PERCH[styOf(o)].length)p.aim=p.hops.at(-1).face;return}}
  const s=state.items.filter(q=>['sofa','arm','lounge','bed','bean','pouf'].includes(q.t)&&objById.has(q.id));if(s.length&&Math.random()<.4){const q=oneOf(s),x=q.x+(Math.random()-.5)*.3,z=q.z+(Math.random()-.5)*.3;ray.set(v0.set(x,2,z),DOWN);ray.far=2;const h=ray.intersectObject(objById.get(q.id),true)[0];if(h&&h.point.y>.2&&h.point.y<.8){p.way=wayTo(p,nearest(x,z));p.hops=[[x,h.point.y,z]];return}}}
 const beds=petThings('petbed').filter(free),o=beds.length&&Math.random()<.7?oneOf(beds):p.item,st=o!==p.item&&styOf(o);if(st==='sofa'){p.way=wayTo(p,nearest(...onPiece(o,[0,0,.5]).filter((_,i)=>i!==1)));p.hops=[onPiece(o,[0,BEDPAD.sofa,.03])];return}
 p.pad=st?BEDPAD[st]:.035;p.way=wayTo(p,nearest(o.x,o.z));if(p.way)p.way.push([o.x,o.z]);if(st==='cave'||st==='basket')p.aim=(o.r||0)*D2R}
function doAct(p,k,which){p.do=p.act=k;p.at=0;p.left=ACTS[k][2]*(.8+Math.random()*.5);p.way=null;p.side=Math.random()<.5?1:-1;
 if(k==='chase'){const m=floorMap();p.hub=[p.x+Math.cos(p.face)*.16*p.side,p.z-Math.sin(p.face)*.16*p.side];for(let i=0;i<8;i++)if(!m.ok[cellOf(m,p.hub[0]+Math.cos(i*.785)*.26,p.hub[1]+Math.sin(i*.785)*.26)])return doAct(p,p.b.dog?'scratch':'groom')}
 else if(k==='claw'||k==='eat'){const o=which||oneOf(petThings(k==='claw'?'pettree':'petbowl').filter(o=>styOf(o)!=='litter'));if(!o){p.act='';p.do='sit';return}const post=k==='claw'?{oak:[-.2,0,-.12],plushy:[-.18,0,0],low:[.09,0,-.04],post:[0,0,0]}[styOf(o)]:[styOf(o)==='pair'?.1*p.side:0,0,0],[x,,z]=onPiece(o,post),d=p.b.eye*(k==='claw'?1.0:1.45),a=(o.r||0)*D2R,s=k==='claw'?[-1,1].map(q=>[x+Math.cos(a)*(size(o).w/2+.02)*q,z-Math.sin(a)*(size(o).w/2+.02)*q]):[[x+Math.sin(a)*(d+.02),z+Math.cos(a)*(d+.02)]],to=s.sort((u,v)=>Math.hypot(u[0]-x,u[1]-z)-Math.hypot(v[0]-x,v[1]-z))[0];
  p.way=wayTo(p,nearest(...to));const e=p.way?.at(-1);if(!e||Math.hypot(e[0]-x,e[1]-z)>.75){p.act='';p.do='sit';p.way=null;return}if(k==='eat')p.way.push(to);p.aim=()=>Math.atan2(x-p.x,z-p.z)}
 else if(k==='play'){const l=petThings('pettoy').filter(o=>!toys.get(o.id)?.by),o=oneOf(l);if(o)goFor(p,toyOf(o));else{p.act='';p.do='sit'}}}
function greet(p){p.do='near';p.act='';p.left=5;p.glad=6;p.hops=null;p.aim=null;p.way=wayTo(p,nearest(player.x,player.z));petSay(p,p.b?.dog?'❗':'💛')}
function strokePet(r){for(const p of pals4.values()){if(!p.b||p.me)continue;v0.copy(p.g.position);v0.y+=p.b.eye*.6;if(r.distanceSqToPoint(v0)<.2**2&&r.origin.distanceTo(v0)<9){petSay(p,'❤️');p.glad=5;if(p.jump||p.hops?.length&&p.y>.01)return true;/* up on something it stays there */const high=p.y>.01;p.do=high?'perch':'sit';p.nod=high;p.act='';p.aim=null;p.way=p.hops=null;p.left=5;p.face=Math.atan2(player.x-p.x,player.z-p.z);return true}}return false}
/* toys: they are thrown, roll and bounce where they lie. The dog brings them back, a cat bats them about. A toy that has moved is only saved when somebody picks it up in Decorate */
const toys=new Map(),spinQ=new THREE.Quaternion(),spinA=new THREE.Vector3();
const toyOf=o=>{let t=toys.get(o.id);if(!t||t.ox!==o.x||t.oz!==o.z)toys.set(o.id,t={id:o.id,ox:o.x,oz:o.z,x:o.x,y:o.y||0,z:o.z,v:[0,0,0],r:TOYR[styOf(o)],round:!!ROLLS[styOf(o)],q:new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0,1,0),(o.r||0)*D2R),by:null,go:false});return t};
const shove=(t,a,speed,up=0)=>{t.v=[Math.sin(a)*speed,up,Math.cos(a)*speed];t.go=true};
// from open floor a toy stays on open floor; from under a piece it may roll out, never through a wall
const shutOff=(m,x,z,nx,nz)=>!m.ok[cellOf(m,nx,nz)]&&(!!m.ok[cellOf(m,x,z)]||inHome(x,z)&&!inHome(nx,nz));
function liveToys(dt){const m=toys.size&&floorMap();for(const[id,t]of toys){const g=objById.get(id),o=g?.userData.item;if(!g||o.x!==t.ox||o.z!==t.oz||carry?.o===o||drag?.item===o){if(t.by)t.by.toy=null;toys.delete(id);if(g)g.quaternion.setFromAxisAngle(v0.set(0,1,0),(o.r||0)*D2R);continue}
  if(t.by){const b=t.by.b;if(!b||t.by.toy!==t){t.by=null;t.go=true;continue}b.B.head.localToWorld(v0.set(0,-b.usual*.0009,b.usual*(b.dog?.0052:.0035)));t.x=v0.x;t.y=v0.y;t.z=v0.z;t.v=[0,0,0];t.q.setFromAxisAngle(spinA.set(0,1,0),t.by.face);g.position.set(t.x,t.y-t.r,t.z);g.quaternion.copy(t.q);continue}
  if(t.go){const v=t.v;v[1]-=9.8*dt;let x=t.x+v[0]*dt,z=t.z+v[2]*dt;if(shutOff(m,t.x,t.z,x,t.z)){v[0]*=-.6;x=t.x}if(shutOff(m,x,t.z,x,z)){v[2]*=-.6;z=t.z}
   t.y+=v[1]*dt;if(t.y<=0){t.y=0;v[1]=v[1]<-.7?-v[1]*(t.round?.58:.25):0;const f=Math.exp(-dt*(t.round?.9:5));v[0]*=f;v[2]*=f}
   const d=Math.hypot(x-t.x,z-t.z);if(d>1e-5){spinA.set(t.round?z-t.z:0,t.round?0:1,t.round?t.x-x:0).normalize();t.q.premultiply(spinQ.setFromAxisAngle(spinA,t.round?d/t.r:d*3))}t.x=x;t.z=z;if(!t.y&&Math.hypot(v[0],v[2])<.06)t.go=false}
  // the middle of a round toy is what stays put while it turns
  if(t.round){v0.set(0,-t.r,0).applyQuaternion(t.q);g.position.set(t.x+v0.x,t.y+t.r+v0.y,t.z+v0.z)}else g.position.set(t.x,t.y,t.z);g.quaternion.copy(t.q);
  // walking into it sends it rolling
  if(!editing&&!t.go){const a=t.x-player.x,b=t.z-player.z;if(Math.hypot(a,b)<R+t.r+.05&&person?.amp>.3)shove(t,Math.atan2(a,b)+(Math.random()-.5)*.5,1.6,.5)}}}
// a toy that was played with is picked up where it lies now
function keepToy(id){const t=toys.get(id),o=t&&state.items.find(q=>q.id===id);if(!o||t.by)return;o.x=+t.x.toFixed(3);o.z=+t.z.toFixed(3);toys.delete(id);place(o);persist()}
// throws it the way there is most room, and calls whoever likes to run
function toss(t){const m=floorMap(),near=Math.hypot(t.x-player.x,t.z-player.z)<1.6&&!WHO[who].p,from=near?[player.x+Math.sin(player.face)*.25,player.z+Math.cos(player.face)*.25]:[t.x,t.z],want=near?player.face:Math.atan2(t.x-player.x,t.z-player.z);let best=-1,a0=want;for(let i=0;i<16;i++){const a=want+i*Math.PI/8;let d=0;while(d<3.4&&m.ok[cellOf(m,from[0]+Math.sin(a)*d,from[1]+Math.cos(a)*d)])d+=.14;const k=Math.min(d,3)+Math.cos(a-want)*.7;if(k>best){best=k;a0=a}}
 if(near&&m.ok[cellOf(m,...from)]){t.x=from[0];t.z=from[1];t.y=Math.min(1.3,eyeY()*.75);if(person&&view!=='first')player.face=a0;if(person)person.wave=.7;player.target=null}t.by=null;shove(t,a0+(Math.random()-.5)*.2,near?2.4:2,near?1.6:2.2);
 const l=[...pals4.values()].filter(p=>p.b&&!p.me&&p.y<.3).sort((p,q)=>Math.hypot(p.x-t.x,p.z-t.z)-Math.hypot(q.x-t.x,q.z-t.z)),d=l.find(p=>p.b.dog),c=l.find(p=>!p.b.dog);for(const p of[d,c])if(p&&(p.b.dog||!d||Math.random()<.5)){goFor(p,t);petSay(p,'❗')}}
function goFor(p,t){Object.assign(p,{do:'play',act:'',at:0,left:14,toy:t,stage:'go',bats:3+Math.random()*3|0,hops:null,aim:null,ask:0,glad:p.b.dog?8:0})}
function playOn(p,dt){const t=p.toy;p.left-=dt;if(!t||!toys.has(t.id)||t.by&&t.by!==p||p.left<0){if(t?.by===p){t.by=null;t.go=true}p.toy=null;p.way=null;p.do='sit';p.left=2;return}
 const d=Math.hypot(t.x-p.x,t.z-p.z),dog=p.b.dog;
 if(p.stage==='go'){if((p.ask-=dt)<0){p.ask=.3;p.way=wayTo(p,nearest(t.x,t.z))}const slow=Math.hypot(t.v[0],t.v[2])<1.1&&t.y<.15;if(!slow)return;
  if(dog&&d<p.b.eye*.75+.08){t.by=p;p.stage='back';p.ask=0;p.left=9}
  else if(!dog&&d<.42){p.way=null;p.stage='crouch';p.wait=.55}
  else if(!p.way?.length&&d>.5){p.do='sit';p.toy=null;p.left=4}}
 else if(p.stage==='back'){const e=Math.hypot(player.x-p.x,player.z-p.z);if(e<R+p.b.eye+.12||p.ask>0&&!p.way?.length){t.by=null;t.x=p.x+Math.sin(p.face)*p.b.eye*.9;t.z=p.z+Math.cos(p.face)*p.b.eye*.9;t.y=p.b.eye*.5;t.v=[0,0,0];t.go=true;p.toy=null;p.do='near';p.left=5;p.glad=5;p.way=null;petSay(p,'❤️')}else if(!p.ask||(p.ask-=dt)<0){p.ask=.8;p.way=wayTo(p,nearest(player.x,player.z))}}
 else if(p.stage==='crouch'){turnTo(p,Math.atan2(t.x-p.x,t.z-p.z),dt*8);if((p.wait-=dt)<0){const m=floorMap(),k=Math.max(0,d-.07)/(d||1),x=p.x+(t.x-p.x)*k,z=p.z+(t.z-p.z)*k;if(m.ok[cellOf(m,x,z)])leap(p,[x,0,z],.32,.14);p.stage='bat'}}
 else if(!p.jump){if(--p.bats<0){p.toy=null;p.do='sit';p.left=3;petSay(p,'💛');return}shove(t,p.face+(Math.random()-.5)*1.8,t.round?1.5:1.1,.5);p.stage='go';p.ask=0}}
// one jump, from here to there
function leap(p,to,time=.45,high=.16){p.jump={a:[p.x,p.y,p.z],b:to,t:0,T:time,h:to.arc??high,f0:p.face}}
// tap a toy to throw it
function playTap(r){if(tapFind(r))return true;for(const o of petThings('pettoy')){const t=toys.get(o.id);if(t?.by)continue;v0.set(t?t.x:o.x,(t?t.y:0)+.04,t?t.z:o.z);if(r.distanceSqToPoint(v0)<.13**2&&r.origin.distanceTo(v0)<12){toss(toyOf(o));return true}}return strokePet(r)}
/* tap a cat tower and the nearest cat climbs it, sits at the top and curls up there after a while. Tap again and the next cat goes up, or the last one comes down to you. The plain post is for claws */
// a tower is mostly air, so a finger that lands between its posts counts too, unless something stands in front
const treeBox=new THREE.Box3(),treePt=new THREE.Vector3();
function treeAt(e){const l=petThings('pettree');if(!l.length)return null;setRay(e);const seen=h=>h.object.visible&&h.object.parent.visible,h=ray.intersectObjects(furn.children,true).find(seen),w=view==='first'&&ray.intersectObjects(wallMeshes.filter(m=>m.visible),false)[0];let best=null,bd=Math.min(h?h.distance+.02:1e9,w?w.distance:1e9);
 for(const o of l){treeBox.setFromObject(objById.get(o.id));treeBox.min.x+=.06;treeBox.min.z+=.06;treeBox.max.x-=.06;treeBox.max.z-=.06;const p=ray.ray.intersectBox(treeBox,treePt),d=p&&p.distanceTo(ray.ray.origin);if(p&&d<bd){bd=d;best=o}}return best||l.find(o=>{let g=h?.object;while(g&&!g.userData.item)g=g.parent;return g?.userData.item===o&&(!w||w.distance>h.distance)})||null}
function treeTap(e){if(editing||eventOn||calling||duel)return false;const o=treeAt(e);if(!o)return false;const cats=petsHere().filter(p=>!p.b.dog&&p.do!=='bring'),[X,,Z]=onPiece(o,[0,0,0]),far=p=>Math.hypot(p.x-X,p.z-Z);if(!cats.length){if(!VISIT)toast('Cats climb this. Add one with the 🐾 button');return!VISIT}
 const L=PERCH[styOf(o)].map(q=>onPiece(o,q)),on=cats.filter(p=>p.tree===o.id&&(p.do==='perch'||p.do==='nap')&&(p.y>.01||p.hops?.length)),p=cats.filter(p=>!on.includes(p)).sort((a,b)=>far(a)-far(b))[0];
 if(!L.length){if(p&&p.act!=='claw'){drop1(p);doAct(p,'claw',o);if(p.act)petSay(p,'❗')}return true}
 // the highest place nobody has
 const n=L.findLastIndex(q=>!on.some(c=>{const t=c.hops?.at(-1)||[c.x,c.y,c.z];return Math.hypot(q[0]-t[0],q[1]-t[1],q[2]-t[2])<.3}));
 if(p&&n>=0&&(!on.length||n<L.length-1||!on.some(c=>c.hops?.length))){drop1(p);if(climbUp(p,o,n+1)){const top=n===L.length-1,l=p.hops.at(-1).face;Object.assign(p,{do:'perch',act:'',left:9+Math.random()*4,nod:1,glad:4,curl:0,spin:0,aim:top?()=>Math.atan2(player.x-p.x,player.z-p.z):l});petSay(p,'❗');return true}}
 const d=on.filter(c=>!c.jump&&!c.hops?.length).sort((a,b)=>b.y-a.y)[0];if(d)greet(d);return true}
// whatever it was busy with is put down
const drop1=p=>{if(p.toy?.by===p){p.toy.by=null;p.toy.go=true}p.toy=p.love=null;p.runs=0};
const breed=styOf;
function livePets(dt){petLook-=dt;if(petLook<=0){petLook=.4;const own=state.items.filter(o=>CAT[o.t]?.pet).slice(0,6),ids=new Set(own.map(o=>o.id));
  for(const[id,p]of pals4)if(!ids.has(id)||p.k!==breed(p.item=own.find(o=>o.id===id))){if(p.me)beHuman();scene.remove(p.g);if(p.b)scrap(p.b.g);p.tag.remove();p.gone=true;pals4.delete(id)}
  for(const o of own)if(!pals4.has(o.id)){const k=breed(o),p={k,item:o,g:new THREE.Group(),x:o.x,z:o.z,y:0,face:Math.random()*6,t:0,do:'nap',act:'',at:0,ae:0,left:3+Math.random()*6,lie:1,sit:0,glad:0,sayT:0,pad:.035,pady:.035,curl:1,curled:1,spin:0,tag:document.createElement('div')};p.tag.className='petsay';p.tag.style.display='none';$('labels').append(p.tag);pals4.set(o.id,p);
   makePerson(k).then(b=>{if(!b)return;if(p.gone){scrap(b.g);return}dress(b,VISIT?[WHO[k].h,0,-1,-1,-1,-1]:lookOf(k));p.b=b;p.g.add(b.g);scene.add(p.g);if(newPet===o.id){newPet='';p.do='sit';p.lie=0;p.left=1;greet(p)}drawForm()}).catch(()=>{})}
  const now=indoors(player.x,player.z);if(now&&!wasIn&&alive())for(const p of pals4.values())if(!p.me&&(p.b?.dog||Math.random()<.3))greet(p);wasIn=now;drawForm();drawHouse()}
 for(const p of pals4.values()){if(!p.b)continue;if(p.me){p.tag.style.display='none';continue}p.glad=Math.max(0,p.glad-dt);p.at+=dt;let sp=0;
  if(p.item.id===selected||carry?.o===p.item)Object.assign(p,{x:p.item.x,z:p.item.z,y:0,way:null,hops:null,jump:null,aim:null,do:'nap',act:'',left:4,spin:0,pad:.035});
  if(p.do==='play'&&!p.jump)playOn(p,dt);if(p.do==='bring'&&!p.jump)bringOn(p,dt);
  // it has looked about enough from up there, and curls up
  if(p.do==='perch'&&p.left<=0&&p.y>.01&&!p.jump&&p.nod){p.nod=0;p.do='nap';p.left=14+Math.random()*14;p.curl=Math.random()<.5?1:-1}
  const at=p.way?.[0],up=p.lie+p.sit,j=p.jump;let dwell=false;
  if(j){j.t+=dt/j.T;const u=Math.min(1,j.t),e=u*u*(3-2*u),[ax,ay,az]=j.a,[bx,by,bz]=j.b;p.x=ax+(bx-ax)*e;p.z=az+(bz-az)*e;if(j.b.out){const k=Math.sin(u*Math.PI);p.x+=j.b.out[0]*k;p.z+=j.b.out[1]*k}p.y=ay+(by-ay)*(by>ay?1-(1-u)**2:u*u)+Math.sin(u*Math.PI)*j.h;if(j.b.face!=null)p.face=j.f0+Math.atan2(Math.sin(j.b.face-j.f0),Math.cos(j.b.face-j.f0))*e;else if(Math.hypot(bx-ax,bz-az)>.05)turnTo(p,Math.atan2(bx-ax,bz-az),dt*12);if(u>=1){p.y=by;p.jump=null;p.pause=.22}}
  // down from wherever it lay before going anywhere
  else if(p.y>.01&&(at||!p.hops?.length&&(p.do!=='nap'&&p.do!=='perch'||p.left<=0))){const m=floorMap(),w=p.foot&&Math.hypot(p.foot[0]-p.x,p.foot[1]-p.z)<1.2&&m.ok[cellOf(m,...p.foot)]?p.foot:wayTo(p,(m,q)=>q[0])?.at(-1)||[p.x,p.z];p.foot=null;if(!at)p.hops=null;leap(p,[w[0],0,w[1]],.3+p.y*.14,.05)}
  else if(at){const dx=at[0]-p.x,dz=at[1]-p.z,d=Math.hypot(dx,dz);if(d<.05)p.way.shift();else{const want=Math.atan2(dx,dz),off=Math.abs(Math.atan2(Math.sin(want-p.face),Math.cos(want-p.face)));sp=NATURE[p.k][5]*(eventOn?.film?1.5:1)*(p.do==='run'||p.do==='play'&&p.stage==='go'?2.4:p.glad?1.7:1)*(off>.9?.15:1)*(1-Math.min(1,up+p.ae));const st=Math.min(d,sp*dt);p.x+=dx/d*st;p.z+=dz/d*st;swing(p,want,dt)}if(p.do==='near'&&p.way?.length<2&&Math.hypot(player.x-p.x,player.z-p.z)<.55)p.way=null}
  else if(p.hops?.length){if((p.pause=(p.pause||0)-dt)<0){const h=p.hops.shift();leap(p,h,.34+(h[1]-p.y)*.22,.1)}}
  else if(p.do==='run'&&p.runs-->0)p.way=wayTo(p,anywhere);
  else if(p.do==='play'){if(p.stage==='go')dwell=true}
  else if(p.do==='bring'){}
  else{dwell=true;const a=typeof p.aim==='function'?p.aim():p.aim;
   if(p.do==='nap'&&p.spin>0&&p.y<.01){sp=.32;const s=Math.min(p.spin,dt*4.2);p.spin-=s;p.face+=s*(p.curl||1);dwell=false}
   else if(a!=null)turnTo(p,a,dt*5);
   if(p.do==='near'){turnTo(p,Math.atan2(player.x-p.x,player.z-p.z),dt*4)}
   if(p.do==='chase'&&p.ae>.5){const w=1.5/.17,s=-p.side;sp=1.35;p.face-=w*.62*dt*s;const c=Math.cos(p.face),n=Math.sin(p.face);p.x=p.hub[0]-c*.16*p.side;p.z=p.hub[1]+n*.16*p.side}
   p.left-=dt;if(p.do==='nap'&&p.lie>.95&&(p.z4=(p.z4||4)-dt)<0){p.z4=7+Math.random()*5;petSay(p,p.love?.do==='nap'?'💕':'💤');p.love=null}
   if(p.left<=0&&!(p.y>.01)&&!p.act){if(alive())plan(p);else{if(p.do!=='nap')p.do='sit';p.aim=null;p.left=5}}else if(p.left<=0&&p.act&&p.ae<.06){p.act='';p.do='sit';p.left=.4+Math.random();p.aim=null}}
  const on=dwell&&p.left>0,ease=(v,to,k)=>v+(to-v)*Math.min(1,dt*k);
  p.lie=ease(p.lie,on&&p.do==='nap'?1:0,p.do==='nap'?2:5);p.sit=ease(p.sit,on&&(['sit','near','scratch','groom','perch'].includes(p.do)||p.do==='play'&&p.b.dog)?1:0,5);p.ae=ease(p.ae,on&&p.act&&p.act===p.do?1:0,p.act==='chase'?4:6);p.curled=ease(p.curled||0,p.curl||0,3);p.pady=ease(p.pady,p.do==='nap'&&!p.way?.length&&p.y<.01?p.pad:0,5);if(!on){if(p.lie<.12)p.lie=0;if(p.sit<.12)p.sit=0}
  p.t+=dt*sp*3.6;p.g.position.set(p.x,p.y+p.pady,p.z);p.g.rotation.y=p.face;limber(p.b);prowl(p.b,dt,sp,p.t);rest(p);antics(p);blink(p.b,p.do==='nap'&&p.lie>.7?1:p.ae>.5&&(p.act==='scratch'||p.act==='groom')?.45:0,dt);
  p.sayT-=dt;const show=p.sayT>0&&p.g.visible;if(show){v0.set(p.x,p.y+p.b.eye*1.5+.12+(1.8-p.sayT)*.06,p.z).project(camera);p.tag.style.left=((v0.x*mir+1)/2*innerWidth)+'px';p.tag.style.top=((1-v0.y)/2*innerHeight)+'px'}p.tag.style.display=show&&v0.z<1?'block':'none'}
 if(stand){stand.p.idle=(stand.p.idle||0);stride(dt,0,stand.p,0)}if(person?.cat)blink(person,0,dt);liveToys(dt);liveFind(dt)}
// every pose starts from straight limbs
const limber=b=>{for(const k in b.B)b.B[k].rotation.set(0,0,0)};
// how far a tail stands up, so that lying down can lay it on the floor
function lowTail(b){if(!b.low){for(const k of['tail1','tail2','tail3'])b.B[k].rotation.order='YXZ';const e=o=>Math.atan2(o.position.y,-o.position.z);b.low=[e(b.B.tail2),e(b.B.tail3)]}return b.low}
// folds the legs under for sitting and napping, on top of the walk
function rest(p){const{B,y}=p.b,s=p.sit*(1-p.lie),l=p.lie,n=performance.now()/1000,br=Math.sin(n*2.1)*.012,mix=(o,to,k)=>{o.rotation.x+=(to-o.rotation.x)*k};if(s<.01&&l<.01){if(p.glad)B.tail1.rotation.y=.5*Math.sin(n*16);return}
 const a=.5*s;B.pelvis.rotation.x=-a;B.pelvis.position.y=y*(1-.56*s-.6*l)+y*br;
 for(const d of['l','r']){mix(B['fore1_'+d],a,s);mix(B['fore2_'+d],0,s);mix(B['hind1_'+d],-.75,s);mix(B['hind2_'+d],2.35,s);mix(B['fore1_'+d],-1.5,l);mix(B['fore2_'+d],-.2,l);mix(B['hind1_'+d],-1.2,l);mix(B['hind2_'+d],2.5,l)}
 B.neck.rotation.x+=.32*s+.55*l;B.head.rotation.x+=.12*s+.1*l;B.tail1.rotation.x+=-.35*s;if(l>.01){const[e1,e2]=lowTail(p.b);B.tail1.rotation.x-=(e1*.96+.1)*l;B.tail2.rotation.x-=(e2-e1)*l}B.tail1.rotation.y=p.glad?.5*Math.sin(n*14):B.tail1.rotation.y*(1-.8*l)+1.1*l;B.tail2.rotation.y+=.9*l;B.tail3.rotation.y+=.5*l;
 // curled up: nose towards the tail
 const c=p.curled*l;if(Math.abs(c)>.01){const k=Math.abs(c);B.neck.rotation.x+=.22*k;B.spine.rotation.y+=.95*c;B.neck.rotation.y+=.95*c;B.head.rotation.y=B.head.rotation.y*(1-k)+.55*c;B.pelvis.rotation.y+=-.45*c;B.tail1.rotation.y=B.tail1.rotation.y*(1-k)-1.1*c;B.tail2.rotation.y=B.tail2.rotation.y*(1-k)-.8*c;B.tail3.rotation.y=B.tail3.rotation.y*(1-k)-.6*c;B.fore1_l.rotation.x+=.5*k;B.fore1_r.rotation.x+=.5*k}}
/* eyelids: the eyeballs take the colour of the fur around them, from the top down, and a dark line marks where the lids meet. tools/build-pets.py lays the eyes out as two balls of 378 points, each followed by its glint of 35 */
function lidsOf(b){if(b.lids!==undefined)return b.lids;const eye=b.body.children.find(m=>m.part==='eyes'&&m.geometry.attributes.position.count===996),fur=b.body.children.find(m=>m.part==='fur');if(!eye||!fur)return b.lids=null;
 const a=eye.geometry.attributes,P=a.position,C=a.color,F=fur.geometry.attributes,h=new THREE.Vector3(),head=b.B.head;for(let o=head;o?.isBone;o=o.parent)h.add(o===b.B.pelvis?v0.set(o.position.x,b.y,o.position.z):o.position);
 const L={eye,open:C.array.slice(),at0:P.array.slice(),k:0,balls:[],line:null,rim:[],fur:F.color,soft:0},pts=[];for(const s of[0,413]){const c=[0,1,2].map(i=>(P.array[s*3+i]+P.array[(s+377)*3+i])/2),r=(P.array[s*3+2]-P.array[(s+377)*3+2])/2,near=[],rim=[];
  for(let i=0;i<F.position.count;i++){const q=[F.position.getX(i),F.position.getY(i),F.position.getZ(i)],d=Math.hypot(q[0]-c[0],q[1]-c[1],q[2]-c[2])/r;if(d<1.5)rim.push([i,q]);else if(d<2.4)near.push([i,q])}
  // every point borrows from the nearest fur outside the dark rim
  const fur1=q=>{let m=9,n=-1;for(const[i,p]of near){const d=(p[0]-q[0])**2+(p[1]-q[1])**2+(p[2]-q[2])**2;if(d<m){m=d;n=i}}return n<0?[.2,.15,.1]:[0,1,2].map(j=>F.color.array[n*3+j])},col=[];for(let i=s;i<s+413;i++)col.push(...fur1([0,1,2].map(j=>P.array[i*3+j])).map(v=>v*.92));
  for(const[i,q]of rim)L.rim.push([i,fur1(q),[0,1,2].map(j=>F.color.array[i*3+j])]);L.balls.push({s,c,r,col});const yaw=Math.sign(c[0])*.28,l=[];for(let i=0;i<=12;i++){const u=i/6-1,t=yaw+u*1.02,e=-.3+.24*u*u;l.push(new THREE.Vector3(c[0]+Math.sin(t)*Math.cos(e)*r*1.01,c[1]+Math.sin(e)*r*1.01,c[2]+Math.cos(t)*Math.cos(e)*r*1.01).sub(h))}pts.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(l),16,r*.055,5))}
 L.line=new THREE.Group();for(const q of pts)L.line.add(new THREE.Mesh(q,new THREE.MeshStandardMaterial({color:'#17110e',roughness:.8})));L.line.visible=false;head.add(L.line);return b.lids=L}
// asleep, the dark rim round the eye goes as well; a blink leaves it
function lids(b,k,deep=0){const L=lidsOf(b);if(!L)return;if(deep!==L.soft){L.soft=deep;for(const[i,on,off]of L.rim)L.fur.array.set(deep?on:off,i*3);L.fur.needsUpdate=true}if(Math.abs(k-L.k)<.02&&(k===L.k||k>0&&k<1))return;L.k=k;const a=L.eye.geometry.attributes,C=a.color.array,P=a.position.array;for(const{s,c,r,col}of L.balls){const edge=1.05-k*2.1;
  for(let i=s;i<s+413;i++){const y=(L.at0[i*3+1]-c[1])/r,on=k>.01&&y>edge,g=i>=s+378;for(let j=0;j<3;j++){C[i*3+j]=on||g&&k>.4?col[(i-s)*3+j]:L.open[i*3+j];if(g)P[i*3+j]=k>.4?c[j]:L.at0[i*3+j]}}}
 a.color.needsUpdate=a.position.needsUpdate=true;L.eye.material.roughness=.25+.55*k;L.line.visible=k>.9}
// want is how far shut they should be; in between they blink
function blink(b,want,dt){b.wink=(b.wink??2+Math.random()*4)-dt;if(b.wink<-.16)b.wink=2.5+Math.random()*5;const to=b.wink<0?1:want;b.shut=(b.shut||0)+Math.sign(to-(b.shut||0))*Math.min(Math.abs(to-(b.shut||0)),dt*(want===1&&b.wink>0?2.2:11));lids(b,b.shut,want===1&&b.shut>.6?1:0)}
// scratching, stretching, shaking, washing and the rest, laid over the pose; k is how far into it
function antics(p){const{B,y}=p.b,t=p.at,j=p.jump;if(j){const u=Math.min(1,j.t),k=Math.sin(u*Math.PI),r=(j.b[1]>j.a[1]+.05?-.55:j.b[1]<j.a[1]-.05?.4:.0)*k;B.pelvis.rotation.x+=r;for(const d of['l','r']){B['fore1_'+d].rotation.x-=1.1*k;B['hind1_'+d].rotation.x+=.7*k;B['hind2_'+d].rotation.x+=.3*k}return}
 if(p.toy&&p.stage==='crouch'){const k=Math.min(1,(.55-p.wait)*5);B.pelvis.rotation.x+=.2*k;B.pelvis.position.y-=y*.16*k;B.pelvis.rotation.y+=.12*Math.sin(t*22)*k;for(const d of['l','r']){B['fore1_'+d].rotation.x-=.75*k;B['fore2_'+d].rotation.x+=.9*k;B['hind1_'+d].rotation.x-=.6*k;B['hind2_'+d].rotation.x+=.9*k}B.neck.rotation.x-=.15*k;return}
 const k=p.ae,a=p.act;if(k<.01||!a)return;const s=p.side||1,S=s>0?'l':'r';
 if(a==='scratch'){const f=Math.sin(t*34)*(.6+.4*Math.sin(t*2.2)**2);B.pelvis.rotation.z+=.16*s*k;B['hind1_'+S].rotation.x+=(-1.15+.16*f)*k;B['hind1_'+S].rotation.z+=.35*s*k;B['hind2_'+S].rotation.x+=(-1.1+.4*f)*k;B.neck.rotation.y+=.45*s*k;B.neck.rotation.z+=-.35*s*k;B.head.rotation.z+=(-.35*s+.03*f)*k;B.head.rotation.x+=.25*k}
 else if(a==='stretch'){const e=Math.sin(Math.min(1,t/2.4)*Math.PI)*k,h=Math.max(0,Math.sin((t-1.6)*2.1))*k*(t>1.6&&t<3.1?1:0);B.pelvis.rotation.x+=.42*e;for(const d of['l','r']){B['fore1_'+d].rotation.x-=1.35*e;B['fore2_'+d].rotation.x+=.1*e;B['hind1_'+d].rotation.x-=.42*e;}B.spine.rotation.x+=.12*e;B.neck.rotation.x-=.65*e;B.head.rotation.x-=.15*e;B.tail1.rotation.x+=.25*e;B['hind1_'+S].rotation.x+=.7*h;B['hind2_'+S].rotation.x+=.25*h}
 else if(a==='shake'){const e=Math.sin(Math.min(1,t/1.2)*Math.PI)*k,f=Math.sin(t*46);B.pelvis.rotation.z+=.16*f*e;B.spine.rotation.z+=.2*Math.sin(t*46-.7)*e;B.neck.rotation.z+=.3*Math.sin(t*46-1.5)*e;B.head.rotation.z+=.42*Math.sin(t*46-2.2)*e;B.tail1.rotation.y+=.5*f*e;B.neck.rotation.x+=.35*e}
 else if(a==='chase'){B.spine.rotation.y+=.8*s*k;B.neck.rotation.y+=.95*s*k;B.head.rotation.y+=.6*s*k;B.pelvis.rotation.y+=-.4*s*k;B.tail1.rotation.x-=.6*k;B.tail1.rotation.y+=-1*s*k;B.tail2.rotation.y+=-.5*s*k;B.pelvis.rotation.z+=.1*s*k}
 else if(a==='groom'){const f=.5+.5*Math.sin(t*5.5),w=t%9<6;if(w){B['fore1_'+S].rotation.x+=-1.25*k;B['fore1_'+S].rotation.z+=-.2*s*k;B['fore2_'+S].rotation.x+=(-1.35+.15*f)*k;B.neck.rotation.x+=(.28+.14*f)*k;B.head.rotation.x+=(.3+.22*f)*k;B.head.rotation.y+=.22*s*k}else{B.neck.rotation.y+=1.0*s*k;B.head.rotation.y+=.7*s*k;B.neck.rotation.x+=(.2+.15*f)*k;B.head.rotation.x+=(.25+.2*f)*k}}
 else if(a==='claw'){B.pelvis.rotation.x-=.95*k;B.pelvis.position.y-=y*.12*k;for(const[d,o]of[['l',0],['r',Math.PI]]){const f=Math.sin(t*9+o);B['hind1_'+d].rotation.x+=.55*k;B['hind2_'+d].rotation.x+=.5*k;B['fore1_'+d].rotation.x+=(-.75+.28*f)*k;B['fore2_'+d].rotation.x+=(-.35-.2*f)*k}B.neck.rotation.x+=.3*k;B.head.rotation.x+=.25*k}
 else if(a==='eat'){const f=Math.sin(t*11);B.pelvis.rotation.x+=.1*k;for(const d of['l','r']){B['fore1_'+d].rotation.x+=-.1*k;B['hind1_'+d].rotation.x+=-.1*k}B.neck.rotation.x+=(1.0+.05*f)*k;B.head.rotation.x+=(-.1+.09*f)*k}}
/* one button swaps between you and your pet. You stay where you stood, and the pet is where it was: nothing has to be fetched */
let stand=null,lastSelf='man',newPet='';
function bePet(p){if(!p?.b||stand||!person)return;const w=wayTo(p,(m,q)=>q[0])?.at(-1);if(p.toy?.by===p)p.toy.by=null;stand={p:person,who,g:new THREE.Group(),x:player.x,z:player.z,face:player.face,view:roam?'third':view,pet:p};stand.g.position.set(player.x,0,player.z);stand.g.rotation.y=player.face;scene.add(stand.g);stand.g.add(person.g);person.idle=0;
 p.me=true;p.act='';p.toy=p.way=p.hops=p.jump=p.aim=null;limber(p.b);person=p.b;avatar.add(p.b.g);who=p.k;R=WHO[who].r;if(p.y>.01&&w){p.x=w[0];p.z=w[1]}player.x=p.x;player.z=p.z;player.face=openWay(p.x,p.z,p.face);player.target=null;marker.visible=false;ring.visible=true;turn.visible=false;standClear();avatar.rotation.y=player.face+Math.PI;setView('first');drawWho();persistUI();drawForm()}
function beHuman(){if(!stand)return;const s=stand,p=s.pet;stand=null;p.me=false;limber(p.b);p.g.add(p.b.g);Object.assign(p,{x:player.x,z:player.z,y:0,face:avatar.rotation.y,do:'sit',act:'',left:3,lie:0,sit:0,ae:0,pady:0,glad:3});petSay(p,'❤️');
 person=s.p;avatar.add(person.g);scene.remove(s.g);who=s.who;R=WHO[who].r;player.x=s.x;player.z=s.z;player.face=s.face;player.target=null;ring.visible=!person.chair;turn.visible=!!person.chair;standClear();avatar.rotation.y=player.face;setView(s.view);drawWho();persistUI();drawForm()}
// the way with most room, as near as can be to where it was looking. First person looks the other way round
function openWay(x,z,a){const m=floorMap();let best=-9,to=a;for(let i=0;i<16;i++){const b=a+i*Math.PI/8;let d=0;while(d<4&&m.ok[cellOf(m,x+Math.sin(b)*d,z+Math.cos(b)*d)])d+=.14;const k=d+Math.cos(b-a)*.5;if(k>best){best=k;to=b}}return to+Math.PI}
const petsHere=()=>[...pals4.values()].filter(p=>p.b&&!p.me);
let formKey='';
function drawForm(){const b=$('form'),pet=!!WHO[who].p,l=pet?[]:petsHere(),n=!pet&&l.length?l.sort((p,q)=>Math.hypot(p.x-player.x,p.z-player.z)-Math.hypot(q.x-player.x,q.z-player.z))[0].k:'',k=pet?'me':n||'none';if(VISIT){b.hidden=true;return}if(k===formKey)return;formKey=k;const t=pet?'Back to yourself':n?'See as your pet':'Get a pet';b.title=t;b.setAttribute('aria-label',t);b.firstElementChild.hidden=!n;if(n)b.firstElementChild.src=`people/${n}.webp`;b.children[1].toggleAttribute('hidden',!pet);b.children[2].toggleAttribute('hidden',k!=='none')}
$('form').onclick=()=>{if(stand)return beHuman();if(WHO[who].p){loadPerson(looks.me&&WHO[lastSelf].you||!WHO[lastSelf].you?lastSelf:'man');persistUI();formKey='';drawForm();return}const l=petsHere();if(l.length){bePet(l.sort((p,q)=>Math.hypot(p.x-player.x,p.z-player.z)-Math.hypot(q.x-player.x,q.z-player.z))[0]);return}if($('petpick').hidden)drawLitter();$('petpick').hidden=!$('petpick').hidden};
function drawLitter(){$('petpick').innerHTML=Object.entries(WHO).filter(([,w])=>w.p).map(([k,w])=>`<button data-k="${k}" aria-label="${w.n}" title="${w.n}"><img src="people/${k}.webp" alt="" width="45" height="60">${weight(['people/'+k+'.bin'])}</button>`).join('')}
$('petpick').onclick=e=>{const k=e.target.closest('button')?.dataset.k;if(!k)return;$('petpick').hidden=true;addPet(k)};
addEventListener('pointerdown',e=>{if(!$('petpick').hidden&&!e.target.closest('#petpick,#form'))$('petpick').hidden=true},true);
// a pet moves in: its bed goes to a free spot nearby, and it comes to say hello
function addPet(k){if(!roomFor(WHO[k].p==='cat'?'petcat':'petdog'))return;const o={id:uid(),t:WHO[k].p==='cat'?'petcat':'petdog',x:0,z:0,r:0,st:k},c=indoors(player.x,player.z)?player:CEN,s=floorSpot(o,c.x-Math.sin(player.yaw)*.6,c.z-Math.cos(player.yaw)*.6),before=snapshot();o.x=+s.x.toFixed(2);o.z=+s.z.toFixed(2);state.items.push(o);buildItem(o);pushUndo(before);refreshColliders();persist();petLook=0;newPet=o.id;toast(WHO[k].n+' has moved in')}
/* people fidget when they stand still: they look about, shift their weight and stretch. wave is a throw */
function fidget(p,dt,m){const B=p.B;if(p.wave>0){p.wave-=dt;const u=1-Math.max(0,p.wave)/.7,k=Math.sin(u*Math.PI);if(!p.elder)turnX(B.upperarm_r.quaternion,-2.5*k*(1-u*.4));B.spine_02.rotation.y+=.25*k;return}
 if(m>.15){p.idle=0;p.fid='';return}p.idle=(p.idle||0)+dt;if(p.idle<4)return;if(!p.fid){p.fid=oneOf(p.elder?['look','sway']:['look','look','sway','reach','watch']);p.ft=0;p.fs=Math.random()<.5?1:-1}
 const T={look:5,sway:6,reach:4.2,watch:3.6}[p.fid],t=p.ft+=dt;if(t>T){p.fid='';p.idle=1-Math.random()*5;return}const k=Math.min(1,t*1.6,(T-t)*1.6),e=k*k*(3-2*k),s=p.fs;
 if(p.fid==='look'){const a=Math.sin(t/T*PI2)*s;B.head.rotation.y+=.62*a*e;B.neck_01.rotation.y=.2*a*e;B.spine_03.rotation.y=.12*a*e;p.nk=1}
 else if(p.fid==='sway'){B.pelvis.rotation.z=.045*s*e;B.spine_01.rotation.z=-.075*s*e;B.head.rotation.z=.04*s*e;p.nk=1}
 else if(p.fid==='reach'){for(const d of['l','r']){turnX(B['upperarm_'+d].quaternion,-2.75*e);elbow(p,d,-.12-.5*Math.sin(Math.min(1,k)*Math.PI))}B.spine_02.rotation.x=-.09*e;B.neck_01.rotation.x-=.2*e;p.nk=1}
 else{turnX(B.upperarm_l.quaternion,-.55*e);elbow(p,'l',-.12-1.35*e);B.neck_01.rotation.x+=.22*e;B.head.rotation.x=.18*e;B.head.rotation.y+=.2*e;p.nk=1}}
// what fidgeting bent and walking doesn't set by itself
function unfidget(p){if(!p.nk)return;p.nk=0;const B=p.B;B.neck_01.rotation.y=B.spine_03.rotation.y=B.pelvis.rotation.z=B.spine_01.rotation.z=B.head.rotation.z=B.head.rotation.x=B.spine_02.rotation.x=0}
