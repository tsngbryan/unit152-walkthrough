/* ---------- two modes: Design, for decorating, and Experience, the game. A resident sees the switch once the server says so (my.play) ---------- */
let playing=false;try{playing=localStorage.getItem('unit152.mode')==='play'}catch(e){}
const canPlay=()=>!!my?.play&&!VISIT;
function setMode(on){playing=!!on;if(!VISIT)try{localStorage.setItem('unit152.mode',on?'play':'design')}catch(e){}if(on){if(editing)setEdit(false);if(measuring)setMeasure(false);setDrawer(false);if(roam)setView('third')}drawMode()}
function drawMode(){const can=canPlay(),on=can&&playing;$('mode').hidden=!can;document.body.classList.toggle('playing',on);$('m-design').classList.toggle('on',!on);$('m-play').classList.toggle('on',on);$('games').hidden=!on;
 $('parcelb').hidden=!post.waiting.length;$('parcelb').lastElementChild.textContent=post.waiting.length;$('m-play').classList.toggle('news',!on&&!!post.waiting.length);$('stars').lastElementChild.textContent=post.points||0}
$('m-design').onclick=()=>setMode(false);$('m-play').onclick=()=>setMode(true);
$('stars').onclick=()=>toast((post.points||0)+' homemaker points');
