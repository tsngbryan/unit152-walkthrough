/* ---------- fridges, wardrobes and tall cupboards open. The piece itself is a solid block; while somebody uses it, a second copy stands in for it: hollow, filled, with its fronts on hinges (`leafOf` and `hollow` in 10). Afterwards the copy goes and the block is back ---------- */
var OPENS1=new Set(['fridge','wardrobe','tallcab']),ajar=new Map();
// left and right of the opening behind the fronts that are used
function ajarSpan(w){const n=Math.max(1,Math.round(w/.5)),l=AJAR.pick;return[-w/2+w/n*Math.min(...l),-w/2+w/n*(Math.max(...l)+1)]}
/* what is inside. `inner` is the hollow: [left, right, bottom, top, back, front] */
const jarOf=(g,x,y,z,r,h,c,lid='#e9e6de')=>{cyl(g,r,r,h,M(c,{roughness:.25}),x,y+h/2,z,20);cyl(g,r*.92,r*.92,.014,M(lid,{roughness:.5}),x,y+h+.006,z,20)};
const flaskOf=(g,x,y,z,h,c,cap='#f2f0ea',r=.031)=>{lat(g,'fl'+h.toFixed(2)+r,[[0,0],[r,0],[r,h*.6],[r*.5,h*.78],[r*.42,h*.95],[0,h*.95]],M(c,{roughness:.2}),x,y,z);cyl(g,r*.48,r*.48,h*.07,M(cap,{roughness:.5}),x,y+h*.965,z,14)};
const cartonOf=(g,x,y,z,c)=>{box(g,.07,.17,.07,M('#f6f5f0',{roughness:.6}),x,y+.085,z);box(g,.0705,.07,.0705,M(c,{roughness:.6}),x,y+.06,z,false);const t=box(g,.05,.05,.069,M('#f6f5f0',{roughness:.6}),x,y+.17,z);t.rotation.z=Math.PI/4;box(g,.006,.03,.07,M(c,{roughness:.6}),x,y+.215,z,false)};
function coldIn(g,[x0,x1,y0,y1,z0,z1]){const w=x1-x0,cx=(x0+x1)/2,h=y1-y0,ledge=M('#cfe0e4',{roughness:.12,emissive:'#dff0f6',emissiveIntensity:.25,envMapIntensity:.9}),f=z1-.115,d=f-z0,zc=(z0+f)/2,wine=AJAR.o.st==='wine',n=Math.max(1,Math.round(h/(wine?.14:.27))),S=[],want=AJAR.tall*.63-(AJAR.o.y||0);
 // the light at the top
 box(g,w*.5,.012,.05,lit2('#ffffff',1.6),cx,y1-.008,f-.05,false);
 for(let i=0;i<n;i++){const y=y0+h*i/n;S.push(y+.007);if(i){box(g,w-.004,.012,d,wine?wood('#b07a48'):ledge,cx,y,zc,false);if(!wine)box(g,w-.004,.018,.01,M('#f7fafa',{roughness:.35}),cx,y,f,false)}}
 // the shelf the bottle stands on: nearest to a comfortable height for this person, with room above it
 let s=0;S.forEach((y,i)=>{if((S[i+1]??y1)-y>.23&&Math.abs(y+.1-want)<Math.abs(S[s]+.1-want))s=i});const bx=cx+AJAR.free*Math.min(.09,w*.16);
 AJAR.bottle=[bx,S[s]+(wine?.045:.107),f-.05];const r=rng(7),gapAt=x=>Math.abs(x-bx)<.075;
 S.forEach((y,i)=>{const room=(S[i+1]??y1)-y-.03;if(wine){for(let x=x0+.05;x<x1-.03;x+=.085){if(i===s&&gapAt(x))continue;const q=cyl(g,.034,.034,.2,M(['#3c1a22','#25382a','#4a1f28','#1f2a22'][r()*4|0],{roughness:.18}),x,y+.036,f-.13,18);q.rotation.x=Math.PI/2;const k=cyl(g,.014,.014,.08,M('#8d2a2f',{roughness:.4}),x,y+.036,f-.02,14);k.rotation.x=Math.PI/2}return}
  if(!i&&n>2){// a drawer for vegetables, seen through its front
   for(let k=0;k<7;k++)sph(g,.036+r()*.012,M(['#d8452f','#6fa23c','#f0a63a','#4f8a3a','#e8d24a'][k%5],{roughness:.5}),x0+.06+(w-.12)*k/6,y+.06+r()*.04,f-.09-r()*.08);box(g,w-.012,Math.min(.1,room*.5),.008,M('#d6e6ea',{roughness:.1,emissive:'#d6e6ea',emissiveIntensity:.2}),cx,y+Math.min(.05,room*.25),f-.012);box(g,w*.4,.012,.012,M('#ffffff'),cx,y+Math.min(.1,room*.5)-.01,f-.004,false);return}
  let x=x0+.05,k=(i*3+1)%7;while(x<x1-.045){if(i===s&&gapAt(x)){x+=.03;continue}const z=f-.07-r()*.05,t=k++%7,o=Math.min(room,.24);
   if(t===0&&o>.22){cartonOf(g,x,y,z,'#3f7fb5');x+=.09}else if(t===1){jarOf(g,x,y,z,.034,Math.min(.1,o-.03),'#b8472f');x+=.082}else if(t===2&&x<x1-.13){box(g,.13,.055,.1,M('#f2c14b',{roughness:.6}),x+.035,y+.028,z);box(g,.12,.05,.095,M('#e7ddc8',{roughness:.7}),x+.035,y+.08,z);x+=.16}else if(t===3&&o>.2){flaskOf(g,x,y,z,.2,'#d98b2b');x+=.075}else if(t===4&&x<x1-.09){cyl(g,.055,.04,.05,M('#f4f1ea',{roughness:.35}),x+.015,y+.025,z,24);for(let a=0;a<4;a++)sph(g,.022,M(a%2?'#7a2f4a':'#5f9440',{roughness:.4}),x+.015+Math.sin(a*1.6)*.024,y+.058,z+Math.cos(a*1.6)*.024);x+=.125}else if(t===5){jarOf(g,x,y,z,.03,Math.min(.085,o-.03),'#5d7f3a','#c9a24b');x+=.075}else{flaskOf(g,x,y,z,Math.min(.19,o-.02),'#9c3b34','#ffffff',.027);x+=.07}}
  // a second row at the back, so that the shelf looks used
  for(let q=x0+.07;q<x1-.06;q+=.13+r()*.05)box(g,.08,Math.min(room-.03,.08+r()*.09),.06,M(['#e6e0d2','#c8d8c4','#e4c3a8','#bcd0dc'][r()*4|0],{roughness:.7}),q,y+Math.min(room-.03,.08+r()*.09)/2,z0+.06)})}
// the inside of a fridge door: its lining and the racks on it
function coldDoor(g,xc,w,y0,y1,z){if(!AJAR)return;const m=coldM(),h=y1-y0,W=w-.1,n=h>.7?3:h>.5?2:1,r=rng(3+xc*9|0);box(g,W,h-.09,.022,m,xc,(y0+y1)/2,z-.01,false);
 for(let i=0;i<n;i++){const y=y0+.07+(h-.16)*i/n,b=M('#e4eef0',{roughness:.2,emissive:'#eaf4ff',emissiveIntensity:.25});box(g,W-.02,.01,.085,b,xc,y,z-.062);box(g,W-.02,.05,.006,b,xc,y+.03,z-.103);for(const s of[-1,1])box(g,.006,.05,.085,b,xc+s*(W/2-.013),y+.03,z-.062);
  for(let x=xc-W/2+.055;x<xc+W/2-.04;x+=.072+r()*.02){const t=r();if(t<.2)continue;const H=Math.min((h-.16)/n-.05,.16+r()*.1);t<.55?flaskOf(g,x,y+.005,z-.06,H,['#c0392b','#e0a92e','#37523a','#d9d3c3'][r()*4|0],['#ffffff','#c0392b'][r()*2|0],.026):jarOf(g,x,y+.005,z-.06,.027,H*.5,['#d6b25a','#8c3b2e','#6d8a45'][r()*3|0])}}}
/* clothes on a rail, side on, as they hang in a wardrobe */
const clothG=k=>cg('cloth'+k,()=>{const[L,W,sl]=[[.72,.4,.2],[.98,.42,.44],[.8,.36,0]][k],s=new THREE.Shape(),H=W/2;s.moveTo(-.055,0);s.quadraticCurveTo(0,-.035,.055,0);s.lineTo(H-.02,-.055);if(sl){s.quadraticCurveTo(H+.03,-.09,H+.035,-sl);s.lineTo(H-.035,-sl-.01);s.lineTo(H-.05,-.17)}else s.lineTo(H-.03,-.14);s.lineTo(H-.03+(k===2?.05:0),-L);s.lineTo(-H+.03-(k===2?.05:0),-L);if(sl){s.lineTo(-H+.05,-.17);s.lineTo(-H+.035,-sl-.01);s.lineTo(-H-.035,-sl);s.quadraticCurveTo(-H-.03,-.09,-H+.02,-.055)}else{s.lineTo(-H+.03,-.14);s.lineTo(-H+.02,-.055)}
 const g=new THREE.ExtrudeGeometry(s,{depth:.018,bevelEnabled:true,bevelSize:.008,bevelThickness:.009,bevelSegments:3,curveSegments:8});g.translate(0,0,-.009);g.rotateY(Math.PI/2);return g});
const RAIL=1.78;
function robeIn(g,[x0,x1,y0,y1,z0,z1],p){const w=x1-x0,cx=(x0+x1)/2,zc=(z0+z1)/2-.01,m=M(shade(p.cab||'#e8e2d6',.97),{roughness:.6}),ch=chrome(),r=rng(11),rail=Math.min(RAIL,y1-.36),cols=[p.fab1||p.fabric||'#7d8b92','#f1ece1','#39424c','#c9b79a','#8fa197','#b5654a','#d9d6cf','#54606b','#e3d3bd','#2f3338'];
 box(g,w,.022,z1-z0-.02,m,cx,rail+.09,(z0+z1)/2,true);const q=cyl(g,.013,.013,w,ch,cx,rail,zc,16);q.rotation.z=Math.PI/2;
 // folded things and a box above, shoes and a box below
 for(let i=0,x=x0+.17;x<x1-.12;i++,x+=.33){const y=rail+.101;if(i%2){rbox(g,.27,Math.min(.2,y1-y-.02),.34,weave('plain','#c9a878','#a98658'),x,y+Math.min(.1,(y1-y)/2-.01),zc,.015)}else for(let k=0;k<4;k++)rbox(g,.26-r()*.02,.04,.32,M(cols[(k*3+i+1)%cols.length],{roughness:.95}),x+(r()-.5)*.015,y+.021+k*.041,zc,.015)}
 const low=y0+.3;box(g,w,.018,z1-z0-.05,m,cx,low,(z0+z1)/2,true);for(let x=x0+.13,i=0;x<x1-.08;x+=.25,i++)for(const s of[-1,1]){const c=M(['#f0eee8','#4a3527','#23262b'][i%3],{roughness:.6});rbox(g,.078,.05,.25,c,x+s*.046,y0+.027,zc+.04,.024);rbox(g,.074,.06,.11,c,x+s*.046,y0+.06,zc-.03,.026)}
 for(let x=x0+.15,i=0;x<x1-.1;x+=.31,i++)rbox(g,.26,.13,.32,M(['#d9cbb2','#9aa79a','#e9e2d4'][i%3],{roughness:.85}),x,low+.075,zc,.01);
 const n=Math.max(4,Math.floor((w-.1)/.068)),far=Math.round(n*.5+AJAR.free*.8);for(let i=0;i<n;i++){const x=x0+.06+(w-.12)*i/(n-1),k=[0,1,0,2,1][i*2%5],c=new THREE.Group();c.position.set(x,rail-.075,zc);c.rotation.y=(r()-.5)*.12;const o=new THREE.Mesh(clothG(k),M(cols[(i*7+3)%cols.length],{roughness:.95}));o.castShadow=o.receiveShadow=true;c.add(o);const hk=new THREE.Mesh(cg('hook',()=>new THREE.TorusGeometry(.018,.0022,6,16,Math.PI*1.25)),ch);hk.rotation.y=Math.PI/2;hk.position.y=.068;c.add(hk);cyl(c,.0022,.0022,.055,ch,0,.026,0,8);
  if(i===far){AJAR.slide=c;c.traverse(e=>{e.userData.own=1})}g.add(c)}
 AJAR.touch=[x0+.06+(w-.12)*far/(n-1),Math.min(rail-.2,AJAR.tall*.8-(AJAR.o.y||0)),zc+.13]}
function shelvesIn(g,[x0,x1,y0,y1,z0,z1],p){const w=x1-x0,cx=(x0+x1)/2,n=Math.max(2,Math.round((y1-y0)/.36)),m=M(shade(p.cab||'#e8e2d6',.97),{roughness:.6}),r=rng(23),f=z1-.03,S=[];const want=AJAR.tall*.68-(AJAR.o.y||0);for(let i=0;i<n;i++){const y=y0+(y1-y0)*i/n;S.push(y+.01);if(i)box(g,w,.02,f-z0,m,cx,y,(z0+f)/2)}
 let s=0;S.forEach((y,i)=>{if(Math.abs(y+.09-want)<Math.abs(S[s]+.09-want))s=i});const tx=cx+AJAR.free*Math.min(.12,w*.16);AJAR.touch=[tx,S[s]+.1,f-.06];
 {const c=new THREE.Group();c.position.set(tx,S[s],f-.1);jarOf(c,0,0,0,.045,.15,'#d8a24a','#8a6a45');c.traverse(e=>{e.userData.own=1});g.add(c);AJAR.slide=c}
 S.forEach((y,i)=>{const h=(y1-y0)/n-.03;let x=x0+.03,k=i*2;while(x<x1-.08){const t=k++%4,left=x1-x;if(i===s&&x>tx-.2&&x<tx+.06){x=tx+.07;continue}const lim=i===s&&x<tx?tx-.06-x:left;
   if(t===0&&lim>.32){rbox(g,.28,Math.min(h-.04,.2),.34,weave('plain','#c9a878','#a98658'),x+.15,y+Math.min(h-.04,.2)/2,f-.19,.018);x+=.32}else if(t===1&&lim>.25){for(let q=0;q<4;q++)rbox(g,.22,.045,.3,M(['#f3efe6','#c7d1cc','#e6d6bf','#9fb0b4'][(q+i)%4],{roughness:.98}),x+.12,y+.023+q*.046,f-.17,.018);x+=.26}else if(t===2){for(let q=0;q<2&&x<x1-.09&&(i!==s||x<tx-.12||x>tx);q++){jarOf(g,x+.045,y,f-.1,.04,.1+r()*.06,['#d9c7a0','#7a4a30','#c9d2b4','#e9e2d2'][r()*4|0],'#b58a5a');x+=.1}x+=.02}else if(lim>.2){rbox(g,.17,Math.min(h-.05,.24),.27,M(['#8fa197','#e2d5bd','#5b6770'][k%3],{roughness:.85}),x+.095,y+Math.min(h-.05,.24)/2,f-.16,.008);x+=.2}else x+=.06}})}
/* a piece's own measure: x along it, z out of its front, in metres of the home */
const inPiece=(o,x,z)=>{const a=(o.r||0)*D2R,X=x-o.x,Z=z-o.z;return[X*Math.cos(a)-Z*Math.sin(a),X*Math.sin(a)+Z*Math.cos(a)]};
const gone=A=>{if(A.dead)return;A.dead=true;ajar.delete(A.o.id);for(const l of A.leaves)unbake(l.g);unbake(A.pack);unbake(A.G);if(A.bottle)scrap(A.bottle);scene.remove(A.G);if(A.on)for(const m of A.hid)m.layers.set(0);redraw=true};
/* builds the copy for person d: which fronts, and what goes where. `free` is the side (1 right) of the hand that takes something */
function ajarFor(d,o,nth=0,kind=''){const g0=objById.get(o.id);if(!g0||ajar.has(o.id))return null;const n=o.t==='fridge'||kind?0:Math.max(1,Math.round((size(o).w)/.5)),[mx]=inPiece(o,d.x,d.z);let pick=null,free=1;
 if(n){const w=size(o).w,l=[];for(let i=0;i<n;i+=2)l.push(i+1<n?[i,i+1]:[i]);const at=q=>Math.abs(-w/2+w/n*(q[0]+q.length/2)-mx);pick=l.sort((a,b)=>at(a)-at(b))[nth];if(!pick)return null;if(pick.length===1&&(n===1||pick[0]%2))free=-1}
 else free=o.st==='french'||o.st==='wine'?1:-1;
 const G=new THREE.Group(),p=PAL(),was=AJAR;let a;AJAR=a={o,pick,oven:kind==='oven',leaves:[],tall:d.b.tall*d.b.k*(d.b.chair?.8:1),free};try{CAT[o.t].b(G,o,p,catColor(o.t,o,p));stretch(G,o);if(kind==='drawer')cutDrawer(G,o,a,mx)}finally{AJAR=was}
 if(!a.leaves.length)return null;const A={o,by:d,g0,G,free,leaves:a.leaves,touch:a.touch,slide:a.slide,k:0,at:[o.x,o.z,o.r,baseY(o)].join()};
 // hung things keep a mesh of their own. They are out of the group while it is baked
 const root=a.leaves[0].g.parent;if(a.bottle){const b=A.bottle=HANDS.bottle();b.position.set(...a.bottle);if(o.st==='wine')b.rotation.x=Math.PI/2;b.traverse(m=>{m.userData.own=1});root.add(b)}
 for(const l of a.leaves){l.g.removeFromParent();const x=l.g.position.clone();l.g.position.set(0,0,0);bake(l.g);l.g.position.copy(x);l.hx=x.x;l.hy=x.y;l.z=x.z}let sp=null;if(a.pack){const t=a.slide,x=t.position.clone();sp=t.parent;t.removeFromParent();t.position.set(0,0,0);bake(t);t.position.copy(x);A.pack=t}bake(G);if(sp)sp.add(a.slide);for(const l of a.leaves)root.add(l.g);
 G.position.set(o.x,baseY(o),o.z);G.rotation.y=(o.r||0)*D2R;G.updateMatrixWorld(true);A.root=root;const sc=root.getWorldScale(new THREE.Vector3());for(const l of a.leaves){l.W=l.w*sc.x;l.X=l.hx*sc.x;l.F=l.z*sc.z;l.sc=sc}A.F=a.leaves[0].F;return A}
// the copy takes the block's place
function showAjar(A){if(A.on)return;A.on=true;A.hid=[];A.g0.traverse(m=>{if(m.isMesh&&!m.layers.isEnabled(APART)){A.hid.push(m);m.layers.set(APART)}});scene.add(A.G);redraw=true}
const WIDE=1.68,turnLeaf=(l,k)=>{if(l.kind==='drop')l.g.rotation.x=k*l.most;else if(l.kind==='pull')l.g.position.z=l.z+k*l.most/l.sc.z;else l.g.rotation.y=-l.s*k*WIDE*(l.most??1);l.g.updateMatrixWorld(true)};
/* where a hand holds a front that is open by its present angle: on the handle at first, and further round on the edge, which is what a hand does as a door comes past */
function leafGrip(A,l,want){const G=l.grip,sc=l.sc,e=smooth(clamp1((Math.abs(l.g.rotation.y)-.5)/.5)),y0=baseY(A.o),y=Math.max(G.y[0],Math.min(G.y[1],(want-y0)/sc.y))+e*.12,x=mixN(G.x,l.hx+l.s*l.w,e)-l.hx,z=mixN(G.z-l.z,.022,e),p=new THREE.Vector3(x,y,z).applyMatrix4(l.g.matrixWorld),out=new THREE.Vector3(0,0,1).transformDirection(l.g.matrixWorld),ax=new THREE.Vector3(G.flat?1-e:0,G.flat?e:1,0).normalize().transformDirection(l.g.matrixWorld);return{p,out,ax,e}}
/* where to stand. A single front is opened from beyond its handle, out of its way; a pair from the middle, a step back while they come round */
// `nth`: the fronts nearest to you first, then the next ones when there is no room there
// the free floor nearest to a place in front of a piece; W turns the piece's own measure into the home's
function standNear(W,fat,x0,z0,ok,far=.42){let b=null,bd=far;for(let i=-6;i<=6;i++)for(let j=-4;j<=8;j++){const x=x0+i*.06,z=z0+j*.06,c=Math.hypot((x-x0)*1.1,z-z0);if(z<.3||c>=bd||ok&&!ok(x,z)||!freeFor(...W(x,z),fat-.03))continue;b=[x,z];bd=c}return b}
function openAct(d,o,nth=0){const A=ajarFor(d,o,nth);if(!A)return o.t==='fridge'&&begin(d,'drink',standBy(d,o,0,size(o).d/2,size(o).d/2+.3));
 const u=tallOf(d.b),fat=d.fat,ch=d.b.chair?.12:0,W=(x,z)=>{const q=onAt(o,x,A.F+z);return[q[0],q[2]]},near=(x0,z0,ok,far)=>standNear(W,fat,x0,z0,ok,far);
 const L=A.leaves,pair=L.length>1,l=L[0],w=l.W,mid=pair?(L[0].X+L[1].X)/2:0,off1=l.s*.17*u,s={o,key:o.id+'/s',a:(o.r||0)*D2R+Math.PI,A};
 for(const q of L){// how far it can turn before it meets a wall or another piece
  q.most=1;const hit=k=>[.55,1].some(f=>{const a=k*WIDE,X=q.X+q.s*Math.cos(a)*q.W*f,Z=Math.sin(a)*q.W*f+.05;const[x,z]=W(X,Z);return!inHome(x,z)||colliders.some(([a,b,c,e])=>x>a&&x<c&&z>b&&z<e)});for(let k=.3;k<=1.001;k+=.05)if(hit(k)){q.most=k-.05;break}}
 const no=()=>{gone(A);return o.t!=='fridge'?openAct(d,o,nth+1):o.t==='fridge'&&begin(d,'drink',standBy(d,o,0,size(o).d/2,size(o).d/2+.3))};if(L.some(q=>q.most<.55))return no();
 const P0=pair?near(mid,.42*u+ch):near(l.X+l.s*(w-.05)+off1,.44*u+ch);if(!P0)return no();
 const clear=(x,z)=>L.every(q=>Math.hypot(Math.max(0,(x-q.X)*q.s),z)>q.W+.17+ch),P1=pair?near(mid,w+.2+ch,null,.5):near(P0[0]+l.s*.05,P0[1]+.12*u,clear,.7);if(!P1)return no();
 const P2=(pair?near(mid,.37*u+ch):near(l.X+l.s*Math.max(w*.5,.3*u),.37*u+ch))||P1,line=(a,b)=>[.25,.5,.75].every(f=>inHome(...W(mixN(a[0],b[0],f),mixN(a[1],b[1],f))));if(!line(P0,P1)||!line(P1,P2)||!line(P2,P0))return no();const way=wayTill(d,...W(...P0),.6);if(!way||doers().some(q=>q!==d&&q.stage&&q.spot?.key===s.key))return no();
 s.stance=W(...P0);s.way=way;s.P=[P0,P1,P2].map(q=>W(...q));A.pair=pair;A.free=pair?A.free:l.s;ajar.set(o.id,A);if(!begin(d,'open',s)){gone(A);return false}d.op=null;d.robe=o.t!=='fridge';return true}
/* one round of opening: from 0 the hand goes to the handle, then the front swings, a step in, the other hand goes in, a step back, and shut. Answers with how far everything is at time t */
const E2=(t,a,b)=>smooth(clamp1((t-a)/(b-a)));
const BROWSE=3.2;
function roundAt(t,stay){const c=2.75+stay;return{w:E2(t,0,.45)*(1-E2(t,1.0,1.4))+E2(t,c-.15,c+.25)*(1-E2(t,c+1.5,c+1.8)),k:E2(t,.45,1.6)*(1-E2(t,c+.3,c+1.5)),in:t>1.15&&t<c+.2,back:t>.4&&t<c+1.4,hand:E2(t,1.65,2.2)*(1-E2(t,2.35+stay,2.85+stay)),end:c+1.8,mid:2.28}}
const SIPS=[1.1,2.8,4.45];
function openStep(d,dt){const s=d.spot,A=s.A,t=d.at;if(!A||A.dead){d.done=1;return 0}const r1=roundAt(t,d.robe?BROWSE:0);let r=r1,turn=0,sip=0,has=0;
 if(d.robe){if(t>r1.end+.2)d.done=1}
 else{const T=t-r1.end+.35,B=r1.end+6.6;has=t>r1.mid;turn=E2(T,0,1)*(1-E2(T,6,6.9));sip=SIPS.reduce((a,q)=>Math.max(a,E2(T,q,q+.65)*(1-E2(T,q+1.15,q+1.75))),0);if(t>B){r=roundAt(t-B,0);has=t-B<r.mid;if(t-B>r.end+.1)d.done=1}}
 const O=d.op={r,sip,has,turn,t};d.look=2.4*turn*(A.free<0?1:-1);if(r.w>.3)showAjar(A);
 // half way round there is no good hold on a door that swings past: the hand lets it swing and takes it again further on
 r.w0=r.w;r.w*=1-.9*E2(r.k,.22,.42)*(1-E2(r.k,.66,.84));
 for(const l of A.leaves)turnLeaf(l,r.k);if(A.on)redraw=true;A.k=r.k;if(A.bottle)A.bottle.visible=!has;
 if(A.slide&&d.robe){A.x0??=A.slide.position.x;const m=E2(t,2.3,3)-E2(t,3.6,4.3)*1.6+E2(t,4.8,5.3)*.6;A.dx=m*.035;A.slide.position.x=A.x0+(A.o.t==='wardrobe'?A.dx/A.leaves[0].sc.x:0)}
 // the feet
 const p=s.P[r.in?2:r.back?1:0],dx=p[0]-d.x,dz=p[1]-d.z,n=Math.hypot(dx,dz);if(n<.012||turn>.05)return 0;const v=Math.min(.75,.25+n*3),m=Math.min(n,v*dt);d.x+=dx/n*m;d.z+=dz/n*m;return(dx*Math.sin(d.face)+dz*Math.cos(d.face)<-.3*n?-1:1)*v}
// the knees give and the back leans, the feet stay. `bow` bends more at the hips
/* `bow` leans the back further, `knee` is how far the knees give. The arms go on hanging straight down */
function stoop(p,low,u,hf,bow=0,knee=1){const B=p.B;B.pelvis.position.set(0,p.y,0);B.pelvis.rotation.set(0,0,0);const feet=['l','r'].map(e=>frameOf(p,B['foot_'+e],a1,q1).clone().multiplyScalar(p.k));B.pelvis.position.y=p.y*(1-.36*knee*low*(.4+.6*low));B.pelvis.position.z=-(.13+bow*.12)*low*p.tall/1.72;B.pelvis.rotation.set((.42+bow)*low,0,0);B.spine_01.rotation.set((.22+bow*.3)*low,0,0);B.spine_02.rotation.set(.16*low,0,0);B.neck_01.rotation.set(-.12*low,0,0);const tip=(.8+bow*1.3)*low;['l','r'].forEach((e,i)=>{const g=sideOf(e),q=feet[i];turnX(B['upperarm_'+e].quaternion,-tip*.92);footAt(p,e,[q.x+g*.015*low*u,q.y,q.z+(e===hf?-.12:.07)*low*u],[g*.1,.1,1],1,0,g*.12*low)})}
function openPose({d,p,B,u,k,n,dt}){const s=d.spot,A=s.A,O=d.op;if(!A||!O||d.stage!=='on')return;const{r,sip,has,turn}=O,C=Math.cos(d.yaw),N=Math.sin(d.yaw),local=v=>[(v.x-d.gx)*C-(v.z-d.gz)*N,v.y,(v.x-d.gx)*N+(v.z-d.gz)*C],dirL=v=>[v.x*C-v.z*N,v.y,v.x*N+v.z*C];
 const still=d.quiet=Math.max(0,Math.min(1,(d.quiet??1)+(Math.hypot(d.x-(d.px??d.x),d.z-(d.pz??d.z))>.002?-dt*5:dt*3)));d.px=d.x;d.pz=d.z;
 // what each hand is after. Somebody who faces the piece has it the same way round
 const want=1.08*tallOf(p)*(p.chair?.72:1),holds=A.leaves.map(l=>{const g=leafGrip(A,l,want);return{l,g,hand:l.s<0?'r':'l',at:local(g.p)}});
 const hf=A.pair?'r':holds[0].hand==='l'?'r':'l',sf=sideOf(hf),goal=A.bottle?local(A.bottle.getWorldPosition(new THREE.Vector3())):local(new THREE.Vector3(...A.touch).add(new THREE.Vector3(A.dx||0,0,0)).applyMatrix4(A.root.matrixWorld));
 // down to a low one: the knees give and the back leans, the feet stay
 const lowest=Math.min(r.hand>0?goal[1]:9,r.w>0?holds[0].at[1]:9),dn=p.chair?0:clamp1((.92*u-lowest)/(.55*u))*Math.max(r.w,r.hand),low=O.low=mixN(d.lowWas??0,dn,Math.min(1,dt*5));d.lowWas=low;
 if(low>.01)stoop(p,low,u,hf);
 else atEase(d,p,u,still*(1-Math.max(r.w,r.hand)*.7),n);
 // the look goes to what the hand does
 const eye=r.hand>.05?goal:r.w>.05?holds[0].at:null,f=Math.max(r.hand,r.w*.7);if(eye&&turn<.05){B.head.rotation.y=.55*f*Math.max(-1,Math.min(1,Math.atan2(eye[0],Math.max(.15,eye[2]))));B.head.rotation.x=f*Math.max(-.3,Math.min(.45,(1.45*u-eye[1])*.5-.05))}
 // the back gives towards something further off
 const lean=(q,w)=>{const m=clamp1((Math.hypot(q[0],q[2])-.36*u)/(.3*u))*w*(1-low);B.spine_01.rotation.x+=.12*m;B.spine_02.rotation.x+=.09*m;return m};if(r.hand>0){const m=lean(goal,r.hand);B.spine_02.rotation.y+=-sf*.16*m}else if(r.w>0)lean(holds[0].at,r.w);
 if(r.w0>0)for(const h of holds){const g=sideOf(h.hand),far=Math.hypot(h.at[0]-g*.17*u,h.at[2])-.56*u;if(h.g.e>=.5)r.w*=1-clamp1(far/.05);const o=dirL(h.g.out),ax=dirL(h.g.ax);if(A.o.t==='fridge'&&h.l.grip.flat&&ax[0]*g<0&&h.g.e<.5)ax[0]*=-1,ax[2]*=-1;if(r.w<r.w0)handAt(p,h.hand,chestAt(p,g*.24,-.2,.34),dirL(new THREE.Vector3(0,0,-1).applyQuaternion(A.G.quaternion)),[-g,-.35,0],[g*.6,-1,-.4],r.w0,.45,.35);
  if(h.g.e<.5)holdAt(p,h.hand,h.at,ax,h.l.grip.flat?[-o[0]*.4,-.8,-o[2]]:[-o[0],.12,-o[2]],.011,[g*.8,-1,-.3],r.w,1.2,.75,.75);
  // the edge: the palm on it, the fingers hooked round to the outside
  else{const T=dirL(new THREE.Vector3(-h.l.s,0,0).transformDirection(h.l.g.matrixWorld)),q=h.at.map((v,i)=>v-o[i]*.012-T[i]*.012);handAt(p,h.hand,q,[o[0],o[1]+.1,o[2]],T,[g*.5,-1,-.5],r.w,1.05,.35,.6,-.1)}}
 if(d.robe){// a hand goes through what is there
  if(r.hand>0)A.o.t==='wardrobe'?handAt(p,hf,[goal[0],goal[1]+.03*Math.sin(O.t*1.7),goal[2]+.012],[-sf*.2,.35,1],[-sf,0,-.15],[sf*.8,-1,-.2],r.hand,.35,.2,.75):holdAt(p,hf,[goal[0],goal[1]-.02,goal[2]-.04],[0,1,0],[-sf*.2,0,1],.047,[sf*.8,-1,-.2],r.hand,.75,.6,.8);return}
 // the bottle: from the shelf to in front of the chest, to the lips and back
 const wine=A.o.st==='wine',go=r.hand,here=has?1:go;if(here<=0)return;const b=inHand(d,'bottle');b.visible=!!has;b.cap.visible=sip<.05&&turn<.2;
 const L=bulkOf(p).lips,a=wine?.5*sip:(.25+1.25*sip)*Math.min(1,sip*4),ax=new THREE.Vector3(0,Math.cos(a),-Math.sin(a)),lip=wine?chestAt(p,sf*.05,.1,.27):crownAt(p,0,L[1]-.002,L[2]+.004),car=chestAt(p,sf*.13,-.13,Math.max(.2,frontOf(p,sf*.13,-.13)+.1)),top=.092,hp=wine?lip:[lip[0]-ax.x*top,lip[1]-ax.y*top,lip[2]-ax.z*top];
 const c=[0,1,2].map(i=>mixN(mixN(car[i],hp[i],sip),goal[i],has?go:1));if(sip>0&&sip<1)c[2]+=.05*Math.sin(sip*Math.PI);
 // lying in a rack, it is taken by the neck and comes upright on the way out
 const tip=wine?go:0;if(tip>0)ax.applyAxisAngle(new THREE.Vector3(1,0,0),-Math.PI/2*tip*-1).normalize();
 holdAt(p,hf,[c[0]-ax.x*.03,c[1]-ax.y*.03,c[2]-ax.z*.03],ax,[mixN(-sf*.3,-sf*.6,sip),mixN(.1,.5,sip),mixN(1,.5,sip)],.031,[mixN(sf*.6,sf*.75,sip),-1,mixN(-.3,.1,sip)],here,.95,.75);
 b.position.set(...c);b.quaternion.setFromUnitVectors(a6.set(0,1,0),ax);if(!wine){B.head.rotation.x+=-.3*sip;B.neck_01.rotation.x-=.08*sip}}
// first person starts by looking half way towards the opening, since you stand beside it
function openGlance(d){const A=d.spot.A,l=A.leaves,x=l.length>1?(l[0].X+l[1].X)/2:l[0].X+l[0].s*l[0].W/2,q=onAt(A.o,x,A.F);return off2(Math.atan2(q[0]-d.x,q[2]-d.z)-d.spot.a)*.5}
const off2=a=>Math.atan2(Math.sin(a),Math.cos(a));
// left open: it shuts by itself, and the block comes back
function liveAjar(dt){for(const A of ajar.values()){const d=A.by,mine=d.spot?.A===A&&d.stage&&d.stage!=='off'&&d.b;if(objById.get(A.o.id)!==A.g0||A.at!==[A.o.x,A.o.z,A.o.r,baseY(A.o)].join()||editing&&mine!==true&&!mine){gone(A);continue}if(mine){A.G.visible=A.g0.visible&&furn.visible;continue}
  A.k=Math.max(0,A.k-dt*1.1);if(A.bottle)A.bottle.visible=true;for(const l of A.leaves)turnLeaf(l,A.k);redraw=true;if(!A.k)gone(A)}}
