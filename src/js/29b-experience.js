/* ---------- two modes: Design, for decorating, and Experience, where the people and pets of the home live by themselves. Everybody has both; the neighbourhood in it (parcels, visits, points) is for residents (my.play), and a visitor finds a parcel at the door first (29m) ---------- */
let playing=false;try{playing=localStorage.getItem('unit152.mode')==='play'}catch(e){}
const canPlay=()=>!!my?.play&&!VISIT,hasHood=()=>!$('hoodt').hidden;
// people and pets do things by themselves; in Design they stay where they are
function alive(){return playing||!!VISIT}
// something from the game is being put up in Design: Done brings the game back
let fromPlay=false;function borrowDesign(){const was=playing;setMode(false);fromPlay=was;setEdit(true)}
// the game is played in your own home. The first time, the design on screen becomes it
function comeHome(){if(!canPlay()||state.src==='home'||state.src==='live')return;if(my.rev){
 // a design that is saved nowhere yet, such as a friend's seed, is kept first
 if(!state.src&&state.items.length){keepCopy(curDesign());toast('Your other design is under Home Themes')}openHome().catch(e=>toast(e.message))}else{homeRev(0);state.src='home';saveCurrent();drawSide();pushHome()}}
function setMode(on){playing=!!on;fromPlay=false;if(on)comeHome();if(!VISIT)try{localStorage.setItem('unit152.mode',on?'play':'design')}catch(e){}if(on){if(editing)setEdit(false);if(measuring)setMeasure(false);setDrawer(false);if(roam)setView('third')}drawMode();layDoor();if(on)firstParcel();else showNote('')}
function drawMode(){const can=canPlay(),on=playing&&!VISIT;$('mode').hidden=!!VISIT;document.body.classList.toggle('playing',on);$('m-design').classList.toggle('on',!on);$('m-play').classList.toggle('on',on);$('games').hidden=!on||!can&&!hasHood();$('stars').hidden=$('fbb').hidden=!can;$('meet').hidden=can||!!post.waiting.length;
 $('parcelb').hidden=!post.waiting.length;$('parcelb').lastElementChild.textContent=post.waiting.length;$('m-play').classList.toggle('news',!on&&!!post.waiting.length);drawStars();if(!on||!can)openToday(false);lightUp()}
$('m-design').onclick=()=>setMode(false);$('m-play').onclick=()=>setMode(true);$('meet').onclick=()=>meetHood();
