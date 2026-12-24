/* ---------- the week: a theme to furnish a corner for, votes between two corners, who is leading, and titles ---------- */
// the same order as app/week.js, which keeps places in these lists: add at the end
const WEEKLY=[['🌧️','Rainy day corner'],['📖','Reading nook'],['☕','Kopi corner'],['🪴','Indoor garden'],['💻','A desk to enjoy'],['🌙','Sleepy bedroom'],['🎲','Game night'],['🍜','Family dinner'],['🐾','Made for a pet'],['🎨','One bold colour'],['🧘','Quiet and bare'],['📻','Grandma’s living room']];
const TITLES1=['🏅 Top Decorator','❤️ Most Popular Design','🤝 Good Neighbour','⭐ Top Homemaker','🏡 Home of the Month','🌟 Homemaker of the Month'];
const weekNow=()=>Math.floor((today8()+3)/7);
let wk=null,wkMonth=false,wkPick=null;
/* a picture of one corner: its floor, the two walls behind it and its pieces, built aside and drawn once */
let cScene=null;const cCam=new THREE.PerspectiveCamera(30,4/3,.1,60),cornerPics=new Map();
const FLOORC={wood:p=>wood(p.floor),tile:p=>M(p.tile,{roughness:.4}),tile2:p=>M(p.tile2,{roughness:.4}),conc:()=>M('#b9b6b0',{roughness:.9})};
function cleanCorner(e){const r=e.r.map(q=>q.map(Number)),items=e.items.map(cleanItem).filter(o=>o&&!CAT[o.t]?.pet).slice(0,60);return{pal:own(PALS,e.pal)?e.pal:'japandi',f:own(FLOORC,e.f)?e.f:'wood',a:e.a&3,r,items}}
function cornerShot(e,W=480){W=Math.min(W,canvas.width>>2<<2);const k=JSON.stringify([e,W]);if(cornerPics.has(k))return cornerPics.get(k);const was=state.pal,p=PALS[e.pal],all=state.items;
 if(!cScene){cScene=new THREE.Scene();cScene.environment=envTex;const l=new THREE.DirectionalLight('#fff3df',1.9);l.position.set(4,7,3);cScene.add(l,new THREE.HemisphereLight('#fff','#c9b79c',1.25))}
 const g=new THREE.Group(),x0=Math.min(...e.r.map(q=>q[0])),z0=Math.min(...e.r.map(q=>q[1])),x1=Math.max(...e.r.map(q=>q[2])),z1=Math.max(...e.r.map(q=>q[3])),sx=e.a===1||e.a===2?-1:1,sz=e.a>1?-1:1,h=2.6,wall=M(p.wall,{roughness:.95});let u=null;
 // kept as short as a finally allows: the pieces read the palette and the list of the home on screen
 state.pal=e.pal;state.items=e.items;quiet=false;try{for(const q of e.r){const m=box(g,q[2]-q[0],.04,q[3]-q[1],FLOORC[e.f](p),(q[0]+q[2])/2,-.02,(q[1]+q[3])/2);m.receiveShadow=true}
  box(g,.08,h,z1-z0+.08,wall,sx>0?x0-.04:x1+.04,h/2,(z0+z1)/2);box(g,x1-x0+.08,h,.08,wall,(x0+x1)/2,h/2,sz>0?z0-.04:z1+.04);
  for(const o of e.items){const d=CAT[o.t],i=new THREE.Group();if(d.ceil&&!d.light)continue;d.b(i,o,p,catColor(o.t,o,p));stretch(i,o);i.position.set(o.x,baseY(o),o.z);i.rotation.y=(o.r||0)*D2R;
   // what hangs on the two walls left out for the view would float
   if(d.wall&&(sx>0?o.x>x1-.3:o.x<x0+.3)||d.wall&&(sz>0?o.z>z1-.3:o.z<z0+.3))continue;g.add(i)}
  cScene.add(g);const c=new THREE.Vector3((x0+x1)/2,.75,(z0+z1)/2),R=Math.hypot(x1-x0,z1-z0,1.6)/2,v=new THREE.Vector3(sx*.8,.72,sz*.8).normalize();cCam.position.copy(c).addScaledVector(v,R/Math.sin(15*D2R)*.86);cCam.lookAt(c);u=cornerPic(cScene,cCam,W,W*.75,'#ece5da',.86)}
 finally{state.pal=was;state.items=all;cScene.remove(g)}
 // while a model is on its way a plain shape stands in for it, so that picture is not kept
 if(!scanWait){if(cornerPics.size>30)cornerPics.clear();cornerPics.set(k,u)}return u}
// one corner of a room: what stands there and the floor under it. A long room gives two, split where the gap between its pieces is widest
function partsIn(i){const l=state.items.filter(o=>roomOf(o.x,o.z)===i&&!CAT[o.t]?.pet&&!CAT[o.t]?.e&&o.t!=='floor'&&o.t!=='lit');if(!l.length)return[];const span=k=>Math.max(...l.map(o=>o[k]))-Math.min(...l.map(o=>o[k])),k=span('x')>span('z')?'x':'z';if(span(k)<4||l.length<6)return[l];
 const s=[...l].sort((a,b)=>a[k]-b[k]);let at=0,gap=0;for(let j=Math.ceil(s.length*.25);j<=s.length*.75;j++){const d=s[j][k]-s[j-1][k];if(d>gap){gap=d;at=j}}return[s.slice(0,at),s.slice(at)]}
function cornerIn(i,a=0,part=0){const R=ROOMS[i],l=partsIn(i)[part]||[],m=.9,x0=Math.min(...l.map(o=>o.x))-m,x1=Math.max(...l.map(o=>o.x))+m,z0=Math.min(...l.map(o=>o.z))-m,z1=Math.max(...l.map(o=>o.z))+m;
 return{pal:state.pal,f:R.f,a,r:R.r.map(q=>[Math.max(x0,X(q[0])),Math.max(z0,Z(q[1])),Math.min(x1,X(q[2])),Math.min(z1,Z(q[3]))].map(v=>+v.toFixed(3))).filter(q=>q[2]-q[0]>.05&&q[3]-q[1]>.05),items:l.slice(0,60).map(({id,...o})=>o)}}
/* the page */
async function openWeek(on){$('week').hidden=!on;if(!on){wkPick=null;return}if(!wk)$('weekin').innerHTML='<p class="none">One moment</p>';try{wk=await home('week');drawWeek()}catch(e){toast(e.message);$('week').hidden=true}}
$('weekx').onclick=()=>openWeek(false);
const BOARDS=[['❤️','Most loved home'],['🤝','Good neighbour'],['⭐','Homemaker']];
function drawWeek(){const w=wk,[ic,nm]=WEEKLY[w.theme]||WEEKLY[0],days=w.days===1?'last day':w.days+' days left',box1=$('weekin');
 const mb=l=>{const t=toFetch(l);return t?`<small class="mb">👀 See both · ${t}</small>`:''},shot=(id,e,x='')=>`<button class="shot" data-w="${id}"${x} aria-label="A corner">${mb([...new Set(w.pair.flatMap(q=>[...needs(q.pal,q.items)]))])}</button>`;
 let h=`<section><div class="theme"><span>${ic}</span><div><b>${nm}</b><small>${days} · ${w.corners} ${w.corners===1?'corner':'corners'} in</small></div></div>`;
 if(wkPick!==null){const can=ROOMS.flatMap((r,i)=>partsIn(i).map((l,p)=>[i,p,l]));h+=typeof wkPick==='object'?`<div class="grp" style="margin-bottom:8px">Your corner</div><button class="shot" data-w="turn" aria-label="Turn it"></button><div class="grp"><button data-w="turn">↻ Turn</button><button data-w="send" class="go">Enter it</button><button data-w="rooms">Back</button></div>`:can.length?`<div class="rooms">${can.map(([i,p,l])=>`<button class="shot" data-w="room" data-n="${i}" data-p="${p}"><b>${partsIn(i).length<2?ROOMS[i].n:l.some(o=>o.t==='sofa')?'Living':l.some(o=>/^dining/.test(o.t))?'Dining':ROOMS[i].n}</b></button>`).join('')}</div>`:'<p class="none">Put some furniture in a room first</p>'}
 else h+=w.mine?`<button class="shot" style="margin-top:10px" data-w="again" aria-label="Your corner"></button><div class="grp"><button data-w="again">Change my corner</button><button data-w="withdraw">Take it out</button></div>`:`<div class="grp"><button data-w="again" class="go">Enter a corner of my home +${WORTH.enter} ⭐</button></div>`;
 h+='</section>';
 if(w.pair&&wkPick===null)h+=`<section><h3>Which one fits better?<em>${w.left} left today</em></h3><div class="two">${w.pair.map((e,i)=>shot('vote',e,` data-n="${i}"`)).join('')}</div><div class="grp"><button data-w="flag" data-n="0">⚑ First one breaks the rules</button><button data-w="flag" data-n="1">⚑ Second one</button></div></section>`;
 if(w.won.length)h+=`<section><h3>Wearing a title now</h3><div class="win">${w.won.map(q=>`<div>${faceOf(q.look)}<b>${esc(q.name)}</b><small>${TITLES1[q.kind]}</small></div>`).join('')}</div></section>`;
 if(w.titles.length)h+=`<section><h3>Over your head</h3><div class="grp">${w.titles.map(k=>`<button data-w="wear" data-n="${k}" class="${w.wear===k?'on':''}">${TITLES1[k]}</button>`).join('')}<button data-w="wear" data-n="-1" class="${w.wear<0?'on':''}">None</button></div></section>`;
 const B=wkMonth?w.month:w.week;h+=`<section><h3>Leading<em class="seg"><button data-w="wk" class="${wkMonth?'':'on'}">Week</button><button data-w="mo" class="${wkMonth?'on':''}">Month</button></em></h3>${BOARDS.map(([i,t],k)=>`<h3 style="margin-top:12px">${i} ${t}</h3>${B[k].top.map((q,j)=>`<div class="rank${q.me?' me':''}"><i>${j+1}</i>${faceOf(q.look)}<b>${esc(q.name)}</b><em>${q.n}</em></div>`).join('')||'<p class="none">Nobody yet</p>'}${B[k].me?`<div class="rank me"><i>${B[k].me.at}</i>${faceOf(my.look)}<b>${esc(my.name)}</b><em>${B[k].me.n}</em></div>`:''}`).join('')}</section>`;
 if(w.medals.length)h+=`<section><h3>Titles you have won</h3><div class="grp">${w.medals.map(([k,n])=>`<button disabled>${TITLES1[k]}${n>1?' × '+n:''}</button>`).join('')}</div></section>`;
 const top=$('week').scrollTop;box1.innerHTML=h;$('week').scrollTop=top;for(const i of box1.querySelectorAll('img[data-you]'))portrait('me',i.dataset.you.split(',').map(Number)).then(u=>{i.src=u}).catch(()=>{});shootWeek()}
// the pictures are drawn one per frame. One that still needs a download shows its size, and the tap fetches it
let shootQ=0;function shootWeek(){const run=++shootQ,l=[];
 for(const b of $('weekin').querySelectorAll('.shot')){const k=b.dataset.w,e=k==='vote'?wk.pair[b.dataset.n]:k==='room'?cornerIn(+b.dataset.n,0,+b.dataset.p):k==='turn'?cornerIn(wkPick.i,wkPick.a,wkPick.p):wk.mine;const c=cleanCorner(e);if(k==='vote'&&toFetch(needs(c.pal,c.items))&&!b.go&&!wkFetch)continue;l.push([b,c,k])}
 const next=()=>{if(run!==shootQ||$('week').hidden||!l.length)return;const[b,c,k]=l.shift();const im=b.querySelector('img')||b.appendChild(new Image());im.alt='';im.src=cornerShot(c,k==='room'?240:480);b.querySelector('.mb')?.remove();b.classList.add('seen');requestAnimationFrame(next)};next();
 if(l.length||wkFetch){clearTimeout(shootWeek.t);let n=0;const wait=()=>{if(run!==shootQ||$('week').hidden)return;if(scanWait&&n++<60){shootWeek.t=setTimeout(wait,500);return}if(n){wkFetch=false;shootWeek()}};shootWeek.t=setTimeout(wait,300)}}
let wkFetch=false;
$('weekin').onclick=async e=>{const b=e.target.closest('button');if(!b||b.disabled)return;const k=b.dataset.w,n=+b.dataset.n,post1=async(o,from)=>{const r=await home('week',o);wk=r;if(r.won)reward({...post,...r,waiting:post.waiting,finds:post.finds},from);drawWeek()};
 try{if(k==='wk'||k==='mo'){wkMonth=k==='mo';drawWeek()}else if(k==='again'||k==='rooms'){wkPick='rooms';drawWeek()}else if(k==='room'){wkPick={i:n,a:0,p:+b.dataset.p};drawWeek()}else if(k==='turn'){wkPick.a=(wkPick.a+1)%4;drawWeek()}
  else if(k==='send'){b.disabled=true;const o=cornerIn(wkPick.i,wkPick.a,wkPick.p);wkPick=null;await post1({enter:o},'Your corner is in')}
  else if(k==='withdraw'){if(!twice(b,'Tap again to take it out'))return;await post1({withdraw:true})}
  else if(k==='vote'){if(!b.classList.contains('seen')){wkFetch=true;shootWeek();return}b.disabled=true;await post1({yes:wk.pair[n].n,no:wk.pair[1-n].n},'Thanks for voting')}
  else if(k==='flag'){if(!twice(b,'Tap again to report'))return;await home('week',{flag:wk.pair[n].n});toast('Reported. Thank you.')}
  else if(k==='wear'){await home('wear',{kind:n});wk.wear=n;drawWeek()}}catch(x){toast(x.message);drawWeek()}};
