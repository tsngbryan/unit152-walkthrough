/* ---------- keys ---------- */
function handleKey(e){const k=e.code;if(duel)return duelKey(e);if(k==='Digit4'){setMeasure(!measuring);return}

 if((e.ctrlKey||e.metaKey)&&k==='KeyZ'){e.preventDefault();e.shiftKey?redo():undo();return}
 if((e.ctrlKey||e.metaKey)&&k==='KeyY'){e.preventDefault();redo();return}
 if(k==='Digit1')setView('third');if(k==='Digit2')setView('first');if(k==='Digit3')setView('top');
 if(k==='KeyV')setView({third:'first',first:'top',top:$('v-free').hidden?'third':'free',free:'third'}[roam?'free':view]);
 if(k==='KeyR'&&!(editing&&selected))recenter();if(k==='KeyC')cycleWalls();if(k==='BracketLeft')stepDesign(-1);if(k==='BracketRight')stepDesign(1);if(k==='KeyM')setDrawer(!document.body.classList.contains('drawer'));if(k==='KeyN')toggleEvening();if(k==='KeyB')setEdit(!editing);if(k==='KeyG')setShop(!shopOn);
 if(k==='Escape'){if(document.body.classList.contains('versing')){openVers('');return}if(!$('wheel').hidden){closeWheel();return}if(shopOn&&!carry){wanted?$('pkback').click():setShop(false);return}placing=null;select(null);setDrawer(false);hint()}
 if(editing&&selected){if(k==='KeyQ')rotateSel(-15);if(k==='KeyE')rotateSel(15);if(k==='KeyR')rotateSel(90);if(k==='Delete'||k==='Backspace'){e.preventDefault();delSel()}if(k==='KeyF')dupSel()}
 if(k.startsWith('Arrow')||k==='Space')e.preventDefault()}

