/* ---------- drawing many small parts in one go ----------
   A wall, its painted face and a corridor parapet are all the same cube or sheet at another size. Each stays a mesh of its own, so that it can sink, change colour and be tapped, but it sits on a layer that no camera sees.
   Just before a picture is made, all that are visible and share a shape and a material go into one instanced mesh, which costs the phone one draw instead of dozens */
const APART=30,flocks=new Map(),flockG=new THREE.Group();let flockOf=new Set();scene.add(flockG);
for(const r of[ray,dropRay,eyeRay])r.layers.enable(APART);
function gather(g){const S=[BOX,PL()];g.traverse(m=>{if(m.isMesh&&!m.isInstancedMesh&&S.includes(m.geometry)&&!Array.isArray(m.material)&&!m.material.transparent&&!m.userData.mirror){m.layers.set(APART);flockOf.add(m)}});scene.updateMatrixWorld();flock()}
// kitchens and bathrooms hold many small pieces that hardly ever move, so those that stand still in one room are joined for drawing. The pieces themselves stay where they are, for tapping, moving and putting things on.
// A piece that is picked up or moving is drawn by itself, and joins the others again once it has come to rest
const wares=new Map(),JM=new THREE.Matrix4();
function dropWares(f){for(const w of wares.get(f)?.values()||[]){standAgain(w);unbake(w.g);w.g.removeFromParent()}wares.delete(f)}
const standAgain=w=>{for(const m of w.parts)m.layers.set(0)};
function joinWares(f,now){let R=wares.get(f);if(!R)wares.set(f,R=new Map());const by=new Map();
 for(const g of f.children){const o=g.userData.item,d=o&&CAT[o.t];if(!d||!JOINT.has(o.t)||d.wall)continue;const u=g.userData;if(!u.jm||!u.jm.equals(g.matrixWorld)){const first=!u.jm;(u.jm||=new THREE.Matrix4()).copy(g.matrixWorld);u.still=first?now-500:now}
  if(now-u.still<400||o.id===selected||u.off||!g.visible||ajar?.has(o.id))continue;const k=roomOf(o.x,o.z);let l=by.get(k);if(!l)by.set(k,l=[]);l.push(g)}
 for(const k of new Set([...R.keys(),...by.keys()])){const l=by.get(k)||[],key=l.map(g=>g.id).join(),w=R.get(k);if(w?.key===key)continue;if(w){standAgain(w);unbake(w.g);w.g.removeFromParent();R.delete(k)}if(l.length<2)continue;
  const n={key,g:new THREE.Group(),parts:[]};for(const g of l)g.traverse(m=>{if(!fuses(m))return;const c=new THREE.Mesh(m.geometry,m.material);c.castShadow=m.userData.casts??m.castShadow;c.receiveShadow=m.receiveShadow;c.matrixAutoUpdate=false;c.matrix.copy(m.matrixWorld);n.g.add(c);m.layers.set(APART);n.parts.push(m)});
  bake(n.g);scene.add(n.g);R.set(k,n)}
 for(const w of R.values())w.g.visible=f.visible}
function flock(){for(const f of flocks.values())f.n=0;for(const f of[...wares.keys()])if(!f.parent)dropWares(f);else if(f!==furn)for(const w of wares.get(f).values())w.g.visible=f.visible;if(furn.parent)joinWares(furn,performance.now());
 for(const m of flockOf){let on=m.visible,p=m.parent;while(p&&p!==scene){on&&=p.visible;p=p.parent}if(!p){flockOf.delete(m);continue}if(!on)continue;
  const flip=m.matrixWorld.determinant()<0,k=m.geometry.id+'/'+m.material.id+'/'+m.castShadow+m.receiveShadow+flip;let f=flocks.get(k);
  if(!f||f.n===f.max){const max=f?f.max*2:16,q=new THREE.InstancedMesh(m.geometry,m.material,max);q.frustumCulled=false;q.castShadow=m.castShadow;q.receiveShadow=m.receiveShadow;
   // a mirrored home turns its faces inside out, which only a mesh as a whole can say
   if(flip){q.scale.x=-1;q.updateMatrixWorld()}
   if(f){q.instanceMatrix.array.set(f.q.instanceMatrix.array);flockG.remove(f.q);f.q.dispose()}flockG.add(q);f={q,max,n:f?f.n:0,flip,idle:0};flocks.set(k,f)}
  const a=f.q.instanceMatrix.array,e=m.matrixWorld.elements,o=f.n++*16;for(let i=0;i<16;i++){const v=flip&&i%4===0?-e[i]:e[i];if(Math.abs(a[o+i]-v)>1e-7){a[o+i]=v;f.q.instanceMatrix.needsUpdate=true}}}
 // a material that nothing has used for a while gives its place back
 for(const[k,f]of flocks){f.q.count=f.n;f.q.visible=f.n>0;f.idle=f.n?0:f.idle+1;if(f.idle>900){flockG.remove(f.q);f.q.dispose();flocks.delete(k)}}}
// three.js brings a figure's bones and an instanced mesh up to date once per number in render.frame, and drawing the shadows uses up the number of the next picture.
// Phones draw them every third time, so every third picture showed people where they had been one picture earlier. A number of its own for each picture prevents that
scene.onBeforeRender=()=>{renderer.info.render.frame++;flock()};
// builds the shaders of everything in the scene. The single parts are never drawn, so theirs are left out
function buildShaders(){flock();const l=[...flockOf],was=l.map(m=>m.material);for(const m of l)m.material=null;try{renderer.compile(scene,camera)}finally{l.forEach((m,i)=>m.material=was[i])}}
