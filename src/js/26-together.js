/* ---------- designing together: both phones hold the same design, only changed pieces travel ---------- */
// live.cur is what this phone shows, live.base what the server last agreed to. The private key stays in this browser and in the link
let live=null,pushSoon=0,sending=false,pressing=false,mate=null;const me=Array.from(crypto.getRandomValues(new Uint8Array(12)),b=>(b%36).toString(36)).join('');
try{const l=JSON.parse(localStorage.getItem(LS+'live')||'null');if(l&&/^[\w-]{32}$/.test(l.key)&&l.cur&&l.base)live=l}catch(e){}
function saveLive(){if(VISIT)return;try{live?localStorage.setItem(LS+'live',JSON.stringify(live)):localStorage.removeItem(LS+'live')}catch(e){}}
const tidy=(id,o)=>{const v=cleanItem(o);if(!v)return null;v.id=id;return v};
function docsOf(d){const m={'design/main':JSON.stringify({m:3,...(R3?{h:3}:{}),name:d.name,pal:d.pal,kitchen:d.kitchen,...(d.out?.length?{out:d.out}:{})})};for(const o of d.items){const v=tidy(o.id,o);if(v)m['item/'+o.id]=JSON.stringify(v)}return m}
function designOf(m){let main={};try{main=JSON.parse(m['design/main'])}catch(e){}const d=cleanDesign({...main,items:[]});d.items=Object.entries(m).filter(([k])=>k.startsWith('item/')).map(([k,v])=>JSON.parse(v));return d}
function fromServer(docs){const m={};for(const[k,v]of Object.entries(docs)){if(k==='design/main'){const d=cleanDesign({...v,items:[]});m[k]=JSON.stringify({...(v.m?{m:v.m}:{}),...(d.h?{h:3}:{}),name:d.name,pal:d.pal,kitchen:d.kitchen,...(d.out?.length?{out:d.out}:{})})}else if(/^item\/[a-z0-9]{1,24}$/.test(k)){const o=tidy(k.slice(5),v);if(o)m[k]=JSON.stringify(o)}}return m}
function fitMap(m){let d={};try{d=JSON.parse(m['design/main'])}catch(e){}if(d.m>=3)return m;const n={'design/main':JSON.stringify({...d,m:3})};for(const o of withFixtures(Object.keys(m).filter(k=>k!=='design/main').map(k=>{const o=JSON.parse(m[k]);return d.m===2?o:fitItem(o)}),d.h===3||R3))n['item/'+o.id]=JSON.stringify(tidy(o.id,o));return n}
if(live)live.cur=fitMap(live.cur);
async function call(path,body,key,method='POST'){const r=await fetch('./api/'+path,{method,headers:{'Content-Type':'application/json',...(key?{'x-plan':key}:{})},body:body&&JSON.stringify(body)});const j=await r.json().catch(()=>({}));if(!r.ok||j.gone){const e=Error(j.error||'Could not connect');e.code=j.gone?404:r.status;throw e}return j}
const changes=()=>{const set={},del=[];for(const k in live.cur)if(live.cur[k]!==live.base[k])set[k]=live.cur[k];for(const k in live.base)if(!(k in live.cur))del.push(k);return{set,del,any:del.length||Object.keys(set).length}};
async function pushLive(){if(!live||sending)return;const l=live,c=changes();if(!c.any)return;sending=true;
 try{const r=await call('edit',{set:Object.fromEntries(Object.entries(c.set).map(([k,v])=>[k,JSON.parse(v)])),del:c.del},l.key);Object.assign(l.base,c.set);c.del.forEach(k=>delete l.base[k]);if(r.rev===l.rev+1)l.rev=r.rev;if(live===l)saveLive()}
 catch(e){if(e.code===404&&live===l)closeLive('The shared design was ended. Your copy is under Home Themes.')}finally{sending=false}}
// a partner's change replaces only the pieces this phone has not touched since
function takeIn(docs){const got=fromServer(docs),undoFix=[];let main=false,items=false;
 for(const k of new Set([...Object.keys(live.base),...Object.keys(got)])){const was=live.base[k],now=got[k];if(was===now)continue;const mine=live.cur[k]===was;if(now===undefined)delete live.base[k];else live.base[k]=now;
  if(!mine)continue;if(now===undefined)delete live.cur[k];else live.cur[k]=now;if(k==='design/main')main=true;else{items=true;undoFix.push([k.slice(5),now])}}
 if(main)live.cur=fitMap(live.cur);if((main||items)&&state.src==='live'){const d=designOf(live.cur);state.items=d.items;
  const fix=t=>{const[was,out,lay]=JSON.parse(t),m=new Map(was.map(o=>[o.id,o]));for(const[id,v]of undoFix)v===undefined?m.delete(id):m.set(id,JSON.parse(v));return JSON.stringify([[...m.values()],main?d.out||[]:out,lay])};undoS=undoS.map(fix);redoS=redoS.map(fix);
  if(main){state.name=d.name;state.pal=d.pal;state.kitchen=d.kitchen;state.out=cleanOut(d.out);setKitchen(d.kitchen);applyPalette()}else rebuildAll();
  const keep=selected;if(keep&&objById.has(keep))select(keep);miniBase=null;drawSide();saveCurrent()}
 saveLive()}
let syncing=false;
async function syncLive(){if(!live||syncing||sending||pressing||document.hidden||state.src!=='live')return;if(changes().any){pushLive();return}
 syncing=true;const l=live;try{const r=await call('sync',{rev:l.rev,me:{s:me,x:+player.x.toFixed(2),z:+player.z.toFixed(2),f:+player.face.toFixed(2),w:who,l:lookOf(who)}},l.key);
  if(live===l&&!sending&&!pressing){if(r.docs){takeIn(r.docs);l.rev=r.rev;saveLive()}showMate(r.others?.[0])}}
 catch(e){if(e.code===404&&live===l)closeLive('The shared design was ended. Your copy is under Home Themes.');else showMate(null)}finally{syncing=false}}
setInterval(syncLive,1000);
addEventListener('pointerdown',()=>pressing=true,true);for(const n of['pointerup','pointercancel'])addEventListener(n,()=>setTimeout(()=>pressing=false,60),true);
// the partner's figure walks to wherever they are in the flat
function showMate(o){if(!o||state.src!=='live'){if(mate)mate.g.visible=false;document.body.classList.remove('duo');return}document.body.classList.add('duo');
 if(!mate){mate={g:new THREE.Group(),t:0,x:o.x,z:o.z,f:o.f};mate.g.position.set(o.x,0,o.z);scene.add(mate.g)}else if(!mate.g.visible)mate.g.position.set(o.x,0,o.z);
 if(!mate.g.visible||!mate.w){for(let i=0;i<12&&Math.hypot(player.x-o.x,player.z-o.z)<.6;i++){const a=Math.random()*6.3;tryMove(Math.cos(a)*.3,Math.sin(a)*.3)}}
 Object.assign(mate,{x:o.x,z:o.z,f:o.f});mate.g.visible=true;const w=Object.hasOwn(WHO,o.w)?o.w:'man',l=isLook(o.l,w)?o.l:WHO[w].you?newYou(0):null,lk=JSON.stringify(l);if(mate.lk!==lk){mate.lk=lk;mate.l=l;if(mate.p&&mate.w===w&&l){if(mate.p.parts===partsOf(w,l))dress(mate.p,l);else mate.w=''}}if(mate.w!==w){mate.w=w;makePerson(w,l).then(p=>{if(!p||mate.w!==w)return;dress(p,mate.l||lookOf(w).map((v,i)=>i?i>1?-1:0:WHO[w].h||0));if(mate.p){mate.g.remove(mate.p.g);scrap(mate.p.g)}mate.p=p;mate.g.add(p.g)}).catch(()=>{mate.w=''})}}
function walkMate(dt){if(mate?.g.visible)pace(mate,dt)}
// a figure m {g, p, x, z, f, t} walks to the last place it was told
function pace(m,dt){const g=m.g,dx=m.x-g.position.x,dz=m.z-g.position.z,dd=Math.hypot(dx,dz),sp=dd<.03?0:dd>5?dd/dt:Math.min(4.4,Math.max(.6,dd*1.4)),st=Math.min(dd,sp*dt);if(dd){g.position.x+=dx/dd*st;g.position.z+=dz/dd*st}
 const f=dd>.15?Math.atan2(dx,dz):m.f,df=Math.atan2(Math.sin(f-g.rotation.y),Math.cos(f-g.rotation.y));g.rotation.y+=df*Math.min(1,dt*8);m.t+=dt*Math.min(sp,3)*3.6;stride(dt,Math.min(sp,3),m.p,m.t)}
