/* ---------- the footbridge from the canal bank over the canal and the expressway: an open concrete deck with grey railings and flower troughs, on slim piers. The deck over the road is seven steps higher ---------- */
// its way over, in metres east and north of the map's middle, as on the site plan; h is the height of the walkway on each stretch
const SPAN={way:[[2.3,52.4],[4.7,96],[11.7,96],[14.6,139]],h:[6.2,7.3,7.3],stairs:[[[2.3,53.3],[10.6,53.3]],[[2.3,51.4],[10.6,51.4]],[[14.6,139],[15.5,153.6]]],piers:[[2.7,58,6.2],[3.8,81,6.2],[4.7,95.6,6.2],[11.7,96.4,7.3],[13.1,116.5,7.3],[14.45,137,7.3]]};
const spanLine=()=>[...SPAN.way.slice(1).map((b,i)=>[SPAN.way[i],b]),...SPAN.stairs];
const besideBridge=(x,y)=>spanLine().some(([a,b])=>{const dx=b[0]-a[0],dy=b[1]-a[1],t=Math.max(0,Math.min(1,((x-a[0])*dx+(y-a[1])*dy)/(dx*dx+dy*dy)));return Math.hypot(x-a[0]-dx*t,y-a[1]-dy*t)<6.2});
// its outline for the free camera, which passes over it as over any roof
const bridgeRoof=()=>spanLine().map(([a,b])=>{const l=Math.hypot(b[0]-a[0],b[1]-a[1]),nx=-(b[1]-a[1])/l*2,ny=(b[0]-a[0])/l*2;return[0,SPAN.h[1]+1.6,...[a[0]+nx,a[1]+ny,b[0]+nx,b[1]+ny,b[0]-nx,b[1]-ny,a[0]-nx,a[1]-ny].map(v=>v*10)]});
// lamp posts along the west side: [east, height of the deck, north]
const bridgeLamps=()=>[[.95,6.2,57],[1.85,6.2,73],[2.75,6.2,89],[10.5,7.3,102],[11.5,7.3,117],[12.55,7.3,132]];
// put(x,y,z,w,h,d,colour,turn,slope) adds one box standing at height y. Gives back the plants: [east, height, north, size, 0 leaves, 1 white flowers, 2 pink flowers]
function footbridge(put){const con='#a9a59b',old='#8f8b81',deck='#77756f',rail='#b9bec1',step='#8b8880',edge='#d9d7cf',r=rng(126),plants=[];
 // a box from a to b, o metres to the left of the line, its underside y0 above the heights ha and hb
 const bar=(a,b,o,ha,hb,y0,h,d,c)=>{const dx=b[0]-a[0],dy=b[1]-a[1],l=Math.hypot(dx,dy);put((a[0]+b[0])/2-dy/l*o,(ha+hb)/2+y0,(a[1]+b[1])/2+dx/l*o,Math.hypot(l,hb-ha),h,d,c,Math.atan2(dy,dx),Math.atan2(hb-ha,l))};
 const fence=(a,b,ha,hb=ha)=>{const dx=b[0]-a[0],dy=b[1]-a[1],l=Math.hypot(dx,dy),t=Math.atan2(dy,dx),n=Math.max(1,Math.round(l/2)),m=Math.round(l/.24);bar(a,b,0,ha,hb,1.02,.07,.12,rail);bar(a,b,0,ha,hb,.08,.05,.07,rail);
  for(let i=0;i<=n;i++){const s=i/n;put(a[0]+dx*s,ha+(hb-ha)*s,a[1]+dy*s,.13,1.04,.1,rail,t)}for(let i=1;i<m;i++){const s=i/m;put(a[0]+dx*s,ha+(hb-ha)*s+.1,a[1]+dy*s,.045,.93,.03,rail,t)}};
 // a trough of flowers hanging on the outside of the deck
 const trough=(a,b,o,h,pink)=>{bar(a,b,o,h,h,-.62,.6,.55,con);const dx=b[0]-a[0],dy=b[1]-a[1],l=Math.hypot(dx,dy),s=Math.sign(o);for(let q=.8;q<l-.5;q+=.75+r()*1.5){const big=r()<.22,k=big?1.5+r()*.6:.75+r()*.5,u=o+s*(.1+k*.12);plants.push([a[0]+dx*q/l-dy/l*u,h-(big?.05:.12)+r()*.15,a[1]+dy*q/l+dx/l*u,k,r()<(big?.8:.4)?r()<pink?2:1:0])}};
 const slab=(a,b,h)=>{bar(a,b,0,h,h,-.3,.3,2.9,con);bar(a,b,0,h,h,-.01,.03,2.6,deck);bar(a,b,0,h,h,-1.2,.92,1.7,old)};
 const at=(i,s,o)=>{const a=SPAN.way[i],b=SPAN.way[i+1],l=Math.hypot(b[0]-a[0],b[1]-a[1]),ux=(b[0]-a[0])/l,uy=(b[1]-a[1])/l;return[a[0]+ux*s-uy*o,a[1]+uy*s+ux*o]};
 const[H1,H2]=SPAN.h,W=1.36,L1=43.67,L3=43.1;
 slab(at(0,-1.9,0),at(0,L1+1.4,0),H1);slab(at(2,-1.4,0),at(2,L3,0),H2);
 fence(at(0,-1.8,W),at(0,L1+1.3,W),H1);fence(at(0,2,-W),at(0,L1-1.4,-W),H1);fence(at(0,-1.8,-W),at(0,-1.8,W),H1);trough(at(0,-1.8,0),at(0,L1+1.3,0),1.72,H1,.1);trough(at(0,2.3,0),at(0,L1-1.6,0),-1.72,H1,.1);
 fence(at(2,1.4,W),at(2,L3,W),H2);fence(at(2,-1.3,-W),at(2,L3,-W),H2);trough(at(2,1.6,0),at(2,L3-.4,0),1.72,H2,.55);trough(at(2,-1.2,0),at(2,L3-.4,0),-1.72,H2,.55);
 // seven steps between the two decks
 const x0=6.1,x1=8.2,y=96;for(let i=0;i<7;i++){const h=(H2-H1)*(i+1)/7,x=x0+(x1-x0)*(i+.5)/7;put(x,H1+h-.4,y,.31,.4,2.6,step);put(x-.13,H1+h,y,.05,.012,2.5,edge)}bar([x0,y],[x1,y],0,H1,H2,-1,.75,1.7,old);
 bar([x1,y],[10.4,y],0,H2,H2,-.3,.31,2.7,con);bar([x1,y],[10.4,y],0,H2,H2,-1.1,.82,1.7,old);
 for(const s of[-1,1]){const yy=y+s*W;s>0?fence([3.4,yy],[x0,yy],H1):0;fence([x0,yy],[x1,yy],H1,H2);fence([x1,yy],[s>0?10.4:13,yy],H2)}
 // slim piers with a cross head
 SPAN.piers.forEach(([x,z,h])=>{put(x,0,z,1,h-1.6,.7,con,.05);put(x,h-1.75,z,2.7,.56,.8,con,.05)});
 // one flight of n steps from a, going along (ux,uy) and down from height h
 const flight=(a,ux,uy,h,n,rise,wide)=>{const go=.29,b=[a[0]+ux*n*go,a[1]+uy*n*go],t=Math.atan2(uy,ux);for(let i=0;i<n;i++){const s=(i+.5)*go;put(a[0]+ux*s,h-(i+1)*rise-.02,a[1]+uy*s,go+.01,rise+.02,wide,step,t);put(a[0]+ux*(s+go/2-.03),h-(i+1)*rise,a[1]+uy*(s+go/2-.03),.05,.012,wide-.2,edge,t)}
  bar(a,b,0,h,h-n*rise,-.52,.34,wide,old);for(const s of[-1,1]){const o=s*wide/2,p=[a[0]-uy*o,a[1]+ux*o],q=[b[0]-uy*o,b[1]+ux*o];bar(p,q,0,h,h-n*rise,-.45,.5,.14,con);fence(p,q,h,h-n*rise)}return b};
 // south: out to the east, a landing, and back beneath the deck. North: straight on in two flights
 const S=[[3.75,53.3],1,0],m=H1/2,a=flight(...S,H1,18,m/18,1.7);put(a[0]+.9,m-.25,52.35,1.8,.25,3.7,con);put(a[0]+.9,0,52.35,.5,m-.25,.9,con);fence([a[0]+1.75,50.5],[a[0]+1.75,54.2],m);fence([a[0],54.2],[a[0]+1.75,54.2],m);fence([a[0],50.5],[a[0]+1.75,50.5],m);flight([a[0],51.4],-1,0,m,18,m/18,1.7);
 const u=[.067,.9978],g=flight(at(2,L3,0),...u,H2,21,H2/42,2.6),e=[g[0]+u[0]*1.6,g[1]+u[1]*1.6];bar(g,e,0,H2/2,H2/2,-.25,.25,2.7,con);put((g[0]+e[0])/2,0,(g[1]+e[1])/2,.9,H2/2-.25,.5,con);for(const s of[-1,1])fence([g[0]-u[1]*s*1.3,g[1]+u[0]*s*1.3],[e[0]-u[1]*s*1.3,e[1]+u[0]*s*1.3],H2/2);flight(e,...u,H2/2,21,H2/42,2.6);
 return plants}
// bushes in the troughs, some of them in flower
function flowers(to,P,leaf){const bloom=leaf.clone();bloom.onBeforeCompile=leaf.onBeforeCompile;bloom.customProgramCacheKey=leaf.customProgramCacheKey;bloom.map=texCanvasRaw(128,128,(x,w)=>{const r=rng(9);for(let i=0;i<150;i++){const a=r()*6.3,d=Math.sqrt(r())*56;x.fillStyle=r()<.24?'#7c9a55':['#fff','#f3f1ea','#e6e4da'][r()*3|0];x.beginPath();x.arc(w/2+Math.cos(a)*d,w/2+Math.sin(a)*d,3+r()*4,0,6.3);x.fill()}});
 const o=new THREE.Object3D(),c=new THREE.Color(),r=rng(31),add=(m,l,n,k)=>{const im=new THREE.InstancedMesh(crownGeo(n,.46),m,l.length);l.forEach(([x,y,z,s,f],i)=>{o.rotation.set(0,r()*6.3,0);o.position.set(x,y,-z);o.scale.set(s*k,s*k*.8,s*k);o.updateMatrix();im.setMatrixAt(i,o.matrix);im.setColorAt(i,m===leaf?c.setHSL(.23+r()*.06,.32+r()*.15,.42+r()*.14):f===2?c.setHSL(.89,.42,.7+r()*.1):c.setHSL(.13,.1,.9+r()*.08))});to.add(im)};
 add(leaf,P,14,1);add(bloom,P.filter(p=>p[4]),16,1.06)}
