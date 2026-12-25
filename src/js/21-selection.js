/* ---------- selection and edit actions ---------- */
let selected=null,selBox=null;
function select(id,seek){if(id)touchLamp(id);selected=id;document.body.classList.toggle('seek',!!seek);if(editing)drawCount();if(selBox){scene.remove(selBox);selBox.geometry.dispose();selBox=null}const g=id&&objById.get(id);if(!g&&!wanted)closeWheel();$('sel').classList.toggle('show',!!g);document.body.classList.toggle('picked',!!g);if(!g)return;
 if(shopOn)setShop(false);{const d=CAT[g.userData.item.t];if(curCat==='Lighting'&&d.c!=='Lighting'||curCat==='Wiring'&&!d.e)curCat=''}if(editing&&inRoom>=0&&CAT[g.userData.item.t].c&&roomWith(g.userData.item)!==inRoom){inRoom=roomWith(g.userData.item);drawRoom()}if(editing)$('cat').querySelector('.on')?.scrollIntoView({inline:'nearest',block:'nearest'});
 selBox=new THREE.BoxHelper(g,'#e8622f');scene.add(selBox);const o=g.userData.item,d=CAT[o.t];$('selname').textContent=KINDS[o.t]?calledOf(o.t,kind(PAL(),o.t,o)):d.n;$('toss').hidden=o.t!=='pettoy'||VISIT;$('swapb').hidden=!canSwap(o);drawSwap();$('reroll').hidden=!(o.t.startsWith('art')||KINDS[o.t]);['rl','r90','rr'].forEach(k=>$(k).hidden=!!d.wall||!!d.e);$('swatches').style.display=d.e?'none':'';drawDims(o);
 const p=PAL();const cols=d.lk?TEMPS:[...new Set([p.fab1,p.fab2,p.fab3,p.acc,p.wood,p.wood2,p.cab,p.metal,p.leaf,...p.art,'#f4f1ea','#2a2a2a','#7a8f9c','#b5413a'])].slice(0,21);
 $('swatches').innerHTML=(d.lk?'':wheelBtn+myDyes().map(c=>dot(c,o.c)).join(''))+cols.map(c=>`<button style="background:${c}" data-c="${c}" aria-label="Colour ${c}"></button>`).join('')}
const dyeSel=c=>{const o=findItem(selected);if(!o)return;pushUndo(snapshot());o.c=c;rebuildOne(o);persist()};
$('swatches').addEventListener('click',e=>{const c=e.target.dataset.c;if(!selected)return;if(e.target.dataset.wheel){const o=findItem(selected);openWheel(o.c||catColor(o.t,o,PAL()),c=>{keepDye(c);dyeSel(c)});return}if(c)dyeSel(c)});
const DI={w:'<path d="M3 12h18M7 8l-4 4 4 4M17 8l4 4-4 4"/>',h:'<path d="M12 3v18M8 7l4-4 4 4M8 17l4 4 4-4"/>',d:'<path d="M5 19L19 5M5 12v7h7M12 5h7v7"/>',y:'<path d="M4 21h16M12 17V4M7 9l5-5 5 5"/>'},DN={w:'Width',h:'Height',d:'Depth',y:'Height from floor'};
const cm=v=>Math.round(v*100);
const dimVal=(o,k)=>k!=='y'?o[k]||natural(o,k,objById.get(o.id)):!CAT[o.t].wall?o.y||0:CAT[o.t].e?o.y:o.y-dimVal(o,'h')/2;
// every size of the chosen piece as a number in cm: type a new one, or step it by 5 with the arrows above and below
function drawDims(o){const d=CAT[o.t],ks=[...sizesOf(o),...(d.y0||!d.wall&&!d.flat&&!d.ceil&&!d.bi?['y']:[])];$('dimt').textContent=d.ceil&&!d.e?[d.w,d.d].map(cm).join(' × ')+' cm':ks.length?'cm':'';
 $('dims').innerHTML=ks.map(k=>`<div title="${DN[k]}"><svg viewBox="0 0 24 24" role="img" aria-label="${DN[k]}">${DI[k]}</svg><button data-k="${k}" data-by="1" aria-label="${DN[k]} 5 cm more"><svg viewBox="0 0 24 24"><path d="M6 15l6-6 6 6"/></svg></button><input type="number" inputmode="numeric" data-k="${k}" value="${cm(dimVal(o,k))}" aria-label="${DN[k]} in cm"><button data-k="${k}" data-by="-1" aria-label="${DN[k]} 5 cm less"><svg viewBox="0 0 24 24"><path d="M6 9l6 6 6-6"/></svg></button></div>`).join('')}
{let rep=0,o,before,on=[],sized=false;const show=()=>$('dims').querySelectorAll('input').forEach(e=>{e.value=cm(dimVal(o,e.dataset.k))});
 const set=(k,v)=>{const d=CAT[o.t];if(k==='y'&&!d.wall){setY(o,Math.max(0,Math.min(2.2,v)));place(o);carryAlong(o,on);selBox?.update();show();return}sized=k!=='y';
  if(k==='y'){const h=size(o).h/2;o.y=+Math.max(h+.02,Math.min(H-h-.01,d.e?v:v+h)).toFixed(3)}else{const[a,b]=limitOf(o,k,objById.get(o.id));o[k]=+Math.max(a,Math.min(b,v)).toFixed(3);if(o.t==='dining'&&k!=='w'&&o.n>4)o.w??=1.9;if(d.wall&&k==='h')o.y=+Math.max(o.h/2,Math.min(o.y,H-o.h/2-.01)).toFixed(3);if(d.wall&&k==='w'&&o.t!=='paint')keepOnWall(o);if(d.bi&&k==='d')snapToWall(o)}
  unbuild(o.id);buildItem(o);if(selBox)selBox.setFromObject(objById.get(o.id));show()};
 const start=()=>{o=findItem(selected);if(!o)return false;before=snapshot();sized=false;on=ridersOf(o);return true},done=()=>{if(before===snapshot())return;pushUndo(before);if(sized)settle(on,2.1);saveChange()},go=b=>set(b.dataset.k,dimVal(o,b.dataset.k)+.05*b.dataset.by),stop=()=>{if(!rep)return;clearInterval(rep);clearTimeout(rep);rep=0;done()};
 $('dims').addEventListener('pointerdown',e=>{const b=e.target.closest('button');if(!b||!start())return;go(b);rep=setTimeout(()=>{rep=setInterval(()=>go(b),110)},400)});
 $('dims').addEventListener('click',e=>{const b=e.target.closest('button');if(b&&!e.detail&&start()){go(b);done()}});
 $('dims').addEventListener('focusin',e=>{if(e.target.matches('input'))e.target.select()});
 $('dims').addEventListener('change',e=>{if(!start())return;const v=parseFloat(e.target.value);if(isFinite(v)){set(e.target.dataset.k,v/100);done()}else show()});
 $('dims').addEventListener('keydown',e=>{if(!e.target.matches('input'))return;const by={ArrowUp:1,ArrowDown:-1}[e.key];if(by){e.preventDefault();if(start()){set(e.target.dataset.k,dimVal(o,e.target.dataset.k)+.05*by);done()}}else if(e.key==='Enter')e.target.blur()});
 for(const t of['pointerup','pointercancel'])addEventListener(t,stop)}
const findItem=id=>state.items.find(o=>o.id===id)||autos.get(id);
function rotateSel(deg){const o=findItem(selected);if(!o)return;if(CAT[o.t].wall)return;pushUndo(snapshot());const on=ridersOf(o);o.r=((o.r||0)+deg+540)%360-180;place(o);carryAlong(o,on);refreshColliders();persist()}
function delSel(){const o=findItem(selected);if(!o)return;pushUndo(snapshot());const on=ridersOf(o);takeOut(o);settle(on);select(null);saveChange()}
// a copy lands beside the piece: whole inside the home, on the same table for a small one, on the same wall for a picture
function dupSel(){const o=findItem(selected);if(!o||!roomFor(o.t))return;const d=CAT[o.t],n=JSON.parse(JSON.stringify(o)),z=size(o),a=(o.r||0)*D2R,c=Math.cos(a),s=Math.sin(a);n.id=uid();
 if(d.wall){const back=(x,q)=>wallMeshes.some(m=>{const[a,b,e,f]=m.userData.box,w=m.userData.wall;return w.a<.5&&w.b>2&&x>a-.03&&x<e+.03&&q>b-.03&&q<f+.03}),k=[1,-1].map(v=>v*(z.w+.1)).find(k=>{const x=o.x+c*k,q=o.z-s*k,h=z.w/2-.03;return indoors(x+s*.3,q+c*.3)&&[-h,h].every(t=>back(x+c*t-s*.06,q-s*t-c*.06))});if(!k){toast('No room beside it');return}n.x=+(o.x+c*k).toFixed(3);n.z=+(o.z-s*k).toFixed(3);if(n.s)n.s=Math.floor(Math.random()*1e5)}
 else{const small=SMALL.has(n.t)&&n.y>0,list=small&&holders(),spots=[.4,.25].flatMap(k=>[[k,k],[-k,k],[k,-k],[-k,-k],[k,0],[-k,0],[0,k],[0,-k]]),mid=([x,q])=>indoors(o.x+x,o.z+q)&&(!d.lk||roomIn1(o.x+x,o.z+q)>=0),
   whole=([x,q])=>mid([x,q])&&(d.ceil||[[-1,-1],[1,-1],[1,1],[-1,1]].every(([i,j])=>{const u=i*(z.w/2-.03),v=j*(z.d/2-.03);return indoors(o.x+x+u*c+v*s,o.z+q-u*s+v*c)})),
   to=small&&spots.find(p=>whole(p)&&Math.abs(levelAt(o.x+p[0],o.z+p[1],list,n.y+.04)-n.y)<.03)||spots.find(whole)||spots.find(mid)||[0,0];n.x=+(o.x+to[0]).toFixed(3);n.z=+(o.z+to[1]).toFixed(3);if(small)setY(n,levelAt(n.x,n.z,list,n.y+.04))}
 pushUndo(snapshot());putIn(n);saveChange();select(n.id)}
function rerollSel(){const o=findItem(selected);if(!o)return;pushUndo(snapshot());if(KINDS[o.t]){const l=KINDS[o.t];let i=l.indexOf(kind(PAL(),o.t,o));do i=(i+1)%l.length;while(isFind(o.t)&&l[i]!==o.st&&atHome(o.t,l[i]).length>=hasOf(o.t,l[i]));o.st=l[i];rebuildOne(o);persist();return}o.s=Math.floor(Math.random()*1e5);o.st=['circles','arch','hills','waves','lines','blocks'][Math.floor(Math.random()*6)];rebuildOne(o);persist()}
$('rl').onclick=()=>rotateSel(-15);$('rr').onclick=()=>rotateSel(15);$('r90').onclick=()=>rotateSel(90);$('del').onclick=delSel;$('dup').onclick=dupSel;$('reroll').onclick=rerollSel;$('toss').onclick=()=>{const o=findItem(selected);select(null);if(o)toss(toyOf(o))};$('seldone').onclick=()=>select(null);
// bring a piece into view and pick it, without moving the person
let look3=null;
function find3d(o){if(view==='first')setView('third');if(view==='top'){topCam.x=o.x;topCam.z=o.z;topCam.dist=Math.min(topCam.dist,innerWidth<innerHeight?11:8)}else{look3={x:o.x,z:o.z,px:player.x,pz:player.z};player.dist=Math.min(player.dist,innerWidth<innerHeight?7.5:5.5);player.pitch=Math.max(player.pitch,.75);if(CAT[o.t].wall){player.yaw=o.r*D2R;player.pitch=.6}}select(o.id,true)}

