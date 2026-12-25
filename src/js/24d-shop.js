/* ---------- the shop: every piece on shelves by kind, with a picture made beforehand (shop/*.webp, tools/shop-pictures.mjs), so that opening it draws nothing. A tap shows a piece large with its styles and colours; dragging takes it straight into the home ---------- */
const AISLES=[['Sofas','sofa arm lounge bean pouf bench bench2'],['Tables','coffee coffeeR side dining dtable wdesk'],['Dining','dining dtable seat stool bench'],['Kitchen','kbase kwall fridge cooker counter ktop washer laundry srack condenser'],['Bathroom','toilet basin bmirror shower screen bmat bath'],['Bedroom','bed night dresser wardrobe'],['Plants','green sprout hangp wallp plant tall'],['Lighting','lamp tlight pendant sconce lsingle lfan ldown'],['Appliances','fridge washer cooker counter air coolheat'],['TV and sound','tv tvw tvcab audio floorsp'],['Rugs','rug rugR'],['Curtains','curtain'],['Feature walls','fwall slats paint'],['Decor','vases clockw mirror baskets altar'],['Art','artL artS artSq artW slats paint'],['Work','desk wdesk gdesk chair gchair computer rack'],['Storage','shelf sideboard tvcab dresser cabinet baskets utility bike'],['Built-in','tallcab basecab upcab openshelf wshelf bidesk platform bench2 wardrobe'],['Kids','cot chg toys teddyb'],['Pets','petcat petdog pettree petbed pettoy petbowl'],['Gym','prack gbench dumb kettle tread spin gmat ymat gmirror'],['Music','piano drums guitar guitarw amp foam'],['Power','sock1 sock2 sockc sw1 sw3 swh lan tvp dbox ac clight fan wifi']].map(([n,l])=>[n,l.split(' ')]);
// what each style is called, in the order of KINDS; these are also the words the search looks through
const CALLED=Object.fromEntries(`sofa|Cream sofa,Bench sofa,Tan leather sofa,Chesterfield,Deep leather sofa,Rounded white sofa,Corner sofa,Green velvet sofa,Navy tufted sofa,Mustard loveseat,Daybed,Navy velvet Chesterfield,Yellow two-seater,Rust velvet two-seater,Low leather sofa,Curved leather sofa,Classic brown leather,Light grey sofa,Grey corner sofa,Wide grey sofa,High-back loveseat,Wood-frame grey sofa,Emerald velvet sofa,Single sofa module,Boucle sofa
arm|Swivel tub chair,Leather frame chair,Mustard armchair,White frame chair,Tufted cream chair,Blue wing chair,Rust patterned chair,Egg chair and footstool,Navy and brass chair,Leather wing chair,Rocking chair,Teal mid-century chair,Low swivel chair,Emerald club chair,Grey sling chair,Yellow swivel chair
seat|Wooden dining chair,Navy velvet chair,Wishbone chair,Yellow bucket chair,Green metal-frame chair,Cream dining chair,Grey dining armchair,Leather swivel chair,Grey shell chair,Blue spindle chair,White shell chair,Cane chair
stool|Velvet bar stool,Wooden seat stool,Walnut bar stool,Saddle stool,Ladder-back stool
pouf|Tufted footstool,Blue drum pouf,Yellow lattice pouf,Round leather ottoman,Large round ottoman
bench|Wooden bench,Green storage bench,Yellow bench seat,Grey padded bench,Leather bench with rack,Live-edge bench
coffee|Hairpin coffee table,Oak drawer coffee table,Leaf coffee table,Octagon coffee table,Gold nesting tables,Metal frame coffee table,Loop-leg coffee table,Block coffee table,Stone coffee table
coffeeR|Round coffee table,Carved round table,Drum coffee table
side|Marble side table,Black tripod table,C-shaped side table,Tiered marble table,Cage side table,White ceramic stool,Black ceramic stool
night|Oak bedside table,Herringbone bedside,White and oak bedside,Slatted bedside,Red bedside table
dresser|Oak dresser,Pine dresser,Patchwork dresser,White textured dresser,Tall chest of drawers,Metal frame dresser
sideboard|Walnut sideboard,Reeded cabinet,Grey oak sideboard
tv|TV on dark console,TV on pine console,TV on slatted console,TV on white console,TV on oak console,TV on white retro console
tvcab|Dark TV console,Pine TV console,Slatted TV console,White and oak console,Oak and metal console,White retro console,Floating console,Stone ledge
desk|Oak desk with screen,Industrial desk with screen,A-frame desk with screen,Rustic desk with screen,Navy desk with screen
wdesk|Oak writing desk,Industrial writing desk,A-frame desk,Rustic drawer desk,Navy writing desk
bed|Upholstered oak bed,Green channel bed,Curved oak bed,Teal scalloped bed,Black tufted bed,Black iron bed,Wingback bed,Oak platform bed,Reclaimed wood bed
shelf|Oak bookcase,Pale ladder bookcase,Dark wood bookcase,Brass frame bookcase,White bookcase,Black bookcase,Low open shelf,Stepped shelf,Farmhouse shelf
dtable|Oak dining table,Walnut dining table,Farmhouse dining table,Square dining table,Pedestal dining table,Live-edge table,Fluted oval table,Marble oval table,Round pedestal table
lamp|Globe floor lamp,Tripod floor lamp,Brass dome lamp,Twin globe lamp,Grey tripod lamp,Reading floor lamp,Shelf floor lamp,Three-head brass lamp,Twisted floor lamp
tlight|Stone table lamp,Marble globe lamp,Orange ceramic lamp,Navy ceramic lamp,Mushroom table lamp,Brass desk lamp,Tripod table lamp,Wooden block lamp,Blue patterned lamp,Black globe lamp
pendant|Woven brass pendant,Cone pendant,Copper pendant,Orb chandelier,Bulb cluster,Globe cluster,Rattan pendant,Black dome pendant,Brass bell pendant,Wooden bar light,Brass globe bar,Wicker cone pendant,Layered pendant,Three-globe pendant
sconce|Black cone wall light,Swing-arm wall light,Tube wall light,Shaded wall light,Twin tube wall light
vases|White vase,Facet vase,Turquoise drip vase,Blue glazed vase,Bronze facet vase,Pink bottle vase,Black totem vases,Rustic jug,Origami vase,Spotted vase,Shibori vase,Candle holder
clockw|Copper clock,Roman numeral clock,Black and gold clock,Walnut clock
baskets|Woven basket set,Striped jute baskets,Lantern pair
utility|Shoe rack,Step stool,Waste bin
coolheat|Portable aircon,Desk fan,Ceramic heater
rug|Theme rug,Vine rug,Lattice rug,Terracotta rug,Midnight rug,Emerald rug,Coastal rug,Chevron rug,Berber rug,Blue kilim,Moroccan rug,Medallion rug,Colour splash rug,Green stripe rug,Brushstroke rug,Herringbone rug,Persian rug,Trellis rug,Desert stripe rug,Confetti rug,Shard rug,Blush rug,Sunny rug,Damask rug
rugR|Jute rug,Coiled jute rug,Colour splash round,Confetti round,Brushstroke round
mirror|Full-length mirror,Round mirror,Arched mirror,Pill mirror,Sunburst mirror,Wavy mirror,Window mirror
curtain|Curtains with sheer,Sheer curtains,Blackout curtains,Roman blind,Wooden blind,Roller blind,Shutters
altar|Traditional altar,Rosewood altar,Arched altar,Plain altar
bike|City bicycle,Road bicycle,Mountain bicycle
green|Monstera,Bird of paradise,Fiddle-leaf fig,Rubber plant,Snake plant,Areca palm,ZZ plant,Dracaena,Calathea,Olive tree,Money tree,Yucca,Bamboo,Cactus,Boston fern,Indoor tree,Tree planter
sprout|Money plant,Aloe,Peace lily,Orchid,Bonsai,Pilea,Basil,Small fern,Tulips,Dried grass,Succulents,Barrel cactus,Potted aloe
hangp|Trailing pothos,String of pearls,Hanging fern,Spider plant
wallp|Green wall,Moss frame,Wall pockets
fridge|Two-door fridge,French door fridge,Side-by-side fridge,Retro fridge,Two-tone fridge,Wine fridge,Mini fridge
washer|Washing machine,Dryer,Stacked washer and dryer,Dark washing machine,Top-load washer
cooker|Hob and oven,Oven tower,Dishwasher,Kitchen trolley
counter|Espresso machine,Kettle,Pour-over kettle,Rice cooker,Toaster,Microwave,Air fryer,Stand mixer,Blender,Capsule coffee machine,Hot water pot,Induction hob and pot
air|Standing fan,Wooden tripod fan,Tower fan,Bladeless fan,Air purifier,Round air purifier,Robot vacuum,Cordless vacuum,Laundry rack
tvw|TV 55 inch,TV 65 inch,TV 77 inch,TV 98 inch,Picture-frame TV
audio|Soundbar,Bookshelf speakers,Turntable,Smart speaker,Radio,Game console
floorsp|Tower speakers,Subwoofer
computer|Laptop,Monitor,Ultrawide monitor,All-in-one computer,Gaming PC,Printer
bath|Freestanding bath,Vanity and basin,Towel ladder,Laundry hamper
prack|Power rack with bench,Power rack
cot|Cot with mobile,Cot
piano|Upright piano,Digital piano
guitar|Acoustic guitar,Electric guitar,Bass guitar
guitarw|Acoustic guitar on wall,Electric guitar on wall,Bass guitar on wall
petcat|Tabby cat,British shorthair,Siamese,Ragdoll,Singapura,Calico
gift|Festive tree,Kumquat tree,Arcade machine,Gumball machine
gifts|Gingerbread house,Snow globe,Lava lamp,Oil lamps,Nyonya tingkat,Kopi and toast
grow|Marigold,Pandan,Sunflower,Chilli,Limau tree,Bougainvillea
giftw|Festive wreath,Paper lanterns,Ketupat garland,Lucky firecrackers,Neon sign
pettree|Oak cat tower,Cat tower with house,Low cat tree,Scratching post
petbed|Fluffy round bed,Wicker basket bed,Cushion mat,Felt cave,Pet sofa
pettoy|Rubber ball,Tennis ball,Chew bone,Rope toy,Toy mouse,Yarn ball,Squeaky duck
petfind|Saga seeds,Kingfisher feather,Seashell,Marbles,Five stones,Frangipani,Spinning top,Cat bell
coll|Marble kopitiam table,Bentwood kopitiam chair,Kopi stall,Dragon playground,Flower cart,Pussy willow vase,Raya oil lamps,Brass festival lamp
colls|Biscuit tin,Flowery flask,Capteh,Tin car,Tray of togetherness,Festive cookies,Nutcracker
collw|Kopitiam clock,Curio box,Christmas stockings
collf|Rangoli
kbase|Counter with sink and hob,Counter with sink,Counter with hob and oven,Plain counter
kwall|Wall cabinet with hood,Wall cabinet,Open wall shelf
ktop|Utensil jar,Chopping boards,Fruit bowl,Dish rack,Kitchen roll,Spice rack
laundry|Two-pole laundry rack,Four-pole laundry rack,Rack with washing
platform|Storage platform,Reading platform,Tatami platform
srack|Store rack with boxes,Store rack
condenser|Aircon condenser,Double aircon condenser
toilet|Toilet,Wall-hung toilet,Smart toilet
basin|Round basin and cabinet,Trough basin and cabinet,Pedestal basin
bmirror|Round lit mirror,Wide lit mirror,Mirror cabinet
shower|Rain shower,Hand shower,Shower shelf
screen|Glass screen with towels,Clear glass screen,Black grid screen,Shower curtain
bmat|Bath mat,Slatted bath mat
petbowl|Food and water bowls,Water fountain,Litter box
fwall|Straight wall,Curved wall,Wave wall,Corner wall,Rounded corner wall,Archway wall,Moon window wall,Half wall,Stepped wall,Niche wall,Slatted screen
petdog|Poodle,Shih tzu,Pug,Chihuahua,Jack Russell,Pomeranian,Schnauzer,Singapore special`.split('\n').map(l=>{const[t,n]=l.split('|');return[t,n.split(',')]}));
const calledOf=(t,st)=>CALLED[t]?.[(KINDS[t]||[]).indexOf(st)]||CAT[t].n;
// every piece on the shelves: type, style, the colour it has on its picture
const STOCK=t=>(KINDS[t]||['']).filter(k=>k!=='auto'&&(!isFind(t)||hasOf(t,k))).map(k=>({t,st:k,c:trueC(t,k)}));
const shotOf=(t,st)=>CAT[t].pet?`people/${st}.webp`:asset(`shop/${t}${st?'.'+st:''}.webp`);
const atHome=(t,st)=>allItems().filter(o=>o.t===t&&(!st||kind(PAL(),t,o)===st));
const sizeText=(t,st)=>{const z=sizeOf({t,st})||CAT[t];return CAT[t].pet||CAT[t].e?'':(CAT[t].wall?[z.w,z.h]:[z.w,z.d,...(sizeOf({t,st})&&!CAT[t].flat?[z.h]:[])]).map(v=>Math.round(v*100)).join(' × ')+' cm'};
let shopOn=false,aisle='Sofas',wanted=null,shopAt=0;
// keep: the shop closes because a piece was taken out, so the evening for lights and the marks for sockets stay
function setShop(on,keep){if(on&&VISIT)return;if(on&&!editing)setEdit(true);shopOn=on;document.body.classList.toggle('shopping',on);$('shop').hidden=!on;$('shopb').classList.toggle('on',on);if(on){placing=null;select(null);setDrawer(false);showAisle(aisle)}else{wanted=null;if(!keep)curCat=''}checkLighting()}
function showAisle(a){aisle=a;wanted=null;$('find').value='';curCat={Lighting:'Lighting',Power:'Wiring'}[a]||'';checkLighting();drawShop();$('goods').scrollTop=0;$('aisles').querySelector('.on')?.scrollIntoView({inline:'center',block:'nearest'})}
const SHELF_PIC={Sofas:'sofa.sofa8',Tables:'coffee.coffee4',Dining:'seat.dchair3',Bedroom:'bed.bed4',Plants:'green.monstera',Lighting:'tlight.tlight3',Appliances:'fridge.retro','TV and sound':'audio.turntable',Rugs:'rug.kilim',Curtains:'curtain.venetian','Feature walls':'fwall.curve',Decor:'vases.vase6',Art:'artSq',Work:'computer.allinone',Storage:'shelf.shelf3','Built-in':'openshelf',Kitchen:'kbase.sinkhob',Bathroom:'toilet.classic',Kids:'toys',Gym:'kettle',Music:'guitar.acoustic',Power:'sock2'};
$('aisles').innerHTML=AISLES.map(([n])=>`<button data-a="${n}"><img src="${n==='Pets'?'people/poodle.webp':asset(`shop/${SHELF_PIC[n]}.webp`)}" alt="" loading="lazy" draggable="false">${n}</button>`).join('');
const card=({t,st})=>{const n=atHome(t,st).length;const r=isFind(t)?bestOf(t,st):0;return`<button data-t="${t}" data-st="${st}"${r?` data-ra="${r}"`:''}><img src="${shotOf(t,st)}" alt="" loading="lazy" draggable="false"><span>${calledOf(t,st)}</span><small>${isFind(t)?n+' of '+hasOf(t,st)+' at home':n?n+' at home':sizeText(t,st)}</small></button>`};
// a search looks at the names, the kind of piece and the shelf it stands on; every word has to be found
function found(q){const w=q.toLowerCase().split(/\s+/).filter(Boolean),out=[],seen=new Set();for(const[,l]of AISLES)for(const t of l)for(const s of STOCK(t)){const k=t+'.'+s.st;if(seen.has(k))continue;const text=(calledOf(t,s.st)+' '+CAT[t].n+' '+AISLES.filter(x=>x[1].includes(t)).map(x=>x[0]).join(' ')).toLowerCase();if(w.every(v=>text.includes(v))){seen.add(k);out.push(s)}}return out}
function drawShop(){if(!shopOn)return;const q=$('find').value.trim();$('aisles').querySelectorAll('button').forEach(b=>b.classList.toggle('on',!q&&b.dataset.a===aisle));$('shop').classList.toggle('one',!!wanted);if(wanted)return drawPick();
 const l=q?found(q):AISLES.find(a=>a[0]===aisle)[1].flatMap(STOCK);$('goods').innerHTML=l.map(card).join('')||'<p class="none">Nothing by that name</p>'}
// the piece somebody tapped, large, with its other styles and its colours
function openPick(t,st){wanted={t,st,c:trueC(t,st)};shopAt=$('goods').scrollTop;$('find').blur();drawShop();$('one').scrollTop=0}
const themeDyes=()=>{const p=PAL();return[...new Set([p.fab1,p.fab2,p.fab3,p.acc,p.wood,p.wood2,p.cab,p.leaf,'#f4f1ea','#2a2a2a'])]};
let pickBig='';
function drawPick(){const{t,st,c}=wanted,d=CAT[t],own=trueC(t,st),plain=c===own,l=atHome(t,st),img=$('pkimg'),fixed=d.pet||d.e;pickBig=plain?'':thumb(t,st,c,2);if(!pickBig||!scanWait)img.src=pickBig||shotOf(t,st);else if(img.dataset.k!==t+st)img.src=shotOf(t,st);img.dataset.k=t+st;// a piece that is still on its way keeps its made picture
 $('pkname').textContent=calledOf(t,st);if(isFind(t))raOf(t,st).forEach((n,i)=>{if(i&&n>0)$('pkname').insertAdjacentHTML('beforeend',raChip(i))});$('pksize').textContent=sizeText(t,st);{const n=toFetch(needs(state.pal,[{t,...(st?{st}:{})}]));$('pkgo').innerHTML='Place'+(n?`<small> ${n}</small>`:'')}$('pkmine').hidden=!l.length;$('pkmine').textContent=l.length===1?'Show mine':'Show my '+l.length;
 const ks=STOCK(t);$('pkkinds').hidden=ks.length<2;$('pkkinds').innerHTML=ks.map(s=>`<button data-st="${s.st}" class="${s.st===st?'on':''}" title="${calledOf(t,s.st)}" aria-label="${calledOf(t,s.st)}"><img src="${shotOf(t,s.st)}" alt="" loading="lazy" draggable="false"></button>`).join('');$('pkkinds').querySelector('.on')?.scrollIntoView({inline:'nearest',block:'nearest'});
 $('pkdyes').hidden=!!fixed;if(!fixed)$('pkdyes').innerHTML=d.lk?TEMPS.map(k=>dot(k,c)).join(''):`<button class="asis${plain?' on':''}" data-c="" aria-label="As pictured" title="As pictured"><img src="${shotOf(t,st)}" alt="" draggable="false"></button>`+wheelBtn+[...myDyes(),...themeDyes()].filter((k,i,a)=>a.indexOf(k)===i).slice(0,20).map(k=>dot(k,c)).join('')}
const dot=(k,c)=>`<button style="background:${k}" data-c="${k}" class="${k===c?'on':''}" aria-label="Colour ${k}"></button>`,wheelBtn='<button class="wheelb" data-wheel="1" aria-label="Colour wheel" title="Colour wheel"></button>';
$('aisles').onclick=e=>{const a=e.target.closest('button')?.dataset.a;if(a)showAisle(a)};
$('goods').onclick=e=>{const b=e.target.closest('button[data-t]');if(b&&!carried)openPick(b.dataset.t,b.dataset.st)};
$('find').oninput=()=>{wanted=null;drawShop();$('goods').scrollTop=0};$('find').onkeydown=e=>{e.stopPropagation();if(e.key==='Escape'){$('find').value='';$('find').blur();drawShop()}if(e.key==='Enter')$('find').blur()};
$('pkback').onclick=()=>{wanted=null;drawShop();$('goods').scrollTop=shopAt};$('shopx').onclick=()=>setShop(false);$('shopb').onclick=()=>setShop(!shopOn);
$('pkkinds').onclick=e=>{const s=e.target.closest('button')?.dataset.st;if(s!=null&&!carried){wanted={t:wanted.t,st:s,c:trueC(wanted.t,s)};drawPick()}};
$('pkdyes').onclick=e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.wheel)return openWheel(wanted.c||catColor(wanted.t,wanted,PAL()),c=>{if(!wanted)return;keepDye(c);wanted.c=c;drawPick()});wanted.c=b.dataset.c||trueC(wanted.t,wanted.st);drawPick()};
$('pkmine').onclick=()=>{const{t,st}=wanted,l=atHome(t,st);if(!l.length)return;setShop(false);find3d(l[0])};
$('pkgo').onclick=()=>{const w=wanted;setShop(false,true);putDown(w)};
const wish=w=>({...(w.st&&w.st!=='auto'?{st:w.st}:{}),...(w.c?{c:w.c}:{})});
/* a sensible first spot: wall pieces go on the wall in view, small ones on the nearest table, the rest on free floor in front of the person */
function wallSpot(o,near=true){const w=size(o).w,room=roomHere(),taken=state.items.filter(q=>CAT[q.t].wall&&!['paint','slats','curtain'].includes(q.t));for(const fx of[.5,.4,.6,.3,.7,.2,.8])for(const fy of[.42,.3,.55,.2]){const e={clientX:innerWidth*fx,clientY:innerHeight*fy},h=pickWall(e);if(!h||Math.abs(h.face.normal.y)>.5)continue;const n=h.face.normal;if(!indoors(h.point.x+n.x*.3,h.point.z+n.z*.3)||near&&roomIn1(h.point.x+n.x*.2,h.point.z+n.z*.2)!==room)continue;const b=h.object.userData.box,al=Math.abs(n.x)>.5,lo=al?b[1]:b[0],hi=al?b[3]:b[2],at=al?h.point.z:h.point.x;if(hi-lo<w+.05)continue;const p=h.point.clone();p[al?'z':'x']=Math.max(lo+w/2+.03,Math.min(hi-w/2-.03,at));if(taken.some(q=>Math.abs((al?q.x:q.z)-(al?p.x:p.z))<.3&&Math.abs((al?q.z:q.x)-(al?p.z:p.x))<(size(q).w+w)/2+.04))continue;return{point:p,face:h.face}}return near?wallSpot(o,false):null}
function tableSpot(x0,z0){const L=furn.children.filter(g=>{const o=g.userData.item;return canHold(o)&&!CAT[o.t].wall&&!['sofa','arm','lounge','bed','bean','pouf','seat','chair','gchair','stool','bench','bench2','cot','drums','piano','plant','tall','green','lamp','fridge','wardrobe','tallcab','toilet','screen','condenser','srack'].includes(o.t)}).map(g=>({g,d:Math.hypot(g.position.x-x0,g.position.z-z0)})).filter(q=>q.d<4.5).sort((a,b)=>a.d-b.d);
 for(const{g}of L){g.updateMatrixWorld(true);const z=size(g.userData.item),c=Math.cos(g.rotation.y),s=Math.sin(g.rotation.y);for(const[u,v]of[[.3,0],[-.3,0],[0,0],[.15,.2],[-.15,-.2]]){const a=u*z.w,b=v*z.d,x=g.position.x+a*c+b*s,q=g.position.z-a*s+b*c;if(state.items.some(o=>o.y>.05&&SMALL.has(o.t)&&Math.hypot(o.x-x,o.z-q)<.28))continue;const y=levelAt(x,q,[g],2.1);if(y>.3&&y<1.15)return{x,z:q,y}}}return null}
const BACKED=new Set('wardrobe shelf fridge bed dresser sideboard tv tvcab cabinet desk wdesk gdesk washer cooker piano altar bookcase rack tallcab basecab bidesk bench2 dehum utility cot kbase toilet basin srack condenser'.split(' '));
// pieces that belong against a wall look for one first, and turn their back to it
// in front of a doorway nothing new is put down
const byDoor=(x,q,w,d)=>doorFrames.some(g=>{const b=g.userData.box;return b&&b[0]-.55<x+w&&b[2]+.55>x-w&&b[1]-.55<q+d&&b[3]+.55>q-d});
function floorSpot(o,x0,z0){const z=size(o),R=Math.hypot(z.w,z.d)/2,free=(x,q,side)=>{const w=(side?z.d:z.w)/2,d=(side?z.w:z.d)/2;return indoors(x,q)&&!byDoor(x,q,w,d)&&[[-1,-1],[1,-1],[1,1],[-1,1]].every(([a,b])=>indoors(x+a*(w-.03),q+b*(d-.03)))&&!colliders.some(c=>c[0]<x+w-.01&&c[2]>x-w+.01&&c[1]<q+d-.01&&c[3]>q-d+.01)&&Math.hypot(x-player.x,q-player.z)>Math.min(R,.8)},
 look=(far,ok)=>{for(let r=0;r<far;r+=.25)for(let i=0,n=r?Math.ceil(r*14):1;i<n;i++){const a=i/n*Math.PI*2,s=ok(x0+Math.sin(a)*r,z0+Math.cos(a)*r);if(s)return s}},open=(x,q)=>free(x,q)&&{x,z:q};
 const wall=BACKED.has(o.t)&&look(4.5,(x,q)=>{if(!indoors(x,q))return;const t={...o,x,z:q,r:null};snapToWall(t);return t.r!==null&&roomIn1(t.x,t.z)===roomIn1(x0,z0)&&free(t.x,t.z,Math.abs(t.r)===90)&&{x:t.x,z:t.z,r:t.r}});
 return wall||look(4.5,open)||{x:x0,z:z0}}
function putDown(w){if(!roomFor(w.t))return;const d=CAT[w.t],o={id:uid(),t:w.t,x:0,z:0,r:0,...(w.t.startsWith('art')?{s:Math.floor(Math.random()*1e5)}:{}),...wish(w)},before=snapshot();placing=null;select(null);if(isFind(w.t)&&atHome(w.t,w.st).length>=hasOf(w.t,w.st)){toast('All of yours are placed already');find3d(atHome(w.t,w.st)[0]||player);return}
 if(w.t==='curtain'&&bareWindow())Object.assign(o,bareWindow());else if(d.wall){o.y=1.5;const h=wallSpot(o);if(!h){placing=w.t;placeWish=wish(w);hint('Tap a wall. Esc cancels.');toast('Tap a wall');return}placeWall(o,h.point,h.face.normal,true);if(w.t.startsWith('art'))o.y=1.55;else if(!d.y0&&!['paint','slats','curtain'].includes(w.t))o.y=(o.h||size(o).h||d.h)>1.2?1.2:1.5}// at eye height, wherever on the wall the free place was found
 else{let x,z;if(view==='top'){x=topCam.x;z=topCam.z}else{const f=view==='third'?player.yaw+.5:player.face;// a little to the side, where the character does not hide it
  x=player.x-Math.sin(f)*1.5;z=player.z-Math.cos(f)*1.5}if(!indoors(x,z)){x=indoors(player.x,player.z)?player.x:CEN.x;z=indoors(player.x,player.z)?player.z:CEN.z}
  const s=SMALL.has(w.t)&&tableSpot(x,z)||(d.flat||d.ceil?{x,z}:floorSpot(o,x,z));o.x=+s.x.toFixed(2);o.z=+s.z.toFixed(2);if(s.r)o.r=s.r;if(s.y)o.y=s.y;if(d.bi)snapToWall(o)}
 putIn(o);pushUndo(before);saveChange();select(o.id);
 const v=v3.copy(objById.get(o.id).position).project(camera);if(Math.abs(v.x)>.8||Math.abs(v.y)>.7||v.z>1){find3d(o);document.body.classList.remove('seek')}}
let placeWish=null;
