/* ---------- shell: floors, walls ---------- */
// not constants: comparing two designs (24f) keeps a second home and changes places with it
let shell=new THREE.Group(),furn=new THREE.Group();scene.add(shell,furn);
let doorFrames=[],wallMeshes=[],glassMeshes=[],ceiling,colliders=[],floorMeshes=[],shellTex=[],trim=null;
function floorRect([a,b,c,d],mat,y=0,uvs=1.2){const w=(c-a)*S,dd=(d-b)*S;const g=new THREE.PlaneGeometry(w,dd);const uv=g.attributes.uv;for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*w/uvs+X(a)/uvs,(uv.getY(i)-1)*dd/uvs-Z(b)/uvs);const m=new THREE.Mesh(g,mat);m.rotation.x=-Math.PI/2;m.position.set(X(a)+w/2,y,Z(b)+dd/2);m.receiveShadow=true;return m}
function buildShell(){
 // give back what the last build put on the graphics chip
 for(const m of[...floorMeshes,...ceiling?ceiling.children:[]])m.geometry.dispose();for(const t of shellTex)t.dispose();[trim,...doorFrames,...glassMeshes].forEach(unbake);
 shell.clear();trim=new THREE.Group();doorFrames=[];doorLeaves=[];wallMeshes=[];glassMeshes=[];floorMeshes=[];clads=[];
 const p=PAL();
 shellTex=[woodTex(p.floor),tileTex(p.tile,3),tileTex(p.tile2,5)];
 const wood=new THREE.MeshStandardMaterial({map:shellTex[0],roughness:.48,envMapIntensity:.35});
 const tile=new THREE.MeshStandardMaterial({map:shellTex[1],roughness:.32,envMapIntensity:.8});
 const tile2=new THREE.MeshStandardMaterial({map:shellTex[2],roughness:.28,envMapIntensity:.8});
 const conc=M('#b9b4ad',{roughness:.95});
 const fm={wood,tile,tile2,conc};
 ROOMS.forEach((r,i)=>r.r.forEach(q=>{const m=floorRect(q,fm[r.f],0,r.f==='wood'?1.6:1.2);m.userData.floor=1;m.userData.room=i;m.userData.uv=r.f==='wood'?1.6:1.2;shell.add(m);floorMeshes.push(m)}));
 THRESH.forEach(q=>{if(q.nofloor)return;const m=q.open&&'ij'.includes(q.open)?floorRect(q,q.open==='i'?tile2:tile,.002):floorRect(q,wood,.004,1.6);if(m.material===wood)Object.assign(m.userData,{room:0,uv:1.6});shell.add(m);floorMeshes.push(m)});layFloors();
 // the aircon ledge is an open slab with black rails on its three outer sides, as on every storey
 LEDGE.forEach(q=>{shell.add(floorRect(q,conc,-.15));const[a,b,c,d]=q,k=M(PAINT.k,{roughness:.6}),t=3*S,w=(c-a)*S,l=(d-b)*S;box(trim,w,.14,l,extM('w'),X((a+c)/2),-.23,Z((b+d)/2),false);for(const y of[.25,.55,.85]){box(trim,w,.035,.035,k,X((a+c)/2),y+.018,Z(b)+t/2);for(const x of[X(a)+t/2,X(c)-t/2])box(trim,.035,.035,l,k,x,y+.018,Z((b+d)/2))}
  const post=(x,z)=>box(trim,t,1.06,t,k,x,.37,z);for(let i=0;i<5;i++)post(X(a)+t/2+(w-t)*i/4,Z(b)+t/2);for(const x of[X(a)+t/2,X(c)-t/2])post(x,Z(d)-t)});
 CORRIDOR.forEach(q=>{const m=floorRect(q,hallTile(),-.004,2.4);m.userData.floor=1;shell.add(m);floorMeshes.push(m)});
 // the edge of the floor follows the walls
 for(const[a,b,c,d]of[...FACE[+R3].body,...FACE[+R3].pier])box(trim,(c-a)*S,.27,(d-b)*S,extM('w'),(X(a)+X(c))/2,-.166,(Z(b)+Z(d))/2,false);
 const wm=tiledWall(new THREE.MeshStandardMaterial({color:p.wall,roughness:.94,envMapIntensity:.2}),p),sk=M('#f6f3ed',{roughness:.45});
 // drawn into the shadow map only: it writes no colour or depth. A separate layer would not work, because three.js picks shadow casters by the viewer's layers
 const pm=new THREE.MeshBasicMaterial({colorWrite:false,depthWrite:false});
 // shadow-only copies of every wall and the slab above: they keep daylight to the windows and doors, whatever the view shows
 const proxy=(sx,sy,sz,x,y,z)=>{const m=new THREE.Mesh(BOX,pm);m.scale.set(sx+.03,sy+.02,sz+.03);m.position.set(x,y,z);m.castShadow=true;blinds.add(m)},blinds=new THREE.Group();
 WALLS.forEach(w=>{const[a,b,c,d]=w.r;const m=new THREE.Mesh(BOX,wm);const sx=(c-a)*S,sz=(d-b)*S;
  m.scale.set(sx+.003,w.b-w.a,sz+.003);m.position.set(X(a)+sx/2,(w.a+w.b)/2,Z(b)+sz/2);m.castShadow=false;m.receiveShadow=true;
  m.userData={wall:w,cur:w.b,box:[X(a),Z(b),X(c),Z(d)]};shell.add(m);wallMeshes.push(m);cladWall(m,w);proxy(sx,w.b-w.a,sz,m.position.x,m.position.y,m.position.z);
  if(w.a===0&&w.b>.3)box(trim,sx+.028,.1,sz+.028,sk,m.position.x,.05,m.position.z,false)});
 bake(trim);shell.add(trim);
 proxy((1150-100)*S,.3,(870-20)*S,X(625),H+.2,Z(445));
 const gm=new THREE.MeshPhysicalMaterial({color:'#c9dde4',transparent:true,opacity:.16,roughness:.02,metalness:0,envMapIntensity:1.2,depthWrite:false});
 const fr=M('#3d4044',{roughness:.45,metalness:.3});
 GLASS.forEach(gl=>{const[a,b,c,d]=gl.r;const horiz=(c-a)>(d-b);const L=horiz?(c-a)*S:(d-b)*S,T=horiz?(d-b)*S:(c-a)*S,Hh=gl.b-gl.a;const g=new THREE.Group();
  const pane=new THREE.Mesh(BOX,gm);pane.scale.set(horiz?L:.012,Hh,horiz?.012:L);g.add(pane);
  const bar=(len,vert,t)=>vert?box(g,horiz?.045:.06,Hh,horiz?.06:.045,fr,horiz?t:0,0,horiz?0:t,false):box(g,horiz?len:.06,.045,horiz?.06:len,fr,0,t,0,false);
  const n=Math.max(1,Math.round(L/.6));for(let i=0;i<=n;i++)bar(0,true,-L/2+L*i/n);
  bar(L,false,-Hh/2+.02);bar(L,false,Hh/2-.02);if(Hh>1)bar(L,false,Hh/2-.45);
  g.position.set(X((a+c)/2),(gl.a+gl.b)/2,Z((b+d)/2));g.userData={glass:gl,box:[X(a),Z(b),X(c),Z(d)]};shell.add(g);glassMeshes.push(g);
  if(!gl.inner){const nx=horiz?0:(inHome(g.position.x+.4,g.position.z)?1:-1),nz=horiz?(inHome(g.position.x,g.position.z+.4)?1:-1):0;gl.n=[nx,nz];
   if(Hh>1){const o=T/2+.22,cy=(gl.a+gl.b)/2;const bay=gl.b<2.25;clads.push({p:box(g,horiz?L+.08:.48,.1,horiz?.48:L+.08,extM('w'),-nx*o,gl.b+.19-cy,-nz*o,false),rule:bay?{hood:1}:{c:'w'}},{p:box(g,horiz?L:.1,.06,horiz?.1:L,extM('d'),-nx*(T/2+.05),gl.a-.05-cy,-nz*(T/2+.05),false),rule:{c:bay?'d':'w'}});
    // inside: a white board under the window and a slim trim around it
    const wt=M('#f6f3ed',{roughness:.4}),e=T/2;box(g,horiz?L+.12:.12,.035,horiz?.12:L+.12,wt,nx*(e-.02),gl.a-.018-cy,nz*(e-.02));for(const q of[-1,1])box(g,horiz?.055:.02,Hh+.055,horiz?.02:.055,wt,horiz?q*(L/2+.027):nx*(e+.01),.0275,horiz?nz*(e+.01):q*(L/2+.027),false);box(g,horiz?L+.11:.02,.055,horiz?.02:L+.11,wt,nx*(e+.01),Hh/2+.027,nz*(e+.01),false);
    proxy(horiz?L+.3:.44,.09,horiz?.44:L+.3,g.position.x-nx*o,gl.b+.2,g.position.z-nz*o)}}
  for(const{p}of clads)p.userData.own=1;bake(g)});
 // ceiling with downlights (seen in first person)
 ceiling=new THREE.Group();const cm=M('#f4f2ee',{roughness:1,side:THREE.DoubleSide,emissive:'#efe9df',emissiveIntensity:.32});
 ROOMS.forEach(r=>r.r.forEach(q=>{const m=floorRect(q,cm,H);m.rotation.x=Math.PI/2;ceiling.add(m);
}));
 ceiling.visible=view==='first';shell.add(ceiling);bake(blinds);shell.add(blinds);trim.userData.baked.push(...blinds.userData.baked);
 // door frames and doors
 const df=M(p.wood2,{roughness:.6}),leafM=M(p.door||'#f1efe9',{roughness:.45}),steel=M('#7f8489',{roughness:.35,metalness:.6}),hm=M('#c9c9c9',{metalness:.85,roughness:.25}),
  gd=new THREE.MeshPhysicalMaterial({color:'#e9eef0',transparent:true,opacity:.55,roughness:.55,envMapIntensity:.6}),oak=M(p.wood,{roughness:.55});
 THRESH.forEach(q=>{if(q.open)return;const[a,b,c,d]=q;const horiz=(c-a)>(d-b);const L=(horiz?c-a:d-b)*S,T=(horiz?d-b:c-a)*S+.04;const g=new THREE.Group();
  for(const s of[-1,1])box(g,horiz?.04:T,2.1,horiz?T:.04,df,horiz?s*L/2:0,1.05,horiz?0:s*L/2,false);box(g,horiz?L:T,.04,horiz?T:L,df,0,2.1,0,false);
  g.position.set(X((a+c)/2),0,Z((b+d)/2));g.userData.box=[X(a),Z(b),X(c),Z(d)];bake(g);shell.add(g);doorFrames.push(g);
  const lf=q.leaf;if(!lf)return;const lg=new THREE.Group();
  if(lf.m==='slide'){const len=L+.06;box(lg,len,2.08,.04,oak,0,1.04,0);const pnl=new THREE.Mesh(BOX,gd);pnl.scale.set(len-.1,1.98,.045);pnl.position.y=1.04;lg.add(pnl);for(let i=1;i<8;i++)box(lg,.012,1.98,.05,M(shade(p.wood,1.1)),-len/2+.05+(len-.1)*i/8,1.04,0,false);box(lg,.03,.35,.03,hm,len/2-.08,1.0,.035,false);box(lg,len+.3,.05,.06,hm,-len*.4,2.14,0,false);
   lg.position.set(X((a+c)/2)-L*.8,0,Z(b)-.05)}
  else{const len=lf.m==='fold'?(L-.06)/2:L-.06;const mat=lf.m==='steel'?steel:lf.m==='main'?M(p.wood2,{roughness:.5}):leafM;
   if(lf.m==='glass'){box(lg,len,2.03,.032,oak,len/2,1.015,0);const pnl=new THREE.Mesh(BOX,gd);pnl.scale.set(len-.12,1.85,.04);pnl.position.set(len/2,1.015,0);lg.add(pnl)}
   else{box(lg,len,2.03,lf.m==='fold'?.07:.032,mat,len/2,1.015,0);if(lf.m!=='fold'&&lf.m!=='steel')for(const y of[.55,1.45])box(lg,len-.2,.5,.044,M(shade(lf.m==='main'?p.wood2:(p.door||'#f1efe9'),.96)),len/2,y,0,false)}
   for(const sd of[-1,1])box(lg,.12,.02,.02,hm,len-.1,1.0,sd*.035,false);
   lg.children.forEach(m=>m.position.x+=.03);
   const hx=horiz?(lf.h?c:a):(a+c)/2,hz=horiz?(b+d)/2:(lf.h?d:b);lg.position.set(X(hx),0,Z(hz));lg.rotation.y=Math.atan2(-lf.d[1],lf.d[0])}
  lg.userData.box=g.userData.box;lg.userData.pass=lf.m==='steel';lg.traverse(m=>{if(m.isMesh){m.castShadow=true}});bake(lg);shell.add(lg);doorFrames.push(lg);doorLeaves.push(lg)});
 gather(shell); 
}
let doorLeaves=[];
// tiles on the walls of the kitchen, yard and bathrooms: the wall material works out from its own position which room each face looks into
function tiledWall(m,p){const base=THREE.MeshStandardMaterial.prototype.onBeforeCompile,v3=c=>{const q=new THREE.Color(c);return`vec3(${q.r.toFixed(4)},${q.g.toFixed(4)},${q.b.toFixed(4)})`},mix=(a,b,t)=>'#'+new THREE.Color(a).lerp(new THREE.Color(b),t).getHexString();
 const test=f=>ROOMS.filter(r=>r.f===f).flatMap(r=>r.r).map(q=>`all(greaterThan(w,vec2(${X(q[0]).toFixed(3)},${Z(q[1]).toFixed(3)})))&&all(lessThan(w,vec2(${X(q[2]).toFixed(3)},${Z(q[3]).toFixed(3)})))`).map(s=>'('+s+')').join('||')||'false',kc=mix(p.tile,'#ffffff',.35),bc=mix(p.tile2,'#f4f1ea',.72);
 m.onBeforeCompile=function(o){base.call(this,o);o.fragmentShader=o.fragmentShader.replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
 if(abs(vRN.y)<.5){vec2 w=vRP.xz+vRN.xz*.08;int k=0;if(${test('tile')})k=1;else if(${test('tile2')})k=2;
  if(k>0){vec2 sz=k==1?vec2(.075,.2):vec2(.6,.3),u=vec2(abs(vRN.x)>.5?vRP.z:vRP.x,vRP.y)/sz;if(k==2)u.x+=.5*mod(floor(u.y),2.);vec2 i=floor(u),f=abs(fract(u)-.5)*sz,e=fwidth(u)*sz+.0002,g=1.-smoothstep(vec2(.0011),.0011+e*1.3,sz*.5-f);float r=fract(sin(dot(i,vec2(12.98,78.23)))*43758.5),fade=clamp(.0055/max(e.x,e.y),0.,1.);
   vec3 c=(k==1?${v3(kc)}:${v3(bc)})*(1.+(r-.5)*(k==1?.09:.04)*fade);diffuseColor.rgb=mix(c,c*.72,max(g.x,g.y)*fade);roughnessFactor=k==1?.26:.34;}}`)};m.customProgramCacheKey=()=>'tiled'+kc+bc;return m}
// wall colours: can be removed, can be removed once the bathroom tiles may go, stays
const rewall=()=>{setKitchen(state.kitchen);buildShell();rebuildAll();miniBase=null;joinRooms()};
// rooms that now share one space show their size together
function joinRooms(){const up=ROOMS.map((r,i)=>i),top=i=>up[i]===i?i:top(up[i]);for(const g of state.out)if(SIDES[g]){const[a,b]=SIDES[g].map(top);up[Math.max(a,b)]=Math.min(a,b)}const m2=r=>r.r.reduce((n,[a,b,c,d])=>n+(c-a)*(d-b)*S*S,0);ROOMS.forEach((r,i)=>{const all=ROOMS.filter((q,k)=>top(k)===top(i)),small=labEls[i].querySelector('small');if(small)small.textContent=all.length>1?'together '+Math.round(all.reduce((n,q)=>n+m2(q),0))+' m²':r.sz})}
// pictures and shelves hung on a wall that is gone are put away until it comes back
const unhung=o=>CAT[o.t].wall&&state.out.length&&BASE.w.some(w=>w.a<1&&state.out.includes(w.g)&&o.x>X(w.r[0])-.12&&o.x<X(w.r[2])+.12&&o.z>Z(w.r[1])-.12&&o.z<Z(w.r[3])+.12);
// what the walls carry outside, and how far one can see
function finishShell(){paintClads();scene.fog=new THREE.Fog('#dfe7ec',roam?90:55,roam?1250:300)}

