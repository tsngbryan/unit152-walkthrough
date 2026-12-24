/* ---------- replace: a chosen piece gives its place to another of the same kind, tapped on a strip of pictures ---------- */
// kinds that can stand in for each other. A piece's own kind comes first
const KIN=['sofa','arm lounge bean gchair chair','coffee coffeeR','side night','dining dtable','seat stool chair','bench bench2 pouf','wardrobe tallcab','dresser sideboard cabinet tvcab basecab shelf openshelf','desk wdesk gdesk bidesk','tv tvcab','green plant tall','sprout vases ktop','hangp pendant','lamp','tlight','lsingle lfan ldown','rug rugR','clockw mirror artL artS artSq artW wallp','kwall upcab wshelf','kbase basecab','fridge','washer','cooker','counter ktop','air coolheat','audio computer','bmirror mirror','toilet','basin','shower','screen','bmat','bath','petcat petdog','srack shelf utility'].map(l=>l.split(' '));
const kinOf=t=>{const l=new Set([t]);for(const k of KIN)if(k[0]===t||k.includes(t)&&k.length<9)for(const q of k)if(CAT[q])l.add(q);const d=CAT[t];return[...l].filter(q=>q===t||!CAT[q].wall===!d.wall&&!CAT[q].ceil===!d.ceil&&!CAT[q].flat===!d.flat)};
// seedlings carry the day they were planted, and sockets belong to the wiring
const canSwap=o=>!CAT[o.t].e&&!['grow','lit','floor','paint','parcel'].includes(o.t)&&(kinOf(o.t).length>1||STOCK(o.t).length>1);
// how far a style is from the colours of this home. Styles without a colour of their own take the theme's colours, so they always go with it
const labOf=h=>{const c=new THREE.Color(h),f=v=>Math.cbrt(v),l=f(.412*c.r+.536*c.g+.051*c.b),m=f(.212*c.r+.681*c.g+.107*c.b),s=f(.088*c.r+.282*c.g+.63*c.b);return[.21*l+.794*m-.004*s,1.978*l-2.429*m+.451*s,.026*l+.783*m-.809*s]};
function farFrom(t,st,own){if((MIX[lookKey(PAL())]||{})[t]===st)return-1;const h=SHADES[t+(st?'.'+st:'')];if(!h)return 0;const a=labOf(h);return Math.min(...own.map(b=>Math.hypot((a[0]-b[0])*.7,(a[1]-b[1])*2,(a[2]-b[2])*2)))}
function kinCards(o){const p=PAL(),own=[p.fab1,p.fab2,p.fab3,p.acc,p.wood,p.wood2,p.cab].map(labOf);return kinOf(o.t).flatMap((t,i)=>STOCK(t).map(s=>({...s,v:farFrom(t,s.st,own)+i*.02})).filter(s=>s.t===o.t&&s.st===kind(p,o.t,o)||!isFind(t)||atHome(t,s.st).length<hasOf(t,s.st))).sort((a,b)=>a.v-b.v)}
let swapFor=null;
function drawSwap(){const o=swapFor&&findItem(swapFor),on=!!o&&selected===swapFor;if(!on)swapFor=null;$('sel').classList.toggle('swap',on);$('swapb').setAttribute('aria-pressed',on);if(!on){$('swaps').innerHTML='';return}
 const st=kind(PAL(),o.t,o)||'';if($('swaps').dataset.of===swapFor+state.pal&&$('swaps').firstChild){$('swaps').querySelectorAll('button').forEach(b=>b.classList.toggle('on',b.dataset.t===o.t&&b.dataset.st===st));return}
 $('swaps').dataset.of=swapFor+state.pal;$('swaps').innerHTML=kinCards(o).map(s=>{const n=toFetch(needs(state.pal,[{t:s.t,...(s.st?{st:s.st}:{})}])),name=calledOf(s.t,s.st);return`<button data-t="${s.t}" data-st="${s.st}" class="${s.t===o.t&&s.st===st?'on':''}" title="${name}"><img src="${shotOf(s.t,s.st)}" alt="" loading="lazy" draggable="false"><span>${name}</span>${n?`<small>${n}</small>`:''}</button>`}).join('');$('swaps').scrollTo(0,0)}
// the new piece keeps the spot, the turn and what stands on it. Its back stays where the old back was, so that it keeps to its wall
function swapInto(o,t,st){const was={d:size(o).d||0,h:size(o).h||0,t:o.t},on=ridersOf(o),d=CAT[t],made=(CAT[t].rs||'');pushUndo(snapshot());o.t=t;if(st)o.st=st;else delete o.st;delete o.c;delete o.s;if(d.c==='Art'&&t.startsWith('art'))o.s=Math.floor(Math.random()*1e5);
 for(const k of['w','d','h','n'])if(!(was.t===t&&(made.includes(k)||MADE[t]?.includes(k))))delete o[k];
 const now=size(o);if(d.wall){if(t!==was.t&&d.y0)o.y=d.y0;const h=now.h||.5;o.y=+Math.max(h/2+.02,Math.min(H-h/2-.01,o.y||1.5)).toFixed(3)}else if(!d.flat&&!d.ceil&&(d.bi||BACKED.has(t)||BACKED.has(was.t))){const a=(o.r||0)*D2R,k=((now.d||0)-was.d)/2;o.x=+(o.x+Math.sin(a)*k).toFixed(3);o.z=+(o.z+Math.cos(a)*k).toFixed(3)}
 rebuildOne(o);settle(on,2.1);saveChange()}
$('swapb').onclick=()=>{swapFor=swapFor?null:selected;drawSwap()};
$('swaps').onclick=e=>{const b=e.target.closest('button'),o=b&&findItem(swapFor);if(o&&!b.classList.contains('on'))swapInto(o,b.dataset.t,b.dataset.st)};
