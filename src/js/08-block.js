/* ---------- the block's own look, from photos of it: white piers, charcoal window bays in groups that shrink towards the roof with a white band between groups, a hood over each window, blue at the living rooms ---------- */
const PAINT={w:'#eef1f3',d:'#5d5f63',b:'#2f86dc',g:'#8f959a',k:'#23272c',j:'#c3c8cc'},BANDS=[6,12,17,22,26,30,33,36,38,40],paintOf=n=>({A:BANDS.findIndex(t=>n<=t)%2===0,top:BANDS.includes(n)});
// foot: the walls and closed rooms on the open ground storey, all under the home above (a 1 marks a room with doors)
const FACE={0:{body:[[180,300,860,455],[120,435,860,800,'d'],[450,103,838,300],[975,195,1115,420],[860,275,975,690],[975,420,1118,690]],pier:[[120,800,170,830],[365,800,410,830],[585,800,645,830,1],[785,690,865,830]],half:[388,410,830],corner:[120,735,830],win:[[170,365,801,.55,2.2,1],[410,585,801,.55,2.2,1],[645,785,801,.55,2.2,1],[865,1090,691.5,.55,2.3,0]],small:[[275,330,300],[470,520,300]],blue:[[1090,1118,700],[866,872,692]],party:[1090,688,1118,700],ledge:[184,236,452,300],yard:[450,125,300],foot:[[120,435,146,830],[450,103,480,300],[815,103,838,325],[1090,535,1118,700],[975,195,1115,420],[395,470,700,690,1]]},
 1:{body:shift([[0,214,525,677,'d'],[275,0,525,214],[645,80,783,273],[525,233,788,575],[525,155,645,233]]),pier:shift([[0,677,72,693],[218,677,306,693],[452,677,525,693]]),half:[388,426,806],corner:[120,703,803],win:[[192,338,790.8,.55,2.2,1],[426,572,790.8,.55,2.2,1],[668,853,688.8,.55,2.3,0]],small:shift([[67,214,127,0],[203,214,250,0]]).map(q=>[q[0],q[2],327]),blue:shift([[757,0,788,0],[549,0,555,0]]).map((q,i)=>[q[0],q[2],i?689:700]),party:shift([[757,575,788,587]])[0],ledge:shift([[6,151,200,214]])[0],yard:[395,196,308],foot:[[120,334,142,803],[395,120,418,334],[877,455,908,700],[270,350,500,560,1]]}};
// the outside of one home as a single coloured mesh: k 0 for four rooms, 1 for three. kind 'body' is the plain walls, stretched over many storeys; 'near' and 'far' are what sits on them at each storey, in more or less detail
function storeyGeo(k,mz,A,top,kind){return cg('sg'+[k,mz,A,top,kind],()=>{const F=FACE[k],v=[],n=[],cl=[],ix=[],C=new THREE.Color(),Q=(a,b,c,d,N,col)=>{const i=v.length/3;C.set(col);for(const p of[a,b,c,d]){v.push(p[0],p[1],p[2]*mz);n.push(N[0],N[1],N[2]*mz);cl.push(C.r,C.g,C.b)}mz>0?ix.push(i,i+1,i+2,i,i+2,i+3):ix.push(i,i+2,i+1,i,i+3,i+2)};
 const B=(x1,z1,x2,z2,y1,y2,cs,cw=cs,ce=cs,cn=cs,ct=null,cb=null)=>{x1=X(x1);x2=X(x2);z1=Z(z1);z2=Z(z2);
  if(cs)Q([x1,y1,z2],[x2,y1,z2],[x2,y2,z2],[x1,y2,z2],[0,0,1],cs);if(cn)Q([x2,y1,z1],[x1,y1,z1],[x1,y2,z1],[x2,y2,z1],[0,0,-1],cn);if(ce)Q([x2,y1,z2],[x2,y1,z1],[x2,y2,z1],[x2,y2,z2],[1,0,0],ce);if(cw)Q([x1,y1,z1],[x1,y1,z2],[x1,y2,z2],[x1,y2,z1],[-1,0,0],cw);if(ct)Q([x1,y2,z2],[x2,y2,z2],[x2,y2,z1],[x1,y2,z1],[0,1,0],ct);if(cb)Q([x1,y1,z1],[x2,y1,z1],[x2,y1,z2],[x1,y1,z2],[0,-1,0],cb)};
 const W=(x1,x2,z0,z1,y,c)=>{const a=X(x1),e=X(x2),f=Z(z0),h=Z(z1),t=y+.2;Q([a,t,h],[e,t,h],[e,t,f],[a,t,f],[0,1,0],shade(c,.96));Q([a,y+.12,h],[e,y+.12,h],[e,t,h],[a,t,h],[0,0,1],c);Q([a,y-.02,f],[e,y-.02,f],[e,y+.12,h],[a,y+.12,h],[0,-.95,.3],shade(c,.72));Q([a,y-.02,f],[a,y+.12,h],[a,t,h],[a,t,f],[-1,0,0],c);Q([e,y+.12,h],[e,y-.02,f],[e,t,f],[e,t,h],[1,0,0],c)};
 const{w,d,b,g,k:kk,j}=PAINT,lo=-.3,hi=2.5,e=.6,hood=top?w:d,mid=A?d:w;
 const far=kind==='far';if(kind==='body'){for(const[x1,z1,x2,z2,s]of F.body)B(x1,z1,x2,z2,0,1,s==='d'?d:w,w,w,w,g);const[cx,,cz2]=F.corner,zt=k?334:435;for(const t of[.3,.62])B(cx-1,zt+(cz2-zt)*t,cx,zt+(cz2-zt)*t+2,0,1,null,j,null,null);for(const x of k?[415,520]:[560,700])B(x,F.yard[1]-(k?0:23),x+2,F.yard[1],0,1,null,null,null,j);const[,,l3,l4]=F.ledge;for(const x of[l3-14,l3-26])B(x,l4-9,x+7,l4-1,0,1,null,w,w,w)}else if(kind==='crown'||kind==='crownlow'){
  // above the top storey: a parapet all round, a charcoal screen with two rows of slots over the bedrooms and a blue panel over the living room; the shorter towers have a low screen
  const low=kind==='crownlow',[wa,wb,wc,wl]=F.win,zf=F.pier[0][1],xa=F.pier[0][0],xb=F.pier[F.pier.length-1][2],T=hi+(low?1.6:3.7),scr=[wa,wb,...k?[]:[wc]],lv=k?wc:wl;for(const[x1,z1,x2,z2]of F.body)B(x1,z1,x2,z2,hi,hi+1.15,w,w,w,w,g);B(xa,zf-150,k?525:xb,zf,hi,T,w,w,w,w,g);
  for(const[x1,z1,x2,z2]of F.pier)B(x1,z1,x2,z2,hi,T,w,w,w,null,w);B(xa,zf,k?525:xb,zf+20,T-.25,T,w,w,w,null,w,w);B(F.half[0],zf,F.half[1],F.half[2]+e,hi,T-.25,d,null,d,null);
  for(const[x1,x2]of scr){B(x1,zf,x2,zf+9,hi,T-.25,d,null,null,null);for(const y of low?[T-1]:[T-1.05,hi+.45])for(let i=0,n=Math.round((x2-x1)/16);i<n;i++)if(low||i%4!==3){const x=x1+(x2-x1)*(i+.5)/n;B(x-2.4,zf+9,x+2.4,zf+9.4,y,y+.55,low?kk:'#cdd8e2',null,null,null)}}
  B(lv[0]-2,lv[2]-80,k?853:1118,lv[2]+3,hi,hi+(low?1.3:1.7),b,w,w,w,g);if(!low)B(lv[0]+14,lv[2]-80,k?853:1118,lv[2]-26,hi,hi+2.9,w,w,w,w,g)
 }else if(kind==='base'){
  // the open ground storey: the piers and end walls carry on down, around a few closed rooms
  const y=lo-3.4;for(const[x1,z1,x2,z2]of F.pier)B(x1,z1-6,x2,z2,y,lo,w,w,w,w);
  for(const[x1,z1,x2,z2,r]of F.foot){B(x1,z1,x2,z2,y,lo,r?'#d5d2ca':w,r?'#d5d2ca':w,r?'#d5d2ca':w,r?'#d5d2ca':w);if(r){const n=Math.floor((x2-x1)/70);for(let i=0;i<n;i++)B(x1+12+i*70,z2,x1+58+i*70,z2+1,y+.1,y+2.3,i%2?'#8a6b52':'#7d8388',null,null,null)}}
 }else{
 B(F.corner[0]-1,k?334:435,F.corner[0],F.corner[2],lo,lo+.035,null,j,null,null);B(F.pier[0][0],F.pier[0][3],F.pier[0][2],F.pier[0][3]+1,lo,lo+.035,j,null,null,null);if(kind==='own')B(...(k?[120,787,645,790.4]:[120,797,860,800.6]),lo,hi,d,null,null,null);
 for(const[x1,z1,x2,z2,m]of F.pier)B(x1,z1,x2,z2,lo,hi,m?mid:w,m?mid:w,m?mid:w,null,far?null:g);
 if(!A)B(F.half[0],F.half[2],F.half[1],F.half[2]+e,lo,hi,d,null,d,null);else{const[x,z1,z2]=F.corner;B(x-e,z1,x+2,z2+e,lo,hi,null,d,null,null)}
 // hoods, window ledges and the seam between storeys
 for(const[x1,x2,z,s,h,dk]of F.win){const c=dk?hood:w,z0=z-1;W(x1-3,x2+3,z0,z0+(dk?(k?40:58):40),h+.06,c);if(!far)B(x1,z0,x2,z0+9,s-.09,s-.03,dk?d:w,null,null,null,dk?shade(d,1.25):w)}
 for(const[x1,x2,z]of F.blue)B(x1,z,x2,z+e,lo,hi,b,null,null,null);B(...F.party,lo,hi,null,null,w,null,far?null:g);
 if(!far){for(const[x1,x2,z]of F.small)B(x1,z-e,x2,z,1.6,2.2,null,null,null,kk);{const[x,z1,z2]=F.yard;B(x-e,z1,x,z2,1,2.4,null,kk,null,null)}
 {const[x1,z1,x2,z2]=F.ledge;B(x1,z1,x2,z2,-.3,-.16,w,w,w,w,w,shade(w,.8));for(const y of[.25,.55,.85]){B(x1,z1,x2,z1+3,y,y+.035,null,null,null,kk);B(x1,z1,x1+3,z2,y,y+.035,null,kk,null,null);B(x2-3,z1,x2,z2,y,y+.035,null,kk,kk,null)}for(let i=0;i<=4;i++){const x=x1+(x2-x1-3)*i/4;B(x,z1,x+3,z1+3,-.16,.9,kk,kk,kk,kk)}}
 {const[x,z1,z2]=F.yard,a=X(x),o=X(x-44),f=Z(z1+4),h=Z(z2-4);Q([o,-.12,f],[o,-.12,h],[a,-.12,h],[a,-.12,f],[0,1,0],w);Q([o,-.2,f],[o,-.2,h],[o,-.12,h],[o,-.12,f],[-1,0,0],w);Q([a,-.62,f],[a,-.62,h],[o,-.2,h],[o,-.2,f],[-.7,-.7,0],shade(w,.86));for(const[zz,q]of[[f,-1],[h,1]])Q([a,-.62,zz],[o,-.2,zz],[o,-.12,zz],[a,-.12,zz],[0,0,q],w);for(let i=0;i<6;i++){const t=i/5,x0=a-.06-t*.44,y=1.02-t*.34;Q([x0-.03,y,f],[x0-.03,y,h],[x0,y+.05,h],[x0,y+.05,f],[-.7,.7,0],'#b9c0c6')}}}}
 return geoOf(v,n,null,cl,ix)})}
// outside walls stay bright in the shade, as white paint does under an open sky. Dark paint and window panes reflect some of that sky too (sheen), or they would come out black
const SHEEN=[.12,.3],airK={value:.26},airy=(m,sheen=0)=>{const base=m.onBeforeCompile;m.onBeforeCompile=function(o,r){base.call(this,o,r);o.uniforms.airK=airK;o.fragmentShader='uniform float airK;\n'+o.fragmentShader.replace('#include <opaque_fragment>',`outgoingLight+=(diffuseColor.rgb+${sheen.toFixed(3)}*(1.-diffuseColor.rgb))*vec3(.9,.97,1.08)*airK;\n#include <opaque_fragment>`)};m.customProgramCacheKey=()=>'airy'+sheen;return m};
const wallPaint=airy(new THREE.MeshStandardMaterial({vertexColors:true,roughness:.88,envMapIntensity:.35}),SHEEN[0]),paneTex=lit=>texCanvasRaw(128,96,(x,w,h)=>{const g=x.createLinearGradient(0,0,w,h);if(lit){g.addColorStop(0,'#ffe2b0');g.addColorStop(1,'#e8b878')}else{g.addColorStop(0,'#68748b');g.addColorStop(.4,'#363f55');g.addColorStop(1,'#20263a')}x.fillStyle=g;x.fillRect(0,0,w,h);x.fillStyle=lit?'#120e0a':'#23262c';for(let i=0;i<=4;i++)x.fillRect(Math.min(w-4,Math.max(0,i*w/4-2)),0,4,h);x.fillRect(0,0,w,4);x.fillRect(0,h-4,w,4);x.fillRect(0,h*.34,w,4)}),
 paneM=[0,1].map(()=>airy(new THREE.MeshStandardMaterial({roughness:.22,envMapIntensity:.7}),SHEEN[1]));{const t=paneTex(false);paneM[0].map=paneM[1].map=t;paneM[1].emissiveMap=paneTex(true);paneM[1].emissive.set('#000')}
// stacks storeys a to b of one home of block k5; base places the block in the group they go to
function stack(out,k5,u,a,b,base,far=base){b=Math.min(b,topOf(u));if(b<a-1)return;const[ox,oz,t,m]=UNITS[+k5][u],k=+three(u),q=new THREE.Matrix4().compose(new THREE.Vector3(ox,0,oz),new THREE.Quaternion().setFromEuler(new THREE.Euler(0,-t*D2R,0)),new THREE.Vector3(1/FIT,1,1/FIT));if(base)q.premultiply(base);const T4=new THREE.Matrix4(),pq=new THREE.Quaternion().setFromEuler(new THREE.Euler(0,m>0?0:Math.PI,0));
 const extra=(kind,n)=>{const e=[k,m,false,false,kind].join('|');(out.g[e]||(out.g[e]=[])).push(q.clone().premultiply(new THREE.Matrix4().makeTranslation(0,(n-storey)*2.8,0)))};if(b===topOf(u))extra(b<40||+u===134?'crownlow':'crown',b);if(a<=2)extra('base',2);if(b<a)return;
 {const key=[k,m,false,false,'body'].join('|');(out.g[key]||(out.g[key]=[])).push(q.clone().premultiply(new THREE.Matrix4().makeTranslation(0,(a-storey)*2.8-.3,0)).multiply(new THREE.Matrix4().makeScale(1,(b-a+1)*2.8,1)))}
 for(let n=a;n<=b;n++){const P=paintOf(n),y=(n-storey)*2.8,M4=T4.makeTranslation(0,y,0).multiply(q).clone(),key=[k,m,P.A,P.top,far||Math.abs(n-storey)>7?'far':'near'].join('|');(out.g[key]||(out.g[key]=[])).push(M4);
  FACE[k].win.forEach(([x1,x2,z,s,h],i)=>{const o=new THREE.Matrix4().compose(new THREE.Vector3(X((x1+x2)/2),(s+h)/2,(Z(z)+.012)*m),pq,new THREE.Vector3((x2-x1)*S,h-s,1));const on=litWin(u,n,i);out.w[+on].push(M4.clone().multiply(o))})}}
function putStack(out,to){for(const key in out.g){const[k,m,A,t,kind]=key.split('|');const im=new THREE.InstancedMesh(storeyGeo(+k,+m,A==='true',t==='true',kind),wallPaint,out.g[key].length);out.g[key].forEach((q,i)=>im.setMatrixAt(i,q));im.computeBoundingSphere();to.add(im)}out.w.forEach((l,j)=>{if(!l.length)return;const im=new THREE.InstancedMesh(cg('pane1',()=>new THREE.PlaneGeometry(1,1)),paneM[j],l.length);l.forEach((q,i)=>im.setMatrixAt(i,q));im.computeBoundingSphere();to.add(im)})}
// which windows are lit after dark: about half the homes have somebody in, and then most of their rooms are lit
const chance=(a,b,c)=>Math.abs(Math.sin(a*12.9898+b*78.233+c*37.7)*43758.5453)%1,litWin=(u,n,i)=>chance(+u,n,91)<.55&&chance(+u,n,i)<.7;
const newStack=()=>({g:{},w:[[],[]]});
// corridors, lobby and stairs on the other storeys: a white parapet with shade behind it
// staircases and lift shafts stand on the ground; the lobby between the shafts stays open, and so does the way in beside the two lifts
const coreFeet=k5=>{const L=WAYS[+k5].LOB,v=L.hw+1.15;return[...STAIRS[+k5].map(q=>rectO(...q)),...[[0,-v,L.hl],[-1.62,v,2.48]].map(([u,w,hl])=>({...L,x:L.x+Math.cos(L.a)*u-Math.sin(L.a)*w,z:L.z+Math.sin(L.a)*u+Math.cos(L.a)*w,hl,hw:1.15}))]};
function hallStack(k5,a,b,to,base,up=0){const w=WAYS[+k5],C=[...STAIRS[+k5].map(q=>rectO(...q)),{...w.LOB,hw:w.LOB.hw+2.3}],q=new THREE.Quaternion(),E=new THREE.Euler(),mk=(o,y,h,g)=>{const m=new THREE.Matrix4().compose(new THREE.Vector3(o.x,y+h/2,o.z),q.setFromEuler(E.set(0,-o.a,0)),new THREE.Vector3(o.hl*2-g*2,h,o.hw*2-g*2));return base?m.premultiply(base):m},P=[],K=[],foot=n=>(n-storey)*2.8-.3;
 // each length of corridor from its lowest to its highest storey, with a flat roof where it ends
 const run=(l,lo,hi,end)=>{const n=hi-lo+1;if(n<0)return;for(const o of l){if(o.hl<.05)continue;if(n){K.push(mk(o,foot(lo)+up,n*2.8-.03-up,.22));for(let i=lo;i<=hi;i++){const c=i===a?up:0;P.push(mk(o,foot(i)+c,1.42-c,0))}}if(end)P.push(mk(o,foot(hi+1)-.06+(n?0:up),.3,0))}},on=n=>hallsAt(k5,n).map(q=>rectO(...q)),rest=[...w.DIAG?[w.DIAG]:[],w.LINK];
 run(rest,a,b,b===40);if(k5)run(on(2),a,b,b===40);else{run(on(28),a,Math.min(b,28),b>=28);run(on(29),Math.max(a,29),b,b===40)}
 for(const o of C){if(b>=a)P.push(mk(o,foot(a)+up,(b-a+1)*2.8-up,0));if(b===40)P.push(mk(o,foot(41)+(b<a?up:0),4.4,.5))}
 for(const[l,c]of[[P,PAINT.w],[K,'#7d8389']]){if(!l.length)continue;const im=new THREE.InstancedMesh(BOX,c===PAINT.w?extM('w'):cg('voidM',()=>hallGlow(airy(new THREE.MeshStandardMaterial({color:c,roughness:.9,envMapIntensity:.4})))),l.length);l.forEach((m,i)=>im.setMatrixAt(i,m));im.computeBoundingSphere();to.add(im)}}
// where the estate's other block stands, in the frame of this one
function otherBase(){const[ax,ay]=B5?[416,424]:[285,569],t2=(B5?5:26)*D2R,t1=TILT*D2R,c0=[6.24,4.6],a=t2-t1,dx=(ax-SITE[0])*.25,dy=(ay-SITE[1])*.25,x=c0[0]+(dx*Math.cos(t1)+dy*Math.sin(t1))/FIT,z=c0[1]+(-dx*Math.sin(t1)+dy*Math.cos(t1))/FIT;
 return new THREE.Matrix4().makeTranslation(x,0,z).multiply(new THREE.Matrix4().makeRotationY(-a)).multiply(new THREE.Matrix4().makeTranslation(-c0[0],0,-c0[1]))}
// the outside faces of the chosen home get the block's paint; it changes with the storey
let clads=[];const PL=()=>cg('sheet',()=>new THREE.PlaneGeometry(1,1)),extM=c=>cg('ext'+c,()=>airy(new THREE.MeshStandardMaterial({color:PAINT[c],roughness:.88,envMapIntensity:.35}),SHEEN[0]));
function cladWall(m,w){const[x1,z1,x2,z2]=[X(w.r[0]),Z(w.r[1]),X(w.r[2]),Z(w.r[3])],sx=x2-x1,sz=z2-z1,F=FACE[+R3],off=.05;
 const out=(x,z)=>!inHome(x,z),add=(n,a,b,rule)=>{const p=new THREE.Mesh(PL(),extM('w'));p.scale.set(b-a,1,1);const mid=(a+b)/2-.5;p.position.set(n[0]?n[0]*(.5+.004/sx):mid,0,n[1]?n[1]*(.5+.004/sz):mid);if(n[0])p.position.z=mid;else p.position.x=mid;p.rotation.y=n[0]?n[0]*Math.PI/2:n[1]>0?0:Math.PI;if(rule.over){p.position.x+=n[0]*.004/sx;p.position.z+=n[1]*.004/sz}p.receiveShadow=true;m.add(p);clads.push({p,rule})};
 for(const n of[[1,0],[-1,0],[0,1],[0,-1]]){const pts=[.12,.5,.88].map(t=>n[0]?[n[0]>0?x2+off:x1-off,z1+sz*t]:[x1+sx*t,n[1]>0?z2+off:z1-off]);if(!pts.every(p=>out(...p)))continue;
  let rule={c:'w'};const cx=(w.r[0]+w.r[2])/2,front=F.win.find(q=>q[5]&&cx>q[0]&&cx<q[1]&&w.r[3]>q[2]-3);if(n[1]>0&&front)rule={c:'d'};else if(!R3&&n[1]>0&&w.r[1]>=799&&cx>585&&cx<645)rule={A:'d',B:'w'};else if(n[1]>0&&w.r[2]>=F.party[2]-1&&w.r[3]>=F.party[3]-1)rule={c:'b'};
  add(n,0,1,rule);
  if(n[1]>0&&w.r[0]<=F.half[0]&&w.r[2]>=F.half[1]-1&&w.r[3]>F.half[2]-20)add(n,(X(F.half[0])-x1)/sx,(X(F.half[1])-x1)/sx,{over:1,B:'d'});
  if(n[0]<0&&w.r[0]<=F.corner[0]+1&&w.r[3]>=F.corner[2]-3&&sz>2)add(n,(Z(F.corner[1])-z1)/sz,1,{over:1,A:'d'})}}
function paintClads(){const P=paintOf(storey);for(const{p,rule}of clads){const c=rule.hood?(P.top?'w':'d'):rule.c||rule[P.A?'A':'B'];p.visible=!!c;if(c)p.material=extM(c)}}
// the front door as neighbours see it: frame, gate, number, bell, mat, and a few things left outside
const DOORS=['#6b4a35','#8a5f3f','#4d3a30','#7d6a58','#5f4630','#96755a','#3f4a52'];
function doorway(u,g){const t3=three(u),m=UNIT[u][3],x=X(t3?705:906),z=Z(t3?262:268),no='#'+String(storey).padStart(2,'0')+'-'+u,base=ctx.matrixWorld.clone().invert().multiply(g.matrixWorld),B=(c,w,h,d,px,y,pz)=>part(c,w,h,d,x+px,y,z+pz,0,base);
 const mine=u==unit&&!liftHome,num=sign(no,.52,.17,{bg:'#2f7fc4',fg:'#fff'});num.scale.x=m;putSign(g,num,x,2.36,z-(mine?.34:.075),Math.PI);if(mine)return;
 const wall=box(g,1.8,H+.25,.12,M('#f1f0ec',{roughness:.9}),x,(H+.25)/2,z+.07,false);cutable(wall);
 const fr=M('#3b3f43',{roughness:.5});
 for(const s of[-1,1])B(fr,.07,2.18,.14,s*.535,1.09,-.06);B(fr,1.14,.07,.14,0,2.15,-.06);
 B(M('#f7f7f4'),.07,.11,.03,-.68,1.25,-.0);B(M('#2f7fc4'),.03,.03,.035,-.68,1.25,-.004)}
// what each household keeps by its door: a gate of its own, a lamp, plants, shoes. Redrawn when the scanned pieces arrive
const PORCH=[];
function gateOf(g,k,col){const m=M(col,{metalness:.45,roughness:.42,envMapIntensity:.7}),z=-.075,bar=(w,h,x,y,d=.018)=>box(g,w,h,d,m,x,y,z,false);for(const x of[-.48,.48])bar(.04,2.06,x,1.05,.03);for(const y of[.04,2.06])bar(1,.04,0,y,.03);
 if(k===0){for(let i=0;i<13;i++)bar(.014,2,-.42+i*.07,1.05);bar(.94,.05,0,1.05,.026);for(const y of[.32,1.78])for(let i=0;i<6;i++){const o=new THREE.Mesh(cg('ringlet',()=>new THREE.TorusGeometry(.052,.007,6,20)),m);o.position.set(-.35+i*.14,y,z);g.add(o)}}
 else if(k===1)for(let i=0;i<26;i++)bar(.92,.028,0,.1+i*.077);
 else if(k===2){for(let i=0;i<5;i++)bar(.05,2,-.36+i*.18,1.05);for(let j=0;j<6;j++)for(let i=0;i<4;i++)if((i+j)%2)bar(.13,.03,-.27+i*.18,.25+j*.33);else bar(.13,.03,-.27+i*.18,.38+j*.33)}
 else{const s=.23;for(let j=0;j<9;j++)for(let i=0;i<4;i++)for(const a of[-1,1]){const o=bar(.012,s*1.38,-.345+i*s,.14+j*s,.014);o.rotation.z=a*Math.PI/4}bar(.94,.04,0,1.05,.026)}
 rbox(g,.065,.32,.045,M('#17181a',{roughness:.3,envMapIntensity:.8}),.4,1.06,z-.03,.012);box(g,.03,.05,.004,M('#8fc7ff',{emissive:'#5fb0ff',emissiveIntensity:.8}),.4,1.15,z-.054,false);rod(g,[.4,.98,z-.07],[.29,.98,z-.07],.009,M('#c9ced2',{metalness:.8,roughness:.3}))}
// the parts of a right shoe, toe towards -z: each one is a skin stretched between rings that follow the shape of a foot
const shoeGeo=k=>cg('shoe'+k,()=>{const N=30,sm=(a,b,t)=>{t=Math.min(1,Math.max(0,(t-a)/(b-a)));return t*t*(3-2*t)},
  foot=(i,g=1)=>{const a=i/N*Math.PI*2,c=Math.cos(a),n=Math.sin(a),z=-.135*Math.sign(c)*Math.abs(c)**.92,t=(z+.135)/.27,w=.047-.011*sm(.3,.6,t)-.002*sm(.7,1,t);return[Math.sign(n)*Math.abs(n)**.85*w*g-.009*sm(.55,0,t)+.002,z*g]},
  top=(i,g=1)=>{const a=i/N*Math.PI*2,c=Math.cos(a);return[Math.sin(a)*.026*g,.062-c*.062*g,(k==='loafer'?.058:.074)+.012*c+.012*c*c]},
  skin=rings=>{const v=[],uv=[],ix=[];rings.forEach((r,j)=>{for(let i=0;i<=N;i++){const q=r(i%N);v.push(q[0],q[1],q[2]);uv.push(i/N*3,j/rings.length)}});for(let j=0;j<rings.length-1;j++)for(let i=0;i<N;i++){const a=j*(N+1)+i,b=a+N+1;ix.push(a,b,a+1,b,b+1,a+1)}const g=geoOf(v,null,uv,null,ix);
   const n=g.attributes.normal;for(let j=0;j<rings.length;j++){const a=j*(N+1),b=a+N,x=n.getX(a)+n.getX(b),y=n.getY(a)+n.getY(b),z=n.getZ(a)+n.getZ(b),l=Math.hypot(x,y,z)||1;n.setXYZ(a,x/l,y/l,z/l);n.setXYZ(b,x/l,y/l,z/l)}return g},
  hs=k==='slide'?.02:k==='loafer'?.014:.026,ring=(g,y)=>i=>{const f=foot(i,g);return[f[0],y,f[1]]},sole=skin([ring(.96,0),ring(1.03,.004),ring(1.035,hs*.8),ring(1.01,hs),ring(.9,hs+.001),ring(.45,hs-.001),ring(.02,hs-.001)]);
 if(k==='slide'){const v=[],ix=[],n=16,m=6;for(let j=0;j<=m;j++)for(let i=0;i<=n;i++){const z=-.085+j/m*.075,t=(z+.135)/.27,a=i/n*Math.PI,w=.05-.005*sm(.3,.6,t);v.push(-Math.cos(a)*w-.006*sm(.55,0,t)+.002,.006+Math.sin(a)**.7*(.04+.018*j/m),z)}for(let j=0;j<m;j++)for(let i=0;i<n;i++){const a=j*(n+1)+i,b=a+n+1;ix.push(a,b,a+1,b,b+1,a+1)}return{sole,strap:geoOf(v,null,new Float32Array(v.length/3*2),null,ix)}}
 const at=(i,t)=>{const f=foot(i,.985),q=top(i),H=q[2]-hs,u=1-t,c1=[f[0]*1.01,hs+H*.62,f[1]*1.0],c2=[f[0]*.45+q[0]*.55,hs+H*.72,f[1]*.5+q[1]*.5],p0=[f[0],hs-.003,f[1]],p1=[q[0],q[2],q[1]];return[0,1,2].map(j=>u*u*u*p0[j]+3*u*u*t*c1[j]+3*u*t*t*c2[j]+t*t*t*p1[j])};
 const upper=skin([0,.1,.2,.32,.45,.58,.7,.82,.92,1].map(t=>i=>at(i,t))),lining=skin([i=>at(i,1),i=>{const q=top(i,.9);return[q[0],q[2]+.001,q[1]]},i=>{const q=top(i,.86);return[q[0],hs+.02,q[1]]},i=>{const q=top(i,.05);return[q[0],hs+.018,q[1]]}]);
 const lace=k==='loafer'?[]:[.6,.7,.8,.9].map(t=>[at(N-3,t),at(3,t)].map(q=>[q[0]*.95,q[1]+.005,q[2]]));return{sole,upper,lining,lace,band:k==='loafer'?[.62,.72].map(t=>skin2(at,t,N)):null}});
// the strip of leather across the front of a loafer
function skin2(at,t,N){return[-6,-4,-2,0,2,4,6].map(i=>{const q=at((i+N)%N,t);return[q[0]*1.01,q[1]+.002,q[2]]})}
let pairs=0;
// one pair of shoes, toes towards -z. kind 1 is a pair of slides, the others take turns as sneakers and loafers
function shoes(g,x,y,z,col,ry=0,kind=0){const e=new THREE.Group();e.position.set(x,y,z);e.rotation.y=ry;g.add(e);const k=kind===1?'slide':pairs++%3===2?'loafer':'sneaker',G=shoeGeo(k),u=M(k==='loafer'?shade(col,.8):col,{roughness:k==='loafer'?.42:.85,envMapIntensity:.6,side:THREE.DoubleSide}),so=M(k==='slide'?shade(col,.72):k==='loafer'?'#2a211b':'#ece8e0',{roughness:.9}),dk=M(k==='loafer'?'#8a6a4c':'#57504a',{roughness:1,side:THREE.DoubleSide}),lc=M('#f2efe8',{roughness:1});
 for(const s of[-1,1]){const q=new THREE.Group();q.position.set(s*.058,0,s*.006);q.rotation.y=-s*.06;q.scale.x=s;e.add(q);const add=(ge,m)=>{const o=new THREE.Mesh(ge,m);o.castShadow=o.receiveShadow=true;q.add(o)};add(G.sole,so);if(G.strap)add(G.strap,u);else{add(G.upper,u);add(G.lining,dk);for(const[a,b]of G.lace)rod(q,a,b,.003,lc);if(G.band)for(const l of G.band)pipe(q,l,.0035,u,10)}}}
// doormats in woven patterns
function matTex(k){return cg('mat'+k,()=>{const t=texCanvas(256,148,(x,a,b)=>{const C=[['#b08a5a','#4a3826'],['#5c6b57','#cfc8b2'],['#77423a','#d9b99a'],['#4b5566','#c9c4b8']][k];x.fillStyle=C[0];x.fillRect(0,0,a,b);x.strokeStyle=x.fillStyle=C[1];
  if(k===0){x.lineWidth=5;x.strokeRect(13,13,a-26,b-26);x.lineWidth=2;x.strokeRect(21,21,a-42,b-42)}
  else if(k===1){x.lineWidth=4;for(let j=-1;j<11;j++){x.beginPath();for(let i=0;i<=16;i++)x.lineTo(i*16,j*16+(i%2?12:0));x.stroke()}}
  else if(k===2){x.lineWidth=3;for(let i=-4;i<12;i++){x.beginPath();x.moveTo(i*32,0);x.lineTo(i*32+b,b);x.moveTo(i*32+b,0);x.lineTo(i*32,b);x.stroke()}}
  else for(const[i,w]of[[18,6],[32,14],[56,4],[196,4],[210,14],[232,6]])x.fillRect(i,0,w,b);
  const q=rng(k+3);for(let i=0;i<9000;i++){x.fillStyle=q()<.5?'rgba(0,0,0,.16)':'rgba(255,255,255,.12)';x.fillRect(q()*a,q()*b,1.5,3)}});return new THREE.MeshStandardMaterial({map:t,roughness:1})})}
function dressPorches(){PROPS.length=0;for(const q of PORCH){unbake(q);q.removeFromParent()}PORCH.length=0;const p=PAL();
 for(const u of READY){if(storey>topOf(u))continue;const t3=three(u),r=rng(u*7+5),[ox,oz,t,m]=UNIT[u],mine=u===unit&&!liftHome,g=new THREE.Group(),x=X(t3?705:906),z=Z(t3?262:268);g.position.set(ox,0,oz);g.rotation.y=-t*D2R;g.scale.set(1/FIT,1,m/FIT);const e=new THREE.Group();e.position.set(x,0,z);g.add(e);g.userData.u=u;ctx.add(g);PORCH.push(g);
  // the wall on the left runs further out than the one on the right
  const L=t3?-.76:-.87,Q=t3?.84:.87,k=u/2%6|0,stand=(cx,cz,w,d)=>{const[a,b]=onStorey(u,(x+cx)/FIT,(z+cz)/FIT);PROPS.push({x:a,z:b,a:UNIT[u][2]*D2R,hl:w/2/FIT,hw:d/2/FIT})};
  const pot=(cx,cz,h,n='plant')=>{if(!scan(e,n,{h,x:cx,z:cz,r:r()*6})){cyl(e,.13,.1,.24,M('#b5694a'),cx,.12,cz,20)}stand(cx,cz,.3,.3)};
  if(!mine){const dc=DOORS[Math.floor(r()*DOORS.length)],w=wood(dc);rbox(e,1,2.11,.05,w,0,1.055,-.005,.004,false);for(const y of[.45,1.05,1.65])box(e,.96,.006,.004,M(shade(dc,.5)),0,y,-.032,false);// the gate stays a piece of its own, so that it can make way for another (29e)
   const ga=new THREE.Group();gateOf(ga,k%4,['#2f3236','#5a4632','#6d7277','#262a2d','#7b6a4c','#3d4a44'][k]);g.userData.gate=ga}
  // doormat
  {const mt=new THREE.Mesh(cg('matg',()=>{const q=new RoundedBoxGeometry(.78,.018,.45,2,.008);const ps=q.attributes.position,uv=q.attributes.uv;for(let i=0;i<ps.count;i++)uv.setXY(i,.5-ps.getX(i)/.78,.5+ps.getZ(i)/.45);return q}),matTex((k+(mine?1:0))%4));mt.scale.z=1;mt.position.set(0,.004,mine?-.5:-.4);mt.receiveShadow=true;e.add(mt)}
  // a wall lamp beside the door, warm after dark
  {const zz=mine?-.17:-.0,y=1.86,lx=.71,bk=M('#26282b',{metalness:.4,roughness:.45});rbox(e,.07,.16,.03,bk,lx,y,zz-.015,.01,false);if(k%2){cyl(e,.035,.035,.2,bk,lx,y,zz-.075,18);cyl(e,.03,.03,.006,PLAMP,lx,y-.102,zz-.075,18);cyl(e,.03,.03,.006,PLAMP,lx,y+.102,zz-.075,18)}else{sph(e,.062,PLAMP,lx,y+.02,zz-.085);cyl(e,.03,.036,.03,bk,lx,y-.045,zz-.085,18)}}
  const c1=['#f0ece2','#8a5a34','#2b2f36','#b5653d','#5f7a8c','#c98f95','#6d7f5c'],sc=()=>c1[Math.floor(r()*c1.length)];
  // furniture along the long wall
  if(mine){// clear floor in front of your own door: a slim bench of shoes and one plant
   rackAt(e,L+.13,-1.25,.7,wood(p.wood),sc,r,true);stand(L+.13,-1.25,.28,.74);pot(L+.16,-1.86,.72)}
  else if(k===0){rackAt(e,L+.14,-.62,.8,wood('#a9794a'),sc,r);stand(L+.14,-.62,.3,.84);pot(L+.17,-1.3,.8);pot(Q-.17,-.36,.95,'tallplant')}
  else if(k===1){cabAt(e,L+.17,-.62,.84,wood('#c8a87c'));stand(L+.17,-.62,.36,.86);scan(e,'potplant',{h:.36,x:L+.16,y:.94,z:-.36});scan(e,'vase',{w:.12,x:L+.16,y:.94,z:-.82});shoes(e,.3,.0,-.82,sc(),.15);pot(L+.17,-1.34,.7)}
  else if(k===2){const b=new THREE.Group();b.position.set(L+.3,0,-1.02);b.rotation.y=Math.PI/2;b.rotation.z=0;e.add(b);bicycle(b,['#3f6f8c','#b5413a','#5f7a5a'][Math.floor(r()*3)],BIKES[Math.floor(r()*3)]);stand(L+.3,-1.02,.4,1.7);pot(Q-.17,-.36,.8);shoes(e,-.12,0,-.86,sc(),-.1,1)}
  else if(k===3){for(const[h,zz,n,y]of[[.5,-.34,'plant',.42],[.62,-.72,'plant',.26],[.95,-1.16,'tallplant',0],[.5,-1.56,'plant',0]]){if(y){const wd=wood('#8a5f3c');rbox(e,.28,.02,.28,wd,L+.17,y,zz,.006);for(const a of[-1,1])for(const b of[-1,1])rod(e,[L+.17+a*.11,0,zz+b*.11],[L+.17+a*.11,y,zz+b*.11],.011,wd)}scan(e,n,{h,x:L+.17,y,z:zz,r:r()*6})}stand(L+.17,-.95,.34,1.5);shoes(e,.32,0,-.8,sc(),.1)}
  else if(k===4){rackAt(e,L+.13,-.7,1,M('#2c2f33',{metalness:.3,roughness:.5}),sc,r);stand(L+.13,-.7,.28,1.04);umbrellas(e,Q-.14,-.24,r);stand(Q-.14,-.24,.24,.24);pot(L+.17,-1.48,.85)}
  else{const wd=wood('#9c7046');rbox(e,.34,.04,.95,wd,L+.18,.44,-.68,.01);for(const zz of[-.28,-1.08])rbox(e,.3,.42,.035,wd,L+.18,.21,zz,.006);rbox(e,.3,.05,.86,weave('plain','#c9bda6','#b3a58b'),L+.18,.485,-.68,.022);stand(L+.18,-.68,.38,1);for(let i=0;i<3;i++)shoes(e,L+.2,0,-.45-i*.24,sc(),Math.PI/2,i%2);pot(L+.17,-1.42,.9,'tallplant')}
  // paper charms on some doors, a small shrine light on none
  if(k%3===1&&!mine){const rd=M('#b3261e',{roughness:.8}),gd=M('#e0b04a',{metalness:.4,roughness:.45});for(const s of[-1,1]){box(e,.11,.72,.004,rd,s*.64,1.32,-.003,false);for(let i=0;i<4;i++){const o=box(e,.05,.05,.004,gd,s*.64,1.56-i*.16,-.006,false);o.rotation.z=Math.PI/4}}const o=box(g.userData.gate,.26,.26,.006,rd,0,1.62,-.1,false);o.rotation.z=Math.PI/4;const q=box(g.userData.gate,.17,.17,.006,gd,0,1.62,-.104,false);q.rotation.z=Math.PI/4;const w=box(g.userData.gate,.12,.12,.006,rd,0,1.62,-.108,false);w.rotation.z=Math.PI/4}
  {const ga=g.userData.gate;if(ga){bake(ga);ga.traverse(m=>{if(m.isMesh)m.userData.own=1});e.add(ga)}}
  bake(g);g.traverse(o=>{if(o.isMesh)o.matrixAutoUpdate=true})}
 setWalk()}
const PLAMP=new THREE.MeshStandardMaterial({color:'#fff4df',emissive:'#ffc987',emissiveIntensity:.25,roughness:.4});
// an open rack of shoes against a wall on its -x side
function rackAt(g,x,z,w,m,sc,r,low){const h=low?.42:.78,n=low?2:3;for(const s of[-1,1])rbox(g,.27,h,.022,m,x,h/2,z+s*w/2,.005);for(let i=0;i<=n;i++){const y=.09+i*(h-.1)/n;rbox(g,.27,.018,w-.02,m,x,y,z,.004);if(i<n)for(let j=0,c=Math.floor(w/.25);j<c;j++)if(r()<.8)shoes(g,x+.01,y+.009,z-w/2+w*(j+.5)/c,sc(),-Math.PI/2,r()<.3?1:0)}if(low)rbox(g,.27,.04,w-.03,weave('plain','#cbbfa8','#b6a88e'),x,h+.012,z,.018)}
function cabAt(g,x,z,w,m){rbox(g,.32,.86,w,m,x,.49,z,.008);rbox(g,.35,.025,w+.03,m,x,.93,z,.006);const dk=M('#4a3a2a'),kn=M('#c9a24b',{metalness:.7,roughness:.35});for(const y of[.35,.63])box(g,.004,.006,w-.03,dk,x+.161,y,z,false);for(const y of[.21,.49,.77])for(const s of[-1,1])cyl(g,.012,.012,.02,kn,x+.17,y+.08,z+s*w*.2,12).rotation.z=Math.PI/2;for(const s of[-1,1])for(const a of[-1,1])cyl(g,.014,.011,.07,dk,x+a*.13,.035,z+s*(w/2-.05),10)}
function umbrellas(g,x,z,r){const m=M('#8d9398',{metalness:.5,roughness:.4});for(const y of[.03,.46]){const o=new THREE.Mesh(cg('uring',()=>new THREE.TorusGeometry(.1,.007,6,28)),m);o.rotation.x=Math.PI/2;o.position.set(x,y,z);g.add(o)}for(let i=0;i<8;i++){const a=i*Math.PI/4;rod(g,[x+Math.cos(a)*.1,.03,z+Math.sin(a)*.1],[x+Math.cos(a)*.1,.46,z+Math.sin(a)*.1],.004,m)}cyl(g,.1,.1,.01,m,x,.02,z,24);['#2f4a63','#7a3f45'].forEach((c,i)=>{const a=i*2.6+.4,q=[Math.cos(a)*.05,Math.sin(a)*.05];rod(g,[x-q[0],.04,z-q[1]],[x+q[0],.74,z+q[1]],.012,M(c,{roughness:.8}),.036);rod(g,[x+q[0],.74,z+q[1]],[x+q[0]*1.25,.86,z+q[1]*1.25],.011,M('#6b4326',{roughness:.5}))})}
// a staircase door in the block's blue, with a lit exit sign; faces its own +z
function stairDoor(x,z,ry){const e=new THREE.Group();e.position.set(x,0,z);e.rotation.y=ry;ctx.add(e);e.updateMatrixWorld();const b=ctx.matrixWorld.clone().invert().multiply(e.matrixWorld),B=(c,w,h,d,px,y,pz)=>part(c,w,h,d,px,y,pz,0,b),fr=M('#5b6066',{roughness:.6});
 B(fr,1.12,2.16,.05,0,1.08,.01);B(M('#2f7fc4',{roughness:.5}),.98,2.06,.05,0,1.04,.035);B(M('#223039',{roughness:.15,envMapIntensity:1}),.14,.7,.02,.28,1.45,.056);B(M('#c9ced2',{metalness:.5,roughness:.3,envMapIntensity:1}),.04,.26,.05,.4,1.02,.08);
 putSign(e,sign('EXIT',.5,.18,{bg:'#0d7a45',fg:'#fff',glow:.55}),0,2.36,.03)}
// a home at this storey: closed walls when it is a neighbour, only the edge of its floor when it is the chosen one
function home4(u,out){const t3=three(u),hl=t3?4.93:6.24,hw=t3?4.4:4.68,[x,z]=onStorey(u,hl,hw);stack(out,B5,u,2,Math.min(storey-1,topOf(u)));voidCols(u);if(storey>topOf(u))return;
 const g=new THREE.Group(),[ox,oz,t,m]=UNIT[u],wm=extM('w'),dm=[wm,wm,wm,wm,extM('d'),wm];g.position.set(ox,0,oz);g.rotation.y=-t*D2R;g.scale.set(1/FIT,1,m/FIT);ctx.add(g);g.updateMatrixWorld();const own=u==unit,mine=own&&!liftHome,fat=own?.05:.008;
 FACE[+t3].body.forEach(([a,b,c,d,dk])=>{const w=(c-a)*S,e=(d-b)*S,cx=(X(a)+X(c))/2,cz=(Z(b)+Z(d))/2;if(mine)return;box(g,w,.27,e,dk?dm:wm,cx,-.166,cz,false);cutable(box(g,w+fat,H+.25,e+fat,wm,cx,(H+.25)/2,cz,false));cutable(box(g,w+fat,.12,e+fat,M('#c9c6bf'),cx,H+.31,cz,false),true)});
 if(!mine){const P=paintOf(storey),q=new THREE.Mesh(storeyGeo(+t3,1,P.A,P.top,'own'),wallPaint);q.receiveShadow=true;g.add(q);cutable(q,true);FACE[+t3].win.forEach(([x1,x2,z,s,h],i)=>{const o=new THREE.Mesh(cg('pane1',()=>new THREE.PlaneGeometry(1,1)),paneM[+litWin(u,storey,i)]);o.scale.set((x2-x1)*S,h-s,1);o.position.set(X((x1+x2)/2),(s+h)/2,Z(z)+.012);g.add(o);cutable(o,true)})}
 doorway(u,g)}
// a refuse chute: hopper, handle and sign on a wall, facing its own +z
function chute(x,z,ry,col){const g=new THREE.Group();box(g,.6,.55,.08,M(col,{metalness:.6,roughness:.3}),0,1.0,0);box(g,.3,.04,.05,M('#2b2b2b'),0,1.2,.05,false);box(g,.7,.12,.02,M('#f4f4f0'),0,1.45,.04,false);g.position.set(x,0,z);g.rotation.y=ry;ctx.add(g)}
// block 125A: two staircases, the refuse area and the parapets along its open sides
function outside125(){const core=extM('w'),wall=M('#ecebe7',{roughness:.9});
 for(const[a,b,c,d]of CORES)cutable(box(ctx,c-a,H+.25,d-b,core,(a+c)/2,(H+.25)/2,(b+d)/2,false));
 segWall(ctx,...REFUSE[0],H,.2,wall);chute(45.16,-.1,-Math.PI/2,'#c9ccce');chute(45.16,1.6,-Math.PI/2,'#4f86b8');stairDoor(6.41,-.77,Math.PI/2);stairDoor(42.15,-.46,Math.PI)}
function buildStorey(){if(ctxBuilt)return;parts={};const tile=hallTile();
 // corridor floors
 areas().forEach((o,i)=>obbFloor(ctx,o===DIAG||o===LINK?{...o,hl:o.hl+.32}:o,tile,-.024-i*.0015));drops().forEach(q=>parapet(ctx,...q,roundEnds.get(q)));
 // neighbours at this storey
 {const out=newStack();for(const u in UNIT)home4(+u,out);hallStack(B5,2,storey-1,ctx);const o2=newStack(),b2=otherBase();for(const u in UNITS[+!B5])stack(o2,!B5,+u,2,40,b2);hallStack(!B5,2,40,ctx,b2);putStack(out,ctx);putStack(o2,ctx)}
 // what stands on the ground: pillars, stairs and lifts, those of the other block too
 {const o=new THREE.Object3D(),l=[],put=(x,z,a,w,d,base)=>{o.position.set(x,GY+VD/2,z);o.rotation.y=-a;o.scale.set(w,VD,d);o.updateMatrix();l.push(base?o.matrix.clone().premultiply(base):o.matrix.clone())};VCOL.forEach(([x,z,a])=>put(x,z,a,.7,.7));for(const[k,base]of[[B5],[!B5,otherBase()]])coreFeet(k).forEach(q=>put(q.x,q.z,q.a,q.hl*2,q.hw*2,base));
  const cm=new THREE.InstancedMesh(BOX,extM('w'),l.length);l.forEach((m,i)=>cm.setMatrixAt(i,m));cm.computeBoundingSphere();cm.castShadow=true;ctx.add(cm)}
 if(B5)outside125();else{
 // staircase core
 cutable(box(ctx,2.3,H+.25,6.2,extM('w'),21.95,(H+.25)/2,-7.3,false));
stairDoor(21.95,-4.19,0);
 // refuse room wall with the two chute hoppers on the north side
 const c=Math.cos(DIAG.a),n=Math.sin(DIAG.a);segWall(ctx,...REFUSE[0],H,.2,M('#ecebe7',{roughness:.9}));
 [[11.9,'#c9ccce'],[13.2,'#4f86b8']].forEach(([t,col])=>{const[x,z]=onDiag(t,-1);chute(x-n*.12,z+c*.12,-DIAG.a,col)})}
 // lift lobby: three lifts on one side, two on the other
 {const lg=new THREE.Group();lg.position.set(LOB.x,0,LOB.z);lg.rotation.y=-LOB.a;ctx.add(lg);
  lg.updateMatrixWorld();const base=ctx.matrixWorld.clone().invert().multiply(lg.matrixWorld),B=(c,w,h,d,x,y,z)=>part(c,w,h,d,x,y,z,0,base);
  const shaft=M('#f1f0ec',{roughness:.85}),ss=M('#c3c9cd',{metalness:.45,roughness:.3,envMapIntensity:1}),line=M('#7d858b',{metalness:.4,roughness:.4}),fr=M('#dfe3e5',{metalness:.45,roughness:.25,envMapIntensity:1}),stone=M('#4b5157',{roughness:.35,envMapIntensity:.6}),blue=M('#2f7fc4',{roughness:.6}),ink=M('#23282c',{roughness:.4});
  // each lift: dark stone surround, steel frame and doors, storey display above, call panel beside
  const lift=(t,side,w)=>{const z=side*2.9,fz=z-side*1.15,f=d=>fz-side*d;B(shaft,w,H+.25,2.3,t,(H+.25)/2,z);B(stone,w-.36,2.56,.04,t,1.28,f(.0));B(fr,1.24,2.26,.05,t,1.13,f(.02));for(const s of[-1,1]){B(ss,.53,2.13,.05,t+s*.268,1.065,f(.035));B(line,.012,2.13,.052,t+s*.09,1.065,f(.036));B(line,.012,2.13,.052,t+s*.44,1.065,f(.036))}B(ink,.007,2.13,.054,t,1.065,f(.036));B(fr,1.1,.02,.16,t,-.008,f(.05));
   putSign(lg,sign('▲ '+storey,.42,.15,{bg:'#0c0f11',fg:'#ffb347',glow:1}),t,2.4,f(.03),side<0?0:Math.PI);
   const px=t+(side<0?.78:-.78);B(fr,.13,.34,.02,px,1.12,f(.03));B(ink,.075,.075,.01,px,1.19,f(.045));B(ink,.075,.075,.01,px,1.06,f(.045));B(LED,.035,.035,.012,px,1.19,f(.048));B(LED,.035,.035,.012,px,1.06,f(.048))};
  const LED=M('#fff',{emissive:'#9fd3ff',emissiveIntensity:1});
  [2.75,0,-2.75].forEach(t=>lift(t,-1,2.76));[-.4,-2.9].forEach(t=>lift(t,1,2.52));
  // the wall across from the lifts carries the storey number
  B(shaft,3.26,H+.25,2.3,2.48,(H+.25)/2,2.9);B(blue,2.5,H-.1,.04,2.5,(H-.1)/2+.05,1.74);putSign(lg,sign(String(storey),1.5,1.35,{bg:'#2f7fc4',fg:'#fff',size:.95}),2.5,1.62,1.715,Math.PI);putSign(lg,sign('BLOCK '+(B5?'125A':'126A'),1.5,.2,{bg:'#2f7fc4',fg:'#fff',size:.7}),2.5,.72,1.715,Math.PI);
  // hanging sign at the way out: which homes are left and which are right
  {const c=Math.cos(LOB.a),n=Math.sin(LOB.a),side=[[],[]];for(const u of READY){if(storey>topOf(u))continue;const[x,z]=onStorey(u,three(u)?4.9:6.24,4.6),v=-(x-LOB.x)*n+(z-LOB.z)*c;side[v>0?0:1].push(u)}
   B(ink,.06,.36,3,-3.85,H-.3,0);const span=a=>a.length>2?Math.min(...a)+'–'+Math.max(...a):a.join('  ');const S=(a,z,left)=>{if(!a.length)return;putSign(lg,sign(left?'← '+span(a):span(a)+' →',1.4,.28,{bg:'#23282c',fg:'#fff',size:.6,glow:.25}),-3.815,H-.3,z,Math.PI/2)};S(side[0],.72,true);S(side[1],-.72,false)}}
 flushParts(ctx);lightHall();
 // the roof slabs at the second storey seen far below
 ctx.traverse(m=>{if(m.isMesh)m.matrixAutoUpdate=true});ctxBuilt=true;dressPorches();gather(ctx);deckG=null;dressBlock();applyLighting()}
// site plan picture coordinates (1600 px wide) to metres in the unit's frame: each block is turned by TILT against the picture's axes
const SP=(px,py)=>{const dx=(px-SITE[0])*.25,dy=(py-SITE[1])*.25,c=Math.cos(TILT*D2R),s=Math.sin(TILT*D2R);return[6.24*FIT+dx*c+dy*s,4.6*FIT-dx*s+dy*c]},SPF=(px,py)=>SP(px,py).map(v=>v/FIT);
// the real neighbourhood from surroundings.json (map data (c) OpenStreetMap contributors, Overture Maps Foundation; see tools/build-surroundings.py). Built once in metres east and north of home 152; town carries it to wherever the chosen home sits
const pick=(r,a)=>a[r()*a.length|0];
const TOWN={f:[],m:[],t:[],p:null,far:null},townLight=()=>TOWN.m.forEach(m=>{const n=Math.max(0,nightK);if(m.emissiveMap)m.emissive?.setScalar(hallK);blend(m.color,'#e6eefc','#a9b6e0',n).multiplyScalar(mix(1.06,2.6,n))});
const FACADES=[(x,w,h,r,n)=>{const c=w/8,f=h/8;x.fillStyle=n?'#000':'#fff';x.fillRect(0,0,w,h);for(let j=0;j<8;j++)for(let i=0;i<8;i++){const X=i*c,Y=j*f,slim=i%4===3,a=X+c*(slim?.3:.12),b=c*(slim?.4:.76),t=Y+f*(slim?.3:.24),e=f*(slim?.4:.52);
  if(n){if(r()>.62){x.fillStyle=pick(r,['#ffcf8f','#ffe2b8','#fff1d6','#dfe8ff']);x.globalAlpha=.55+r()*.45;x.fillRect(a+3,t+3,b-6,e-6);x.globalAlpha=1}continue}
  x.fillStyle='rgba(60,66,78,.16)';x.fillRect(X,Y+f-3,c,3);x.fillStyle='rgba(60,66,78,.07)';if(slim)x.fillRect(X+c*.12,Y,c*.76,f);
  x.fillStyle='rgba(40,46,58,.35)';x.fillRect(a-2,t+e+4,b+4,7);x.fillStyle='#f2f2f0';x.fillRect(a-5,t+e,b+10,5);x.fillRect(a-5,t-7,b+10,5);
  const g=x.createLinearGradient(0,t,0,t+e);g.addColorStop(0,'#2f3b48');g.addColorStop(.35,shade('#50677a',.8+r()*.5));g.addColorStop(1,'#3a4957');x.fillStyle=g;x.fillRect(a,t,b,e);
  if(r()>.55){x.fillStyle=pick(r,['#e7e0d2','#cfc6b6','#dfe3e6','#b9a58c']);x.globalAlpha=.75;const k=b*(.2+r()*.35);x.fillRect(r()>.5?a:a+b-k,t,k,e);x.globalAlpha=1}
  x.strokeStyle='#dfe2e4';x.lineWidth=2.5;x.strokeRect(a,t,b,e);x.beginPath();for(let q=1;q<(slim?2:3);q++){x.moveTo(a+b*q/(slim?2:3),t);x.lineTo(a+b*q/(slim?2:3),t+e)}x.stroke();
  if(!slim&&r()>.72){x.fillStyle='#e4e4e0';x.fillRect(a+b*.6,t+e+8,24,14);x.fillStyle='#9aa0a4';x.beginPath();x.arc(a+b*.6+8,t+e+15,5,0,7);x.fill()}}},
 (x,w,h,r,n)=>{const c=w/8,f=h/8;x.fillStyle=n?'#000':'#f4f4f2';x.fillRect(0,0,w,h);for(let j=0;j<8;j++)for(let i=0;i<8;i++)for(let q=0;q<2;q++){const X=(i+q/2)*c+2,Y=j*f+f*.24;if(n){if(r()>.55){x.fillStyle=r()>.5?'#f4f7ff':'#ffe9c4';x.globalAlpha=.35+r()*.5;x.fillRect(X,Y,c/2-4,f*.6);x.globalAlpha=1}continue}const g=x.createLinearGradient(0,Y,0,Y+f*.6);g.addColorStop(0,shade('#7f9eb0',.85+r()*.3));g.addColorStop(1,'#41586a');x.fillStyle=g;x.fillRect(X,Y,c/2-4,f*.6);x.fillStyle='rgba(50,56,66,.25)';x.fillRect(X-2,Y+f*.6,c/2,4)}},
 (x,w,h,r,n)=>{const c=w/8,f=h/8;x.fillStyle=n?'#000':'#f0eee9';x.fillRect(0,0,w,h);if(!n){x.fillStyle='rgba(70,74,80,.07)';for(let i=0;i<w;i+=8)x.fillRect(i,0,3,h)}for(let j=0;j<8;j++)for(let i=0;i<8;i++){if(r()<.25)continue;const X=i*c+c*.1,Y=j*f+f*.2;if(n){if(r()>.75){x.fillStyle='#ffe2b0';x.globalAlpha=.6;x.fillRect(X,Y,c*.8,f*.34);x.globalAlpha=1}continue}x.fillStyle=shade('#5d6f7b',.8+r()*.4);x.fillRect(X,Y,c*.8,f*.34);x.fillStyle='#e2e2de';for(let q=1;q<4;q++)x.fillRect(X+c*.2*q-1,Y,2,f*.34);x.fillStyle='rgba(60,66,78,.2)';x.fillRect(X,Y+f*.34,c*.8,4)}},
 // the carpark: white parapets with dark gaps between floors, taupe columns, some slim railings
 (x,w,h,r,n)=>{const f=h/8,c=w/8;x.fillStyle=n?'#000':'#f1f2f1';x.fillRect(0,0,w,h);for(let j=0;j<8;j++){const Y=j*f;if(n){x.fillStyle='#cfd8e6';x.globalAlpha=.4;x.fillRect(0,Y+f*.05,w,f*.42);x.globalAlpha=1;continue}const g=x.createLinearGradient(0,Y,0,Y+f*.5);g.addColorStop(0,'#26282b');g.addColorStop(1,'#5b5e60');x.fillStyle=g;x.fillRect(0,Y,w,f*.48);x.fillStyle='rgba(60,66,78,.18)';x.fillRect(0,Y+f*.95,w,f*.05);for(let i=0;i<8;i++)if(i%3===1){x.fillStyle='#8b9094';x.fillRect(i*c,Y+f*.52,c,f*.36);x.fillStyle='#f1f2f1';for(let q=0;q<14;q++)x.fillRect(i*c+q*c/14,Y+f*.52,4,f*.36)}}for(let i=0;i<8;i++){x.fillStyle=n?'#0b0c10':'#a59d95';x.fillRect(i*c,0,15,h);x.fillStyle=n?'#000':'#857d76';x.fillRect(i*c+15,0,4,h)}}];
function leafTex(){return texCanvasRaw(128,128,(x,w,h)=>{const r=rng(12);for(let i=0;i<190;i++){const a=r()*7,d=Math.sqrt(r())*50;x.save();x.translate(64+Math.cos(a)*d,64+Math.sin(a)*d);x.rotate(r()*7);const v=.62+r()*.6;x.fillStyle=`rgb(${150*v|0},${178*v|0},${104*v|0})`;x.beginPath();x.ellipse(0,0,8.5,3.8,0,0,7);x.fill();x.restore()}})}
// a crown of leafy cards on a few overlapping lobes, one unit wide; every card is lit as part of the whole crown
function crownGeo(n,card){const r=rng(n),v=[],nm=[],uv=[],cl=[],ix=[],L=[[0,.1,0,.36],[.22,-.02,.08,.27],[-.2,0,.13,.28],[.03,0,-.24,.27],[-.06,.2,.02,.26]],q=new THREE.Quaternion(),e=new THREE.Euler(),a=new THREE.Vector3(),d=new THREE.Vector3(),c=new THREE.Vector3();
 for(let i=0;i<n;i++){const l=L[i%5];d.set(r()-.5,r()*.95-.33,r()-.5).normalize();c.set(l[0],l[1],l[2]).addScaledVector(d,l[3]*(.72+r()*.3));c.y*=.74;q.setFromEuler(e.set(r()*6.3,r()*6.3,r()*6.3));const sz=card*(.75+r()*.5),k=v.length/3,sh=.52+.48*THREE.MathUtils.clamp((c.y+.22)/.5,0,1);for(const[x,y]of[[-1,-1],[1,-1],[1,1],[-1,1]]){a.set(x*sz/2,y*sz/2,0).applyQuaternion(q).add(c);v.push(a.x,a.y,a.z);const o=c.clone().addScaledVector(d,.3).add(new THREE.Vector3(0,.12,0)).normalize();nm.push(o.x,o.y,o.z);uv.push((x+1)/2,(y+1)/2);cl.push(sh,sh,sh)}ix.push(k,k+1,k+2,k,k+2,k+3)}
 return geoOf(v,nm,uv,cl,ix)}
// the ground seen from above, painted onto one picture: greens, roads with their lanes, water, and soft shade under trees and beside buildings
function groundTex(D,px,span,near){const t=texCanvasRaw(px,px,(x,w)=>{const k=w/span,r=rng(3),P=(a,i)=>[(a[i]/10-HOOD[0]+span/2)*k,(span/2-(a[i+1]/10-HOOD[1]))*k],path=(a,o)=>{x.beginPath();for(let i=o;i<a.length;i+=2){const q=P(a,i);i===o?x.moveTo(...q):x.lineTo(...q)}},poly=(a,o,c)=>{path(a,o);x.closePath();x.fillStyle=c;x.fill()},line=(a,o,wd,c)=>{path(a,o);x.lineWidth=wd*k;x.strokeStyle=c;x.stroke()};x.lineJoin=x.lineCap='round';
  x.fillStyle='#a3aa92';x.fillRect(0,0,w,w);const LC=['#7d9660','#b1b2a4','#b9a98c','#c08468','#aeaca6','#839c64'];for(const a of D.l)poly(a,1,LC[a[0]]);
  // worn and mown patches so the greens aren't flat
  for(let i=0;i<(near?9000:5000);i++){const a=r()*w,b=r()*w,s=(1+r()*5)*k;x.globalAlpha=.05;x.fillStyle=r()>.5?'#3f5a2c':'#d8d6b0';x.beginPath();x.arc(a,b,s,0,7);x.fill()}x.globalAlpha=1;
  for(const a of D.w){if(a[0])line(a,1,a[0]+3,'#b9b5aa');else{path(a,1);x.closePath();x.lineWidth=4*k;x.strokeStyle='#b9b5aa';x.stroke()}}for(const a of D.w)a[0]?line(a,1,a[0],'#5f8286'):poly(a,1,'#5c8088');
  for(const a of D.o){path(a,0);x.closePath();x.lineWidth=7*k;x.strokeStyle='#c9c4b8';x.stroke();x.fillStyle='#c9c4b8';x.fill()}
  for(const a of D.r)if(a[0]>=4)line(a,1,a[0]+2.4,'#c3bfb4');for(const a of D.r)a[0]<4?line(a,1,a[0],a[0]===2.4?'#b08468':'#cbc6ba'):line(a,1,a[0],a[0]>9?'#5b5e63':'#686b6f');
  for(const a of D.r)if(a[0]>=6.5){const n=a[0]>12?3:a[0]>9?2:1;x.setLineDash([2.6*k,3.4*k]);if(n===1||n===3)line(a,1,.16,'rgba(240,240,235,.75)');x.setLineDash([]);if(n===2)line(a,1,.18,'rgba(240,240,235,.75)')}
  const soft=(a,o)=>{path(a,o);x.closePath();for(const q of[7,4.5,2.4]){x.lineWidth=q*k;x.strokeStyle='rgba(38,44,52,.13)';x.stroke()}};for(const a of D.b)soft(a,2);
  for(let i=0;i<D.t.length;i+=3){const[a,b]=P(D.t,i),s=D.t[i+2]/20*k,g=x.createRadialGradient(a,b,0,a,b,s);g.addColorStop(0,'rgba(30,42,26,.5)');g.addColorStop(1,'rgba(30,42,26,0)');x.fillStyle=g;x.fillRect(a-s,b-s,2*s,2*s)}
 });t.anisotropy=8;return t}
// street lamps: warm pools along the roads, lit after dark
function lampTex(D,px,span){return texCanvasRaw(px,px,(x,w)=>{const k=w/span;x.fillStyle='#000';x.fillRect(0,0,w,w);x.globalCompositeOperation='lighter';for(const a of D.r){if(a[0]<6)continue;let t=9;for(let i=1;i+3<a.length;i+=2){const X=a[i]/10,Y=a[i+1]/10,dx=a[i+2]/10-X,dy=a[i+3]/10-Y,l=Math.hypot(dx,dy);for(;t<l;t+=27){const u=(X+dx*t/l-HOOD[0]+span/2)*k,v=(span/2-(Y+dy*t/l-HOOD[1]))*k,s=15*k,g=x.createRadialGradient(u,v,0,u,v,s);g.addColorStop(0,'rgba(255,196,120,.42)');g.addColorStop(.4,'rgba(200,130,66,.18)');g.addColorStop(1,'rgba(120,70,30,0)');x.fillStyle=g;x.fillRect(u-s,v-s,2*s,2*s)}t-=l}}})}
const HOOD=[5,-15];
// the nearest blocks load with the page; the rest of the district (far) loads the first time the free view opens, and only shows there
async function buildTown(far=false){const P=far?'far':'p';if(TOWN[P])return TOWN[P];return TOWN[P]=(async()=>{const q=await fetch(asset(far?'surroundings-far.json':'surroundings.json'));if(!q.ok)throw 0;const D=await q.json(),g=new THREE.Group(),rest=()=>new Promise(f=>setTimeout(f,30)),L=(o,lit)=>{const m=new THREE.MeshLambertMaterial(o);m.userData.town=1;TOWN.m.push(m);return m};
 // the map's frame sits turned and shifted from the page's: found by fitting the modelled block over its mapped outline
 g.rotation.y=(B5?26.78:4.74)*D2R;if(B5)g.position.set(30.61,0,-34.84).applyAxisAngle(new THREE.Vector3(0,1,0),g.rotation.y);
 const flat=(size,y,tex)=>{const m=new THREE.Mesh(new THREE.PlaneGeometry(size,size),L({map:tex,emissiveMap:lampTex(D,size>999?1024:512,size),emissiveIntensity:3,emissive:'#000'}));m.rotation.x=-Math.PI/2;m.position.set(HOOD[0],y,-HOOD[1]);g.add(m)};
 far?flat(2000,-.45,groundTex(D,coarse?1024:2048,2000)):flat(420,-.05,groundTex(D,2048,420,true));await rest();
 const TINT=['#eef0f2','#e6e8ec','#dfe6ec','#f0f1f1','#e9e4dc','#d9e2ea','#ece4dc','#dfe2e6'],ROOF=['#b7b3aa','#a9a8a4','#b3aca0','#7f9a62'],W=FACADES.map(()=>[[],[],[],[],[]]),T=[[],[],[],[]],C=new THREE.Color(),r=rng(8);
 const roof=(pts,y,c)=>{C.set(c);const k=T[0].length/3;for(const p of pts){T[0].push(p.x,y,-p.y);T[1].push(0,1,0);T[2].push(C.r,C.g,C.b)}for(const f of THREE.ShapeUtils.triangulateShape(pts,[]))T[3].push(k+f[0],k+f[1],k+f[2])};
 const walls=(st,pts,y0,y1,c,bay,floor)=>{const[v,n,uv,cl,ix]=W[st];C.set(c);const fl=Math.max(1,Math.round((y1-y0)/floor))/8;pts.forEach((a,i)=>{const b=pts[(i+1)%pts.length],dx=b.x-a.x,dy=b.y-a.y,l=Math.hypot(dx,dy);if(l<.05)return;const k=v.length/3,n8=l<bay*.7?0:Math.max(1,Math.round(l/bay)),u=n8?(r()*8|0)/8:st===3?.05:.004,u2=u+n8/8;v.push(a.x,y0,-a.y,b.x,y0,-b.y,b.x,y1,-b.y,a.x,y1,-a.y);for(let q=0;q<4;q++){n.push(dy/l,0,dx/l);const s=q<2?.72:1;cl.push(C.r*s,C.g*s,C.b*s)}uv.push(u,0,u2,0,u2,fl,u,fl);ix.push(k,k+1,k+2,k,k+2,k+3)})};
 let b0=0;const cuts=[],crownL=[],lens=()=>[...W.map(w=>w[4].length),T[3].length],roofs=[],within=(pts,x,y)=>{let o=false;for(let i=0,j=pts.length-1;i<pts.length;j=i++)if(pts[i].y>y!==pts[j].y>y&&x<(pts[j].x-pts[i].x)*(y-pts[i].y)/(pts[j].y-pts[i].y)+pts[i].x)o=!o;return o};
 // the estate's carpark: slim fins round the ramp drum, and the roof garden with its paths, beds, trellis, shelter and two ramp rings
 const bits=[],put=(x,y,z,w,h,d,c,a=0,b=0)=>bits.push([x,y+h/2,-z,w,h,d,c,a,b]),carpark=(pts,h)=>{const wt='#f2f3f3',pv='#cfcac0',R=[[102.5,24.1,4.6],[21,31,4.6]],ways=[[[36,29],[50,27],[60,19],[72,11],[83,9],[91,16],[88,24]],[[60,19],[66,25]]],seg=(a,b,x,y)=>{const dx=b[0]-a[0],dy=b[1]-a[1],t=Math.max(0,Math.min(1,((x-a[0])*dx+(y-a[1])*dy)/(dx*dx+dy*dy)));return Math.hypot(x-a[0]-dx*t,y-a[1]-dy*t)};
  pts.forEach((a,i)=>{const b=pts[(i+1)%pts.length],l=Math.hypot(b.x-a.x,b.y-a.y),t=Math.atan2(b.y-a.y,b.x-a.x);put((a.x+b.x)/2,h,(a.y+b.y)/2,l+.2,1.1,.25,wt,t);if((a.x+b.x)/2>100)for(let q=.5;q<l;q+=.95){const x=a.x+(b.x-a.x)*q/l,y=a.y+(b.y-a.y)*q/l;put(x+Math.sin(t)*.35,3.4,y-Math.cos(t)*.35,.22,h-1.9,.7,'#a59d95',t)}});
  for(const L of ways)for(let i=0;i+1<L.length;i++){const[a,b]=[L[i],L[i+1]];put((a[0]+b[0])/2,h,(a[1]+b[1])/2,Math.hypot(b[0]-a[0],b[1]-a[1])+1.6,.1+i*.006,2.6,pv,Math.atan2(b[1]-a[1],b[0]-a[0]));if(L.length>2)for(const s of[-1,1]){const l=Math.hypot(b[0]-a[0],b[1]-a[1]),nx=-(b[1]-a[1])/l*s*1.45,ny=(b[0]-a[0])/l*s*1.45;put((a[0]+b[0])/2+nx,h,(a[1]+b[1])/2+ny,l,.4,.25,wt,Math.atan2(b[1]-a[1],b[0]-a[0]))}}
  put(72,h,25.5,26,.09,12,pv);for(const[x,y,q]of R){put(x,h,y,q*1.7,.14,q*1.7,'#4a4d50');for(let i=0;i<26;i++){const t=i/26*Math.PI*2;put(x+Math.cos(t)*q,h,y+Math.sin(t)*q,q*.25,1.7,.2,wt,t+Math.PI/2)}}
  put(32,h,32,7,5.5,6,wt);put(32,h+5.5,32,8,.3,7,'#dfe2e3');
  put(69,h+3,32,26,.35,2.6,wt);for(let x=57;x<82;x+=6)put(x,h,32.4,.5,3,.5,wt);put(87,h+3.1,28,10,.35,7.5,wt);put(88,h,28.6,7,3.1,5,'#e6e4de');
  for(const q of[-2,-1,0,1,2]){put(63,h+2.8,25+q*1.1,5.4,.16,.14,wt);put(63+q*1.2,h+2.9,25,.14,.16,5,wt)}for(const[u,v]of[[-2.4,-2.2],[2.4,-2.2],[-2.4,2.2],[2.4,2.2]])put(63+u,h,25+v,.2,2.8,.2,wt);
  const bed=(x,y,w,d)=>{put(x,h,y,w,.55,d,wt);put(x,h+.55,y,w-.4,.25,d-.4,'#5f8a45')};for(let i=0;i<3;i++)for(let j=0;j<2;j++)bed(71+i*3.5,24.6+j*3.1,2.8,2.3);bed(74,21.6,9,1);bed(74,19.8,9,1);
  for(let i=0;i<900&&roofs.length<130;i++){const x=16+r()*92,y=-3+r()*42;if([[0,0],[1.5,0],[-1.5,0],[0,1.5],[0,-1.5]].every(e=>within(pts,x+e[0],y+e[1]))&&!(x>58&&x<93&&y>18)&&!(x>27&&x<37&&y>28)&&R.every(q=>Math.hypot(x-q[0],y-q[1])>q[2]+1)&&ways.every(L=>L.every((a,i)=>!i||seg(L[i-1],a,x,y)>2.4)))roofs.push([x,-y,h,1.2+r()*r()*r()*4])}};
 for(const a of D.b){const st=a[0],h=a[1],pts=[];if(far&&!(b0++%60))await rest();for(let i=2;i<a.length;i+=2)pts.push(new THREE.Vector2(a[i]/10,a[i+1]/10));const c=pick(r,TINT),from=lens();cuts.push({p:[a.slice(2)],h:h+(h>24&&st<2?3.6:st===3?3:0),from});walls(st,pts,0,h,c,[3.4,3.6,4.5,5][st],[2.9,3.7,3.9,3.1][st]);roof(pts,h,ROOF[st]);
  if(st===3&&Math.hypot(pts[0].x-HOOD[0],pts[0].y-HOOD[1])<120)carpark(pts,h);
  // a lift room on the tall ones, where the middle of the plan is roof
  if(h>24&&st<2){let x0=1e9,x1=-1e9,y0=1e9,y1=-1e9;for(const p of pts){x0=Math.min(x0,p.x);x1=Math.max(x1,p.x);y0=Math.min(y0,p.y);y1=Math.max(y1,p.y)}const cx=(x0+x1)/2,cy=(y0+y1)/2,s=3.2,inn=(x,y)=>within(pts,x,y);if([[-s,-s],[s,-s],[s,s],[-s,s]].every(q=>inn(cx+q[0],cy+q[1]))){const b=[[-s,-s],[s,-s],[s,s],[-s,s]].map(q=>new THREE.Vector2(cx+q[0],cy+q[1]));walls(0,b,h,h+3.6,c,99,2.9);roof(b,h+3.6,ROOF[0])}}cuts.at(-1).to=lens()}
 // each building's own triangles in the merged meshes, so that one can be taken out and put back
 const merged=[],cutOut=q=>{let kept;q.cut=a=>{kept??=merged.map((m,i)=>m&&m.geometry.index.array.slice(q.from[i],q.to[i]));merged.forEach((m,i)=>{const n=q.to[i]-q.from[i];if(!m||!n)return;const ix=m.geometry.index;a?ix.array.fill(0,q.from[i],q.to[i]):ix.array.set(kept[i],q.from[i]);ix.addUpdateRange(q.from[i],n);ix.needsUpdate=true})};return q}
 for(let i=0;i<4;i++){await rest();const n=coarse?512:1024,mk=k=>{const t=texCanvasRaw(n,n,(x,w,h)=>{x.scale(w/1024,h/1024);FACADES[i](x,1024,1024,rng(20+i+k*9),k)});t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=coarse?4:8;return t};if(!W[i][0].length)continue;TOWN.t[i]??=[mk(0),mk(1)];g.add(merged[i]=new THREE.Mesh(geoOf(...W[i]),L({map:TOWN.t[i][0],emissiveMap:TOWN.t[i][1],emissive:'#000',vertexColors:true})))}
 g.add(merged[W.length]=new THREE.Mesh(geoOf(T[0],T[1],null,T[2],T[3]),L({vertexColors:true})));await rest();
 // trees: full crowns nearby, fewer and larger cards further off
 const leaf=L({map:leafTex(),alphaTest:.35,vertexColors:true,side:THREE.DoubleSide}),bark=L({color:'#fff',vertexColors:false});leaf.onBeforeCompile=o=>{o.uniforms.wind=wind;o.vertexShader='uniform float wind;\n'+o.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n#ifdef USE_INSTANCING\n{float a=instanceMatrix[3].x*.7+instanceMatrix[3].z*.9;transformed+=(.6+.4*sin(wind*.33+a*.1))*vec3(.016*sin(wind*1.1+a+position.y*3.)+.007*sin(wind*3.3+position.x*9.),.006*sin(wind*2.1+position.z*8.),.013*cos(wind*.95+a*1.3+position.x*2.));}\n#endif');o.fragmentShader=o.fragmentShader.replace('#include <normal_fragment_begin>','float faceDirection=1.;vec3 normal=normalize(vNormal);vec3 nonPerturbedNormal=normal;')};leaf.customProgramCacheKey=()=>'leaf';
 const stem=new THREE.CylinderGeometry(.55,1,1,6);stem.translate(0,.5,0);const n=D.t.length/3,o=new THREE.Object3D(),col=new THREE.Color();
 for(const[a,b,cards,card]of[[0,D.n,coarse?44:64,coarse?.34:.3],[D.n,n,coarse?12:18,coarse?.62:.52]]){if(b<=a)continue;const cr=new THREE.InstancedMesh(crownGeo(cards,card),leaf,b-a),tr=new THREE.InstancedMesh(stem,bark,b-a);cr.userData.tree=tr.userData.tree=1;for(let i=a;i<b;i++){const x=D.t[i*3]/10,z=-D.t[i*3+1]/10,s=besideBridge(x,-z)?0:D.t[i*3+2]/10,h=s*(.42+r()*.16);o.rotation.set(0,r()*6.3,0);o.position.set(x,0,z);o.scale.set(s*.028,h+s*.16,s*.028);o.updateMatrix();tr.setMatrixAt(i-a,o.matrix);tr.setColorAt(i-a,col.set('#75614f').multiplyScalar(.8+r()*.4));o.position.y=h+s*.24;o.scale.set(s*1.15,s*(.85+r()*.3),s*1.15);o.updateMatrix();cr.setMatrixAt(i-a,o.matrix);if(s)crownL.push([tr,cr,i-a,x,h+s*.24,z,s*.6]);cr.setColorAt(i-a,col.setHSL(.22+r()*.07,.3+r()*.2,.42+r()*.16))}g.add(tr,cr)}
 if(!far)flowers(g,footbridge(put),leaf);if(bits.length){const m=new THREE.InstancedMesh(BOX,L({color:'#fff'}),bits.length);bits.forEach(([x,y,z,w,h,d,c,a,b],i)=>{o.rotation.set(0,a,b);o.position.set(x,y,z);o.scale.set(w,h,d);o.updateMatrix();m.setMatrixAt(i,o.matrix);m.setColorAt(i,col.set(c))});g.add(m)}
 if(roofs.length){const m=new THREE.InstancedMesh(crownGeo(24,.44),leaf,roofs.length);roofs.forEach(([x,z,h,s],i)=>{o.rotation.set(0,r()*6.3,0);o.position.set(x,h+s*.3+(s>3?.7:0),z);o.scale.set(s*1.2,s,s*1.2);o.updateMatrix();m.setMatrixAt(i,o.matrix);m.setColorAt(i,col.setHSL(.2+r()*.1,.35+r()*.2,.42+r()*.18))});g.add(m)}
 if(!far)nightLamps(g,streetLamps(D));
 g.traverse(m=>{m.castShadow=m.receiveShadow=false;m.matrixAutoUpdate=false;m.updateMatrix()});if(far)TOWN.g=g;town.add(g);bringIn(g,()=>!far||roam);town.updateMatrixWorld(true);TOWN.f.push([g,[...cuts.map(cutOut),...far?[]:[{p:bridgeRoof(),h:SPAN.h[1]+1.2,low:4.6}]],crownL]);townLight()})().catch(()=>{TOWN[P]=null})}
// outside the free view a haze closes in behind the nearest blocks
function reach(){if(TOWN.g)TOWN.g.visible=roam;if(scene.fog){scene.fog.near=roam?90:55;scene.fog.far=roam?1250:300}if(roam&&showCtx&&!eventOn?.deck)buildTown(true)}
// the estate's own grounds, traced from the brochure's site plan (points in its picture): brown-roofed pavilion, drop-off porch, covered walkways, shelters and play areas
const PLAY={p:[[349,452,21,16,.2],[402,470,27,20,.15],[311,425,13,19,.35],[372,352,13,15,-.5],[684,229,29,11,.1]]};
function grounds(){const g=new THREE.Group(),L0=deckLamps();site.add(g);const K=1.0667,at=(a,b)=>SP(a*K,b*K),brown=M('#7b6255',{roughness:.85}),edge=M('#5f4a40',{roughness:.85}),post=M('#eceeef',{roughness:.7}),timber=M('#8d6547',{roughness:.7}),dark=M('#3b4046',{roughness:.4}),glass=M('#5d7480',{roughness:.2,envMapIntensity:.8}),
  slab=(pts,y,t,m)=>{const q=new THREE.Shape(pts.map(p=>new THREE.Vector2(p[0],-p[1]))),e=new THREE.Mesh(new THREE.ExtrudeGeometry(q,{depth:t,bevelEnabled:false,curveSegments:6}),m);e.rotation.x=-Math.PI/2;e.position.y=GY+y;g.add(e)},
  round=(a,b,r,r2,n,w,turn=0)=>{const[x,z]=at(a,b),L=[];for(let i=0;i<n;i++){const t=i/n*Math.PI*2+turn,k=1+w*Math.cos(4*t);L.push([x+Math.cos(t)*r*k,z+Math.sin(t)*r2*k])}return L},pole=(x,z,h,r=.16)=>cyl(g,r,r,h,post,x,GY+h/2,z,10);
 // precinct pavilion with its glazed hall, and the drop-off porch beside it
 for(const[a,b,r,h,hall]of[[470,503,10.5,4.6,1],[506,528,7,4.2,0]]){const o=round(a,b,r,r*.9,40,.05,.4),i=round(a,b,r*.98,r*.88,40,.05,.4);slab(o,h,.35,edge);slab(i,h+.35,.12,brown);const[x,z]=at(a,b);for(let k=0;k<8;k++){const t=k*Math.PI/4+.2;pole(x+Math.cos(t)*r*.84,z+Math.sin(t)*r*.76,h,.24);if(k%2)L0.push([x+Math.cos(t)*r*.5,GY,z+Math.sin(t)*r*.45,5.5,h-.06])}
  slab(o,.02,.06,M(hall?'#a9805e':'#b9b6ae',{roughness:.9}));if(hall){const wl=round(a,b,r*.62,r*.55,16,0,.2);slab(wl,.05,h-.05,timber);for(let k=0;k<16;k+=2){const[p,q]=[wl[k],wl[(k+1)%16]],w=Math.hypot(q[0]-p[0],q[1]-p[1]);const e=box(g,w*.8,2.5,.08,k%4?glass:dark,(p[0]+q[0])/2,GY+1.6,(p[1]+q[1])/2,false);e.rotation.y=-Math.atan2(q[1]-p[1],q[0]-p[0])}}}
 // covered walkways: a flat brown roof on slim posts down one side
 for(const L of[[[236,461],[291,489],[349,403],[364,403]],[[468,349],[467,309],[541,313],[640,386]],[[561,405],[641,451]]])for(let i=0;i+1<L.length;i++){const a=at(...L[i]),b=at(...L[i+1]),dx=b[0]-a[0],dz=b[1]-a[1],l=Math.hypot(dx,dz),r=-Math.atan2(dz,dx),n=Math.max(1,Math.round(l/3));
  const t=box(g,l+2.4,.16,2.5,brown,(a[0]+b[0])/2,GY+2.95-i*.004,(a[1]+b[1])/2,false);t.rotation.y=r;const e=box(g,l+2.5,.12,2.6,edge,(a[0]+b[0])/2,GY+2.83-i*.004,(a[1]+b[1])/2,false);e.rotation.y=r;const f=box(g,l+2.4,.05,2.3,M('#bdb8ae',{roughness:.95}),(a[0]+b[0])/2,GY+.02+i*.006,(a[1]+b[1])/2,false);f.rotation.y=r;
  for(let k=0,q=Math.max(1,Math.round(l/6));k<q;k++)L0.push([a[0]+dx*(k+.5)/q,GY,a[1]+dz*(k+.5)/q,4.6,2.78]);
  for(let k=0;k<=n;k++)pole(a[0]+dx*k/n-dz/l*1.05,a[1]+dz*k/n+dx/l*1.05,2.8,.08)}
 // small shelters with a bench
 for(const[a,b]of[[428,436],[337,483]]){const[x,z]=at(a,b);L0.push([x,GY,z,4.5,2.66]);slab(round(a,b,3.4,2.5,20,.06,.3),2.7,.2,brown);slab(round(a,b,3.2,2.4,20,.06,.3),.02,.05,M('#9ea3a6',{roughness:1}));for(const[u,v]of[[-1.8,-1.2],[1.8,-1.2],[-1.8,1.2],[1.8,1.2]])pole(x+u,z+v,2.7,.07);box(g,1.8,.08,.5,timber,x,GY+.45,z-.8,false);box(g,1.6,.4,.3,dark,x,GY+.22,z-.8,false)}
 // play areas on blue rubber with paler rings
 const blue=M('#2c6fc0',{roughness:1}),yel=M('#e3cf5f',{roughness:.6}),steel=M('#50565c',{roughness:.5});
 PLAY.p.forEach(([a,b,rx,rz,t],i)=>{const k=.2667,[x,z]=at(a,b),o=q=>{const L=[];for(let j=0;j<36;j++){const e=j/36*Math.PI*2,u=Math.cos(e)*rx*k*q,v=Math.sin(e)*rz*k*q*(1+.12*Math.cos(2*e));L.push([x+u*Math.cos(t)-v*Math.sin(t),z+u*Math.sin(t)+v*Math.cos(t)])}return L};slab(o(1),.02,.06,blue);
  const band=(q0,q1)=>{const A=o(q0),B=o(q1),v=[],ix=[];A.forEach((p,j)=>{v.push(p[0],GY+.095,p[1],B[j][0],GY+.095,B[j][1]);const n=(j+1)%36;if(j%12<9)ix.push(j*2,n*2,j*2+1,n*2,n*2+1,j*2+1)});g.add(new THREE.Mesh(geoOf(v,null,null,null,ix),M('#7fd0dd',{roughness:1,side:THREE.DoubleSide})))};band(.78,.66);band(.44,.3);
  for(const e of[.7,.7+Math.PI])L0.push([x+Math.cos(e)*(rx*k+1),GY,z+Math.sin(e)*(rz*k+1.4),8,0]);
  if(i===1){// a timber tower with a yellow tube slide
   for(const[u,v]of[[-.9,-.9],[.9,-.9],[-.9,.9],[.9,.9]])cyl(g,.09,.09,4.4,timber,x+u,GY+2.2,z+v,8);for(const y of[1.6,2.9])box(g,2,.12,2,timber,x,GY+y,z);for(const s of[-1,1]){box(g,2,.7,.06,timber,x,GY+3.4,z+s*.95);const r=box(g,2.3,.1,1.5,brown,x,GY+4.7,z+s*.6,false);r.rotation.x=s*.7}
   pipe(g,[[x-1,GY+2.2,z+.3],[x-2.2,GY+1.9,z+.5],[x-3,GY+1.2,z+1.4],[x-2.6,GY+.6,z+2.3],[x-1.8,GY+.4,z+2.7]],.42,yel,24)}
  else if(i===0||i===4){// climbing arches and stepping domes
   for(const u of[-1,1]){const e=new THREE.Mesh(new THREE.TorusGeometry(1.1,.06,6,18,Math.PI),steel);e.position.set(x+u*.5,GY+.05,z);g.add(e)}for(let j=0;j<5;j++)rod(g,[x-.5+Math.cos(j*.6+.4)*1.1,GY+.05+Math.sin(j*.6+.4)*1.1,z-.01],[x+.5+Math.cos(j*.6+.4)*1.1,GY+.05+Math.sin(j*.6+.4)*1.1,z+.01],.04,yel);for(let j=0;j<4;j++)sph(g,.28,yel,x-3+j*.7,GY+.1,z+1.3+(j%2)*.5)}
  else for(let j=0;j<3;j++){const u=x-1.5+j*1.5,v=z+(j-1)*1.2;cyl(g,.06,.06,1.7,steel,u,GY+.85,v,8);box(g,.7,.06,.3,steel,u,GY+.5,v,false);rod(g,[u-.4,GY+1.5,v],[u+.4,GY+1.5,v],.035,steel)}
 });
 bake(g);nightLamps(site,L0)}
function buildSite(){if(siteBuilt)return;buildTown();reach();
 const ground=new THREE.Mesh(new THREE.PlaneGeometry(3000,3000),M('#a3aa92',{roughness:1}));ground.rotation.x=-Math.PI/2;ground.position.set(CEN.x,GY-1.2,CEN.z);site.add(ground);
grounds();
 siteBuilt=true;applyLighting();setTimeout(dayAhead,4000)}

