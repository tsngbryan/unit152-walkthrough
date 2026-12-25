/* ---------- two designs side by side ----------
   There are two homes in the scene, and one of them is `here`: the names the rest of the script uses (state, furn, shell, colliders and so on) point at it. moveTo(i) changes places.
   Between frames home 0 is always the one that is here. Only one home is visible while its half of the picture is drawn. Nothing is saved until somebody keeps one */
let duel=null;
const homeNow=()=>({state,WALLS,GLASS,THRESH,WALK,shell,furn,doorFrames,wallMeshes,glassMeshes,ceiling,colliders,floorMeshes,shellTex,trim,doorLeaves,clads,objById,autos,floorMats,shadeMs,lampLights,lits,halos,litKey,litMapKey,spins,litL,litDirty,mirList,room:roomMap.value,lit:litMap.value,shade:sun.shadow.map});
function beHome(h){({state,WALLS,GLASS,THRESH,WALK,shell,furn,doorFrames,wallMeshes,glassMeshes,ceiling,colliders,floorMeshes,shellTex,trim,doorLeaves,clads,objById,autos,floorMats,shadeMs,lampLights,lits,halos,litKey,litMapKey,spins,litL,litDirty,mirList}=h);roomMap.value=h.room;litMap.value=h.lit;sun.shadow.map=h.shade}
// an empty home, ready for buildHere()
function emptyHome(){const g=()=>{const q=new THREE.Group();scene.add(q);return q},px=v=>{const t=new THREE.DataTexture(new Uint8Array(v),1,1);t.needsUpdate=true;return t};
 return{state:{...state,items:[]},WALLS:[],GLASS:GLASS.slice(0,NB),THRESH:[],WALK,shell:g(),furn:g(),doorFrames:[],wallMeshes:[],glassMeshes:[],ceiling:null,colliders:[],floorMeshes:[],shellTex:[],trim:null,doorLeaves:[],clads:[],objById:new Map(),autos:new Map(),floorMats:new Map(),shadeMs:new Set(),lampLights:[],lits:new THREE.Group(),halos:null,litKey:'',litMapKey:'',spins:[],litL:[],litDirty:false,mirList:[],room:px([0,255,0,128]),lit:px([0,255,0,128]),shade:null}}
const showHere=on=>{for(const g of[shell,furn,lits,halos])if(g)g.visible=on};
function moveTo(i){if(i===duel.at)return;showHere(false);duel.homes[duel.at]=homeNow();duel.at=i;beHome(duel.homes[i]);duel.homes[i]=null;showHere(true);
 // the lamps change places only with as many others, so that no shader has to be made again
 if(lit3.lamps!==lampLights&&lit3.lamps.length===lampLights.length)putLights({...lit3,lamps:lampLights})}
// something every home needs: new scans, another time of day
function eachHome(f){f();if(!duel?.homes)return;moveTo(1);f();moveTo(0);joinWalls()}
function buildHere(d,src){Object.assign(state,{name:d.name,pal:d.pal,lay:d.lay||'',kitchen:d.kitchen||'slide',out:cleanOut(d.out),items:d.items.map(o=>({...o,id:o.id||uid()})),src});setKitchen(state.kitchen);buildShell();finishShell();rebuildAll();paintLight();glowHere()}
// gives back everything of the home that is here
function dropHere(){furn.children.forEach(unbake);dropWares(furn);[trim,...doorFrames,...glassMeshes,lits].forEach(unbake);for(const m of[...floorMeshes,...ceiling?ceiling.children:[]])m.geometry.dispose();for(const t of shellTex)t.dispose();for(const m of floorMats.values()){m.map.dispose();m.dispose()}for(const m of shadeMs)m.dispose();
 halos?.geometry.dispose();for(const g of[shell,furn,lits,halos])g?.removeFromParent();roomMap.value.dispose();litMap.value.dispose();sun.shadow.map?.dispose()}
// walking stops at the furniture of both
function joinWalls(){const a=duel.homes[1].colliders;colliders=[...colliders,...a]}

/* the picture: one above the other on an upright screen, next to each other on a wide one */
const BAR=56,duelTall=()=>innerHeight>innerWidth;
const duelHalf=(i,w=innerWidth,h=innerHeight)=>h>w?{x:0,y:i?(h+BAR)/2:0,w,h:(h-BAR)/2}:{x:i?w/2+1:0,y:0,w:w/2-1,h};
function duelAspect(w,h){if(!duel)return 0;const q=duelHalf(0,w,h);return q.w/q.h}
let duelT=0;
function drawDuel(){const now=performance.now(),dt=Math.min(.05,(now-duelT)/1000),W=innerWidth,Hh=innerHeight,gone=[avatar,marker,mate?.g,...[...pals4.values(),...castIn.values()].map(p=>p.g)].filter(g=>g?.visible);duelT=now;for(const g of gone)g.visible=false;const due=shadowsDue();renderer.setScissorTest(true);
 for(const i of[0,1]){if(i&&!duel.homes)break;if(duel.homes)moveTo(i);if(duel.wait[i])continue;if(i){cutaway(dt);glowHere()}const q=duelHalf(mir<0&&!duelTall()?1-i:i),y=Hh-q.y-q.h;renderer.setViewport(q.x,y,q.w,q.h);renderer.setScissor(q.x,y,q.w,q.h);renderer.shadowMap.needsUpdate=due||!sun.shadow.map;renderer.render(scene,camera)}
 if(duel.homes)moveTo(0);renderer.setScissorTest(false);renderer.setViewport(0,0,W,Hh);for(const g of gone)g.visible=true}

/* where to look from: the whole home, then room by room */
const duelStops=()=>[-1,...LIT_ROOMS.filter(i=>ROOMS[i].sz)];
function duelLook(){const i=duel.stop,a=duelAspect(innerWidth,innerHeight);$('dlname').textContent=i<0?'Whole home':ROOMS[i].n;$('dleye').disabled=i<0;$('dleye').classList.toggle('on',i>=0&&duel.eye);$('dleve').classList.toggle('on',dark());look3=null;player.target=null;
 if(i<0){setView('top');topCam.yaw=0;topCam.pitch=1.2;topCam.dist=Math.max(12.5,Math.min(40,7.7/(.466*a)));return}
 // passages belong to the room on paper, but nobody looks at a design from there
 const all=roomBox(i),wide=all.filter(q=>Math.min(q[2]-q[0],q[3]-q[1])>1.5),R=wide.length?wide:all,big=[0,1,2,3].map(k=>Math[k<2?'min':'max'](...R.map(q=>q[k]))),cx=(big[0]+big[2])/2,cz=(big[1]+big[3])/2,L=[];for(const q of R)for(let x=q[0]+.3;x<q[2]-.25;x+=.15)for(let z=q[1]+.3;z<q[3]-.25;z+=.15)if(!colliders.some(c=>inBox(x,z,c)))L.push([x,z,Math.hypot(x-cx,z-cz)]);
 L.sort((p,q)=>duel.eye?q[2]-p[2]:p[2]-q[2]);const[x,z]=L[0]||[cx,cz];player.x=x;player.z=z;player.face=duel.eye?Math.atan2(x-cx,z-cz):0;setView(duel.eye?'first':'third');
 player.yaw=0;player.pitch=.95;player.dist=Math.max(3.6,Math.min(maxDist(),Math.max((big[2]-big[0])/(.932*a),(big[3]-big[1])/.932)*1.15+.8));look3={x:cx,z:cz,px:x,pz:z,free:1}}
function duelStep(n){const l=duelStops();duel.stop=l[(l.indexOf(duel.stop)+n+l.length)%l.length];duelLook()}
function duelKey(e){const k=e.code;if(k==='Escape')$('dpick').hidden?endDuel():$('dpick').hidden=true;if(k==='KeyN'){toggleEvening();$('dleve').classList.toggle('on',dark())}if(k==='KeyV')$('dleye').click();if(k==='BracketLeft'||k==='BracketRight')duelStep(k==='BracketLeft'?-1:1);if(k.startsWith('Arrow')||k==='Space')e.preventDefault()}

/* the two designs. A choice is {src, d}: where it comes from and the design itself */
const duelOf=src=>src==='live'?designOf(live.cur):src[0]==='p'?presetDesign(+src.slice(1)):JSON.parse(JSON.stringify(saved[+src.slice(1)]));
const duelCards=()=>{const l=[];if(!order().includes(duel.was.src))l.push({src:duel.was.src,d:duel.was});for(const q of duel.sent||[])if(!q.src)l.push(q);return[...l,...order().map(src=>({src,d:src===duel.was.src?duel.was:duelOf(src)}))]};
const sameChoice=(p,q)=>p&&q&&(p.src?p.src===q.src:p.d===q.d);
function duelNames(){for(const i of[0,1]){const s=$('duel').children[i],q=duel.pick[i];s.querySelector('.who').textContent=q?.d.name||'';s.querySelector('img').src=q?cardOf(q.src,q.d.pal,q.d.items,q.d.out):''}}
// puts a design into one of the halves. Its plan stands in until the home is built and its shaders are ready
function duelSet(i,q){duel.pick[i]=q;duel.wait[i]=true;duelNames();const D=duel,s=$('duel').children[i],n=D.turn[i]=(D.turn[i]||0)+1;s.classList.add('wait');
 return new Promise(done=>setTimeout(()=>{if(duel!==D||D.turn[i]!==n)return done();
  if(!D.homes){D.at=0;D.homes=[null,emptyHome()];for(const g of['shell','furn'])D.homes[1][g].visible=false}
  moveTo(i);if(!(i===0&&q.d===D.was&&state===D.mine)){if(state===D.mine)state={...state};buildHere(q.d,q.src)}for(const m of mirList)m.material.uniforms.on.value=0;buildShaders();moveTo(0);refreshColliders();joinWalls();
  whenBuilt(()=>{if(duel===D&&D.turn[i]===n){D.wait[i]=false;s.classList.remove('wait')}done()})},40))}
async function startDuel(sent){if(duel||VISIT||making||unboxing)return;beHuman();if(editing)setEdit(false);if(measuring)setMeasure(false);if(roam)setView('third');setDrawer(false);select(null);placing=null;letGo();
 const lamps=lampLayer;lampLayer=false;const was={...curDesign(),src:state.src};
 duel={was,mine:state,at:0,homes:null,pick:[],wait:[false,true],turn:[],stop:-1,eye:false,sent,lamps,back:{view,player:{x:player.x,z:player.z,face:player.face,yaw:player.yaw,pitch:player.pitch,dist:player.dist,fpPitch:player.fpPitch},top:{...topCam},evening,real}};
 for(const m of mirList)m.material.uniforms.on.value=0;document.body.classList.add('duel');$('duel').hidden=false;$('dpick').hidden=true;lastSize='';resize();
 // the other half starts with a design that is already on this device, when there is one
 const a=sent?.[0]||{src:was.src,d:was},l=order(),b=sent?.[1]||{src:l.find(q=>{const c=q!==was.src&&duelOf(q);return c&&c.items.length&&!toFetch(needs(c.pal,c.items))})||l[(l.indexOf(was.src)+1)%l.length]};b.d||=duelOf(b.src);duel.pick=[a,b];duelLook();if(sent)await duelSet(0,a);else duelNames();await duelSet(1,b);if(duel&&!sent)openPicks(1)}
// closes the comparison; keep is the half that stays, or nothing to go back to how it was
function endDuel(keep){if(!duel)return;const D=duel,q=keep===undefined?null:D.pick[keep],same=!q||q.d===D.was||q.src&&q.src===D.was.src;
 if(D.homes){const at=keep??[0,1].find(i=>D.pick[i].d===D.was)??0;moveTo(at?0:1);dropHere();D.at=at?0:1;const h=D.homes[at];beHome(h);showHere(true);if(lit3.lamps!==lampLights&&lit3.lamps.length===lampLights.length)putLights({...lit3,lamps:lampLights})}
 duel=null;for(const g of[mate?.g])if(g)g.visible=false;document.body.classList.remove('duel');$('duel').hidden=true;$('dpick').hidden=true;
 const o=D.back;evening=o.evening;real=o.real;drawTod();lampLayer=D.lamps;Object.assign(player,o.player);
 if(q&&!same){if(!D.was.src)keepCopy(D.was);else if(inSaves(D.was.src))addRoll(D.was,'');calm='';undoS=[];redoS=[];trimFinds()}
 else{if(state!==D.mine&&state.items!==D.mine.items){state=D.mine;setKitchen(state.kitchen);applyPalette()}else state=D.mine}
 setLights();applyLighting();refreshColliders();joinRooms();miniBase=null;lastSize='';resize();setView(o.view);Object.assign(topCam,o.top);standClear();drawSide();if(q)saveCurrent();persistUI();if(q)toast(state.name)}

/* choosing: a strip of plans */
let pickHalf=0;
function openPicks(i){pickHalf=i;const p=$('dpick'),now=duel.pick[i],other=duel.pick[1-i];p.dataset.i=i;duel.cards=duelCards().filter(q=>!sameChoice(q,other));p.innerHTML=duel.cards.map((q,n)=>`<button data-n="${n}" class="${sameChoice(q,now)?'on':''}"><img src="${cardOf(q.src,q.d.pal,q.d.items,q.d.out)}" alt=""><b>${esc(q.d.name)}</b>${weight(needs(q.d.pal,q.d.items))}</button>`).join('');p.hidden=false;p.querySelector('.on')?.scrollIntoView({block:'nearest',inline:'center'})}
$('dpick').onclick=e=>{const b=e.target.closest('button');if(!b)return;$('dpick').hidden=true;const q=duel.cards[b.dataset.n];if(!sameChoice(q,duel.pick[pickHalf]))duelSet(pickHalf,q)};
$('duel').onclick=e=>{const b=e.target.closest('button'),i=+b?.closest('section')?.dataset.i;if(!b)return;if(b.className==='who'){if(!$('dpick').hidden&&pickHalf===i)$('dpick').hidden=true;else openPicks(i)}if(b.className==='keep'&&!duel.wait[i])endDuel(i)};
$('duelgo').onclick=()=>startDuel();$('dlx').onclick=()=>endDuel();$('dlprev').onclick=()=>duelStep(-1);$('dlnext').onclick=()=>duelStep(1);$('dleye').onclick=()=>{if(duel.stop<0)return;duel.eye=!duel.eye;duelLook()};
$('dleve').onclick=()=>{toggleEvening();$('dleve').classList.toggle('on',dark())};
canvas.addEventListener('pointerdown',()=>{if(duel)$('dpick').hidden=true});

/* a link that opens the same comparison somewhere else. Ready-made designs travel by name, own ones as seeds, all of it in the part of the address that never reaches the server */
const duelRef=q=>/^p\d+$/.test(q.src)&&!work[q.src]?q.src:{m:3,name:q.d.name,pal:q.d.pal,kitchen:q.d.kitchen,...(q.d.out?.length?{out:q.d.out}:{}),items:q.d.items.map(({id,...o})=>o)};
$('dlsend').onclick=async()=>{const url=location.origin+location.pathname+'#c='+await pack('DUO1-',{...(R3?{h:3}:{}),l:duel.pick.map(duelRef)})+'&h='+unit+'-'+storey;
 try{if(coarse&&navigator.share)await navigator.share({title:'Which one?',url});else{await navigator.clipboard.writeText(url);toast('Link copied')}}catch(e){if(e.name!=='AbortError')toast('This browser blocked the copy')}};
async function openDuel(){if(VISIT)return;const m=location.hash.match(/^#c=(DUO1-[\w-]+)&h=(\d{3})-(\d{1,2})$/);if(!m)return;const from=+m[2],fl=+m[3],clean=()=>history.replaceState(null,'',location.pathname);
 try{const o=await unpack('DUO1-',m[1]);if(!Array.isArray(o.l)||o.l.length!==2)throw Error('That link is damaged');
  // a newcomer lands in the sender's home; designs for a 3-room home can only be shown in one
  if(UNITS[+in125(from)][from]&&(guest||(o.h===3)!==R3)&&from!==unit){guest=false;setUnit(from,fl);if(leaving)return;setStorey(fl);drawStorey();persistUI()}
  clean();if((o.h===3)!==R3)throw Error('Those designs are for another kind of home');
  startDuel(o.l.map(q=>{if(typeof q==='string'){const i=/^p(\d+)$/.exec(q)?.[1];if(!PRESETS[i])throw Error('That link is damaged');return{src:work[q]?'':q,d:presetDesign(+i,true)}}return{src:'',d:cleanDesign({...q,...(R3?{h:3}:{})})}}))}
 catch(e){clean();toast(e.message)}}
addEventListener('hashchange',openDuel);
