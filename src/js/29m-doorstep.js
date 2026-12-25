/* ---------- a parcel for somebody without an account (app/doorstep.js): it comes by itself once they have spent a while designing, waits at the door, and its piece stays a week or, with an account, for good ---------- */
// what this browser remembers: {w: wrapping} while it waits, {t: ticket, i: place in FINDS, u: until} once it is open, {done: 1} after that
let door={};try{const d=JSON.parse(localStorage.getItem('unit152.door')||'{}');if(d&&typeof d==='object')door=d}catch(e){}
const setDoor=d=>{door=d;if(!VISIT)try{localStorage.setItem('unit152.door',JSON.stringify(d))}catch(e){}},keepFinds=f=>{post.finds=f;if(!VISIT)try{localStorage.setItem('unit152.finds',JSON.stringify(f))}catch(e){}findShelf()};
// n:0 is this parcel; the server's own start at 1
const stepWait=()=>!my&&!VISIT&&state.src!=='live'&&Number.isInteger(door.w)?[{n:0,wrap:door.w}]:[],loanName=()=>calledOf(...FINDS[door.i]),onLoan=()=>!!door.t&&door.u>Date.now()&&!!FINDS[door.i];
function layDoor(){const w=stepWait();if(w.length||post.waiting.some(p=>p.n===0)){post.waiting=w;layStep()}}
// the piece goes back after its week
function loanOver(){setDoor({done:1});keepFinds([]);if(beyond(state.items).size)trimFinds('Your parcel piece has gone back');saveCurrent();drawNote()}
if(door.t&&!onLoan()){setDoor({done:1});post.finds=[];try{localStorage.setItem('unit152.finds','[]')}catch(e){}}
async function openDoor(){const r=await home('doorstep',{});setDoor({t:r.ticket,i:r.item,u:r.until});post.waiting=[];drawMode();keepFinds([[r.item,1,[0,1,2,3,4].map(i=>+(i===r.tier-1))]]);layStep();return{...r,waiting:[],finds:post.finds}}
// a small note under the bar: when the parcel comes, and after it is open. It never comes back by itself
let note='';const drawNote=()=>{const e=$('doorn');e.hidden=!note||(note==='play'?!canPlay()||playing:!!my||(note==='loan'?!onLoan():!stepWait().length));document.body.classList.toggle('noted',!e.hidden);if(!e.hidden)e.innerHTML=note==='play'?'<span>🎈</span><div><b>Experience is open</b><small>Your home comes to life</small></div><button data-a="play" class="go">Try it</button><button data-a="x" aria-label="Not now">✕</button>':note==='loan'?`<img src="${asset(`shop/${FINDS[door.i].join('.')}.webp`)}" alt="" width="64" height="48"><div><b>${loanName()}</b><small>Yours for ${daysLeft()}</small></div><button data-a="keepit" class="go">Keep it</button><button data-a="x" aria-label="Not now">✕</button>`:'<span>📦</span><div><b>A parcel for you</b><small>At your front door</small></div><button data-a="open" class="go">Open</button><button data-a="x" aria-label="Not now">✕</button>'};
const daysLeft=()=>{const n=Math.max(1,Math.round((door.u-Date.now())/864e5));return n+(n===1?' day':' days')};
function showNote(k){note=k;drawNote()}
$('doorn').onclick=e=>{const a=e.target.closest('button')?.dataset.a;if(!a)return;showNote('');if(a==='open')openParcel(0);else if(a==='keepit')openJoin('open');else if(a==='play')setMode(true)};
// once, right after joining
function offerPlay(){if(canPlay()&&!playing&&!playSeen)showNote('play')}
// the parcel, or its piece, at the top of the Share tab
function drawGift(){const w=stepWait().length;$('gift').hidden=!w&&!onLoan();$('gift').innerHTML=w?'<div class="who"><span>📦</span><div><b>A parcel for you</b><small>At your front door</small></div><button data-a="open" class="on">Open</button></div>':loanRow();document.querySelector('.tabs [data-tab=share]').classList.toggle('news',!!w)}
$('gift').onclick=e=>{const a=e.target.closest('button')?.dataset.a;if(a==='open')openParcel(0);else if(a==='keepit')openJoin('open')};
const guestHere=()=>hasHood()&&!my&&!VISIT&&state.src!=='live';
// laid at the door without taking the camera along: the note says it is there
function bringParcel(){if(!Number.isInteger(door.w))setDoor({w:Math.floor(Math.random()*WRAPPED.length)});layDoor();drawMode();showNote('here')}
// only once; somebody who had an account here, or holds an invitation, is not a newcomer
const newHere=()=>guestHere()&&!door.done&&!door.t&&!Number.isInteger(door.w)&&!byInvite()&&!homeRev();
// it comes after two minutes of designing (the menu or Furniture open, and the hand still moving), added up over visits, and waits for a quiet moment
const ENOUGH=120;let spent=0,moved=0;try{spent=+localStorage.getItem('unit152.spent')||0}catch(e){}
for(const n of['pointerdown','keydown'])addEventListener(n,()=>{moved=Date.now()},true);
const calmNow=()=>!editing&&!making&&!unboxing&&!duel&&!measuring&&!placing&&!eventOn&&!document.body.classList.contains('drawer')&&!document.body.classList.contains('opening')&&!$('looks')?.getClientRects().length&&$('hello').hidden&&$('sheet').hidden;
function countUp(s){if(!newHere())return;if((editing||document.body.classList.contains('drawer'))&&Date.now()-moved<45e3){spent+=s;try{localStorage.setItem('unit152.spent',spent)}catch(e){}}if(spent>=ENOUGH&&calmNow())bringParcel()}
setInterval(()=>{if(document.hidden||VISIT||!hasHood())return;countUp(5);if(my){if(!door.done&&!door.t)setDoor({done:1});return}if(door.t&&!onLoan())return loanOver();if(stepWait().length&&!post.waiting.length){layDoor();drawMode()}},5000);
// put up in the living room straight away and looked at, so that it is seen where it would live
function placeLoan(f){const o={id:uid(),t:f[0],st:f[1],x:0,z:0,r:0},there=atHome(o.t,o.st)[0];if(!there&&!roomFor(o.t))return;if(editing)setEdit(false);setDrawer(false);
 if(!there){const l=ROOMS.findIndex(r=>r.n.startsWith('Living')),q=ROOMS[l].r[0],a=player.yaw+.5,near={x:player.x-Math.sin(a)*1.4,z:player.z-Math.cos(a)*1.4},mid={x:X((q[0]+q[2])/2),z:Z((q[1]+q[3])/2)},was=snapshot();let s=roomIn1(near.x,near.z)===l&&floorSpot(o,near.x,near.z);if(!s||roomIn1(s.x,s.z)!==l)s=floorSpot(o,mid.x,mid.z);o.x=+s.x.toFixed(2);o.z=+s.z.toFixed(2);if(s.r)o.r=s.r;putIn(o);pushUndo(was);saveChange();standClear()}
 find3d(there||o);select(null);if(look3)look3.free=true;showNote('loan')}
const loanRow=()=>onLoan()?`<div class="who loan"><img src="${asset(`shop/${FINDS[door.i].join('.')}.webp`)}" alt=""><div><b>${loanName()}</b><small>Yours for ${daysLeft()}. Join to keep it.</small></div>${joinCode&&!signing?'':btn('keepit','Keep it',' class="on"')}</div>`:'';
// somebody has just joined or signed in, and the design on the screen has not been saved to the account yet
async function signedIn(){showNote('');if(post.waiting.some(p=>p.n===0)){post.waiting=[];layStep()}if(VISIT||!my)return;const t=door.t;if(!t){setDoor({done:1});return drawMode()}
 let r;try{r=await home('keep',{ticket:t})}catch(e){if(e.code!==410)return;r={finds:my.finds||[]}}
 setDoor({done:1});my.finds=r.finds;keepFinds(r.finds);toast(r.kept?'🎁 Yours to keep':'You have kept a parcel piece before');trimFinds();
 // a new resident's home is the one on the screen, piece and all
 if(!my.rev&&state.src!=='live'&&state.src!=='home'){homeRev(0);state.src='home';saveCurrent();drawSide();keepHome()}}
