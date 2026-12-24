/* ---------- pets that live here: each has a bed, and spends the day as it likes ---------- */
const pals4=new Map(),CELL=.14;let petMap=null,petLook=0,wasIn=true;
// how each kind likes to spend its time: walking, napping, sitting, company, running about; then pace
const NATURE={cat:[4,4,3,2,1,.65],british:[2,7,4,1,0,.5],siamese:[5,2,2,5,1,.75],ragdoll:[2,5,3,5,0,.5],singapura:[6,2,2,2,3,.8],calico:[4,4,3,1,1,.65],poodle:[4,2,2,5,2,.9],shihtzu:[2,6,3,3,0,.6],pug:[2,7,3,3,1,.6],chihuahua:[5,2,3,5,2,.95],jack:[6,1,1,3,6,1.1],pom:[4,2,3,4,3,.85],schnauzer:[4,3,4,3,1,.9],special:[5,3,3,4,3,1.1]};
function floorMap(){if(petMap?.of===colliders)return petMap;const nx=Math.ceil(1010*S/CELL),nz=Math.ceil(740*S/CELL),ok=new Uint8Array(nx*nz),W=WALK.slice(0,-1),g=.1;for(let i=0;i<ok.length;i++){const x=(i%nx+.5)*CELL,z=((i/nx|0)+.5)*CELL;ok[i]=W.some(([a,b,c,d])=>x>a-.02&&x<c+.02&&z>b-.02&&z<d+.02)&&!colliders.some(([a,b,c,d])=>x>a-g&&x<c+g&&z>b-g&&z<d+g)?1:0}return petMap={of:colliders,nx,nz,ok}}
const cellOf=(m,x,z)=>Math.max(0,Math.min(m.nz-1,z/CELL|0))*m.nx+Math.max(0,Math.min(m.nx-1,x/CELL|0)),spotOf=(m,i)=>[(i%m.nx+.5)*CELL,((i/m.nx|0)+.5)*CELL];
const clearLine=(m,[a,b],[c,d])=>{const n=Math.ceil(Math.hypot(c-a,d-b)/.06);for(let i=0;i<=n;i++)if(!m.ok[cellOf(m,a+(c-a)*i/n,b+(d-b)*i/n)])return false;return true};
// floods outward from the pet; `pick` chooses among everywhere it can reach
function wayTo(p,pick){const m=floorMap();let s=cellOf(m,p.x,p.z);if(!m.ok[s]){let d=1e9,t=s;for(let i=0;i<m.ok.length;i++)if(m.ok[i]){const[x,z]=spotOf(m,i),e=(x-p.x)**2+(z-p.z)**2;if(e<d){d=e;t=i}}s=t}
 const from=new Int32Array(m.ok.length).fill(-1),q=[s];from[s]=s;for(let h=0;h<q.length;h++){const i=q[h],x=i%m.nx,go=(j,ok)=>{if(ok&&from[j]<0&&m.ok[j]){from[j]=i;q.push(j)}};go(i-1,x>0);go(i+1,x<m.nx-1);go(i-m.nx,i>=m.nx);go(i+m.nx,i+m.nx<m.ok.length)}
 let i=pick(m,q);if(i===undefined)return null;const w=[];while(i!==s){w.push(spotOf(m,i));i=from[i]}w.push(spotOf(m,s));w.reverse();const out=[];let a=[p.x,p.z],k=0;while(k<w.length){let j=k;while(j+1<w.length&&clearLine(m,a,w[j+1]))j++;a=w[j];out.push(a);k=j+1}return out}
const nearest=(x,z)=>(m,q)=>{let d=1e9,b;for(const i of q){const[a,c]=spotOf(m,i),e=(a-x)**2+(c-z)**2;if(e<d){d=e;b=i}}return b},anywhere=(m,q)=>q[Math.random()*q.length|0];
const petSay=(p,t)=>{p.say=t;p.sayT=1.8;p.tag.textContent=t};
function plan(p){const N=NATURE[p.k],r=Math.random()*(N[0]+N[1]+N[2]+N[3]+N[4]);let a=0,i=0;while(i<4&&(a+=N[i])<r)i++;if(i===3&&!indoors(player.x,player.z))i=0;p.do=['walk','nap','sit','near','run'][i];p.runs=i===4?3+Math.random()*3|0:0;p.left=[2,18,7,6,.2][i]*(.6+Math.random()*.9);p.perch=null;
 if(i===1){const o=p.item;let at=[o.x,o.z];
  // a cat may prefer the sofa
  if(!p.b.dog&&Math.random()<.45){const l=state.items.filter(q=>['sofa','arm','lounge','bed','bean','pouf'].includes(q.t)&&objById.get(q.id));if(l.length){const q=l[Math.random()*l.length|0],g=objById.get(q.id),x=q.x+(Math.random()-.5)*.3,z=q.z+(Math.random()-.5)*.3;ray.set(v0.set(x,2,z),DOWN);ray.far=2;const h=ray.intersectObject(g,true)[0];if(h&&h.point.y>.2&&h.point.y<.8){p.perch=[x,h.point.y,z];at=[x,z]}}}
  p.way=wayTo(p,nearest(...at));if(p.way&&!p.perch)p.way.push(at)}
 else p.way=i===2?null:wayTo(p,i===3?nearest(player.x+Math.sin(player.face+.8)*.6,player.z+Math.cos(player.face+.8)*.6):anywhere)}
function greet(p){p.do='near';p.left=5;p.glad=6;p.perch=null;p.way=wayTo(p,nearest(player.x,player.z));petSay(p,p.b?.dog?'❗':'💛')}
function strokePet(r){for(const p of pals4.values()){if(!p.b)continue;v0.copy(p.g.position);v0.y+=p.b.eye*.6;if(r.distanceSqToPoint(v0)<.2**2&&r.origin.distanceTo(v0)<9){p.do='sit';p.way=null;p.left=5;p.glad=5;p.face=Math.atan2(player.x-p.x,player.z-p.z);petSay(p,'❤️');return true}}return false}
const breed=o=>KINDS[o.t].includes(o.st)?o.st:BASEMIX[o.t];
function livePets(dt){petLook-=dt;if(petLook<=0){petLook=.4;const own=state.items.filter(o=>CAT[o.t]?.pet).slice(0,6),ids=new Set(own.map(o=>o.id));
  for(const[id,p]of pals4)if(!ids.has(id)||p.k!==breed(p.item=own.find(o=>o.id===id))){scene.remove(p.g);if(p.b)scrap(p.b.g);p.tag.remove();p.gone=true;pals4.delete(id)}
  for(const o of own)if(!pals4.has(o.id)){const k=breed(o),p={k,item:o,g:new THREE.Group(),x:o.x,z:o.z,y:0,face:Math.random()*6,t:0,do:'nap',left:3+Math.random()*6,lie:1,sit:0,glad:0,sayT:0,tag:document.createElement('div')};p.tag.className='petsay';p.tag.style.display='none';$('labels').append(p.tag);pals4.set(o.id,p);
   makePerson(k).then(b=>{if(!b)return;if(p.gone){scrap(b.g);return}dress(b,[WHO[k].h,0,-1,-1,-1,-1]);p.b=b;p.g.add(b.g);scene.add(p.g)}).catch(()=>{})}
  const now=indoors(player.x,player.z);if(now&&!wasIn)for(const p of pals4.values())if(p.b?.dog||Math.random()<.3)greet(p);wasIn=now}
 for(const p of pals4.values()){if(!p.b)continue;p.glad=Math.max(0,p.glad-dt);let sp=0;
  if(p.item.id===selected||carry?.o===p.item){p.x=p.item.x;p.z=p.item.z;p.y=0;p.way=null;p.do='nap';p.left=4;p.perch=null}
  const at=p.way?.[0];
  if(at&&p.y<=.01){const dx=at[0]-p.x,dz=at[1]-p.z,d=Math.hypot(dx,dz);if(d<.05)p.way.shift();else{const want=Math.atan2(dx,dz),off=Math.abs(Math.atan2(Math.sin(want-p.face),Math.cos(want-p.face)));sp=NATURE[p.k][5]*(p.do==='run'?2.4:p.glad?1.7:1)*(off>.9?.15:1)*(1-Math.min(1,p.lie+p.sit));const st=Math.min(d,sp*dt);p.x+=dx/d*st;p.z+=dz/d*st;p.face+=Math.atan2(Math.sin(want-p.face),Math.cos(want-p.face))*Math.min(1,dt*8)}if(p.do==='near'&&p.way?.length<2&&Math.hypot(player.x-p.x,player.z-p.z)<.55)p.way=null}
  else if(p.perch&&p.do==='nap'&&p.left>0){const[x,y,z]=p.perch,d=Math.hypot(x-p.x,z-p.z);if(p.y<y-.005||d>.02){p.up=Math.min(1,(p.up||0)+dt*2.2);const u=p.up;p.x+=(x-p.x)*Math.min(1,u*.3);p.z+=(z-p.z)*Math.min(1,u*.3);p.y=y*Math.min(1,u*1.15)+Math.sin(u*Math.PI)*.18}else p.y=y}
  if(!p.way?.length){if(p.do==='run'&&p.runs-->0)p.way=wayTo(p,anywhere);else{p.left-=dt;if(p.do==='near'){const f=Math.atan2(player.x-p.x,player.z-p.z);p.face+=Math.atan2(Math.sin(f-p.face),Math.cos(f-p.face))*Math.min(1,dt*4)}
    if(p.do==='nap'&&p.lie>.95&&(p.z4=(p.z4||4)-dt)<0){p.z4=7+Math.random()*5;petSay(p,'💤')}
    if(p.left<=0){if(p.y>.01){p.y=Math.max(0,p.y-dt*1.6);if(p.y<=.01){p.y=0;p.up=0;const w=wayTo(p,(m,q)=>q[0]);if(w)[p.x,p.z]=w[0];plan(p)}}else{p.up=0;plan(p)}}}}
  const still=!p.way?.length&&p.left>0,ease=(v,to,k)=>v+(to-v)*Math.min(1,dt*k);p.lie=ease(p.lie,still&&p.do==='nap'&&(!p.perch||p.up>=1)?1:0,p.do==='nap'?2:5);p.sit=ease(p.sit,still&&(p.do==='sit'||p.do==='near')?1:0,5);if(!still){if(p.lie<.12)p.lie=0;if(p.sit<.12)p.sit=0}
  p.t+=dt*sp*3.6;p.g.position.set(p.x,p.y,p.z);p.g.rotation.y=p.face;prowl(p.b,dt,sp,p.t);rest(p);
  p.sayT-=dt;const show=p.sayT>0&&p.g.visible;if(show){v0.set(p.x,p.y+p.b.eye*1.5+.12+(1.8-p.sayT)*.06,p.z).project(camera);p.tag.style.left=((v0.x*mir+1)/2*innerWidth)+'px';p.tag.style.top=((1-v0.y)/2*innerHeight)+'px'}p.tag.style.display=show&&v0.z<1?'block':'none'}}
// folds the legs under for sitting and napping, on top of the walk
function rest(p){const{B,y}=p.b,s=p.sit*(1-p.lie),l=p.lie,n=performance.now()/1000,br=Math.sin(n*2.1)*.012,mix=(o,to,k)=>{o.rotation.x+=(to-o.rotation.x)*k};if(s<.01&&l<.01){B.pelvis.rotation.x=0;if(p.glad)B.tail1.rotation.y=.5*Math.sin(n*16);return}
 const a=.5*s;B.pelvis.rotation.x=-a;B.pelvis.position.y=y*(1-.56*s-.6*l)+y*br;
 for(const d of['l','r']){mix(B['fore1_'+d],a,s);mix(B['fore2_'+d],0,s);mix(B['hind1_'+d],-.75,s);mix(B['hind2_'+d],2.35,s);mix(B['fore1_'+d],-1.5,l);mix(B['fore2_'+d],-.2,l);mix(B['hind1_'+d],-1.2,l);mix(B['hind2_'+d],2.5,l)}
 B.neck.rotation.x+=.32*s+.55*l;B.head.rotation.x+=.12*s+.1*l;B.tail1.rotation.x+=-.35*s-.05*l;B.tail1.rotation.y=p.glad?.5*Math.sin(n*14):B.tail1.rotation.y*(1-.8*l)+1.1*l;B.tail2.rotation.y+=.9*l;B.tail3.rotation.y+=.5*l}
