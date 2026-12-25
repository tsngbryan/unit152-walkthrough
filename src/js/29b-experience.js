/* ---------- two modes: Design, for decorating, and Experience, where the people and pets of the home live by themselves. Everybody starts in Design. Experience is a tab after View and shows only to residents (my.play); a newcomer finds a parcel at the door first (29m), joins to keep what is in it, and gets the tab with that ---------- */
let playing=false;try{playing=localStorage.getItem('unit152.mode')==='play'&&localStorage.getItem('unit152.in')==='1'}catch(e){}
// the tab wears a dot until it has been opened once
let playSeen=false;try{playSeen=!!localStorage.getItem('unit152.tried')}catch(e){}
const canPlay=()=>!!my?.play&&!VISIT,hasHood=()=>!$('hoodt').hidden;
// people and pets do things by themselves; in Design they stay where they are
function alive(){return playing||!!VISIT}
// something from the game is being put up in Design: Done brings the game back
let fromPlay=false;function borrowDesign(){const was=playing;setMode(false);fromPlay=was;setEdit(true)}
// the game is played in your own home. The first time, the design on screen becomes it
function comeHome(){if(!canPlay()||state.src==='home'||state.src==='live')return;if(my.rev){
 // a design that is saved nowhere yet, such as a friend's seed, is kept first
 if(!state.src&&state.items.length){keepCopy(curDesign());toast('Your other design is under Home Themes')}openHome().catch(e=>toast(e.message))}else{homeRev(0);state.src='home';saveCurrent();drawSide();pushHome()}}
function setMode(on){on=!!on&&canPlay();playing=on;fromPlay=false;if(on)comeHome();if(on&&!playSeen){playSeen=true;if(!VISIT)try{localStorage.setItem('unit152.tried','1')}catch(e){}}if(on)tab='play';else if(tab==='play')tab='designs';if(!VISIT)try{localStorage.setItem('unit152.mode',on?'play':'design')}catch(e){}if(on){if(editing)setEdit(false);if(measuring)setMeasure(false);setDrawer(false);if(roam)setView('third')}if(!on)setDrawer(document.body.classList.contains('drawer'));drawMode();if(on)showNote('')}
function drawMode(){const can=canPlay();if(playing&&asked&&!can&&!VISIT){playing=fromPlay=false;if(tab==='play')tab='designs';setDrawer(document.body.classList.contains('drawer'))}const on=playing&&!VISIT;$('m-play').hidden=!can;document.body.classList.toggle('playing',on);$('m-play').classList.toggle('live',on);$('games').hidden=!on||!can;
 $('parcelb').hidden=!post.waiting.length;$('parcelb').lastElementChild.textContent=post.waiting.length;$('m-play').classList.toggle('news',can&&!on&&(!playSeen||!!post.waiting.length));drawGift();drawStars();if(!on||!can)openToday(false);lightUp()}
$('m-design').onclick=()=>setMode(false);$('playmore').onclick=e=>{const j=e.target.closest('button')?.dataset.j;if(j==='hood')setDrawer(true,'hood');else if(j==='week')openWeek(true);else if(j==='book')openBook(true);else if(j==='fb')openFeedback()};
