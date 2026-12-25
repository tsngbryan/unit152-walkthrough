/* ---------- UI ---------- */
function toast(t){const el=$('toast');el.textContent=t;el.style.display='block';clearTimeout(toast.t);toast.t=setTimeout(()=>el.style.display='none',2600)}
function hint(t){$('hint').textContent=t||(view==='first'?'WASD or arrows to walk, drag to look around, Shift to run.':roam?'Drag to move, or drag a wall to go up. Right-drag turns, scroll zooms.':view==='top'?'Drag to move, right-drag to turn, scroll to zoom.':editing?'Click to select, drag to move, Q and E rotate, Delete removes, F duplicates, Ctrl+Z undoes.':'Click the floor to walk there, or use WASD. Drag to move the view, right-drag to turn it.')}
function setView(v){if(v==='free'&&$('v-free').hidden&&!eventOn?.deck)v='top';const view0=view,free0=roam;hand.back=null;hand.home=false;if(v==='free'&&roam)return;const out=v==='free'?enterFree():null;roam=!!out;document.body.classList.toggle('roam',roam);if(roam&&editing)setEdit(false);view=roam?'top':v;v=view;document.body.classList.toggle('top',v==='top');document.body.classList.toggle('first',v==='first');pivot=null;reach();['third','first','top','free'].forEach(n=>$('v-'+n).classList.toggle('on',n===(roam?'free':v)));if(v==='top'){topCam.x=CEN.x;topCam.z=CEN.z;topCam.dist=Math.max(15,Math.min(40,7/(.466*innerWidth/innerHeight)));topCam.pitch=innerWidth<innerHeight?1.45:1.05;if(roam)Object.assign(topCam,out);else if(free0)topCam.yaw=0}if(v==='first'){player.fpPitch=REST}if(v==='third'&&view0==='first'){player.yaw=player.face}if(v==='third'&&view0!==v){arm.pitch=player.pitch+.25;arm.dist=player.dist*1.35;arm.yaw=player.yaw}hint();persistUI()}
function setWalls(m){wallMode=m;$('wallsg').querySelectorAll('button').forEach(b=>b.classList.toggle('on',b.dataset.w===m));persistUI()}
function cycleWalls(){setWalls({cut:'down',down:'up',up:'cut'}[wallMode]);toast('Walls: '+{cut:'cutaway',down:'down',up:'up'}[wallMode])}
/* real sun: position for Singapore, in the flat's frame (its bedroom side is turned 5 degrees from due south) */
function solar(date,min){const n=Math.round((Date.UTC(date.getFullYear(),date.getMonth(),date.getDate())-Date.UTC(date.getFullYear(),0,1))/864e5)+1,g=2*Math.PI/365*(n-1+(min/60-20)/24),
 eq=229.18*(.000075+.001868*Math.cos(g)-.032077*Math.sin(g)-.014615*Math.cos(2*g)-.040849*Math.sin(2*g)),
 de=.006918-.399912*Math.cos(g)+.070257*Math.sin(g)-.006758*Math.cos(2*g)+.000907*Math.sin(2*g)-.002697*Math.cos(3*g)+.00148*Math.sin(3*g),
 ha=((min+eq+4*103.85-480)/4-180)*D2R,la=1.32*D2R,al=Math.asin(Math.sin(la)*Math.sin(de)+Math.cos(la)*Math.cos(de)*Math.cos(ha)),
 az=Math.atan2(-Math.cos(de)*Math.sin(ha),Math.sin(de)*Math.cos(la)-Math.cos(de)*Math.sin(la)*Math.cos(ha));return{al,az:(az+2*Math.PI)%(2*Math.PI)}}
// blocks that can stand between the sun and the south windows: site plan position, width, depth, height above our floor, turn
// heights are measured from the ground, so a higher storey clears more of them
// the other block as rough boxes, only for working out its shade
const OTHER=B5?[[416,424,13,10,81,-5],[459,429,10,10,81,-5],[459,385,10,10,81,-5],[511,388,13,10,115,-5],[527,456,13,10,115,-40],[604,473,13,10,115,50],[574,508,13,10,115,50],[566,434,12,9,115,-40]]
 :[[335,540],[372,560],[290,568],[328,590],[385,615],[462,637],[492,605]].map(p=>[...p,13,11,112,-30]);
const BLOCKS=[...OTHER,...B5?[]:[[437,592,9,11,112,-30]],[300,240,24,12,36,-40],[262,282,24,12,36,-40],[224,324,24,12,36,-40],[186,366,24,12,36,-40],[148,408,24,12,36,-40],[110,450,24,12,36,-40]].map(([a,b,w,d,h,r])=>{const[x,z]=SPF(a,b);return{x,z,w,d,h,f:-(r+TILT)}});
let SUNBLK=[];
function sunBlocks(){const roof=u=>-groundAt(topOf(u)+1),all=[...BLOCKS];for(const u in UNIT)if(u!=unit){const t3=three(+u),[x,z]=onStorey(u,t3?4.9:6.24,4.6);all.push({x,z,w:t3?9.6:12,d:8,h:roof(u),f:UNIT[u][2]})}
 SUNBLK=all.map(b=>{const[x,z]=toHome(b.x,b.z),t=(b.f-UNIT[unit][2])*D2R*mir;return{x,z,w:b.w/2,d:b.d/2,h:b.h+GY,c:Math.cos(t),s:Math.sin(t)}})}
sunBlocks();
const facing=()=>['north','north-east','east','south-east','south','south-west','west','north-west'][Math.round(((mir>0?180:0)+tilt()+720)%360/45)%8];
function hides(x,z,dx,dz,t){for(const b of SUNBLK){const px=x-b.x,pz=z-b.z,ox=px*b.c+pz*b.s,oz=-px*b.s+pz*b.c,vx=dx*b.c+dz*b.s,vz=-dx*b.s+dz*b.c;let lo=0,hi=1e9;for(const[o,v,h]of[[ox,vx,b.w],[oz,vz,b.d]]){if(Math.abs(v)<1e-9){if(Math.abs(o)>h)hi=-1}else{const p=(-h-o)/v,q=(h-o)/v;lo=Math.max(lo,Math.min(p,q));hi=Math.min(hi,Math.max(p,q))}}if(hi>lo&&lo>0&&lo*t<b.h-1.5)return true}return false}
let rsDate=new Date();
const dayStr=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0'),clock=m=>((Math.floor(m/60)+11)%12+1)+':'+String(m%60).padStart(2,'0')+(m<720?'am':'pm');
function drawTod(){$('todg').querySelectorAll('button').forEach(b=>b.classList.toggle('on',b.dataset.t===(evening?'eve':real?'real':'day')));$('sunbar').hidden=!real;$('sun').classList.toggle('on',real);$('sun').setAttribute('aria-pressed',real);$('rst').value=rsMin;$('rsd').value=rsDate.getMonth();$('rsm').textContent=rsDate.toLocaleDateString('en-GB',{day:'numeric',month:'short'})}
function setReal(on){litWas=null;real=on;if(evening)setEvening(false);else{drawTod();applyLighting();persistUI()}}
function setEvening(on){litWas=null;evening=on;if(on)real=false;drawTod();applyLighting();persistUI()}
function toggleEvening(){setEvening(!evening)}
function setEdit(on){if(on&&VISIT)return;if(on&&playing)setMode(false);if(on&&roam)setView('top');editing=on;document.body.classList.toggle('edit',on);if(on&&tab!=='furniture'){tabWas=tab;tab='furniture'}else if(!on&&tab==='furniture')tab=tabWas;if(on){curCat='';if(inRoom<0)inRoom=roomHere();drawCats();drawUndo()}if(!on){setShop(false);closeWheel();inRoom=-1;select(null);placing=null;standClear();if(fromPlay)setMode(true)}if(on&&document.body.classList.contains('narrow'))setDrawer(false);else setDrawer(document.body.classList.contains('drawer'));hint()}
// the menu: one panel with tabs. Furniture is the editing mode: its tab only shows the row of tabs, the pieces lie along the bottom
let tab='designs',tabWas='designs';
// the Designs and Rooms tabs fold: one part of each is open at a time
const folds={designs:'plans',custom:'layoutf',share:''};
function openFold(f,t=f?document.querySelector(`.fold[data-f=${f}]`).closest('section').dataset.pane:tab){folds[t]=f;document.querySelectorAll(`[data-pane=${t}] .fold`).forEach(b=>{const on=b.dataset.f===f;b.classList.toggle('open',on);b.setAttribute('aria-expanded',on)});showColours();if(f==='floors')drawFloors()}
// parts where the home should stay in view while choosing
const showColours=()=>document.body.classList.toggle('colours',document.body.classList.contains('drawer')&&['colours','floors','lights','kitchenf','altarf'].includes(folds[tab]));
document.querySelectorAll('.fold').forEach(b=>b.onclick=()=>{openFold(folds[tab]===b.dataset.f?'':b.dataset.f,tab);drawPics();b.scrollIntoView({block:'nearest'})});
// a name that says what it is, for when none is typed
function copyName(){const l=saved.map(d=>d.name),b=(state.name.replace(/ in [^,]+$| \d+$/,'')+' in '+PAL().n).slice(0,54);let n=b,i=2;while(l.includes(n))n=b+' '+i++;return n}
// friends are a part of the Share tab: 'hood' opens it there
const hoodOpen=()=>document.body.classList.contains('drawer')&&tab==='share'&&folds.share==='hood';
function setDrawer(on,t){if(t==='hood'){t='share';openFold('hood')}if(t)tab=t;document.body.classList.toggle('drawer',on);$('tbtn').setAttribute('aria-expanded',String(on));$('tbtn').textContent=on?'✕':'☰';if(!on)openVers('');
 document.querySelectorAll('.tabs button').forEach(b=>b.classList.toggle('on',b.dataset.tab===tab));document.querySelectorAll('#side section').forEach(s=>s.classList.toggle('on',s.dataset.pane===tab));showColours();if(on){drawDesignTabs();drawPics()}if(on&&tab==='people')drawYou()}
$('tbtn').onclick=()=>setDrawer(!document.body.classList.contains('drawer'));
document.querySelector('.tabs').onclick=e=>{const t=e.target.closest('button')?.dataset.tab;if(!t)return;if(t==='furniture')return setEdit(true);if(editing){fromPlay=false;setEdit(false)}
 // Experience starts with the tap; the two tabs that change the home lead back to Design
 if(t==='play'&&!playing)return setMode(true);if(playing&&(t==='designs'||t==='custom'))setMode(false);setDrawer(true,t)};
$('ctr').onclick=recenter;$('fov').oninput=e=>{wideFov=+e.target.value;if(view!=='first')setView('first')};$('fov').onchange=()=>persistUI();$('v-third').onclick=()=>setView('third');$('v-first').onclick=()=>setView('first');$('v-top').onclick=()=>setView('top');$('v-free').onclick=()=>setView('free');
$('wallsg').onclick=e=>{const w=e.target.closest('button')?.dataset.w;if(w)setWalls(w)};
$('todg').onclick=e=>{const t=e.target.closest('button')?.dataset.t;if(t==='real')setReal(true);else if(t){real=false;setEvening(t==='eve')}};
$('rst').oninput=e=>{rsMin=+e.target.value;applyLighting()};$('rst').onchange=persistUI;$('rsd').oninput=e=>{rsDate=new Date(rsDate.getFullYear(),+e.target.value,21);applyLighting();drawTod()};$('rsd').onchange=persistUI;
$('sun').onclick=()=>{if(real){real=false;setEvening(false)}else setReal(true)};
$('buildx').onclick=()=>setEdit(false);$('undo').onclick=undo;$('redo').onclick=redo;$('wire').onclick=()=>{showWire=!showWire;$('wire').classList.toggle('on',showWire)};
// the People tab: your avatar, then pets and people who live here. A tap adds one, another tap chooses it for the sliders below, the cross takes it out
const face=([k,w])=>`<div class="one"><button data-who="${k}" aria-label="${w.n}" title="${w.n}"><img src="people/${k}.webp" alt="" width="54" height="72" loading="lazy"><small class="mb"></small></button><button class="x" data-off="${k}" aria-label="Take out: ${w.n}" title="Take out" hidden>✕</button></div>`,PET={cat:'cat',dog:'poodle'};let kinOpen='';
$('whog').innerHTML=Object.entries(WHO).filter(([,w])=>!w.p&&!w.you).map(face).join('');
$('kinds').innerHTML=Object.keys(PET).map(p=>`<button data-pet="${p}" aria-expanded="false"><img alt="" width="54" height="72"><small class="mb">${p==='cat'?'Cats':'Dogs'}</small></button>`).join('');
// the size under each face, or a tick once it is on this device
function markPeople(){for(const b of document.querySelectorAll('#whog [data-who],#breeds [data-who]')){const t=toFetch(['people/'+b.dataset.who+'.bin']);b.lastChild.textContent=t||'✓ Ready';b.lastChild.classList.toggle('here',!t)}}
function drawWho(){if(chosen&&!livesHere(chosen))chosen='';drawYou();$('petsec').hidden=$('folksec').hidden=!!VISIT;$('castn').textContent=cast.length+' of '+MOST;
 for(const b of $('kinds').children){const p=b.dataset.pet,own=state.items.find(o=>o.t==='pet'+p);if(own)PET[p]=breed(own);b.firstChild.src=`people/${PET[p]}.webp`;b.classList.toggle('in',!!own);b.classList.toggle('open',kinOpen===p);b.setAttribute('aria-expanded',String(kinOpen===p))}
 if($('breeds').dataset.p!==kinOpen){$('breeds').dataset.p=kinOpen;$('breeds').innerHTML=kinOpen?Object.entries(WHO).filter(([,v])=>v.p===kinOpen).map(face).join(''):''}$('breeds').hidden=!kinOpen;
 document.querySelectorAll('#whog .one,#breeds .one').forEach(d=>{const k=d.firstChild.dataset.who,on=livesHere(k);d.firstChild.classList.toggle('in',on);d.firstChild.classList.toggle('on',k===chosen);d.firstChild.setAttribute('aria-pressed',String(on));d.lastChild.hidden=!on});
 markPeople();const A=$('adjust');A.hidden=!chosen;if(!chosen)return;const w=WHO[chosen],l=lookOf(chosen);$(w.p?'petsec':'folksec').append(A);$('adjn').textContent=w.n;$('wider').firstChild.textContent=w.p?'Chest':'Waist';drawFit();
 $('dyes').replaceChildren(...DYE.flatMap(([part,name,list],i)=>{if(part==='apron'&&chosen!=='cook'||w.p&&i||chosen==='baby'&&part==='legs')return[];const r=document.createElement('div'),t=document.createElement('span');r.className='dye';t.textContent=w.p?'Collar':name;r.append(t,...list.map((c,n)=>{const b=document.createElement('button');b.style.background=c;b.className=l[i+2]===n?'on':'';b.setAttribute('aria-label',(w.p?'Collar':name)+' colour '+(n+1));b.onclick=()=>{l[i+2]=l[i+2]===n?-1:n;refit();drawWho()};return b}));return[r]}))}
const refit=()=>{const l=lookOf(chosen);if(person&&who===chosen)dress(person,l);const f=castIn.get(chosen)?.b;if(f)dress(f,l);for(const p of pals4.values())if(p.b&&p.k===chosen)dress(p.b,l);persistUI()};
// height and build of the chosen figure, both in cm
function drawFit(){const w=WHO[chosen],l=lookOf(chosen),[a,b]=girth(chosen,l).map(Math.round),c=waist(chosen,l);for(const k of['tall','talln']){$(k).min=w.lo||HI[0];$(k).max=w.hi||HI[1];$(k).value=l[0]||w.h}for(const k of['wide','widen']){$(k).min=a;$(k).max=b;$(k).value=c}}
const setTall=v=>{const w=WHO[chosen],l=lookOf(chosen);if(v)l[0]=Math.max(w.lo||HI[0],Math.min(w.hi||HI[1],Math.round(v)));refit();drawFit()},setWide=v=>{const l=lookOf(chosen);if(v)l[1]=buildOf(chosen,l,v);refit();drawFit()};
$('tall').oninput=$('talln').onchange=e=>setTall(+e.target.value);$('wide').oninput=$('widen').onchange=e=>setWide(+e.target.value);
$('talln').onkeydown=$('widen').onkeydown=e=>{if(e.key==='Enter')e.target.blur()};
$('whog').onclick=$('breeds').onclick=e=>{const b=e.target.closest('button')?.dataset;if(b?.off)return dropWho(b.off);if(!b?.who)return;if(!livesHere(b.who))return addWho(b.who);chosen=chosen===b.who?'':b.who;drawWho()};
$('kinds').onclick=e=>{const p=e.target.closest('button')?.dataset.pet;if(!p)return;kinOpen=kinOpen===p?'':p;drawWho()};
// the map of one block's homes, with the chosen one filled in
function drawHomes(el,b,sel){const w=WAYS[+b],T='text-anchor="middle" dominant-baseline="central" font-size="3.1" font-weight="700"',L=[[0,2.5],[4.1,2.5],[4.1,0],[9,0],[9,2],[10.7,2],[10.7,1.2],[12.4,1.2],[12.4,7.5],[9.3,7.5],[9.3,9.1],[0,9.1]],L3=[[0,2.9],[3.4,2.9],[3.4,.2],[6.6,.2],[6.6,1.9],[8.1,1.9],[8.1,1.2],[9.8,1.2],[9.8,7.5],[6.6,7.5],[6.6,8.8],[0,8.8]],
 sh=(n,p,c)=>`<g role="button" tabindex="0" data-u="${n}" aria-label="Unit ${n}" aria-pressed="${n===sel}" style="cursor:pointer"><polygon points="${p.map(q=>q.map(v=>v.toFixed(1)).join()).join(' ')}" fill="${n===sel?'var(--acc)':'var(--chip)'}" stroke="var(--soft)" stroke-width=".25" stroke-linejoin="round"/><text x="${c[0]}" y="${c[1]}" ${T} fill="${n===sel?'#fff':'currentColor'}">${n}</text></g>`;
 el.setAttribute('viewBox',b?'-2 -20 66 32':'-2 -13 66 45');
 el.innerHTML=[...w.DIAG?[w.DIAG]:[],w.LOB,w.LINK].map(o=>`<rect x="${-o.hl}" y="${-o.hw}" width="${o.hl*2}" height="${o.hw*2}" transform="translate(${o.x} ${o.z}) rotate(${o.a/D2R})" fill="var(--line)"/>`).join('')+w.HALL.map(([a,b,c,d])=>`<rect x="${a}" y="${b}" width="${c-a}" height="${d-b}" fill="var(--line)"/>`).join('')+Object.keys(UNITS[+b]).map(u=>sh(+u,(three(+u)?L3:L).map(q=>onStorey(u,...q)),onStorey(u,three(+u)?5:6.2,5.6))).join('')}
const drawStorey=()=>{$('mine').textContent='#'+String(storey).padStart(2,'0')+'-'+unit};
// first visit: tap your home on the map and set the storey. Later visits open where the last one ended
let welcoming=false,guest=false;
function welcome(again,pick){let b=pick?in125(pick[0]):again?B5:false,u=pick?pick[0]:again?unit:0,n=pick?pick[1]:again?storey:7;welcoming=!again;const w=$('hello');$('hx').hidden=!again;$('hx').onclick=()=>{w.hidden=true};w.hidden=false;const D=()=>{drawHomes($('hmap'),b,u);$('hblk').querySelectorAll('button').forEach(e=>e.classList.toggle('on',(e.dataset.b==='1')===b));const top=u?topOf(u):40;n=Math.min(n,top);$('hsty').max=top;$('hsty').value=n;$('hn').textContent=n;$('hgo').disabled=!u;$('hgo').textContent=u?'Open #'+String(n).padStart(2,'0')+'-'+u:'Tap your unit'};
 $('hblk').onclick=e=>{const t=e.target.closest('button');if(t){b=t.dataset.b==='1';u=0;D()}};$('hmap').onclick=e=>{const t=+e.target.closest('[data-u]')?.dataset.u;if(t){u=t;D()}};$('hmap').onkeydown=e=>{const t=+e.target.closest('[data-u]')?.dataset.u;if(t&&(e.key==='Enter'||e.key===' ')){e.preventDefault();u=t;D();$('hgo').focus()}};
 $('hsty').oninput=e=>{n=+e.target.value;D()};$('hgo').onclick=()=>{const first=welcoming;welcoming=false;w.hidden=true;if(first)firstTime.on=true;setUnit(u,n);if(!leaving){setStorey(n);drawStorey();persistUI();if(first)openScene()}};D()}
$('move').onclick=()=>{setDrawer(false);welcome(true)};
$('lbl').onclick=()=>{showLabels=!showLabels;$('lbl').classList.toggle('on',showLabels)};
$('minib').onclick=()=>{const off=!document.body.classList.toggle('nomini');$('minib').classList.toggle('on',off);persistUI()};
$('ctxb').onclick=()=>{showCtx=!showCtx;ctx.visible=site.visible=town.visible=showCtx;$('ctxb').classList.toggle('on',showCtx);if(showCtx)buildSurroundings()};
// catalogue
let curCat='';// 'Lighting' or 'Wiring' while the shop stands at that shelf
const thumbs=new Map();
// draws a scene into a corner of the canvas and copies it out before the next frame
function cornerPic(s,c,W,Hh,ground,light){const pr=renderer.getPixelRatio(),sz=renderer.getSize(new THREE.Vector2()),ex=renderer.toneMappingExposure,al=renderer.getClearAlpha(),at=[0,sz.y-Hh/pr,W/pr,Hh/pr];renderer.toneMappingExposure=light;renderer.setScissorTest(true);renderer.setViewport(...at);renderer.setScissor(...at);renderer.setClearColor(ground,1);envK.value=1;renderer.render(s,c);envK.value=1-Math.max(0,nightK);
 const cv=document.createElement('canvas');cv.width=W;cv.height=Hh;cv.getContext('2d').drawImage(canvas,0,0,W,Hh,0,0,W,Hh);renderer.setScissorTest(false);renderer.setViewport(0,0,sz.x,sz.y);renderer.setClearColor('#000',al);renderer.toneMappingExposure=ex;redraw=true;return cv.toDataURL('image/jpeg',.85)}
// a picture of each item, drawn by the same 3D engine into a corner of the canvas and copied out before the next frame
let tScene=null;const tCam=new THREE.PerspectiveCamera(28,4/3,.05,50);
function thumb(t,st,dye,big=1,fn){if(CAT[t]?.pet)return'people/'+(KINDS[t].includes(st)?st:BASEMIX[t])+'.webp';const k=state.pal+t+(st||'')+(dye||'')+(big>1?'big':'')+(fn||'');if(thumbs.has(k))return thumbs.get(k);const d=t.startsWith('set_')?SETPIC(t.slice(4)):CAT[t],p=PAL();
 if(!tScene){tScene=new THREE.Scene();tScene.environment=envTex;const l=new THREE.DirectionalLight('#fff',2.2);l.position.set(3,5,4);tScene.add(l,new THREE.HemisphereLight('#fff','#b9a890',1.1))}
 const g=new THREE.Group();{const o={t,x:1,z:1,s:3,y:1.5,...(st?{st}:{}),...(dye?{c:dye}:{}),...(fn?{fn}:{})};quiet=big<2;try{d.b(g,o,p,catColor(t,o,p))}finally{quiet=false}}tScene.add(g);const bb=new THREE.Box3().setFromObject(g),c=bb.getCenter(new THREE.Vector3()),R=bb.getSize(new THREE.Vector3()).length()/2,v=d.wall?new THREE.Vector3(.35,.18,1):d.ceil?new THREE.Vector3(.5,-.35,1):new THREE.Vector3(.75,.55,1);
 tCam.position.copy(c).add(v.normalize().multiplyScalar(R/Math.sin(14*D2R)*(t.startsWith('set_')?.68:.95)));tCam.lookAt(c);
 const u=cornerPic(tScene,tCam,168*big,126*big,isDark()?'#2c2825':'#ece5da',.8);tScene.remove(g);thumbs.set(k,u);return u}
const isDark=()=>getComputedStyle(document.documentElement).colorScheme.includes('dark')&&matchMedia('(prefers-color-scheme:dark)').matches||document.documentElement.dataset.theme==='dark';
function drawCount(){if(inRoom<0)return;const l=$('cat').children;if(l.length!==ownPieces(inRoom).length&&!(l.length===1&&l[0].className==='none'&&!ownPieces(inRoom).length))queueMicrotask(()=>{if(editing&&inRoom>=0)drawRoom()});else if([...l].some(d=>d.dataset.id&&d.dataset.k!==trayKey(findItem(d.dataset.id))))queueMicrotask(()=>{if(editing&&inRoom>=0){const at=$('cat').scrollLeft;drawRoom();$('cat').scrollLeft=at}});for(const d of l)d.classList.toggle('on',d.dataset.id===selected)}
// what the picture of a piece in the tray depends on
const trayKey=o=>o?[o.t,o.st,o.c,o.fn,state.pal].join():'';
// what stands in one room, each with its own bin
let inRoom=-1;const roomHere=()=>roomWith(view==='top'?{x:topCam.x,z:topCam.z,t:'rug'}:{x:player.x,z:player.z,t:'rug'});const roomWith=o=>{const a=(o.r||0)*D2R,q=CAT[o.t]?.wall?.2:0,x=o.x+Math.sin(a)*q,z=o.z+Math.cos(a)*q,i=roomIn1(x,z);if(i>=0)return i;let b=0,m=1e9;ROOMS.forEach((r,k)=>r.r.forEach(c=>{const d=Math.hypot(Math.max(X(c[0])-x,0,x-X(c[2])),Math.max(Z(c[1])-z,0,z-Z(c[3])));if(d<m){m=d;b=k}}));return b},ownPieces=i=>allItems().filter(o=>CAT[o.t]?.c&&roomWith(o)===i);
const BIN='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4.500 7h15M9.500 7V4.500h5V7M6.500 7l1 13h9l1-13M10.200 10.500v6M13.800 10.500v6"/></svg>';
function drawRoom(){$('cats').innerHTML=ROOMS.map((r,i)=>{const n=ownPieces(i).length;return n?`<button data-r="${i}" class="${i===inRoom?'on':''}">${r.n}</button>`:''}).join('');
 $('cat').innerHTML=ownPieces(inRoom).map(o=>`<div class="own${o.id===selected?' on':''}" data-id="${o.id}" data-k="${trayKey(o)}"><button data-id="${o.id}"><img src="${thumb(o.t,KINDS[o.t]?kind(PAL(),o.t,o):o.st,o.c,1,o.fn)}" alt="" draggable="false"><span>${KINDS[o.t]?calledOf(o.t,kind(PAL(),o.t,o)):CAT[o.t].n}</span></button><button class="bin" data-bin="${o.id}" aria-label="Remove ${CAT[o.t].n}">${BIN}</button></div>`).join('')||'<p class="none">Nothing here yet</p>'}
function drawCats(){if(editing){if(inRoom<0)inRoom=roomHere();drawRoom()}if(shopOn&&!carry)drawShop()}
$('cats').onclick=e=>{const r=e.target.closest('button')?.dataset.r;if(r===undefined)return;inRoom=+r;select(null);drawRoom();$('cat').scrollLeft=0;$('cats').querySelector('.on')?.scrollIntoView({inline:'center',block:'nearest'})};
// what stands in the room: a tap brings a piece into view, its bin removes it
$('cat').onclick=e=>{const b=e.target.closest('button');if(b?.dataset.bin){const o=findItem(b.dataset.bin);if(!o)return;const at=$('cat').scrollLeft;if(selected!==o.id)select(o.id,true);delSel();drawCats();$('cat').scrollLeft=at;return}const o=b&&findItem(b.dataset.id);if(o)o.id===selected?select(o.id):find3d(o)};
// a piece dragged out of the shop: `carry` holds what it is, and the piece itself once it is over the home
let carry=null,carried=false;
{const lift=e=>{const t=carry.t,d=CAT[t],up=e.pointerType==='touch'?46:0,at={clientX:e.clientX,clientY:e.clientY-up,shiftKey:e.shiftKey},on=document.elementFromPoint(e.clientX,Math.max(1,at.clientY))===canvas;let ok=false,o=carry.o;
  const img=$('carry');img.style.left=e.clientX+'px';img.style.top=e.clientY-(up?14:-30)+'px';
  if(on){if(!o)o={id:uid(),t,x:0,z:0,r:0,...(d.wall?{y:1.5}:{}),...(t.startsWith('art')?{s:Math.floor(Math.random()*1e5)}:{}),...wish(carry)};if(d.wall){const g=t==='curtain'&&pickWindow(at),h=!g&&pickWall(at);if(g)ok=onWindow(o,g);else if(h){placeWall(o,h.point,h.face.normal,true);if(t.startsWith('art'))o.y=1.55;ok=true}}else if(landing(o,at)){ok=indoors(o.x,o.z);if(d.bi)snapToWall(o)}}
  if(ok&&!carry.o){carry.o=o;putIn(o)}
  if(carry.o){if(t==='curtain'&&o.w!==carry.w){carry.w=o.w;unbuild(o.id);buildItem(o)}const g=objById.get(carry.o.id);if(ok)place(o);g.scale.setScalar(ok?1:.0001)}carry.ok=ok;img.style.display=ok?'none':'block'},
 drop=keep=>{if(!carry)return;const c=carry;carry=null;document.body.classList.remove('carrying');$('carry').style.display='none';if(!c.live)return;setTimeout(()=>carried=false,60);if(c.o){if(keep&&c.ok){pushUndo(c.before);saveChange();setShop(false,true);select(c.o.id)}else{takeOut(c.o);refreshColliders()}drawCount()}};
 // with a mouse any drag lifts a piece; on a touch screen a sideways drag or a short hold does, so that the shelf still scrolls
 const start=(e,b,w)=>{if(!b||e.button||carry)return;carry={...w,x:e.clientX,y:e.clientY,id:e.pointerId,b};if(e.pointerType==='touch'){const c=carry;setTimeout(()=>{if(carry===c&&!c.live)go(e)},380)}},
 go=e=>{if(!roomFor(carry.o?'':carry.t)){carry=null;return}carry.live=carried=true;carry.before=snapshot();placing=null;select(null);$('carry').src=shotOf(carry.t,carry.st);document.body.classList.add('carrying');navigator.vibrate?.(10);lift(e)};
 $('goods').addEventListener('pointerdown',e=>{const b=e.target.closest('button[data-t]');if(b)start(e,b,{t:b.dataset.t,st:b.dataset.st,c:trueC(b.dataset.t,b.dataset.st)})});
 $('pkimg').addEventListener('pointerdown',e=>start(e,e.target,{...wanted}));
 $('shop').addEventListener('touchmove',e=>{if(carry?.live)e.preventDefault()},{passive:false});$('shop').addEventListener('contextmenu',e=>{if(carry)e.preventDefault()});
 addEventListener('pointermove',e=>{if(!carry||e.pointerId!==carry.id)return;if(!carry.live){const dx=e.clientX-carry.x,dy=e.clientY-carry.y;if(Math.hypot(dx,dy)<8)return;if(e.pointerType==='touch'&&Math.abs(dx)<Math.abs(dy)*1.6){if(Math.hypot(dx,dy)>12)carry=null;return}go(e);return}lift(e)});
 addEventListener('pointerup',e=>{if(carry&&e.pointerId===carry.id)drop(true)});addEventListener('pointercancel',e=>{if(carry&&e.pointerId===carry.id)drop(false)});addEventListener('keydown',e=>{if(e.code==='Escape')drop(false)})}
// designs, grouped by style
// each design as a small plan, coloured with its own palette and furniture
const planPics=new Map();
function planPic(pal,items,out=[]){const p=PALS[pal]||PALS.japandi,key=pal+out+JSON.stringify(items.map(o=>[o.t,o.x,o.z,o.r,o.c,o.w,o.d,o.st,o.fn]));if(planPics.has(key))return planPics.get(key);
 const k=320/13.1,cv=document.createElement('canvas');cv.width=320;cv.height=248;const x=cv.getContext('2d'),R=(a,b,c,d,f)=>{x.fillStyle=f;x.fillRect((X(a)+.1)*k,(Z(b)-.1)*k,(c-a)*S*k,(d-b)*S*k)};
 ROOMS.forEach((r,i)=>r.r.forEach(q=>R(...q,floorTone(i,items)||(r.f==='wood'?p.floor:r.f==='conc'?'#b9b4ad':p[r.f]))));
 [...items].sort((a,b)=>(CAT[b.t]?.flat||0)-(CAT[a.t]?.flat||0)).forEach(o=>{const d=CAT[o.t];if(!d||d.e||d.ceil||d.wall&&o.t!=='curtain')return;x.save();x.translate((o.x+.1)*k,(o.z-.1)*k);x.rotate(-(o.r||0)*D2R);x.fillStyle=catColor(o.t,o,p);if(o.t==='fwall'){fwDraw(x,o,k);x.restore();return}const z=size(o),w=z.w*k,h=(z.d||.12)*k;x.beginPath();x.roundRect(-w/2,-h/2,w,h,['coffeeR','rugR','side','plant','tall','lamp','pouf','bean'].includes(o.t)?w/2:3);x.fill();if(!d.flat){x.strokeStyle='#0003';x.stroke()}x.restore()});
 BASE.w.forEach(w=>{if(w.a<1&&!out.includes(w.g))R(...w.r,w.b<1.8?'#9cc3d6':shade(p.wall,.62))});const u=cv.toDataURL('image/png');if(planPics.size>40)planPics.clear();planPics.set(key,u);return u}
// the files a design or a piece would fetch. Every kind of piece is asked once; what is drawn by hand or painted needs none
const askFor=(l,p)=>{const g=new THREE.Group(),out=asking=new Set();try{for(const o of l){const d=CAT[o.t];if(!d||d.lk||d.e||o.t==='lit'||o.t==='floor'||d.c==='Art')continue;if(d.pet){out.add('people/'+kind(p,o.t,o)+'.bin');continue}g.clear();try{d.b(g,o,p,catColor(o.t,o,p))}catch(e){}}}finally{asking=null}return out};
const askedOf=new Map();function needs(pal,items){const p=PALS[pal]||PALS.japandi,one=new Map(items.map(o=>[o.t+'/'+(o.st||''),o])),k=pal+[...one.keys()];if(!askedOf.has(k)){if(askedOf.size>60)askedOf.clear();askedOf.set(k,askFor([...one.values()],p))}return askedOf.get(k)}
// under a card: how much a tap downloads, or a tick when it is all here
const weight=l=>{const t=toFetch(l);return`<small class="mb${t?'':' here'}">${t||'✓ Ready'}</small>`};
const order=()=>[...(live?['live']:[]),...THEMES.map(i=>'p'+i),...saved.map((d,i)=>'s'+i)];
function stepDesign(dir){const o=order(),i=o.indexOf(state.src),n=o[(i+dir+o.length)%o.length]||'p0';autoSave();openDesign(n)}
function openDesign(src){if(src==='live'){if(live)loadDesign(designOf(live.cur),'live')}else if(src[0]==='p')loadDesign(presetDesign(+src.slice(1)),src);else{const d=saved[+src.slice(1)];if(d)loadDesign(JSON.parse(JSON.stringify(d)),src)}}
// the first stretch of living-room wall that is long enough, has no window or door, and leaves room to stand in front
function altarSpot(w,d,fr=.65,any=false){const L=any?ROOMS.filter(r=>r.f==='wood').flatMap(r=>r.r):ROOMS[0].r,room=(x,z)=>L.some(q=>x>X(q[0])&&x<X(q[2])&&z>Z(q[1])&&z<Z(q[3])),bad=(a,b,c,e)=>colliders.some(q=>q[0]<c-.02&&q[2]>a+.02&&q[1]<e-.02&&q[3]>b+.02),door=THRESH.map(t=>[X(t[0]),Z(t[1]),X(t[2]),Z(t[3])]),T=[];
 wallMeshes.forEach(m=>{const q=m.userData.wall;if(q.a>.1||q.b<2.5)return;const[a,b,c,e]=m.userData.box;for(const[ax,n,at]of[['x',1,c],['x',-1,a],['z',1,e],['z',-1,b]]){const lo=ax==='x'?b:a,hi=ax==='x'?e:c;for(let t=lo+w/2;t<=hi-w/2+.001;t+=.08){const x=ax==='x'?at+n*(d/2+.012):t,z=ax==='x'?t:at+n*(d/2+.012);if(!room(x,z))continue;const hx=ax==='x'?d/2:w/2,hz=ax==='x'?w/2:d/2,fx=ax==='x'?n*fr:0,fz=ax==='z'?n*fr:0;if(bad(x-hx+(n>0&&ax==='x'?.02:0),z-hz+(n>0&&ax==='z'?.02:0),x+hx-(n<0&&ax==='x'?.02:0),z+hz-(n<0&&ax==='z'?.02:0)))continue;if(bad(Math.min(x-hx,x-hx+fx)+Math.abs(fx?.05:.1),Math.min(z-hz,z-hz+fz)+Math.abs(fz?.05:.1),Math.max(x+hx,x+hx+fx)-(fx?.05:.1),Math.max(z+hz,z+hz+fz)-(fz?.05:.1)))continue;
   const near=Math.min(...door.map(q=>Math.hypot(Math.max(q[0]-x-hx,x-hx-q[2],0),Math.max(q[1]-z-hz,z-hz-q[3],0))));if(near<.35)continue;const hang=state.items.some(o=>CAT[o.t]?.wall&&o.t!=='paint'&&Math.abs(o.x-x)<hx+(CAT[o.t].w||1)/2*Math.abs(Math.cos(o.r*D2R))&&Math.abs(o.z-z)<hz+(CAT[o.t].w||1)/2*Math.abs(Math.sin(o.r*D2R)));T.push({x:+x.toFixed(3),z:+z.toFixed(3),r:ax==='x'?90*n:n>0?0:180,v:(hang?5:0)+Math.hypot(x-X(START[0]),z-Z(START[1]))*.2+Math.min(t-lo-w/2,hi-w/2-t)})}}});return T.sort((a,b)=>a.v-b.v)[0]}
function setAltar(st){const before=snapshot(),o=state.items.find(q=>q.t==='altar');if(st==='off'){if(!o)return;pushUndo(before);state.items=state.items.filter(q=>q.t!=='altar');select(null);rebuildAll()}else if(o){pushUndo(before);o.st=st;rebuildOne(o)}else{if(!roomFor())return;let s=null,w=0,d=0;const Z4=[[1.2,.55],[1.05,.5],[.9,.5],[.8,.42]];for([w,d]of Z4)if(s=altarSpot(w,d)||altarSpot(w,d,.4))break;if(!s)for([w,d]of Z4)if(s=altarSpot(w,d,.5,true))break;if(!s){toast('No free wall. Move something first');return}const n={id:uid(),t:'altar',x:s.x,z:s.z,r:s.r,st,...(w<1.2?{w,d}:{})};pushUndo(before);putIn(n);refreshColliders();refreshLights()}persist();drawAltar()}
/* one tap turns a bedroom into something else. u runs from the wall across from the door towards the door side, v from the corridor side to the window */
const BEDS=R3?[{i:6,u:600,v:571,e:380,f:790,m:-1}]:[{i:6,u:375,v:547,e:585,f:800,m:1},{i:7,u:815,v:547,e:600,f:800,m:-1}];
const SETS={gym:{n:'Exercise',f:(W,D,I,O)=>[I('gmat',.95,D-1,90,{w:2.1,d:1.75}),I('prack',.76,D-1.02,90),I('tread',W-.46,D-1.05,180),I('dumb',.72,.27,0),I('ymat',1.36,.92,90),O('gmirror',0,.95,90,{w:.8})]},
 baby:{n:'Baby',f:(W,D,I,O)=>[I('rugR',W/2,D/2+.2,0,{w:1.5}),I('cot',.75,.42,0),I('chg',W-.3,1.62,-90),I('arm',.5,D-.62,118),I('toys',W-.72,D-.36,180),I('teddyb',.4,1.34,75),O('artSq',0,1.5,90,{y:1.6,s:51,st:'hills'}),O('artS',W,1.62,-90,{y:1.75,s:7,st:'circles'})]},
 nanny:{n:'Baby + nanny bed',f:(W,D,I,O)=>[I('rugR',W/2+.1,1.42,0,{w:1.2}),I('cot',.75,.42,0),I('chg',W-.3,1.5,-90),I('arm',.5,D/2-.19,90),I('bed',1.12,D-.66,90,{w:.95}),O('artS',W,1.5,-90,{y:1.75,s:7,st:'circles'})]},
 guest:{n:'Guest',f:(W,D,I,O)=>[I('rug',1.35,1.85,90,{w:1.9,d:2}),I('wardrobe',.77,.31,0,{w:1.4}),I('bed',1.12,1.85,90,{w:1.4}),I('night',.25,.865,90),I('plant',W-.3,D-.34,0),O('artW',0,1.85,90,{y:1.55,s:4,st:'waves'})]},
 study:{n:'Study',f:(W,D,I,O)=>[I('rugR',W/2,1.7,0,{w:1.5}),I('desk',W/2,D-.53,180,{w:1.6}),I('chair',W/2,D-1.15,0),I('shelf',.21,.55,90),I('shelf',.21,1.49,90),I('lounge',W-.5,Math.min(1.62,D-1.34),-100),I('lamp',W-.3,2.25,0),O('artS',W,1.6,-90,{y:1.6,s:63,st:'circles'})]},
 music:{n:'Music',f:(W,D,I,O)=>[I('piano',.56,.86,90),I('drums',W-.94,D-.93,180),I('amp',.18,Math.max(D-1.3,1.92),90),I('guitar',.3,D-.4,60),O('guitarw',W,1.2,-90,{st:'electric'}),O('guitarw',W,1.68,-90,{st:'bass'}),O('foam',0,.86,90,{y:1.75})]}};
let setRoom=0;const setItems=(k,b)=>{const m=b.m,at=(u,v)=>[X(b.u)+m*u,Z(b.v)+v],mk=wall=>(t,u,v,a,o={})=>{const[x,z]=at(u,v);return{t,x:+x.toFixed(3),z:+z.toFixed(3),r:a===180||!a?a:a*m,...(wall?{wall:1,snap:1,y:CAT[t].y0||1.55}:{}),...o}};return SETS[k].f((b.e-b.u)*S*m,(b.f-b.v)*S,mk(0),mk(1))};
// the design keeps its curtains, lights and wiring; everything else in that room makes way
function setTo(k){const b=BEDS[setRoom%BEDS.length],inR=o=>{const a=o.r*D2R,q=CAT[o.t]?.wall?.2:0;return roomIn1(o.x+Math.sin(a)*q,o.z+Math.cos(a)*q)===b.i};
 autoSave();pushUndo(snapshot());let altar=null;state.items=state.items.filter(o=>{const d=CAT[o.t];if(!d||d.e||d.lk||o.t==='lit'||o.t==='floor'||o.t==='curtain'||o.t==='paint'||!inR(o))return true;if(o.t==='altar')altar=o.st||'classic';return false}).concat(fresh(setItems(k,b)));
 select(null);const[x,z]=mid1(b.i);player.x=x;player.z=z;player.target=null;rebuildAll();if(altar){setAltar(altar);undoS.pop()}standClear();persist();setCalm();drawSets()}
function setOf(b){return Object.keys(SETS).find(k=>setItems(k,b).every(q=>CAT[q.t].wall||state.items.some(o=>o.t===q.t&&Math.abs(o.x-q.x)<.02&&Math.abs(o.z-q.z)<.02)))}
function drawSets(){const b=BEDS[setRoom%BEDS.length],on=setOf(b);
 $('setplan').hidden=BEDS.length<2;$('setplan').innerHTML=`<svg viewBox="${planBox()}">`+ROOMS.map((r,i)=>{const n=BEDS.findIndex(q=>q.i===i);return`<g ${n<0?'class="off"':`data-n="${n}" class="${BEDS[n]===b?'on':''}" role="button" tabindex="0" aria-label="${r.n}"`}>${roomRects(r)}</g>`}).join('')+'</svg>';
 $('sets').innerHTML=Object.entries(SETS).map(([k,v])=>`<button data-k="${k}" class="${on===k?'on':''}"><img src="${thumb('set_'+k)}" alt="">${v.n}${weight(needs(state.pal,setItems(k,b)))}</button>`).join('')}
$('sets').onclick=e=>{const k=e.target.closest('button')?.dataset.k;if(k)setTo(k)};$('setplan').onclick=e=>{const n=e.target.closest('[data-n]')?.dataset.n;if(n){setRoom=+n;drawSets()}};
// a small picture of the whole room, without its walls
const SETPIC=k=>({b:(g,o,p)=>{for(const q of SETS[k].f(210*S,253*S,(t,u,v,a,x={})=>({t,u,v,a,x}),()=>null)){if(!q)continue;const e=new THREE.Group();e.position.set(-q.v,0,q.u);e.rotation.y=(q.a-90)*D2R;g.add(e);const it={t:q.t,x:1,z:1,s:3,...q.x};CAT[q.t].b(e,it,p,catColor(q.t,it,p))}}});
const ALTARS={classic:'Classic',rosewood:'Rosewood',arch:'Arch niche',plain:'Open shelf'};
function drawAltar(){const o=state.items.find(q=>q.t==='altar'),k=o?kind(PAL(),'altar',o):'off';$('altar').innerHTML=`<button data-k="off" class="${k==='off'?'on':''}"><i>✕</i>None</button>`+Object.entries(ALTARS).map(([a,n])=>`<button data-k="${a}" class="${k===a?'on':''}"><img src="${thumb('altar',a)}" alt="">${n}</button>`).join('')}
$('altar').onclick=e=>{const k=e.target.closest('button')?.dataset.k;if(k)setAltar(k)};
// the pictures in the Style tab cost a small render each, so they are made when the tab is open
const drawPics=()=>{if(document.body.classList.contains('drawer')&&'lights'===folds[tab])drawLit();if(document.body.classList.contains('drawer')&&tab==='custom'){const f=folds.custom;if(f==='altarf')drawAltar();if(f==='sets')drawSets()}};
const drawLay=()=>{$('layouts').querySelectorAll('button').forEach(b=>b.classList.toggle('on',b.dataset.l===state.lay));$('curlay').textContent=LAYOUTS[state.lay]?.n||''};
function drawSide(){const strip=p=>`<i>${(p.set||[p.wall,p.floor,p.fab1,p.fab2,p.acc]).map(c=>`<b style="background:${c}"></b>`).join('')}</i>`;
 $('pals').innerHTML=Object.entries(MOODS).map(([m,l])=>`<h2>${m}</h2><div class="pals">${Object.keys(l).map(k=>`<button class="pal ${k===state.pal?'on':''}" data-p="${k}">${strip(PALS[k])}${PALS[k].n}</button>`).join('')}</div>`).join('');$('curpal').innerHTML=strip(PAL())+PAL().n;
 $('layouts').innerHTML=Object.entries(LAYOUTS).filter(([,l])=>l.n).map(([k,l])=>`<button data-l="${k}" class="${state.lay===k?'on':''}">${l.n}</button>`).join('');drawLay();
 openFold(folds.designs,'designs');openFold(folds.custom,'custom');drawFloors();
 $('kitchen').querySelectorAll('button').forEach(b=>{const on=b.dataset.k===state.kitchen;b.classList.toggle('on',on);if(on)$('curkit').textContent=b.textContent});
 drawPics();$('wallsg').querySelectorAll('button').forEach(b=>b.classList.toggle('on',b.dataset.w===wallMode));
 drawTod();
 drawReset();drawDesignTabs()}
function drawDesignTabs(){const card=(src,name,pal,items,ed,out,pic)=>`<button class="plan ${state.src===src?'on':''}" data-src="${src}"><img src="${pic||planPic(pal,items,out||[])}" alt=""><strong>${esc(name)}</strong>${weight(needs(pal,items))}${ed?'<em title="Edited"></em>':''}</button>`,cur=src=>state.src===src?state:null;
 $('curname').textContent=state.name;if(!document.body.classList.contains('drawer')||tab!=='designs')return;
 let h=live?`<h2>Together</h2><div class="plans">${(d=>card('live',d.name,d.pal,d.items,0))(cur('live')||designOf(live.cur))}</div>`:'';h+=saved.length?`<h2>My looks</h2><div class="plans">${saved.map((d,i)=>{return`<div style="position:relative">${card('s'+i,d.name,d.pal,d.items,!!cur('s'+i)&&isEdited(),d.out,d.pic).replace('class="plan','style="width:100%" class="plan')}<button class="x" data-delete="${i}" aria-label="Delete ${esc(d.name)}">✕</button></div>`}).join('')}</div><h2>Ready-made</h2>`:'<div style="height:10px"></div>';
 h+=`<div class="plans">${THEMES.map(i=>{const d=PRESETS[i],w=work['p'+i],q=cur('p'+i)||w||{pal:d.pal,items:[...STANDARD(R3),...LAYOUTS[d.lay].items]};return card('p'+i,d.name,q.pal,q.items,!!w)}).join('')}</div>`;
 $('dlist').innerHTML=h}
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
$('dlist').onclick=e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.src){autoSave();openDesign(b.dataset.src);openFold('floors');$('side').querySelector('section.on').scrollTop=0;return}
 if(b.dataset.delete){const i=+b.dataset.delete;if(b.dataset.sure){dropSaved(i);syncSaves();drawSide()}else{b.dataset.sure=1;b.textContent='Delete?'}}};
$('pals').onclick=e=>{const k=e.target.closest('button')?.dataset.p;if(!k||k===state.pal)return;autoSave();state.pal=k;applyPalette();drawSide();persist();setCalm()};
$('layouts').onclick=e=>{const k=e.target.closest('button')?.dataset.l;if(!k)return;autoSave();pushUndo(snapshot());state.items=[...fresh(LAYOUTS[k].items),...state.items.filter(o=>o.t==='floor'||isFixed(o))];state.lay=k;rebuildAll();persist();setCalm();drawSide();toast(LAYOUTS[k].n+' layout')};
const presetDesign=(i,orig)=>{const w=work['p'+i];const d=PRESETS[i];if(w&&!orig)return{lay:d.lay,...JSON.parse(JSON.stringify(w))};return{name:d.name,pal:d.pal,lay:d.lay,kitchen:d.kitchen||(R3?'open':'slide'),items:[...STANDARD(R3),...fresh(LAYOUTS[d.lay].items)]}};
$('dname').onkeydown=e=>{if(e.key==='Enter')$('save').click();if(e.key==='Escape')openVers('')};
// Save my version and Start over sit beside the views; each opens a small card, so one stray tap changes nothing
function openVers(k){for(const[b,c]of[['keepb','keep'],['overb','over']]){const on=c===k;$(c).hidden=!on;$(b).classList.toggle('on',on);$(b).setAttribute('aria-expanded',String(on))}document.body.classList.toggle('versing',!!k);
 if(k==='keep'){drawSaves();$('keep').scrollTop=0;if(my&&Date.now()-synced>3e4)syncSaves();$('dname').placeholder='e.g. '+copyName();if(!matchMedia('(pointer:coarse)').matches)$('dname').focus()}
 if(k==='over'){$('overn').textContent='Put “'+state.name+'” back to how '+(lookSaved()?'you saved it':'it first came')+'? Your changes stay in your saves.';$('reset').textContent=lookSaved()?'Back to my save':'Reset to original'}}
function drawReset(){const off=!isEdited();$('reset').disabled=off;$('overb').classList.toggle('off',off);if(off&&!$('over').hidden)openVers('')}
$('keepb').onclick=()=>openVers($('keep').hidden?'keep':'');
$('overb').onclick=()=>{if(!$('reset').disabled)return openVers($('over').hidden?'over':'');openVers('');state.src?.[0]==='p'||lookSaved()?toast('Nothing to undo yet, this is '+(lookSaved()?'your save':'the original')):openVers('keep')};
$('stay').onclick=()=>openVers('');
addEventListener('pointerdown',e=>{if(document.body.classList.contains('versing')&&!e.target.closest?.('#vers'))openVers('')},true);
$('reset').onclick=()=>{const q=lookSaved();if(!q&&!state.src?.startsWith('p'))return;const i=+state.src.slice(1);openVers('');autoSave(true);if(q){openDesign(state.src);toast('Back to “'+q.name+'”');return}delete work['p'+i];saveWork();loadDesign(presetDesign(i,true),'p'+i);toast('Back to the original '+PRESETS[i].name)};
$('kitchen').onclick=e=>{const k=e.target.closest('button')?.dataset.k;if(!k)return;state.kitchen=k;setKitchen(k);buildShell();refreshColliders();applyLighting();miniBase=null;drawSide();persist()};
