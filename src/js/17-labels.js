/* ---------- labels and minimap ---------- */
const labEls=ROOMS.map(r=>{const d=document.createElement('div');d.textContent=r.n;if(r.sz){const s=document.createElement('small');s.textContent=r.sz;d.append(s)}$('labels').append(d);return d});
const v3=new THREE.Vector3();
// names ride on the picture: placed by the GPU at fractions of a pixel from the camera of this very frame, so they never lag or shake
function pin(d,on,x,y,z){if(on){v3.set(x,y,z).project(camera);on=v3.z<1&&Math.abs(v3.x)<1.1&&Math.abs(v3.y)<1.1}if(d.shown!==on){d.shown=on;d.style.display=on?'block':'none'}if(on)d.style.transform=`translate3d(${((v3.x*mir+1)/2*innerWidth).toFixed(2)}px,${((1-v3.y)/2*innerHeight).toFixed(2)}px,0) translate(-50%,-50%)`}
// the free view names rooms only once the home is open and close
function drawLabels(){const on=showLabels&&view!=='first'&&!editing&&!measuring&&!(roam&&(free.whole>.02||arm.dist>34)),y=view==='top'?.1:2;ROOMS.forEach((r,i)=>pin(labEls[i],on&&!(roam&&arm.dist>22)&&(view!=='third'||!!r.sz),X(r.lab[0]),y,Z(r.lab[1])));
 ctxLabEls.forEach((d,i)=>{const l=CTX_LABELS[i];pin(d,on&&showCtx&&l.u!==unit&&!l.site&&ctxBuilt&&(view==='top'||Math.hypot(l.x-player.x,l.z-player.z)<=22),l.x,view==='top'?3.2:2.6,l.z)})}
const CTX_LABELS=[...READY.map(u=>({n:'Unit '+u,u})),...B5?[{n:'Common corridor',x:15,z:-.75},{n:'Staircase',x:3.6,z:-1.2},{n:'Staircase',x:42.15,z:2.7},{n:'Refuse chutes',x:44.3,z:.6},{n:'Lift lobby',x:43.6,z:-7.9}]
 :[{n:'Common corridor',x:17,z:-1},{n:'Staircase',x:21.95,z:-7.3},{n:'Refuse chutes',x:40.9,z:5.9},{n:'Lift lobby',x:47.52,z:6.05}],
 {n:B5?'Block 126A':'Block 125A',site:1,x:0,z:0,sp:B5?[515,430]:[390,590],y:GY+118},{n:'Multi-storey carpark',site:1,x:0,z:0,sp:[640,300],y:GY+24},{n:'Canal',site:1,x:0,z:0,sp:[420,120],y:GY},{n:'Expressway',site:1,x:0,z:0,sp:[700,30],y:GY+1},{n:'Playground',site:1,x:0,z:0,sp:[400,490],y:GY+2},{n:'Jalan Rajah',site:1,x:0,z:0,sp:[800,420],y:GY+1}];
const placeLabels=()=>CTX_LABELS.forEach(l=>{const b=l.b||=l.sp?SPF(...l.sp):l.u?onStorey(l.u,three(l.u)?4.9:6.24,4.6):[l.x,l.z];[l.x,l.z]=toHome(...b)});placeLabels();
const ctxLabEls=CTX_LABELS.map(l=>{const d=document.createElement('div');d.className='ctx';d.textContent=l.n;$('labels').append(d);return d});
const mc=$('mc'),mx=mc.getContext('2d');const mS=400/1040,mO=[100,20];
const mp=(x,y)=>[(x-mO[0])*mS,(y-mO[1])*mS];
let miniBase=null;
function drawMiniBase(){const c=document.createElement('canvas');c.width=400;c.height=314;const x=c.getContext('2d');const p=PAL();x.fillStyle=p.floor;ROOMS.forEach((r,i)=>r.r.forEach(([a,b,cc,d])=>{x.fillStyle=floorTone(i)||(r.f==='wood'?p.floor:'#cfcac2');const[u,v]=mp(a,b);x.fillRect(u,v,(cc-a)*mS,(d-b)*mS)}));x.fillStyle='#222';WALLS.forEach(w=>{if(w.a>1)return;const[a,b,cc,d]=w.r;const[u,v]=mp(a,b);x.fillStyle=w.b<1.8?'#7fb0c8':'#222';x.fillRect(u,v,(cc-a)*mS,(d-b)*mS)});miniBase=c}
let miniKey='';document.fonts?.ready.then(()=>miniKey='');
function drawMini(){if(document.body.classList.contains('nomini'))return;if(!miniBase){drawMiniBase();miniKey=''}
 const key=[player.x,player.z,player.face,view,topCam.yaw,player.yaw,mir,tilt()].join();if(key===miniKey)return;miniKey=key;mx.clearRect(0,0,400,314);mx.save();if(mir<0){mx.translate(400,0);mx.scale(-1,1)}mx.drawImage(miniBase,0,0);const px=player.x/S+OX,py=player.z/S+OY;const[u,v]=mp(px,py);mx.fillStyle='#c0532b';mx.beginPath();mx.arc(u,v,7,0,7);mx.fill();
 const ly=view==='first'?player.face:view==='top'?topCam.yaw:player.yaw;mx.strokeStyle='#c0532b';mx.lineWidth=3;mx.beginPath();mx.moveTo(u,v);mx.lineTo(u-Math.sin(ly)*22,v-Math.cos(ly)*22);mx.stroke();mx.restore();mx.save();mx.translate(376,26);mx.rotate((mir>0?-tilt():180-tilt())*D2R);mx.fillStyle='#c0532b';mx.beginPath();mx.moveTo(0,-20);mx.lineTo(7,-6);mx.lineTo(-7,-6);mx.fill();mx.restore();mx.fillStyle='#555';mx.font='bold 17px Manrope,sans-serif';mx.textAlign='center';mx.fillText('N',376,32)}
// the map can be dragged. Its place is kept as shares of the free room, so it holds when the window changes, and it always stays above the row of furniture
let miniAt=[1,1],miniDrag=null;
const miniRoom=()=>[Math.max(0,innerWidth-$('mini').offsetWidth-24),Math.max(0,innerHeight-$('mini').offsetHeight-24)];
function placeMini(){const m=$('mini');if(!m.offsetWidth)return;const[w,h]=miniRoom(),row=$('build'),top=row.offsetHeight?row.getBoundingClientRect().top-m.offsetHeight-8:1e9;
 m.style.right=m.style.bottom='auto';m.style.left=12+miniAt[0]*w+'px';m.style.top=Math.max(12,Math.min(12+miniAt[1]*h,top))+'px'}
{const m=$('mini'),seen=new ResizeObserver(placeMini);seen.observe(m);seen.observe($('build'));addEventListener('resize',placeMini);
 m.addEventListener('pointerdown',e=>{if(e.button||!e.isPrimary)return;const b=m.getBoundingClientRect();miniDrag={x:e.clientX,y:e.clientY,l:b.left,t:b.top,moved:false,on:true};e.target.setPointerCapture(e.pointerId)});
 m.addEventListener('pointermove',e=>{const d=miniDrag;if(!d?.on||!e.isPrimary)return;const x=e.clientX-d.x,y=e.clientY-d.y;if(!d.moved){if(Math.hypot(x,y)<6)return;d.moved=true;m.classList.add('held')}
  const[w,h]=miniRoom(),part=(n,of)=>of?Math.min(1,Math.max(0,(n-12)/of)):1;miniAt=[part(d.l+x,w),part(d.t+y,h)];placeMini()});
 const drop=()=>{const d=miniDrag;if(!d?.on)return;d.on=false;m.classList.remove('held');if(d.moved)persistUI()};for(const n of['pointerup','pointercancel'])m.addEventListener(n,drop)}
mc.addEventListener('click',e=>{if(miniDrag?.moved)return;const r=mc.getBoundingClientRect();const q=(e.clientX-r.left)/r.width,px=(mir<0?1-q:q)*400/mS+mO[0],py=(e.clientY-r.top)/r.height*314/mS+mO[1];const x=X(px),z=Z(py);if(inWalk(x,z)&&!hits(x,z)){player.x=x;player.z=z;player.target=null;topCam.x=x;topCam.z=z}else toast('Pick a spot inside a room')});

