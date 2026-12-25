/* ---------- the sun's path: an arc over the home, a small dial, and when sun comes in ---------- */
// where the sun stands on screen axes of the home, at length 1: x and z along the floor, y up
function sunDir(date,min){const{al,az}=solar(date,min),a=az-tilt()*D2R,c=Math.cos(al);return{al,x:Math.sin(a)*c,y:Math.sin(al),z:-Math.cos(a)*mir*c}}
// share of the south windows the sun reaches past the other blocks. 0 when it is down or on the corridor side
const SUNPTS=R3?[[720,688],[810,688],[230,790],[300,790],[460,790],[540,790]]:[[930,690],[1030,690],[690,800],[740,800],[450,800],[540,800],[220,800],[310,800]];
function sunShare(date,min){const q=sunDir(date,min),c=Math.hypot(q.x,q.z);if(q.al<=.01||q.z/c<=.02)return 0;const t=Math.tan(q.al);return SUNPTS.filter(p=>!hides(X(p[0]),Z(p[1]),q.x/c,q.z/c,t)).length/SUNPTS.length}
// share of the south windows' area where sun really comes in: past the other blocks, the hoods over the windows and the walls beside them
let sunIn3=null;
function sunIndoors(date,min){const q=sunDir(date,min),c=Math.hypot(q.x,q.z);if(q.al<=.01||q.z/c<=.02)return 0;
 if(!sunIn3){const box=(x1,y1,z1,x2,y2,z2)=>[[x1,y1,z1],[x2,y2,z2]],W=GLASS.filter(g=>g.n?.[1]===-1&&g.b-g.a>1),z0=Math.min(...W.map(g=>Z(g.r[1])));
  sunIn3={of:W.map(g=>{const x1=X(g.r[0]),x2=X(g.r[2]);return{x:(x1+x2)/2,z:Z(g.r[3]),pts:[.125,.375,.625,.875].flatMap(u=>[.125,.375,.625,.875].map(v=>[x1+(x2-x1)*u,g.a+(g.b-g.a)*v,Z(g.r[1])]))}}),
   by:[...WALLS.map(({r,a,b})=>box(X(r[0]),a,Z(r[1]),X(r[2]),b,Z(r[3]))),box(X(100),H+.05,Z(20),X(1150),H+.35,Z(870)),...W.map(g=>{const o=Z(g.r[3]);return box(X(g.r[0])-.15,g.b+.15,o,X(g.r[2])+.15,g.b+.25,o+.44)})].filter(b=>b[1][2]>z0-.05)}}
 const D=[q.x,q.y,q.z],t=Math.tan(q.al),shut=p=>sunIn3.by.some(([a,b])=>{let lo=.001,hi=9;for(let i=0;i<3;i++){const u=(a[i]-p[i])/D[i],v=(b[i]-p[i])/D[i];lo=Math.max(lo,Math.min(u,v));hi=Math.min(hi,Math.max(u,v))}return hi>lo});
 let n=0,all=0;for(const w of sunIn3.of){all+=w.pts.length;if(!hides(w.x,w.z,q.x/c,q.z/c,t))n+=w.pts.filter(p=>!shut(p)).length}n/=all;return n<.04?0:n}
const SUN0=390,SUN1=1170,SUNSTEP=10,on21=m=>new Date(rsDate.getFullYear(),m,21),sunDay1=d=>{const l=[];for(let m=SUN0;m<=SUN1;m+=SUNSTEP)l.push(sunIndoors(d,m));return l};
let sunYear=null,sunYearKey='',sunNow=null,sunNowKey='',arcs=null;
const sunHere=()=>[unit,GY,mir,tilt(),rsDate.getFullYear()].join();
// for one day: a yellow stretch for each time sun comes in, stronger when it reaches more windows
function sunStrip(l){const p=i=>((SUN0+(i-.5)*SUNSTEP)/1435*100).toFixed(2)+'%',s=['#0000 0'];let was=-1;l.forEach((v,i)=>{const q=v?v>.3?3:v>.15?2:1:0;if(q===was)return;if(was>=0)s.push(`${TINT[was]} ${p(i)}`);s.push(`${TINT[q]} ${p(i)}`);was=q});s.push(`${TINT[was]} ${p(l.length)}`,`#0000 ${p(l.length)}`);return`linear-gradient(90deg,${s})`}
const TINT=['#0000','#f7c948aa','#f5b52edd','#f2a100'],spell=m=>(m>=60?Math.floor(m/60)+' h ':'')+(m%60?m%60+' min':'');
function sunSpans(l){const s=[];l.forEach((v,i)=>{const a=SUN0+i*SUNSTEP;if(!v)return;const e=s.at(-1);e&&a-e[1]<=20?e[1]=a+SUNSTEP:s.push([a,a+SUNSTEP])});return s}
function drawSunPath(){if(!real){if(arcs)arcs.g.visible=false;return}const here=sunHere(),day=here+dayStr(rsDate);
 if(sunYearKey!==here){sunYearKey=here;sunYear=[...Array(12).keys()].map(m=>sunDay1(on21(m)).filter(Boolean).length*SUNSTEP);
  const top=Math.max(60,...sunYear);$('rsy').innerHTML=sunYear.map((v,m)=>`<rect x="${m*10+2}" width="6" y="${(20-Math.max(1.5,v/top*20)).toFixed(1)}" height="${Math.max(1.5,v/top*20).toFixed(1)}" rx="1"/>`).join('')}
 if(sunNowKey!==day){sunNowKey=day;sunNow=sunDay1(rsDate);$('rsi').style.background=sunStrip(sunNow);const n=sunNow.filter(Boolean).length*SUNSTEP,s=sunSpans(sunNow);$('rsh').innerHTML=n?`<b>☀ ${spell(n)}</b>${s.slice(0,3).map(q=>`<span>${clock(q[0])} to ${clock(q[1])}</span>`).join('')}`:`<b>No direct sun</b><span>through the ${facing()} windows</span>`}
 $('rsy').querySelectorAll('rect').forEach((r,m)=>r.classList.toggle('on',m===rsDate.getMonth()));drawDial();drawArcs(day)}
// seen from above, turned like the little map: the home in the middle, the horizon as the rim
function drawDial(){const cv=$('rsc'),x=cv.getContext('2d'),W=cv.width,R=W/2-15,C=W/2,at=q=>[C+q.x*mir*R,C+q.z*R],line=(d,w,c,gap)=>{x.setLineDash([.1,gap]);x.beginPath();let on=false;for(let m=330;m<=1230;m+=10){const q=sunDir(d,m);if(q.al<0){on=false;continue}on?x.lineTo(...at(q)):x.moveTo(...at(q));on=true}x.lineWidth=w;x.strokeStyle=c;x.stroke();x.setLineDash([])};
 x.clearRect(0,0,W,W);x.lineCap=x.lineJoin='round';x.beginPath();x.arc(C,C,R,0,7);x.fillStyle='#cfe3f0';x.fill();
 const F=WALK.slice(0,-1),k=R*.05,mx0=(Math.min(...F.map(q=>q[0]))+Math.max(...F.map(q=>q[2])))/2,mz0=(Math.min(...F.map(q=>q[1]))+Math.max(...F.map(q=>q[3])))/2;x.fillStyle='#fff';for(const[a,b,c,d]of F){const l=(a-mx0)*k*mir,r=(c-mx0)*k*mir;x.fillRect(C+Math.min(l,r)-1,C+(b-mz0)*k-1,Math.abs(r-l)+2,(d-b)*k+2)}
 line(on21(5),3.5,'#7d95a8',8);line(on21(11),3.5,'#7d95a8',8);line(rsDate,7.5,'#e98a15',13);
 const n=-tilt()*D2R,nx=Math.sin(n)*mir,nz=-Math.cos(n)*mir;x.fillStyle='#8f8579';x.font='bold 21px Manrope,sans-serif';x.textAlign='center';x.textBaseline='middle';x.fillText('N',C+nx*(R+3),C+nz*(R+3));
 const q=sunDir(rsDate,rsMin);if(q.al>0){const[a,b]=at(q);if(sunIndoors(rsDate,rsMin)){x.strokeStyle='#f2a100';x.lineWidth=3;x.setLineDash([5,6]);for(const p of[SUNPTS[0],SUNPTS.at(-1)]){x.beginPath();x.moveTo(a,b);x.lineTo(C+(X(p[0])-mx0)*k*mir,C+(Z(p[1])-mz0)*k);x.stroke()}x.setLineDash([])}x.beginPath();x.arc(a,b,11,0,7);x.fillStyle='#ffd257';x.fill();x.lineWidth=4;x.strokeStyle='#fff';x.stroke()}}
// the same arcs in the scene, on a dome of size 1 that placeArcs() sizes for each view
// drawn after the window glass, which would grey them out
const arcM=(c,o)=>new THREE.MeshBasicMaterial({color:c,transparent:true,depthWrite:false,opacity:o,fog:false,toneMapped:false});
// a dotted line: round dots of size r, evenly spaced along the sun's way that day
const DOTS=120,dotAt=new THREE.Matrix4();
function arcDots(im,d,r,gap){const l=[];for(let m=330;m<=1230;m+=15){const q=sunDir(d,m);if(q.al>0)l.push(new THREE.Vector3(q.x,q.y,q.z))}
 const c=new THREE.CatmullRomCurve3(l),n=Math.min(DOTS-1,Math.round(c.getLength()/gap));c.getSpacedPoints(n).forEach((p,i)=>im.setMatrixAt(i,dotAt.makeScale(r,r,r).setPosition(p)));im.count=n+1;im.instanceMatrix.needsUpdate=true}
function drawArcs(day){if(!arcs){const g=new THREE.Group(),pale=arcM('#ffffff',.75),dot=new THREE.SphereGeometry(1,10,8),mesh=m=>{const q=new THREE.InstancedMesh(dot,m,DOTS);q.frustumCulled=false;g.add(q);return q};arcs={g,ends:[mesh(pale),mesh(pale)],now:mesh(arcM('#f08c1a',.95)),ball:new THREE.Mesh(new THREE.SphereGeometry(.035,20,14),arcM('#ffd257',1)),key:'',day:''};g.add(arcs.ball);g.children.forEach((m,i)=>m.renderOrder=5+i);scene.add(g)}
 const here=sunHere();if(arcs.key!==here){arcs.key=here;for(const[i,m]of[[0,5],[1,11]])arcDots(arcs.ends[i],on21(m),.0055,.036)}if(arcs.day!==day){arcs.day=day;arcDots(arcs.now,rsDate,.0115,.044)}
 const q=sunDir(rsDate,rsMin);arcs.ball.position.set(q.x,q.y,q.z);arcs.ball.visible=q.al>0}
// Third person stands inside that dome, so there the dial does the job. First person sees it out in the sky, where other blocks hide it; from above it is a dome over the home
function placeArcs(){if(!arcs)return;const g=arcs.g;g.visible=real&&view!=='third'&&!editing&&!duel&&!eventOn&&!VISIT;if(!g.visible)return;if(view==='first'){g.position.copy(camera.position);g.scale.setScalar(240)}else{g.position.copy(CEN);g.scale.setScalar(roam?Math.max(6.5,arm.dist*.3):6.5)}}
