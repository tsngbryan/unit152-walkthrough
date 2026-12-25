/* ---------- a parcel for somebody without an account (app/doorstep.js): it comes once, waits at the door, and its piece stays a week or, with an account, for good ---------- */
// what this browser remembers: {w: wrapping} while it waits, {t: ticket, i: place in FINDS, u: until} once it is open, {done: 1} after that
let door={};try{const d=JSON.parse(localStorage.getItem('unit152.door')||'{}');if(d&&typeof d==='object')door=d}catch(e){}
const setDoor=d=>{door=d;if(!VISIT)try{localStorage.setItem('unit152.door',JSON.stringify(d))}catch(e){}},keepFinds=f=>{post.finds=f;if(!VISIT)try{localStorage.setItem('unit152.finds',JSON.stringify(f))}catch(e){}findShelf()};
// n:0 is this parcel; the server's own start at 1
const stepWait=()=>!my&&!VISIT&&state.src!=='live'&&Number.isInteger(door.w)?[{n:0,wrap:door.w}]:[],loanName=()=>calledOf(...FINDS[door.i]),onLoan=()=>!!door.t&&door.u>Date.now()&&!!FINDS[door.i];
function layDoor(){const w=stepWait();if(w.length||post.waiting.some(p=>p.n===0)){post.waiting=w;layStep()}}
// the piece goes back after its week
function loanOver(){setDoor({done:1});keepFinds([]);if(beyond(state.items).size)trimFinds('Your parcel piece has gone back');saveCurrent();drawNote()}
if(door.t&&!onLoan()){setDoor({done:1});post.finds=[];try{localStorage.setItem('unit152.finds','[]')}catch(e){}}
async function openDoor(){const r=await home('doorstep',{});setDoor({t:r.ticket,i:r.item,u:r.until});post.waiting=[];keepFinds([[r.item,1,[0,1,2,3,4].map(i=>+(i===r.tier-1))]]);layStep();return{...r,waiting:[],finds:post.finds}}
// a small note under the bar: once when the parcel comes, once after it is open. It never comes back by itself
let note='';const drawNote=()=>{const e=$('doorn');e.hidden=!note||!!my||(note==='loan'?!onLoan():!stepWait().length);if(!e.hidden)e.innerHTML=note==='loan'?`<img src="${asset(`shop/${FINDS[door.i].join('.')}.webp`)}" alt="" width="64" height="48"><div><b>${loanName()}</b><small>Yours for ${daysLeft()}</small></div><button data-a="keepit" class="go">Keep it</button><button data-a="x" aria-label="Not now">✕</button>`:'<span>📦</span><div><b>A parcel for you</b><small>At your front door</small></div><button data-a="open" class="go">Open</button><button data-a="x" aria-label="Not now">✕</button>'};
const daysLeft=()=>{const n=Math.max(1,Math.round((door.u-Date.now())/864e5));return n+(n===1?' day':' days')};
function showNote(k){note=k;clearTimeout(showNote.t);drawNote();if(k==='here')showNote.t=setTimeout(()=>{if(note==='here')showNote('')},20000)}
$('doorn').onclick=e=>{const a=e.target.closest('button')?.dataset.a;if(!a)return;showNote('');if(a==='open')openParcel(0);else if(a==='keepit')openJoin(door.t)};
// it comes after a while of looking around or decorating, and never in the middle of something
let upFor=0,busyHands=()=>editing||placing||measuring||making||unboxing||duel||eventOn||roam||!$('hello').hidden||document.body.classList.contains('drawer');
setInterval(()=>{if(document.hidden||VISIT||$('hoodt').hidden)return;if(my){if(!door.done&&!door.t)setDoor({done:1});return}if(door.t&&!onLoan())return loanOver();upFor+=5;
 if(door.done||door.t)return;if(Number.isInteger(door.w)){if(!post.waiting.length)layDoor();return}
 // somebody who had an account here, or holds an invitation, gets parcels of their own
 if(joinCode||homeRev()||post.finds.length||state.src==='live')return;if(upFor<(undoS.length>2?45:120)||busyHands())return;setDoor({w:Math.floor(Math.random()*WRAPPED.length)});layDoor();showNote('here')},5000);
// put up in the living room straight away and looked at, so that it is seen where it would live
function placeLoan(f){const o={id:uid(),t:f[0],st:f[1],x:0,z:0,r:0},there=atHome(o.t,o.st)[0];if(!there&&!roomFor(o.t))return;if(editing)setEdit(false);setDrawer(false);
 if(!there){const l=ROOMS.findIndex(r=>r.n.startsWith('Living')),q=ROOMS[l].r[0],a=player.yaw+.5,near={x:player.x-Math.sin(a)*1.4,z:player.z-Math.cos(a)*1.4},mid={x:X((q[0]+q[2])/2),z:Z((q[1]+q[3])/2)},was=snapshot();let s=roomIn1(near.x,near.z)===l&&floorSpot(o,near.x,near.z);if(!s||roomIn1(s.x,s.z)!==l)s=floorSpot(o,mid.x,mid.z);o.x=+s.x.toFixed(2);o.z=+s.z.toFixed(2);if(s.r)o.r=s.r;putIn(o);pushUndo(was);saveChange();standClear()}
 find3d(there||o);select(null);if(look3)look3.free=true;showNote('loan')}
const loanRow=()=>onLoan()?`<div class="who loan"><img src="${asset(`shop/${FINDS[door.i].join('.')}.webp`)}" alt=""><div><b>${loanName()}</b><small>Yours for ${daysLeft()}. Join to keep it.</small></div>${joinCode&&!signing?'':btn('keepit','Keep it',' class="on"')}</div>`:'';
// somebody has just joined or signed in, and the design on the screen has not been saved to the account yet
async function signedIn(){showNote('');if(post.waiting.some(p=>p.n===0)){post.waiting=[];layStep()}if(VISIT||!my)return;const t=door.t;if(!t){setDoor({done:1});return}
 let r;try{r=await home('keep',{ticket:t})}catch(e){if(e.code!==410)return;r={finds:my.finds||[]}}
 setDoor({done:1});my.finds=r.finds;keepFinds(r.finds);toast(r.kept?'🎁 Yours to keep':'You have kept a parcel piece before');trimFinds();
 // a new resident's home is the one on the screen, piece and all
 if(!my.rev&&state.src!=='live'&&state.src!=='home'){homeRev(0);state.src='home';saveCurrent();drawSide();keepHome()}}
