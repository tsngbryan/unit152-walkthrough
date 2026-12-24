/* ---------- shell: floors, walls, fixtures ---------- */
const shell=new THREE.Group(),furn=new THREE.Group(),fixtures=new THREE.Group();scene.add(shell,furn,fixtures);
let doorFrames=[],wallMeshes=[],glassMeshes=[],ceiling,colliders=[],floorMeshes=[],shellTex=[],trim=null;
function floorRect([a,b,c,d],mat,y=0,uvs=1.2){const w=(c-a)*S,dd=(d-b)*S;const g=new THREE.PlaneGeometry(w,dd);const uv=g.attributes.uv;for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*w/uvs+X(a)/uvs,uv.getY(i)*dd/uvs+Z(b)/uvs);const m=new THREE.Mesh(g,mat);m.rotation.x=-Math.PI/2;m.position.set(X(a)+w/2,y,Z(b)+dd/2);m.receiveShadow=true;return m}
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
 ROOMS.forEach(r=>r.r.forEach(q=>{const m=floorRect(q,fm[r.f],0,r.f==='wood'?1.6:1.2);m.userData.floor=1;shell.add(m);floorMeshes.push(m)}));
 THRESH.forEach(q=>{if(q.nofloor)return;const m=q.open&&'ij'.includes(q.open)?floorRect(q,q.open==='i'?tile2:tile,.002):floorRect(q,wood,.004,1.6);shell.add(m);floorMeshes.push(m)});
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
 WALLS.forEach(w=>{const[a,b,c,d]=w.r;const m=new THREE.Mesh(BOX,walling?wallTone(w):wm);const sx=(c-a)*S,sz=(d-b)*S;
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
 roomLights.forEach(l=>scene.remove(l));roomLights=[];
 ceiling=new THREE.Group();const cm=M('#f4f2ee',{roughness:1,side:THREE.DoubleSide,emissive:'#efe9df',emissiveIntensity:.32});
 dlM=M('#ffffff',{emissive:'#fff0d6',emissiveIntensity:0});
 ROOMS.forEach(r=>r.r.forEach(q=>{const m=floorRect(q,cm,H);m.rotation.x=Math.PI/2;ceiling.add(m);
}));
 ceiling.visible=view==='first';shell.add(ceiling);bake(blinds);shell.add(blinds);trim.userData.baked.push(...blinds.userData.baked);
 // door frames and doors
 const df=M(p.wood2,{roughness:.6}),leafM=M(p.door||'#f1efe9',{roughness:.45}),steel=M('#7f8489',{roughness:.35,metalness:.6}),hm=M('#c9c9c9',{metalness:.85,roughness:.25}),
  gd=new THREE.MeshPhysicalMaterial({color:'#e9eef0',transparent:true,opacity:.55,roughness:.55,envMapIntensity:.6}),oak=M(p.wood,{roughness:.55});
 if(walling)BASE.w.forEach(w=>{if(w.a<1&&state.out.includes(w.g)){const[a,b,c,d]=w.r;box(shell,(c-a)*S,.05,(d-b)*S,new THREE.MeshStandardMaterial({color:WCOL[WET.includes(w.g)?1:0],transparent:true,opacity:.45}),X((a+c)/2),.03,Z((b+d)/2),false)}});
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
 
}
let roomLights=[],doorLeaves=[],dlM=null;
// tiles on the walls of the kitchen, yard and bathrooms: the wall material works out from its own position which room each face looks into
function tiledWall(m,p){const base=THREE.MeshStandardMaterial.prototype.onBeforeCompile,v3=c=>{const q=new THREE.Color(c);return`vec3(${q.r.toFixed(4)},${q.g.toFixed(4)},${q.b.toFixed(4)})`},mix=(a,b,t)=>'#'+new THREE.Color(a).lerp(new THREE.Color(b),t).getHexString();
 const test=f=>ROOMS.filter(r=>r.f===f).flatMap(r=>r.r).map(q=>`all(greaterThan(w,vec2(${X(q[0]).toFixed(3)},${Z(q[1]).toFixed(3)})))&&all(lessThan(w,vec2(${X(q[2]).toFixed(3)},${Z(q[3]).toFixed(3)})))`).map(s=>'('+s+')').join('||')||'false',kc=mix(p.tile,'#ffffff',.35),bc=mix(p.tile2,'#f4f1ea',.72);
 m.onBeforeCompile=function(o){base.call(this,o);o.fragmentShader=o.fragmentShader.replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
 if(abs(vRN.y)<.5){vec2 w=vRP.xz+vRN.xz*.08;int k=0;if(${test('tile')})k=1;else if(${test('tile2')})k=2;
  if(k>0){vec2 sz=k==1?vec2(.075,.2):vec2(.6,.3),u=vec2(abs(vRN.x)>.5?vRP.z:vRP.x,vRP.y)/sz;if(k==2)u.x+=.5*mod(floor(u.y),2.);vec2 i=floor(u),f=abs(fract(u)-.5)*sz,e=fwidth(u)*sz+.0002,g=1.-smoothstep(vec2(.0011),.0011+e*1.3,sz*.5-f);float r=fract(sin(dot(i,vec2(12.98,78.23)))*43758.5),fade=clamp(.0055/max(e.x,e.y),0.,1.);
   vec3 c=(k==1?${v3(kc)}:${v3(bc)})*(1.+(r-.5)*(k==1?.09:.04)*fade);diffuseColor.rgb=mix(c,c*.72,max(g.x,g.y)*fade);roughnessFactor=k==1?.26:.34;}}`)};m.customProgramCacheKey=()=>'tiled'+kc+bc;return m}
/* fixtures with real parts: each keeps the same footprint as before */
// wall colours: can be removed, can be removed once the bathroom tiles may go, stays
const WCOL=['#35a568','#e3a22c','#3a4047'],wallTone=w=>M(WCOL[w.g?WET.includes(w.g)?1:0:2],{roughness:.8});
const rewall=()=>{setKitchen(state.kitchen);buildShell();rebuildAll();miniBase=null;joinRooms()};
// rooms that now share one space show their size together
function joinRooms(){const up=ROOMS.map((r,i)=>i),top=i=>up[i]===i?i:top(up[i]);for(const g of state.out)if(SIDES[g]){const[a,b]=SIDES[g].map(top);up[Math.max(a,b)]=Math.min(a,b)}const m2=r=>r.r.reduce((n,[a,b,c,d])=>n+(c-a)*(d-b)*S*S,0);ROOMS.forEach((r,i)=>{const all=ROOMS.filter((q,k)=>top(k)===top(i)),small=labEls[i].querySelector('small');if(small)small.textContent=all.length>1?'together '+Math.round(all.reduce((n,q)=>n+m2(q),0))+' m²':r.sz})}
// pictures and shelves hung on a wall that is gone are put away until it comes back
const unhung=o=>CAT[o.t].wall&&state.out.length&&BASE.w.some(w=>w.a<1&&state.out.includes(w.g)&&o.x>X(w.r[0])-.12&&o.x<X(w.r[2])+.12&&o.z>Z(w.r[1])-.12&&o.z<Z(w.r[3])+.12);
function buildFixtures(){
 fixtures.children.forEach(unbake);fixtures.clear();const p=PAL();const steel=M('#c9ccce',{roughness:.3,metalness:.7}),chrome=M('#dfe2e4',{roughness:.12,metalness:.95,envMapIntensity:1.1}),white=M('#f7f7f5',{roughness:.22,envMapIntensity:.6}),blk=M('#202020',{roughness:.4}),glass=M('#101113',{roughness:.08,envMapIntensity:1.1}),topM=M(p.top,{roughness:.28,envMapIntensity:.6}),handle=['japandi','scandi','coastal'].includes(palKey(p))?'#8b8d8f':p.metal,ink=M('#3a3d40',{roughness:.5});
 const at=(g,x,y,r=0)=>{g.position.set(X(x),0,Z(y));g.rotation.y=r*D2R;fixtures.add(g);bake(g);return g},ring=(g,r,t,m,x,y,z,flat=true)=>{const q=new THREE.Mesh(cg('ring'+r+'_'+t,()=>new THREE.TorusGeometry(r,t,8,32)),m);q.position.set(x,y,z);if(flat)q.rotation.x=Math.PI/2;q.castShadow=true;g.add(q);return q},lathe=(k,pts)=>cg('la'+k,()=>new THREE.LatheGeometry(pts.map(q=>new THREE.Vector2(...q)),36));
 const tap=(g,x,y,z,h=.24,m=chrome)=>{cyl(g,.022,.024,.02,m,x,y+.01,z);cyl(g,.011,.011,h,m,x,y+h/2,z,12);const a=new THREE.Mesh(cg('spout',()=>new THREE.TorusGeometry(.07,.0105,10,20,Math.PI)),m);a.position.set(x,y+h,z+.07);a.rotation.y=-Math.PI/2;a.castShadow=true;g.add(a);cyl(g,.0105,.0105,.05,m,x,y+h-.025,z+.14,12);const l=cyl(g,.006,.006,.07,m,x+.04,y+.05,z,10);l.rotation.z=-1.1};
 // a run of base cabinets w wide: a worktop with a real sink cut into it, an oven under the hob
 const run=(w,d,{sink=null,hob=null}={})=>{const g=new THREE.Group(),f=d/2,c=M(p.cab,{roughness:.5});box(g,w-.02,.09,d-.1,M(shade(p.cab,.4)),0,.045,-.04);box(g,w,.56,d-.03,c,0,.37,-.015);for(const q of[-1,1])box(g,.018,.77,d-.03,c,q*(w/2-.009),.475,-.015);box(g,w,.77,.012,c,0,.475,-f+.006);
  const seg=(a,b)=>{if(b-a<.12)return;const q=new THREE.Group();q.position.x=(a+b)/2;g.add(q);doors(q,b-a,.095,.855,f-.022,p.cab,.46,handle)};if(hob===null)seg(-w/2,w/2);else{seg(-w/2,hob-.3);seg(hob+.3,w/2);rbox(g,.592,.59,.02,glass,hob,.45,f-.01,.006);rbox(g,.592,.1,.02,M('#2b2d30',{roughness:.35,metalness:.4}),hob,.8,f-.01,.006);box(g,.42,.27,.004,M('#26282b',{roughness:.05,envMapIntensity:1.4}),hob,.43,f+.001,false);const b=cyl(g,.008,.008,.5,chrome,hob,.68,f+.035,12);b.rotation.z=Math.PI/2;for(const q of[-.22,.22])box(g,.012,.012,.04,chrome,hob+q,.68,f+.018,false);for(const q of[-.2,-.1,.1,.2])cyl(g,.016,.018,.02,chrome,hob+q,.8,f+.01,16).rotation.x=Math.PI/2;box(g,.1,.03,.002,M('#0c1418',{emissive:'#7fd6ff',emissiveIntensity:.25}),hob,.8,f+.002,false)}
  const y=.88,t=.035,D=d+.02;if(sink===null)rbox(g,w+.02,t,D,topM,0,y,0,.006);else{const sw=.56,sd=.4,a=sink-sw/2,b=sink+sw/2,L=-w/2-.01,R=w/2+.01,zz=.02;if(a-L>.02)rbox(g,a-L,t,D,topM,(L+a)/2,y,0,.005);if(R-b>.02)rbox(g,R-b,t,D,topM,(R+b)/2,y,0,.005);const bz=D/2-zz-sd/2,fz=D/2+zz-sd/2;box(g,sw,t,fz,topM,sink,y,D/2-fz/2);box(g,sw,t,bz,topM,sink,y,-D/2+bz/2);const st=M('#b4b8bb',{roughness:.34,metalness:.75,side:THREE.DoubleSide});box(g,sw,.008,sd,st,sink,.72,zz);for(const q of[-1,1]){box(g,.008,.17,sd,st,sink+q*sw/2,.805,zz);box(g,sw,.17,.008,st,sink,.805,zz+q*sd/2)}cyl(g,.035,.035,.004,M('#6d7275',{metalness:.7,roughness:.4}),sink,.727,zz,20);tap(g,sink,y+t/2,-D/2+.06,.26);cyl(g,.028,.03,.13,M(p.fab3,{roughness:.4}),sink+.17,y+t/2+.065,-D/2+.07);cyl(g,.006,.006,.05,chrome,sink+.17,y+t/2+.15,-D/2+.07,8)}
  if(hob!==null){rbox(g,.6,.012,.5,glass,hob,.904,0,.005);const ir=M('#2a2b2d',{roughness:.65,metalness:.3});for(const q of[-.15,.15]){ring(g,.055,.008,M('#8f8a80',{metalness:.8,roughness:.35}),hob+q,.918,-.02);cyl(g,.03,.034,.014,ir,hob+q,.919,-.02);for(let i=0;i<4;i++){const b=box(g,.1,.012,.012,ir,hob+q+Math.cos(i*Math.PI/2)*.075,.932,-.02+Math.sin(i*Math.PI/2)*.075);b.rotation.y=-i*Math.PI/2}cyl(g,.017,.02,.02,chrome,hob+q*.5,.918,.2,18)}
   const pm=M(shade(p.acc,.95),{roughness:.3,envMapIntensity:.7});const pot=new THREE.Mesh(lathe('pot',[[0,0],[.095,0],[.108,.012],[.112,.1],[.116,.104],[.108,.112],[.06,.132],[0,.138]]),pm);pot.position.set(hob-.15,.94,-.02);pot.castShadow=true;g.add(pot);cyl(g,.012,.016,.022,chrome,hob-.15,1.087,-.02,14);for(const q of[-1,1])ring(g,.02,.005,pm,hob-.15+q*.12,1.022,-.02)}
  return g};
 const over=(g,w,hob,y0=1.5,y1=2.2,d=.34,back=.3)=>{const c=M(p.cab,{roughness:.5}),q=new THREE.Group();q.position.set(0,y0,-back);g.add(q);box(q,w,y1-y0,d-.02,c,0,(y1-y0)/2,(d-.02)/2);const e=new THREE.Group();e.position.z=0;q.add(e);doors(e,w,.004,y1-y0-.004,d-.018,p.cab,.46,handle);box(q,w-.1,.006,.02,M('#fff6e2',{emissive:'#ffe2b0',emissiveIntensity:.7}),0,-.003,.09,false);if(hob!==null){rbox(q,.6,.05,.44,steel,hob,-.026,.22,.008);box(q,.5,.004,.3,M('#6b6f72',{metalness:.6,roughness:.4}),hob,-.053,.22,false);for(const i of[-1,1])cyl(q,.02,.02,.004,M('#fff',{emissive:'#fff0d0',emissiveIntensity:.8}),hob+i*.2,-.054,.34,14)}};
 // things people leave on a worktop
 const jar=(g,x,z,y=.898)=>{cyl(g,.05,.045,.14,M(p.fab3,{roughness:.45}),x,y+.07,z);const w=wood(p.wood);for(let i=0;i<4;i++){const s=cyl(g,.005,.006,.24,w,x+(i%2?.018:-.018),y+.17,z+(i<2?.015:-.015),8);s.rotation.set((i<2?1:-1)*.1,0,(i%2?-1:1)*.13);sph(s,.018,w,0,.125,0,1,1.3,.4)}},
  board=(g,x,z,y=.898)=>{const b=rbox(g,.26,.36,.018,wood(p.wood),x,y+.178,z,.008);b.rotation.x=-.14;const c=rbox(g,.2,.26,.016,wood(shade(p.wood,.75)),x+.1,y+.128,z+.028,.008);c.rotation.x=-.16},
  cooker=(g,x,z,y=.898)=>{rbox(g,.25,.17,.24,white,x,y+.09,z,.05);const l=sph(g,.115,M('#e3e4e3',{roughness:.3}),x,y+.17,z,1,.32,1);rbox(g,.09,.05,.01,glass,x,y+.09,z+.12,.004);box(g,.03,.012,.02,ink,x,y+.21,z)},
  kettle=(g,x,z,y=.898)=>{const k=new THREE.Mesh(lathe('ket',[[0,0],[.075,0],[.08,.01],[.062,.17],[.055,.185],[0,.19]]),M(p.acc,{roughness:.3,envMapIntensity:.7}));k.position.set(x,y,z);k.castShadow=true;g.add(k);sph(g,.012,blk,x,y+.2,z);const h=ring(g,.06,.008,blk,x+.085,y+.11,z,false);h.scale.set(.6,1,1);const s=cyl(g,.008,.014,.07,M(p.acc,{roughness:.3}),x-.08,y+.14,z,10);s.rotation.z=.7},
  fruit=(g,x,z,y=.898)=>{const b=new THREE.Mesh(lathe('fb',[[0,.006],[.05,.006],[.055,0],[.1,.035],[.125,.075],[.118,.075],[.095,.042],[0,.014]]),wood(p.wood));b.material.side=THREE.DoubleSide;b.position.set(x,y,z);b.castShadow=true;g.add(b);[['#d9822b',-.04,.02],['#c8452f',.045,.01],['#d9822b',.005,-.05],['#9db24a',.01,.055]].forEach(([c,a,q])=>sph(g,.038,M(c,{roughness:.5}),x+a,y+.07,z+q))};
 const fridge=(w,d)=>{const g=new THREE.Group(),b=M('#b7bbbe',{roughness:.36,metalness:.55,envMapIntensity:.8});rbox(g,w,1.9,d-.06,M('#8f9396',{roughness:.5,metalness:.4}),0,.96,-.03,.012);rbox(g,w-.004,.62,.055,b,0,.33,d/2-.03,.014);rbox(g,w-.004,1.255,.055,b,0,1.283,d/2-.03,.014);for(const[y,l]of[[1.05,.55],[.42,.32]]){rbox(g,.018,l,.018,chrome,-w/2+.055,y+(l>.5?.1:0),d/2+.035,.008);for(const q of[-1,1])box(g,.012,.012,.035,chrome,-w/2+.055,y+(l>.5?.1:0)+q*(l/2-.04),d/2+.012,false)}return g};
 const wash=()=>{const g=new THREE.Group();for(const y of[0,.86]){rbox(g,.6,.84,.58,white,0,y+.425,-.01,.018);box(g,.58,.1,.004,M('#e7e8e6',{roughness:.35}),0,y+.775,.281,false);box(g,.14,.045,.003,glass,.12,y+.775,.285,false);cyl(g,.028,.03,.022,chrome,-.03,y+.775,.292,24).rotation.x=Math.PI/2;box(g,.12,.05,.004,M('#dcdedc'),-.2,y+.775,.284,false);
   const o=ring(g,.19,.024,M('#d5d8da',{metalness:.6,roughness:.25}),0,y+.4,.285,false);const l=sph(g,.172,M('#1d2429',{roughness:.06,envMapIntensity:1.3}),0,y+.4,.268,1,1,.2);rbox(g,.03,.08,.02,M('#c2c6c8',{metalness:.6,roughness:.3}),.19,y+.4,.308,.008)}return g};
 const rack=(n,L)=>{const g=new THREE.Group();for(let i=0;i<n;i++)cyl(g,.012,.012,L,steel,i*.2,2.1,0,12).rotation.x=Math.PI/2;for(const q of[-1,1]){box(g,(n-1)*.2+.08,.02,.03,steel,(n-1)*.1,2.13,q*(L/2-.15));for(const i of[0,n-1])cyl(g,.004,.004,H-2.13,steel,i*.2,(H+2.13)/2,q*(L/2-.15),6)}return g};
 let g;if(!R3){
 // kitchen run along north wall
 g=run(2.4,.6,{sink:-.75,hob:.1});over(g,2.4,.1);board(g,-.32,-.235);jar(g,.52,-.2);cooker(g,.95,-.1);at(g,683,152,0);
 at(fridge(.7,.68),773,150,0);
 // prep counter along the kitchen's south wall
 g=run(2.0,.5);kettle(g,-.72,-.02);fruit(g,.1,0);scan(g,'potplant',{h:.24,x:.8,y:.898,z:-.08});at(g,656,302,180);
 // yard: washer and dryer
 at(wash(),500,150,0);at(rack(2,1.6),457,215,0);
 }
 const oval=(k,rx,rz,h,y,m,g,z)=>{const q=new THREE.Mesh(cg('ov'+k,()=>{const s=new THREE.Shape();s.absellipse(0,0,rx,rz,0,Math.PI*2);const e=new THREE.ExtrudeGeometry(s,{depth:h,bevelEnabled:true,bevelSize:.012,bevelThickness:.01,bevelSegments:3,curveSegments:32});e.rotateX(-Math.PI/2);return e}),m);q.position.set(0,y,z);q.castShadow=q.receiveShadow=true;g.add(q)};
 const tl=()=>{const t=new THREE.Group(),b=new THREE.Mesh(lathe('wc',[[0,0],[.115,0],[.12,.015],[.105,.12],[.12,.22],[.165,.32],[.178,.37],[.17,.38],[0,.38]]),white);b.scale.set(1,1,1.32);b.position.set(0,0,.06);b.castShadow=b.receiveShadow=true;t.add(b);oval('seat',.165,.222,.012,.385,white,t,.06);oval('lid',.16,.217,.014,.41,white,t,.058);rbox(t,.36,.37,.15,white,0,.585,-.21,.03);rbox(t,.38,.03,.17,white,0,.785,-.21,.012);rbox(t,.2,.38,.2,white,0,.19,-.18,.03);cyl(t,.026,.026,.008,chrome,0,.803,-.21,24);
  const r=cyl(t,.05,.05,.1,M('#fbfaf7',{roughness:1}),.33,.68,-.24,20);r.rotation.z=Math.PI/2;box(t,.13,.01,.01,chrome,.33,.74,-.25,false);return t};
 const bs=()=>{const t=new THREE.Group(),c=M(p.cab,{roughness:.5});box(t,.56,.44,.37,c,0,.53,-.02);const q=new THREE.Group();t.add(q);doors(q,.555,.315,.745,.168,p.cab,.28,handle);rbox(t,.6,.03,.42,topM,0,.765,0,.006);const b=new THREE.Mesh(lathe('basin',[[0,0],[.09,0],[.15,.04],[.185,.115],[.187,.12],[.178,.12],[.142,.05],[.08,.018],[0,.014]]),white);b.position.set(0,.78,.03);b.castShadow=true;b.material.side=THREE.DoubleSide;t.add(b);tap(t,0,.78,-.165,.2);
  const m=new THREE.Mesh(cg('mir',()=>new THREE.CircleGeometry(.29,48)),mirM());m.userData.mirror=1;m.position.set(0,1.5,-.186);t.add(m);ring(t,.295,.011,M(handle,{metalness:.75,roughness:.3}),0,1.5,-.19,false);const gl=new THREE.Mesh(cg('mirg',()=>new THREE.RingGeometry(.29,.35,48)),new THREE.MeshBasicMaterial({color:'#ffe9c4',transparent:true,opacity:.28}));gl.position.set(0,1.5,-.2);t.add(gl);
  cyl(t,.024,.026,.12,M(p.acc,{roughness:.35}),.21,.84,-.05);scan(t,'potplant',{h:.17,x:-.21,y:.78,z:-.07});return t};
 const shw=()=>{const t=new THREE.Group(),gm=new THREE.MeshPhysicalMaterial({color:'#d5e6ea',transparent:true,opacity:.17,roughness:.03,envMapIntensity:1.3,depthWrite:false});box(t,.01,2,.9,gm,0,1,0,false);for(const y of[.012,1.995])box(t,.022,.022,.9,chrome,0,y,0);for(const q of[-1,1])box(t,.022,2,.018,chrome,0,1,q*.44);const rl=cyl(t,.008,.008,.6,chrome,.055,1.12,0,10),tw=weave('plain',p.fab2,shade(p.fab2,.86));rl.rotation.x=Math.PI/2;for(const q of[-1,1])box(t,.05,.012,.012,chrome,.028,1.12,q*.29,false);for(const[y,h,x]of[[.86,.54,.071],[.93,.4,.039]])rbox(t,.014,h,.36,tw,x,y,.03,.006);rbox(t,.046,.02,.36,tw,.055,1.133,.03,.009);cyl(t,.012,.012,.34,chrome,-.5,2.03,-.28,12).rotation.x=Math.PI/2;cyl(t,.012,.012,1.1,chrome,-.5,1.5,-.43,12);cyl(t,.115,.115,.014,chrome,-.5,2.005,-.12,32);rbox(t,.26,.05,.05,chrome,-.5,1.05,-.42,.012);
  const s=cyl(t,.035,.02,.05,chrome,-.38,1.62,-.39,20);s.rotation.x=.9;cyl(t,.007,.007,.6,chrome,-.38,1.36,-.43,8);rbox(t,.26,.014,.1,topM,-.72,1.15,-.4,.004);for(let i=0;i<3;i++)rbox(t,.05,.15-i*.02,.05,M([p.fab3,p.acc,p.fab2][i],{roughness:.4}),-.8+i*.075,1.232-i*.01,-.4,.014);return t};
 const mat=(x,y,r)=>{const t=new THREE.Group();rbox(t,.62,.016,.42,weave('plain',p.fab3,shade(p.fab3,.8)),0,.008,0,.006,false);at(t,x,y,r)};
 const shelves=()=>{g=new THREE.Group();const s=M('#9a9da0',{metalness:.5,roughness:.45});for(let i=0;i<4;i++)rbox(g,1.0,.03,.4,s,0,.3+i*.5,0,.004);for(const x of[-.49,.49])for(const z of[-.185,.185])box(g,.025,1.9,.025,s,x,.95,z);const c=['#c9b08a','#dfd8ca','#8d9aa0'];for(let i=0;i<3;i++)for(let j=0;j<2+(i%2);j++){const n=2+(i%2),w=.9/n-.04;rbox(g,w,.24+(i+j)%2*.07,.32,M(c[(i+j)%3],{roughness:.85}),-.45+(j+.5)*.9/n,.315+i*.5+(.24+(i+j)%2*.07)/2,0,.012)}return g},
  fan=()=>{g=new THREE.Group();rbox(g,.8,.7,.32,white,0,.2,0,.02);ring(g,.25,.012,M('#8a8f92'),-.1,.2,.165,false);cyl(g,.24,.24,.008,M('#3c4043'),-.1,.2,.16,32).rotation.x=Math.PI/2;for(let i=0;i<6;i++){const b=box(g,.48,.006,.006,M('#a9aeb1'),-.1,.2,.168,false);b.rotation.z=i*Math.PI/6}return g};
 if(R3){const a3=(g,x,y,r)=>at(g,x+120,y+113,r);
  // sink run on the north wall, hob on the east wall, washer in the corner, fridge on the south wall clear of the doorway
  g=run(1.45,.58,{sink:-.2});over(g,1.45,null,1.5,2.2,.34,.285);jar(g,.45,-.18);a3(g,434,45,0);
  g=run(1.17,.58,{hob:0});over(g,1.17,0,1.5,2.2,.34,.285);board(g,-.45,-.225);a3(g,467,112.5,-90);
  a3(fridge(.68,.66),350,188,180);a3(wash(),350,46,0);a3(rack(2,1.5),250,139,0);
  a3(bs(),47,258,90);a3(tl(),53,336,90);a3(shw(),127,254,180);a3(bs(),298,239,0);a3(tl(),219,338,90);a3(shw(),258,254,0);
  mat(208,374,90);mat(418,396,0);a3(shelves(),714,119,0);a3(fan(),60,183,0);a3(fan(),140,183,0)}
 else{
 at(tl(),361,342,-90);at(bs(),368,400,-90);at(shw(),278,371,0);
 at(tl(),419,418,90);at(bs(),523,350,-90);at(shw(),447,349,0);
 mat(332,398,90);mat(486,352,90);at(shelves(),1043,232,0);at(fan(),260,268,0);at(fan(),340,268,0)
 }
 paintClads();
 scene.fog=new THREE.Fog(dark()?'#141a2a':'#dfe7ec',roam?90:70,roam?1250:430);
}

