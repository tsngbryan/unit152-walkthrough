/* ---------- collections: a book of the sets, with what you have and the shapes of what is missing. The last piece brings the prize, which app/collections.js gives ---------- */
// the same list, in the same order, as app/collections.js
const BOOK=[{n:'Kopitiam',i:'☕',items:[9,36,37,38,39,40],prize:41},{n:'Childhood games',i:'🪀',items:[31,32,34,42,43],prize:44},{n:'Small finds of nature',i:'🪶',items:[28,29,30,33,35],prize:45},{n:'Corridor garden',i:'🌱',items:[22,23,24,25,26,27],prize:46},{n:'Chinese New Year',i:'🧧',items:[1,11,13,47,48],when:'January and February'},{n:'Hari Raya',i:'🌙',items:[12,49,50],when:'February and March'},{n:'Deepavali',i:'🪔',items:[7,51,52],when:'October and November'},{n:'Christmas',i:'🎄',items:[0,4,5,10,53,54],when:'November and December'}];
const ownedNow=()=>new Set(post.finds.map(q=>q[0])),setCount=()=>{const h=ownedNow(),l=BOOK.flatMap(s=>s.prize?[...s.items,s.prize]:s.items);return[l.filter(i=>h.has(i)).length,l.length]};
function drawBook(){const h=ownedNow();$('booklist').innerHTML=BOOK.map((s,k)=>{const n=s.items.filter(i=>h.has(i)).length,all=n===s.items.length,pic=(i,p)=>{const[t,st]=FINDS[i],on=h.has(i);return`<button data-i="${i}" data-s="${k}" class="${on?'on':''}${p?' prize':''}"${on&&bestOf(t,st)?` data-ra="${bestOf(t,st)}"`:''} aria-label="${on?calledOf(t,st):p?'The prize of this set':'Not found yet'}"><img src="${asset(`shop/${t}.${st}.webp`)}" alt="" loading="lazy" width="104" height="78"></button>`};return`<section class="${all?'all':''}"><h3><span>${s.i}</span>${s.n}<em>${all?'✓':n+' / '+s.items.length}</em></h3><div class="pcs">${s.items.map(i=>pic(i)).join('')}${s.prize?pic(s.prize,1):''}</div></section>`}).join('')}
function openBook(on){$('book').hidden=!on;if(on)drawBook()}
// how a missing piece is found
function whereFrom(i,s){if(s.prize===i)return'The prize for the whole set';if(FINDS[i][0]==='petfind')return'A pet brings this one';const l=+Object.keys(OPENS).find(k=>OPENS[k].includes(i));return s.when?'In parcels in '+s.when:l>levelOf(post.points||0)?'In parcels from level '+l:'In your parcels, one day'}
$('bookx').onclick=()=>openBook(false);
$('booklist').onclick=e=>{const b=e.target.closest('button');if(!b)return;const i=+b.dataset.i;if(!b.classList.contains('on'))return toast(whereFrom(i,BOOK[b.dataset.s]));openBook(false);placeFind(i)};
function placeFind(i){const[t,st]=FINDS[i],mine=state.items.filter(o=>o.t===t&&styleOf(o)===st);borrowDesign();if(mine.length>=hasOf(t,st))select(mine[0].id);else putDown({t,st})}
/* a finished set */
const prizeQ=[];let prizeT=0;
function wonPrizes(l){if(!l?.length)return;prizeQ.push(...l);nextPrize()}
function nextPrize(){clearTimeout(prizeT);if(!prizeQ.length||!$('prize').hidden)return;if(unboxing||making||!$('petgift').hidden||!$('lvup').hidden){prizeT=setTimeout(nextPrize,700);return}const i=prizeQ.shift(),s=BOOK.find(q=>q.prize===i),[t,st]=FINDS[i];$('pzset').textContent=s.i+' '+s.n+' complete';$('pzimg').src=asset(`shop/${t}.${st}.webp`);$('pzname').textContent=calledOf(t,st);$('pzuse').dataset.i=i;$('prize').hidden=false}
$('pzkeep').onclick=()=>{$('prize').hidden=true;toast('Kept in Assets, under Parcels');nextPrize()};
$('pzuse').onclick=()=>{$('prize').hidden=true;placeFind(+$('pzuse').dataset.i);nextPrize()};
