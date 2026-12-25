/* ---------- saves: a picture and a copy of the home that never change, to go back to with one tap ----------
   `saved` are the ones somebody made (My looks under Home Themes shows the same list); with an account they follow it. `rolls` are made by themselves before a big change and stay in this browser */
const MOSTSAVES=30,MOSTROLLS=8,inSaves=t=>t[0]==='s';let rolls=[];try{rolls=JSON.parse(localStorage.getItem(LS+'rolls')||'[]').filter(q=>Array.isArray(q?.items)).map(q=>fit(q))}catch(e){}
// what a design is made of, whatever order its pieces are in
const sigs=new WeakMap(),sigNow=d=>JSON.stringify([d.pal,d.kitchen||'slide',d.out||[],d.items.map(o=>Object.keys(o).filter(k=>k!=='id').sort().map(k=>k+':'+o[k]).join()).sort()]),sigOf=q=>{if(!sigs.has(q))sigs.set(q,sigNow(q));return sigs.get(q)};
const lookSaved=()=>inSaves(state.src||'')?saved[+state.src.slice(1)]:null,isEdited=()=>{const q=lookSaved();return q?sigNow(state)!==sigOf(q):state.src?.[0]==='p'&&!!work[state.src]};
// `calm`: how the home looked after the last tap that anybody can repeat. Only what was done by hand since then is worth an automatic save
let calm='';const setCalm=()=>{calm=sigNow(state)};
// a design that has just been opened: a ready-made one or a save is a tap away, anything else is not
const calmStart=()=>{if(state.src?.[0]==='p'&&!work[state.src]||lookSaved()&&!isEdited())setCalm();else calm=''};
function saveRolls(){if(VISIT)return;for(;;)try{localStorage.setItem(LS+'rolls',JSON.stringify(rolls));return}catch(e){if(!rolls.length)return;rolls.pop()}}
function addRoll(d,src,pic){const s=sigNow(d);if(VISIT||!d.items.length||[...saved,...rolls].some(q=>sigOf(q)===s))return;rolls.unshift({...JSON.parse(JSON.stringify(d)),src,id:uid(),at:Date.now(),...(pic?{pic}:{})});rolls.length=Math.min(rolls.length,MOSTROLLS);saveRolls()}
// before a big change. sure: also what a tap could bring back, for when it is about to be replaced on purpose
function autoSave(sure){if(VISIT||duel)return;if(state.src?.[0]==='p'&&!work[state.src])return;const s=sigNow(state);if(!sure&&s===calm||[...saved,...rolls].some(q=>sigOf(q)===s))return;addRoll(curDesign(),state.src,homePic())}
// the home from above, as it stands: no people, neighbours or labels
const savCam=new THREE.PerspectiveCamera(30,4/3,1,80);
function homePic(){try{const was={view,roam,wallMode,x:topCam.x,z:topCam.z,p:camera.position.clone()},off=[ctx,site,town,sky,avatar,marker,mate?.g,selBox,...[...pals4.values(),...castIn.values()].map(p=>p.g)].filter(g=>g?.visible);
 savCam.position.set(CEN.x,20.4,CEN.z+9.2);savCam.lookAt(CEN.x,0,CEN.z-.25);savCam.updateMatrixWorld();let pic='';
 try{for(const g of off)g.visible=false;view='top';roam=false;wallMode='cut';topCam.x=CEN.x;topCam.z=CEN.z;camera.position.copy(savCam.position);cutaway(9);pic=cornerPic(scene,savCam,320,240,isDark()?'#2c2825':'#ece5da',renderer.toneMappingExposure)}
 finally{({view,roam,wallMode}=was);topCam.x=was.x;topCam.z=was.z;camera.position.copy(was.p);for(const g of off)g.visible=true;cutaway(9)}return pic}catch(e){return''}}
const picOf=q=>q.pic||planPic(q.pal,q.items,q.out||[]);
function saveStore(){if(VISIT)return true;for(;;)try{localStorage.setItem(LS+'designs',JSON.stringify(saved));return true}catch(e){if(!rolls.length)return false;rolls.pop();saveRolls()}}
{const old=saved.filter(q=>!q.id);for(const q of old)q.id=uid();if(old.length)saveStore()}
function keepCopy(d,pic){saved.push({m:3,id:uid(),at:Date.now(),name:d.name,pal:d.pal,lay:d.lay||'',kitchen:d.kitchen,out:[...(d.out||[])],items:JSON.parse(JSON.stringify(d.items)),...(pic?{pic}:{})});if(!saveStore())toast('This browser has no room left. Delete a save first.');syncSaves();return's'+(saved.length-1)}
// designs are known by their place in the list, so the one on the screen moves up when an earlier one goes
function dropSaved(i,here){const[q]=saved.splice(i,1);if(!q)return;if(!here&&q.up){binned.push([q.up,q.id]);saveBinned()}saveStore();if(state.src==='s'+i)state.src='';else if(inSaves(state.src||'')&&+state.src.slice(1)>i)state.src='s'+(+state.src.slice(1)-1);saveCurrent()}
$('save').onclick=()=>{if(saved.length>=MOSTSAVES)return toast('Your '+MOSTSAVES+' saves are full. Delete one first.');const name=$('dname').value.trim()||copyName(),src=keepCopy({...curDesign(),name},homePic());
 // your home, and the one shared with a partner, stay where they are: the save is a copy of them
 if(state.src!=='home'&&state.src!=='live'){state.name=name;state.src=src;saveCurrent()}setCalm();$('dname').value='';folds.designs='plans';drawSide();openVers('');toast('Saved “'+name+'”')};
// back to a save. What was there goes into an automatic one first, so going back can be undone the same way
function goBack(q,roll){autoSave(true);const at=saved.indexOf(q),src=state.src==='home'||state.src==='live'&&live?state.src:!roll?'s'+at:q.src?.[0]==='p'||q.src==='home'&&my?q.src:'';
 loadDesign(JSON.parse(JSON.stringify(q)),src);if(!inSaves(src))persist();setCalm();drawSide();openVers('');if(document.body.classList.contains('narrow'))setDrawer(false);toast('Back to “'+q.name+'”')}
function drawSaves(){const n=sigNow(state),here=!isEdited()&&lookSaved()||[...saved].reverse().concat(rolls).find(q=>sigOf(q)===n),card=(q,i,k)=>`<div class="sv"><button class="plan${q===here?' on':''}" data-${k}="${i}"><img src="${picOf(q)}" alt=""><strong>${esc(q.name)}</strong><small>${q.at?ago(q.at).replace(/^now$/,'Just now').replace(/(\d)( \w+)$/,'$1$2 ago'):''}</small></button><button class="x" data-no${k}="${i}" aria-label="Delete ${esc(q.name)}">✕</button></div>`;
 $('keepn').hidden=!!(saved.length+rolls.length);$('saves').innerHTML=(saved.length?`<div class="plans">${saved.map((q,i)=>[q.at||0,i,card(q,i,'save')]).sort((a,b)=>b[0]-a[0]||b[1]-a[1]).map(q=>q[2]).join('')}</div>`:'')+(rolls.length?`<h2>Automatic</h2><div class="plans">${rolls.map((q,i)=>card(q,i,'roll')).join('')}</div>`:'')}
$('saves').onclick=e=>{const b=e.target.closest('button'),d=b?.dataset;if(!b)return;if(d.save)return goBack(saved[d.save]);if(d.roll)return goBack(rolls[d.roll],true);
 if(!twice(b,'Delete?'))return;if(d.nosave){dropSaved(+d.nosave);syncSaves();drawSide()}else{rolls.splice(+d.noroll,1);saveRolls()}drawSaves()};

/* with an account: saves go up once and never change there; q.up is the account that has a copy. A save deleted on one phone goes from the others */
let binned=[],copying=false,copyAgain=false,synced=0;try{binned=JSON.parse(localStorage.getItem(LS+'binned')||'[]').filter(q=>Array.isArray(q))}catch(e){}
const saveBinned=()=>{try{localStorage.setItem(LS+'binned',JSON.stringify(binned))}catch(e){}};
async function syncSaves(){if(!my||VISIT||leaving)return;if(copying){copyAgain=true;return}copying=true;synced=Date.now();const me1=my.id;let changed1=false;
 try{const{ids}=await home('saves?h='+(R3?3:4)),there=new Set(ids);
  for(const g of binned.filter(g=>g[0]===me1)){if(there.delete(g[1]))await home('saves',{drop:g[1]});binned=binned.filter(q=>q!==g);saveBinned()}
  for(const q of saved.filter(q=>q.up===me1&&!there.has(q.id))){dropSaved(saved.indexOf(q),true);changed1=true}
  for(const id of there){if(saved.some(q=>q.id===id))continue;const{save:v}=await home('saves?id='+id),pic=/^data:image\/jpeg;base64,[\w+/=]{1,60000}$/.test(v?.pic)?v.pic:'';if(my?.id!==me1)return;if(saved.some(q=>q.id===id)||binned.some(g=>g[1]===id))continue;
   saved.push({...cleanDesign(v),id,at:+v.at||0,up:me1,...(pic?{pic}:{})});changed1=true}
  for(const q of[...saved]){if(q.up)continue;const{up,...v}=q;try{await home('saves',{id:q.id,h:R3?3:4,save:v})}catch(e){if([400,409,413].includes(e.code))continue;throw e}q.up=me1;if(!saved.includes(q)){binned.push([me1,q.id]);saveBinned();copyAgain=true}}
  saveStore()}
 catch(e){/* tried again with the next save, or the next time the page opens */saveStore()}
 finally{copying=false;if(changed1){drawDesignTabs();drawReset();if(!$('keep').hidden)drawSaves()}if(copyAgain){copyAgain=false;syncSaves()}}}
