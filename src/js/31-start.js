/* ---------- start ---------- */
// the introduction page ends in a link that names a home, such as #home-07-152. A first visit opens it; somebody who has a home already is asked
function homeLink(){const h=location.hash.match(/^#home-(\d\d)-(\d{3})$/);if(!h||VISIT)return null;history.replaceState(null,'',location.pathname);const u=+h[2],n=+h[1];return Object.hasOwn({...UNITS[0],...UNITS[1]},u)&&n>=2&&n<=topOf(u)?[u,n]:null}
async function start(data){
 if(data&&(!!data.r3!==R3||!!data.b5!==B5))data=null;
 const msg=t=>{const e=$('loadmsg');if(e)e.textContent=t};msg('Building the flat…');await new Promise(r=>setTimeout(r,30));
 let cur=data?.cur;if(!cur)try{cur=JSON.parse(localStorage.getItem(LS+'current.v2')||'null')}catch(e){}cur=fit(cur);
 if(VISIT){const v=await seeHome();if(!v)return;cur={...v,src:'visit'}}
 // a starting point nobody has edited follows the current template
 if(/^p\d+$/.test(cur?.src)&&PRESETS[cur.src.slice(1)]&&!work[cur.src])cur={...presetDesign(+cur.src.slice(1)),src:cur.src};
 if(cur&&Array.isArray(cur.items)&&PALS[cur.pal]){state.name=cur.name||'My design';state.pal=cur.pal;state.lay=cur.lay||'';state.items=cur.items;state.src=cur.src||'';state.kitchen=cur.kitchen||'slide';state.out=cleanOut(cur.out)}
 else{const d=presetDesign(0);Object.assign(state,{name:d.name,pal:d.pal,lay:d.lay,kitchen:d.kitchen,items:d.items,src:'p0'})}
 setKitchen(state.kitchen);
 let ui=data;if(!ui?.view)try{ui=JSON.parse(localStorage.getItem('unit152.ui')||'null')}catch(e){}
 if(VISIT){ui={...ui,unit:VISIT.unit,storey:VISIT.storey};showCtx=VISIT.known}
 guest=!ui;try{localStorage.setItem('unit152.t','1');localStorage.removeItem('unit152.t');welcoming=!ui&&!cur&&!/^#(c|d|s|sun)[-=]/.test(location.hash)}catch(e){}
 if(ui?.fov>=60&&ui.fov<=100)wideFov=+ui.fov;$('fov').value=wideFov;if(ui){if(ui.lamps)setTimeout(()=>setLamps(true));evening=!!ui.evening;real=!!ui.real&&!evening;if(ui.rsMin)rsMin=ui.rsMin;if(ui.rsd){const[y,m,d]=ui.rsd.split('-').map(Number);rsDate=new Date(y,m-1,d)}if(ui.nomini)document.body.classList.add('nomini');if(ui.mini?.length===2&&ui.mini.every(n=>n>=0&&n<=1)){miniAt=ui.mini;placeMini()}}
 {const h=location.hash.match(/^#sun-(\d{4})-(\d\d)-(\d\d)-(\d{3,4})$/);if(h){rsDate=new Date(+h[1],h[2]-1,+h[3]);rsMin=Math.min(1430,+h[4]);real=true;evening=false}}
 if(coarse&&!ui)document.body.classList.add('nomini');
 if(data?.player)Object.assign(player,data.player);
 $('lbl').classList.toggle('on',showLabels);$('ctxb').classList.toggle('on',showCtx);$('minib').classList.toggle('on',!document.body.classList.contains('nomini'));
 for(const k in WHO)if(isLook(ui?.looks?.[k],k)&&ui.looks[k][0]>=(WHO[k].lo||80))looks[k]=ui.looks[k];
 if(Object.hasOwn(WHO,ui?.who||'')&&(!WHO[ui.who].you||looks.me))who=ui.who;if(looks.me&&!WHO[who].you&&!WHO[who].p)who='me';if(Array.isArray(ui?.cast))cast=[...new Set(ui.cast)].filter(k=>Object.hasOwn(WHO,k)&&!WHO[k].p&&!WHO[k].you).slice(0,MOST);if(Object.hasOwn(WHO,ui?.self||'')&&!WHO[ui.self].p)lastSelf=ui.self;
 if(!WHO[who].you)firstKit={name:who,p:kitOf(who)};
 applyPalette();bringPup();calmStart();drawSide();setDrawer(false);setView(ui?.view||'third');if(data?.editing)setEdit(true);
 resize();update(.016);buildShaders();await new Promise(f=>whenBuilt(f));draw();drawn=true;shaderSets.add(lightKey(lit3));
 $('load').remove();
 if(state.src==='live'){if(live){state.src='';openDesign('live')}else state.src=''}
 {const u=ui?.unit||UI0?.unit,n=ui?.storey||UI0?.storey;if(u)setUnit(u);if(n)setStorey(n);const pick=homeLink();if(welcoming&&!pick)welcome();else if(pick&&!welcoming){if(pick[0]!==unit||pick[1]!==storey)welcome(true,pick)}else if(pick){welcoming=false;firstTime.on=true;setUnit(...pick);if(!leaving)setStorey(pick[1])}if(!leaving)persistUI()}drawStorey();findDuo();if(!VISIT){joinLive();openDuel();openSent()}
 // the flat goes on the screen before anything else is made. A tab in the background draws nothing, so it doesn't wait for long
 const painted=()=>new Promise(f=>{setTimeout(f,400);requestAnimationFrame(()=>setTimeout(f))});await painted();
 requestAnimationFrame(t=>{last=t;loop(t)});loadPerson(who);await painted();setTimeout(buildSurroundings,250);if(firstTime.on&&!welcoming&&!leaving&&!VISIT)openScene();
}
// the corridor, lifts and neighbours come in after the flat shows, then the estate
function buildSurroundings(){if(!showCtx)return;if(!ctxBuilt){buildStorey();bringIn(ctx,()=>showCtx)}if(!siteBuilt)setTimeout(()=>{if(showCtx){buildSite();bringIn(site,()=>showCtx)}},400)}
window.claude?.hot?.ready?window.claude.hot.ready(start):start(window.claude?.hot?.data??{});
}
