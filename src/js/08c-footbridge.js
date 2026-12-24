/* ---------- the covered footbridge from the canal bank over the canal and the expressway, five storeys up ---------- */
// its way over, in metres east and north of the map's middle, as on the site plan
const SPAN={h:14,way:[[2.3,52.4],[4.7,96],[11.7,96],[14.6,141]],ends:[[4.2,51],[16.4,139.4]],piers:[[2.7,60],[4.6,94],[12,101],[13.1,117.5],[14.4,138]]};
const besideBridge=(x,y)=>SPAN.way.some((b,i)=>{if(!i)return false;const a=SPAN.way[i-1],dx=b[0]-a[0],dy=b[1]-a[1],t=Math.max(0,Math.min(1,((x-a[0])*dx+(y-a[1])*dy)/(dx*dx+dy*dy)));return Math.hypot(x-a[0]-dx*t,y-a[1]-dy*t)<4.5})||SPAN.ends.some(([a,b])=>x>a-4&&x<a+9&&y>b-3&&y<b+6);
// its outline for the free camera, which passes over it as over any roof
const bridgeRoof=()=>[...SPAN.way.slice(1).map((b,i)=>[SPAN.way[i],b]),...SPAN.ends.map(([x,y])=>[[x,y+1.6],[x+5.4,y+1.6]])].map(([a,b])=>{const l=Math.hypot(b[0]-a[0],b[1]-a[1]),nx=-(b[1]-a[1])/l*2,ny=(b[0]-a[0])/l*2;return[0,SPAN.h+3.4,...[a[0]+nx,a[1]+ny,b[0]+nx,b[1]+ny,b[0]-nx,b[1]-ny,a[0]-nx,a[1]-ny].map(v=>v*10)]});
// put(x,y,z,w,h,d,colour,turn) adds one box standing at height y
function footbridge(put){const H=SPAN.h,W=3,con='#dcdad3',deck='#b9b4a8',roof='#6f8791',rib='#f1f2f0',rail='#4d5f66';
 SPAN.way.slice(1).forEach((b,i)=>{const a=SPAN.way[i],dx=b[0]-a[0],dy=b[1]-a[1],l=Math.hypot(dx,dy),t=Math.atan2(dy,dx),ux=dx/l,uy=dy/l,at=(s,o)=>[a[0]+ux*s-uy*o,a[1]+uy*s+ux*o],row=(o,y,h,d,c,more=0)=>{const[x,z]=at(l/2,o);put(x,y,z,l+more,h,d,c,t)};
  row(0,H-.35,.35,W,deck,W-.02);for(const s of[-1,1]){row(s*(W/2-.1),H-1.15,.8,.3,con,.3);const open=i===1?0:1;
   // the rail stops where the way turns, so the corners stay open
   const cut=i===0?[0,l-W/2]:i===2?[W/2,l]:[0,l];if(open||s>0){const L=cut[1]-cut[0],m=(cut[0]+cut[1])/2;for(const[y,h,d]of[[H,.18,.12],[H+.5,.05,.05],[H+.78,.05,.05],[H+1.06,.08,.1]]){const[x,z]=at(m,s*(W/2-.1));put(x,y,z,L,h,d,rail,t)}for(let q=cut[0]+.1;q<=cut[1];q+=1.5){const[x,z]=at(q,s*(W/2-.1));put(x,H,z,.06,1.1,.06,rail,t)}}
   if(l>12)for(let q=2;q<l;q+=5){const[x,z]=at(q,s*(W/2-.1));put(x,H,z,.14,2.7,.14,rib,t)}}
  // a shallow roof in three planes, lit from above
  row(0,H+2.95,.12,1.9,roof,W);for(const s of[-1,1])row(s*1.35,H+2.76,.12,.95,roof,W);if(l>12)for(let q=2;q<l;q+=5){const[x,z]=at(q,0);put(x,H+2.64,z,.12,.12,W+.4,rib,t)}});
 SPAN.piers.forEach(([x,y])=>{put(x,0,y,1.1,H-1.2,1.1,con,.05);put(x,H-1.75,y,W+.2,.6,1.3,con,.05)});
 // at each end stairs fold up in ten flights beside a lift
 for(const[x0,y0]of SPAN.ends){const n=9,go=.29,x1=x0+1.4,x2=x1+n*go,x3=x2+1.4;for(let f=0;f<10;f++){const y=f*1.4,s=f%2,z=y0+.8+s*1.65;for(let q=0;q<n;q++){const x=s?x2-(q+.5)*go:x1+(q+.5)*go,top=y+(q+1)*1.4/n;put(x,top-.3,z,go+.01,.3,1.5,deck);if(q%3===1)put(x,top-.4,z+(s?.78:-.78),go*3,1.35,.06,con)}
   const lx=s?x0+.7:x2+.7;put(lx,y+1.4-.2,y0+1.62,1.4,.2,3.2,deck);put(s?x0+.03:x3-.03,y+1.2,y0+1.62,.06,1.25,3.2,con)}
  for(const x of[x0+.12,x3-.12])for(const z of[y0+.1,y0+3.15])put(x,0,z,.24,H+2.75,.24,rib);put((x0+x3)/2,H+2.75,y0+1.62,x3-x0+.7,.14,4,roof);
  const lx=x0-3.4-(x0<10?.2:.2),lz=y0+1.6;put(lx,0,lz,2.5,H+3.3,2.5,'#cfd4d6');put(lx,.4,lz+1.26,1.7,H+2,.04,'#3b4f5c');put(lx,.4,lz-1.26,1.7,H+2,.04,'#3b4f5c');put(lx,H+3.3,lz,2.8,.2,2.8,roof)}}
