/* ---------- seeds: a design packed into text. Reading one never trusts it: size is capped and every field is checked ---------- */
const b64=u=>{let s='';for(const c of u)s+=String.fromCharCode(c);return btoa(s).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'')};
async function pack(tag,o){const z=new Blob([JSON.stringify(o)]).stream().pipeThrough(new CompressionStream('deflate-raw'));return tag+b64(new Uint8Array(await new Response(z).arrayBuffer()))}
async function unpack(tag,t){t=t.replace(/\s+/g,'');if(!t.startsWith(tag)||t.length>120000||!/^[\w-]+$/.test(t))throw Error('That is not a code from this page');
 const b=Uint8Array.from(atob(t.slice(tag.length).replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0)),r=new Blob([b]).stream().pipeThrough(new DecompressionStream('deflate-raw')).getReader(),p=[];let n=0;
 try{for(;;){const{done,value}=await r.read();if(done)break;n+=value.length;if(n>400000){r.cancel();throw 0}p.push(value)}return JSON.parse(await new Blob(p).text())}catch(e){throw Error('That code is damaged or cut short')}}
const own=(o,k)=>typeof k==='string'&&Object.hasOwn(o,k),NUM={x:[-60,60],y:[-1,4],z:[-60,60],r:[-1e4,1e4],w:[.1,8],h:[.1,4],d:[.1,8],n:[1,12],s:[0,1e6],pl:[1,99999],ra:[1,5]};
function cleanItem(o){if(!o||typeof o!=='object'||!own(CAT,o.t))return null;const v={t:o.t,id:uid()};for(const k in NUM)if(typeof o[k]==='number'&&isFinite(o[k]))v[k]=Math.min(NUM[k][1],Math.max(NUM[k][0],o[k]));for(const k of['c','st','fn'])if(typeof o[k]==='string'&&/^(#[0-9a-f]{3,8}|[a-z0-9]{1,12})$/i.test(o[k]))v[k]=o[k];return 'x'in v&&'z'in v?v:null}
// a home stops taking pieces at 300; the rest is room for its floors and lights. A bigger design is opened in part, and says so
const KEEP_ITEMS=440;function cleanDesign(d){if(d?.items?.length>KEEP_ITEMS)setTimeout(toast,900,`Only the first ${KEEP_ITEMS} of ${d.items.length} pieces fit`);if(!d||!Array.isArray(d.items))throw Error('That is not a design');d=fit(d,d.h===3);return{m:3,...(d.h===3?{h:3}:{}),name:String(d.name||'Shared design').slice(0,60),pal:own(PALS,d.pal)?d.pal:'japandi',kitchen:['slide','solid','open'].includes(d.kitchen)?d.kitchen:'slide',...(cleanOut(d.out).length?{out:cleanOut(d.out)}:{}),items:d.items.slice(0,KEEP_ITEMS).map(cleanItem).filter(Boolean)}}
// a ready-made design that nobody changed travels by its name, which keeps the link short
const seedNow=()=>pack('HOME1-',{m:3,...(R3?{h:3}:{}),name:state.name,pal:state.pal,kitchen:state.kitchen,...(state.out.length?{out:state.out}:{}),items:state.items.map(({id,...o})=>o)});
$('copy').onclick=async()=>{const code=await seedNow();try{await navigator.clipboard.writeText(code);toast('Copied. Whoever opens it gets their own copy.')}catch(e){$('paste').value=code;$('paste').select();toast('Copy the code from the box below')}};
$('sendit').onclick=async()=>{const url=location.origin+location.pathname+'#s='+(/^p\d+$/.test(state.src)&&!work[state.src]?state.src:await seedNow())+'&h='+unit+'-'+storey;
 try{if(coarse&&navigator.share)await navigator.share({title:state.name,url});else{await navigator.clipboard.writeText(url);toast('Link copied')}}catch(e){if(e.name!=='AbortError')toast('This browser blocked the copy')}};
// a link with a design in it, all in the part of the address that never reaches the server. The design on the screen makes way as an automatic save
async function openSent(){if(VISIT)return;const m=location.hash.match(/^#s=(p\d{1,3}|HOME1-[\w-]+)&h=(\d{3})-(\d{1,2})$/);if(!m)return;const from=+m[2],fl=+m[3],h3=three(from),clean=()=>history.replaceState(null,'',location.pathname);
 try{// a newcomer lands in the sender's home; a design for a 3-room home can only be shown in one
  if(UNITS[+in125(from)][from]&&(guest||h3!==R3)&&from!==unit){guest=false;setUnit(from,fl);if(leaving)return;setStorey(fl);drawStorey();persistUI()}
  clean();const d=m[1][0]==='p'?PRESETS[+m[1].slice(1)]&&presetDesign(+m[1].slice(1),true):cleanDesign(await unpack('HOME1-',m[1]));if(!d)throw Error('That link is damaged');if((d.h===3)!==R3&&m[1][0]!=='p')throw Error('That design is for another kind of home');
  autoSave(true);loadDesign(d,m[1][0]==='p'&&!work[m[1]]?m[1]:'');toast('Your own copy of “'+state.name+'”')}
 catch(e){clean();toast(e.message)}}
addEventListener('hashchange',openSent);
$('import').onclick=async()=>{const t=$('paste').value.trim();try{const d=cleanDesign(t[0]==='{'&&t.length<4e5?JSON.parse(t):await unpack('HOME1-',t));if((d.h===3)!==R3){localStorage.setItem((R3?'unit152.':'unit152.3.')+'current.v2',JSON.stringify({...d,src:''}));setUnit(R3?(B5?138:152):(B5?136:150));return}autoSave(true);loadDesign(d,'');$('paste').value='';toast('Your own copy is loaded. Save it to keep it.')}catch(e){toast(e instanceof SyntaxError?'That code could not be read':e.message)}};
const fresh=items=>items.map(o=>({...o,id:uid()}));
function loadDesign(d,src){undoS=[];redoS=[];select(null);state.name=d.name;state.pal=d.pal;state.lay=d.lay||'';state.kitchen=d.kitchen||'slide';state.out=cleanOut(d.out);state.items=d.items.map(o=>({...o,id:o.id||uid()}));state.src=src;if(src!=='home')trimFinds();setKitchen(state.kitchen);applyPalette();bringPup();standClear();calmStart();drawSide();saveCurrent()}
function applyPalette(){joinRooms();matCache.clear();artCache.forEach(t=>t.dispose());artCache.clear();buildShell();finishShell();rebuildAll();applyLighting();miniBase=null;drawCats()}
try{if((localStorage.getItem('planner.mine')||'').length>2||localStorage.getItem('planner.key'))$('oldplan').hidden=false}catch(e){}
let work={};try{work=JSON.parse(localStorage.getItem(LS+'work')||'{}')||{};for(const k in work)work[k]=fit(work[k])}catch(e){}
const curDesign=()=>({m:3,name:state.name,pal:state.pal,lay:state.lay,kitchen:state.kitchen,out:[...state.out],items:JSON.parse(JSON.stringify(state.items))});
function saveCurrent(){if(VISIT)return;try{localStorage.setItem(LS+'current.v2',JSON.stringify({...curDesign(),src:state.src}))}catch(e){}}
function saveWork(){if(VISIT)return;try{localStorage.setItem(LS+'work',JSON.stringify(work))}catch(e){}}
// every change is kept with the design it was made in, so switching designs and coming back keeps it
function persist(){if(pup&&state.src?.[0]==='p'&&!state.items.some(o=>o.t==='petdog'))setPup(false);trimFinds();drawMeter();const d=curDesign();if(lookSaved()){drawReset();drawDesignTabs()}else if(state.src?.[0]==='p'){work[state.src]=d;saveWork();drawReset();drawDesignTabs()}else if(state.src==='home')keepHome();else if(state.src==='live'&&live){live.cur=docsOf(d);saveLive();clearTimeout(pushSoon);pushSoon=setTimeout(pushLive,350)}saveCurrent()}
function persistUI(){if(!VISIT&&!leaving&&!welcoming&&!duel&&!eventOn?.deck&&!eventOn?.film)try{localStorage.setItem('unit152.ui',JSON.stringify({view:roam?'free':hand.back?'top':view,fov:wideFov,who:stand?stand.who:who,self:lastSelf,looks,cast,storey:liftHome||storey,unit,evening:!litWas&&evening,real:litWas?litWas.real:real,rsMin,rsd:dayStr(rsDate),lamps:layWas,nomini:document.body.classList.contains('nomini'),mini:miniAt,doors:[...doorRest]}))}catch(e){}}
window.claude?.hot?.snapshot?.(()=>({r3:R3,b5:B5,cur:{m:3,name:state.name,pal:state.pal,kitchen:state.kitchen,out:state.out,items:state.items,src:state.src},player:{x:player.x,z:player.z,face:player.face},view,wallMode,evening,real,rsMin,rsd:dayStr(rsDate),editing}));

