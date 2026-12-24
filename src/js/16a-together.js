/* ---------- drawing many small parts in one go ----------
   A wall, its painted face and a corridor parapet are all the same cube or sheet at another size. Each stays a mesh of its own, so that it can sink, change colour and be tapped, but it sits on a layer that no camera sees.
   Just before a picture is made, all that are visible and share a shape and a material go into one instanced mesh, which costs the phone one draw instead of dozens */
const APART=30,flocks=new Map(),flockG=new THREE.Group(),flockM=new THREE.Matrix4();let flockOf=new Set();scene.add(flockG);
for(const r of[ray,dropRay,eyeRay])r.layers.enable(APART);
function gather(g){const S=[BOX,PL()];g.traverse(m=>{if(m.isMesh&&!m.isInstancedMesh&&S.includes(m.geometry)&&!Array.isArray(m.material)&&!m.material.transparent&&!m.userData.mirror){m.layers.set(APART);flockOf.add(m)}});scene.updateMatrixWorld();flock()}
// the kitchen and bathrooms stand still, so everything in a room is joined for drawing. The parts themselves stay where they are, for tapping, measuring and putting things on
const wares=new Map();
function dropWares(f){for(const w of wares.get(f)||[]){unbake(w);w.removeFromParent()}wares.delete(f)}
function joinWares(f){dropWares(f);const by=new Map();f.updateMatrixWorld(true);for(const g of f.children){const k=roomOf(g.position.x,g.position.z);let w=by.get(k);if(!w){w=new THREE.Group();by.set(k,w)}
  g.traverse(m=>{if(!fuses(m))return;const c=new THREE.Mesh(m.geometry,m.material);c.castShadow=m.castShadow;c.receiveShadow=m.receiveShadow;c.matrixAutoUpdate=false;c.matrix.copy(m.matrixWorld);w.add(c);m.layers.set(APART)});
  // what is never drawn is folded away, so that no picture has to walk through it
  const shy=new THREE.Group();shy.visible=false;shy.userData.apart=1;for(const c of[...g.children]){let all=true;c.traverse(m=>{if(m.isMesh&&!fuses(m))all=false});if(all)shy.add(c)}shy.matrixWorldAutoUpdate=false;g.add(shy)}
 for(const w of by.values()){bake(w);scene.add(w)}wares.set(f,[...by.values()])}
function flock(){for(const f of flocks.values())f.n=0;for(const[f,l]of wares)if(f.parent)for(const w of l)w.visible=f.visible;else dropWares(f);
 for(const m of flockOf){let on=m.visible,p=m.parent;while(p&&p!==scene){on&&=p.visible;p=p.parent}if(!p){flockOf.delete(m);continue}if(!on)continue;
  const flip=m.matrixWorld.determinant()<0,k=m.geometry.id+'/'+m.material.id+'/'+m.castShadow+m.receiveShadow+flip;let f=flocks.get(k);
  if(!f||f.n===f.max){const max=f?f.max*2:16,q=new THREE.InstancedMesh(m.geometry,m.material,max);q.frustumCulled=false;q.castShadow=m.castShadow;q.receiveShadow=m.receiveShadow;
   // a mirrored home turns its faces inside out, which only a mesh as a whole can say
   if(flip){q.scale.x=-1;q.updateMatrixWorld()}
   if(f){q.instanceMatrix.array.set(f.q.instanceMatrix.array);flockG.remove(f.q);f.q.dispose()}flockG.add(q);f={q,max,n:f?f.n:0,flip,idle:0};flocks.set(k,f)}
  const a=f.q.instanceMatrix.array,e=m.matrixWorld.elements,o=f.n++*16;for(let i=0;i<16;i++){const v=flip&&i%4===0?-e[i]:e[i];if(Math.abs(a[o+i]-v)>1e-7){a[o+i]=v;f.q.instanceMatrix.needsUpdate=true}}}
 // a material that nothing has used for a while gives its place back
 for(const[k,f]of flocks){f.q.count=f.n;f.q.visible=f.n>0;f.idle=f.n?0:f.idle+1;if(f.idle>900){flockG.remove(f.q);f.q.dispose();flocks.delete(k)}}}
scene.onBeforeRender=flock;
// builds the shaders of everything in the scene. The single parts are never drawn, so theirs are left out
function buildShaders(){flock();const l=[...flockOf],was=l.map(m=>m.material);for(const m of l)m.material=null;try{renderer.compile(scene,camera)}finally{l.forEach((m,i)=>m.material=was[i])}}
