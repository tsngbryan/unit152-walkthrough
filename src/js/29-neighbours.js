/* ---------- the neighbourhood: sign in, one home on the server, visits, messages from a list ---------- */
// the same list, in the same order, as app/residents.js
const PHRASES=['Hello!','Want to come visit?','Love this!','Thank you!',"You're welcome",'Come again soon','On my way!','Not now, maybe later','Great idea!','Good night!'],REASONS=['Bad words made from objects','Rude or offensive','Bothering me','Private details shown'],KINFOLK=Object.keys(WHO),GROWN=k=>!!WHO[k]&&!WHO[k].you&&!['child','baby'].includes(k);
let my=null,hood=[],notes=[],desk=null,joinCode='',joinMail='',mailAsk=null,signing=false,moving=false,more='',mailTo='',homeSoon=0,homeBusy=false,heard=0,hoodV='',awake=[];
async function home(path,body,method){const r=await fetch('./api/home/'+path,{method:method||(body?'POST':'GET'),headers:{'Content-Type':'application/json'},body:body&&JSON.stringify(body)}),j=await r.json().catch(()=>({}));if(!r.ok){const e=Error(j.error||'Could not connect');e.code=r.status;throw e}return j}
const youFrom=l=>Array.from({length:'a27'in l?LONG:l.a25?l.a26?27:26:25},(_,i)=>l['a'+i]);
// your look without the worn piece (25) or without its tier (26); the longer looks keep their places
const bare=n=>looks.me.length===LONG?looks.me.map((v,i)=>i>=n&&i<27?0:v):looks.me.slice(0,n);
const myLook=()=>{if(looks.me)return{w:KINFOLK.indexOf('me'),...Object.fromEntries((looks.me[25]&&!wearable().includes(looks.me[25])?bare(25):looks.me[26]&&!raOf('wear',looks.me[25])[looks.me[26]]?bare(26):looks.me).map((v,i)=>['a'+i,v]))};const w=GROWN(who)?who:'man',l=lookOf(w);return{w:KINFOLK.indexOf(w),h:l[0],b:l[1],t:l[2],l:l[3],r:l[4],a:l[5]}},faceOf=l=>{const w=KINFOLK[l?.w];if(w==='me'){const a=youFrom(l);if(isYou(a))return`<img data-you="${a}" src="${faces.get(a+'')||'people/man.webp'}" alt="">`}return`<img src="people/${w&&GROWN(w)?w:'man'}.webp" alt="">`};
/* signing in: an email address, then the six digits sent to it */
const TERMS=3,typed={alias:'',mail:'',agree:false};
// the code is read in another app, and a phone may drop this page meanwhile, so the open question is kept for its ten minutes
const keepAsk=()=>{try{if(mailAsk||joinCode)sessionStorage.setItem('signin',JSON.stringify({mailAsk,joinCode,joinMail,at:Date.now()}));else sessionStorage.removeItem('signin')}catch(e){}};
function backToAsk(){try{const k=JSON.parse(sessionStorage.getItem('signin'));if(!k||Date.now()-k.at>6e5)return false;({mailAsk,joinCode,joinMail}=k);if(mailAsk)typed.mail=mailAsk.mail;return!!mailAsk}catch(e){return false}}
const NAME=/^\p{L}[\p{L}\p{M} '.-]{1,19}$/u;
function newcomer(){const name=$('alias').value.trim().replace(/\s+/g,' ');if(!name)throw Error('Pick an alias first.');if(!NAME.test(name))throw Error('Use 2 to 20 letters for your name.');if(!$('agree').checked)throw Error('Please accept the terms of use first.');return{terms:TERMS,name,address:{unit,storey},look:myLook()}}
async function askCode(more,p){const mail=$('mailin')?$('mailin').value.trim():mailAsk.mail;if(!mail)throw Error('Type your email address first.');const q=await home('mail',{mail,...more});typed.mail=mail;mailAsk={ticket:q.ticket,old:q.old,mail,more,p,at:Date.now()};keepAsk();drawHoodTab();$('six')?.focus();return 1}
async function giveCode(){const code=$('six').value.replace(/\D/g,'');if(code.length!==6)throw Error('The code has 6 digits.');
 try{const{ticket,p}=mailAsk,r=await home('code',{ticket,code,...p});await cameIn(r)}catch(e){if($('six')){$('six').value='';$('six').focus()}throw e}}
// the way in is the same for a new home, a new phone and an account that got its address
async function cameIn(r){const first=!my,fresh=!r.rev;document.activeElement?.blur();my=r;mailAsk=null;joinCode=joinMail='';signing=moving=false;keepAsk();typed.alias=typed.mail='';wear(my);if(!first)return toast('You now sign in with '+my.mail);
 await met();if(!my.rev)homeRev(0);else if(state.src==='home'?my.rev>homeRev():state.src?.[0]==='p')await openHome();if(first&&fresh)setDrawer(false);if(first)offerPlay()}
// other files that wait for somebody to be signed in: the parcel at a visitor's door
const met=async()=>{syncSaves();if(my&&!VISIT&&typeof signedIn==='function')try{await signedIn()}catch(e){toast(e.message)}};
// an invitation that does more than let somebody join
const byInvite=()=>!!joinCode&&joinCode!=='open';
// the sign-up screen: 'open' for anyone, or the founder's link or a beta code. Without any of them, the sign-in screen
function openJoin(invite){if(invite){joinCode=invite;joinMail='';mailAsk=null}signing=!joinCode;keepAsk();setDrawer(true,'hood');drawHoodTab()}
// before email codes there were passkeys. One made then still opens its home, and the page asks for an address straight away
const unb=s=>Uint8Array.from(atob(s.replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0)),b64k=b=>btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
async function useKey(){if(!window.PublicKeyCredential)throw Error('This browser has no passkeys. Open this page in Safari or Chrome.');const q=await home('ask',{to:'enter'}),c=await navigator.credentials.get({publicKey:{challenge:unb(q.challenge),rpId:q.rpId,userVerification:'required'}}).catch(e=>{throw Error('That passkey did not work. Try again.')}),r=c.response;return home('enter',{id:c.id,client:b64k(r.clientDataJSON),auth:b64k(r.authenticatorData),sig:b64k(r.signature)})}
const homeRev=v=>{try{if(v===undefined)return+localStorage.getItem('unit152.homerev')||0;if(!VISIT)localStorage.setItem('unit152.homerev',v)}catch(e){return 0}};
const homeDoc=()=>{const{lay,...d}=curDesign();return{...d,items:withinFinds(d.items),...(R3?{h:3}:{})}};
function keepHome(){clearTimeout(homeSoon);if(my&&!VISIT)homeSoon=setTimeout(pushHome,1500)}
async function pushHome(){if(homeBusy||!my||state.src!=='home')return;homeBusy=true;const sent=JSON.stringify(homeDoc());let late=false;
 try{const r=await home('design',{rev:homeRev(),design:JSON.parse(sent)});my.rev=r.rev;homeRev(r.rev)}
 catch(e){if(e.code===409){keepCopy(curDesign());toast('Changed on another phone. Your copy is under Home Themes.');homeBusy=false;await openHome();return}else if(e.code===401)my=null;else{toast(e.message);if(!e.code||e.code>=500||e.code===429)late=true}}finally{homeBusy=false}
 // a save that could not get through is tried again
 if(late){clearTimeout(homeSoon);homeSoon=setTimeout(pushHome,15000)}else if(state.src==='home'&&JSON.stringify(homeDoc())!==sent)keepHome()}
async function openHome(){const r=await home('design');if(!r.design)return;if((r.design.h===3)!==R3){sessionStorage.setItem('openhome','1');setUnit(my.address&&three(my.address.unit)===(r.design.h===3)?my.address.unit:r.design.h===3?(B5?136:150):(B5?138:152));return}homeRev(r.rev);my.rev=r.rev;if(state.src!=='home')autoSave(true);loadDesign(cleanDesign(r.design),'home')}
/* visiting */
const visit=async id=>goIn(id,await home('visit',{id}));
// back: the door to come out at afterwards (29l)
function goIn(id,v,back){const h3=v.design.h===3,u=v.address&&three(v.address.unit)===h3?v.address:null;sessionStorage.setItem('visit',JSON.stringify({id,name:v.name,unit:u?.unit||(h3?150:152),storey:u?.storey||7,known:!!u}));if(back)sessionStorage.setItem('hall',JSON.stringify(back));else sessionStorage.removeItem('hall');leaving=true;location.reload()}
const goHome=back=>{sessionStorage.removeItem('visit');if(back!==true)sessionStorage.removeItem('hall');leaving=true;location.reload()};
async function seeHome(){try{const v=await home('visit',{id:VISIT.id});return cleanDesign(v.design)}catch(e){goHome();return null}}
if(VISIT){document.body.classList.toggle('unknown',!VISIT.known);$('guestbar').hidden=false;$('guestbar').querySelector('b').textContent=VISIT.name+'’s home';$('gohome').onclick=()=>goHome();$('gohall').hidden=!sessionStorage.getItem('hall');$('gohall').onclick=()=>goHome(true);$('guestbar').querySelector('[data-say]').setAttribute('aria-label','Say “Love this!”');$('guestbar').querySelector('[data-say]').onclick=async()=>{try{if(my?.play&&!(await home('heart',{id:VISIT.id})).given)return toast('You gave '+VISIT.name+' a heart this week');await home('say',{id:VISIT.id,say:2});toast('“Love this!” sent to '+VISIT.name)}catch(e){toast(e.message)}}}
// an avatar made on another phone comes along with the account
function wear(m){if(looks.me||VISIT||!m?.look||KINFOLK[m.look.w]!=='me')return;const a=youFrom(m.look);if(isYou(a)){looks.me=a;loadPerson('me');persistUI()}}
/* the Friends part of the Share tab */
// the account's own buttons are folded away; a redraw leaves them as they were
let acct=false,asked=false;$('hood').addEventListener('toggle',e=>{acct=e.target.open},true);
// an activation code for one person, from an email. Signed in already: it opens Experience for this account
const BETA=/^[A-Z0-9]{4}(-[A-Z0-9]{4}){2}$/,tidyCode=c=>(c.toUpperCase().replace(/[^A-Z0-9]/g,'').match(/.{1,4}/g)||[]).join('-');
async function useCode(c){c=tidyCode(c);if(!BETA.test(c))throw Error('A code has 12 letters and numbers.');
 if(!my){joinMail=(await home('ask',{to:'join',invite:c})).mail||'';joinCode=c;mailAsk=null;signing=false;keepAsk();return}
 joinCode='';if(my.play){toast('You are already in');return}my=await home('redeem',{code:c});toast('Welcome to the beta')}
const codeBox=()=>`<input type="text" id="betacode" maxlength="20" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="Activation code" aria-label="Activation code"><div class="grp">${btn('code','Use my code')}</div>`;
async function openHood(){$('hoodt').hidden=false;const j=location.hash==='#join'?['','open']:location.hash.match(/^#j=([\w-]{32})$/),bc=VISIT?null:location.hash.match(/^#b=([\w-]{12,20})$/);if(bc)history.replaceState(null,'',location.pathname);const mid=!VISIT&&!j&&!bc&&backToAsk();if(j){joinCode=j[1];history.replaceState(null,'',location.pathname)}
 let was;try{was=localStorage.getItem('unit152.in')}catch(e){}if(was)try{my=await home('me')}catch(e){my=null}
 asked=true;wear(my);drawMode()
 if(my&&!VISIT){if(sessionStorage.getItem('openhome')){sessionStorage.removeItem('openhome');openHome().catch(e=>toast(e.message))}else if(state.src==='home'){if(my.rev>homeRev())openHome().catch(()=>{});else keepHome()}}
 if(bc)try{await useCode(bc[1])}catch(e){signing=!my;toast(e.message)}
 // the founder's link opened by somebody who lives here already. An old group link does nothing
 if(my&&!VISIT&&j&&j[1]!=='open'&&!my.founder)try{my=await home('redeem',{code:j[1]});if(my.founder)toast('You run the place now')}catch(e){}
 if(my){if(mailAsk&&!mailAsk.more.add)mailAsk=null;joinCode='';keepAsk()}await met();
 await freshen(true);if(bc||mid||j&&!my)setDrawer(true,'hood')}
const seen=v=>{try{if(v===undefined)return+localStorage.getItem('unit152.heard')||0;if(!VISIT)localStorage.setItem('unit152.heard',v)}catch(e){return 0}};
async function freshen(first){if(my?.state==='in')try{{const h=await home('neighbours'+(hood.length?'?v='+hoodV:''));if(!h.same)hood=h.neighbours;hoodV=h.v;awake=h.awake||[]}notes=(await home('notes')).notes;await fetchPost();await fetchCalls();if(my.founder)desk=await home('desk');const n=notes[0];if(n&&n.at>Math.max(heard,seen())){heard=n.at;toast(n.name+': '+PHRASES[n.say])}}catch(e){if(e.code===401||e.code===403)my=null}
 else if(my&&!first)try{my=await home('me')}catch(e){my=null}
 if(my?.state!=='in')fetchPost();
 meetFolk();
 if(!$('hood').contains(document.activeElement)||document.activeElement.tagName!=='INPUT')drawHoodTab()}
let hoodTick=0;setInterval(()=>{if(!my||document.hidden)return;const open=hoodOpen();if(++hoodTick%(open?1:4)===0)freshen()},15000);
const btn=(a,t,x='')=>`<button data-a="${a}"${x}>${t}</button>`,ago=t=>{const m=(Date.now()-t)/6e4;return m<1?'now':m<60?Math.round(m)+' min':m<1440?Math.round(m/60)+' h':Math.round(m/1440)+' d'};
const fillFaces=h=>{for(const i of h.querySelectorAll('img[data-you]'))portrait('me',i.dataset.you.split(',').map(Number)).then(u=>{i.src=u}).catch(()=>{})};
function drawHoodTab(){const h=$('hood');$('hoodn').textContent=hood.some(n=>n.waiting)?'Somebody knocked':'Visit each other';drawGift();try{if(my)localStorage.setItem('unit152.in','1');else localStorage.removeItem('unit152.in')}catch(e){}
 // redrawing keeps what was typed
 for(const[k,i]of[['alias','alias'],['mail','mailin']])if($(i))typed[k]=$(i).value;if($('agree'))typed.agree=$('agree').checked;
 if(mailAsk){const add=mailAsk.more.add,wait=Math.ceil((mailAsk.at+3e4-Date.now())/1000);h.innerHTML=`<h2>Type your code</h2><p class="note">${add||mailAsk.more.invite?'Sent to':'If somebody lives here with this address, a code is on its way to'} <b class="mail">${esc(mailAsk.mail)}</b></p>
  <input type="text" id="six" inputmode="numeric" autocomplete="one-time-code" maxlength="7" placeholder="••••••" aria-label="The 6 digits from the email">${btn('usecode',add?'Save my email':mailAsk.more.invite?'Join':'Open my home',' class="go"')}<div class="grp">${btn('resend',wait>0?'Send again in '+wait+' s':'Send again',wait>0?' disabled':'')}${btn('other','Other address')}</div><p class="note">No email? Look in spam.</p>${mailAsk.old?`<h2>Joined with a passkey?</h2><div class="grp">${btn('enter','Use my passkey')}${btn('lost','Recovery code')}</div><div id="lostbox" hidden><input type="text" id="lostcode" autocomplete="off" placeholder="Recovery code" aria-label="Recovery code"><div class="grp">${btn('recover','Open my home')}</div></div>`:''}`;
  clearTimeout(drawHoodTab.t);const tick=()=>{const b=h.querySelector('[data-a=resend]');if(!b||!mailAsk)return;const w=Math.ceil((mailAsk.at+3e4-Date.now())/1000);b.disabled=w>0;b.textContent=w>0?'Send again in '+w+' s':'Send again';if(w>0)drawHoodTab.t=setTimeout(tick,1000)};tick();return}
 const mailBox=`<input type="text" id="mailin" inputmode="email" autocomplete="email" autocapitalize="none" spellcheck="false" placeholder="Your email" aria-label="Your email" value="${esc(typed.mail)}">`;
 if(!my){h.innerHTML=(joinCode&&!signing?`<h2>Join the neighbourhood</h2><div class="who">${faceOf(myLook())}<div><b>${$('mine').textContent}</b><small>Only friends you choose see this</small></div></div><div class="grp"><button data-a="avatar">${looks.me?'Change my look':'Make your avatar'}</button>${btn('move','Change home')}</div>
  <input type="text" id="alias" maxlength="20" autocomplete="off" placeholder="Your alias" aria-label="Your alias" value="${esc(typed.alias)}">${joinMail?`<div class="who"><div><b class="mail">${esc(joinMail)}</b><small>You sign in with this email</small></div>${btn('ownmail','Change')}</div>`:mailBox+'<p class="note">For signing in. Neighbours never see it.</p>'}<label><input type="checkbox" id="agree"${typed.agree?' checked':''}><span>I am 18 or older and I accept the <a href="/terms" target="_blank" rel="noopener" style="color:inherit">terms of use</a></span></label>${btn('join',joinMail?'Join':'Email me a code',' class="go"')}<div class="grp">${btn('signin','I have a home here')}</div>`
  :!signing&&!homeRev()?`<p class="note">See each other’s homes, knock on doors and get parcels.</p>${btn('newhome','Join',' class="go"')}<div class="grp">${btn('signin','I have a home here')}</div>`
  :`<h2>Sign in</h2>${mailBox}${btn('mailcode','Email me a code',' class="go"')}${joinCode?`<div class="grp">${btn('signup','I am new here')}</div>`:'<h2>New here?</h2><div class="grp">'+btn('newhome','✨ Join',' class="on"')+'</div>'+`<h2>Have a code?</h2>${codeBox()}`}`);return}
 const D=[['closed','🔒 Only me'],['some','🤝 Friends'],['all','🏘️ Everyone']],row=(n,b)=>`<div class="who">${faceOf(n.look)}<div><b>${esc(n.name)}</b>${n.title>=0?`<i class="ttl">${TITLES1[n.title]}</i>`:''}<small>${n.waiting?'Knocked on your door':awake.includes(n.id)?'🟢 At home now':n.friend?'Your friend':''}</small></div>${b}</div>`;
 h.innerHTML=`<div class="who">${faceOf(my.look)}<div><b>${esc(my.name)}</b><small>${my.address?'#'+String(my.address.storey).padStart(2,'0')+'-'+my.address.unit:''}</small></div>${btn('leave','Sign out')}</div>`
 +(my.mail||VISIT?'':`<h2>Add your email</h2><p class="note">You need it to sign in again. Neighbours never see it.</p>${mailBox}${btn('newmail','Email me a code',' class="go"')}`)
 +(VISIT?'':`<h2>My home</h2><div class="grp">${state.src==='home'?'<button disabled>✓ Saving as you design</button>':btn('keep',my.rev?'Replace with this design':'Make this design my home')+(my.rev?btn('open','Open my home'):'')}</div>`)
 +((post.waiting.length||queue.length)&&!VISIT?`<h2>At your door</h2><div class="grp">${post.waiting.length?btn('unwrap','📦 Open a parcel ('+post.waiting.length+')'):''}${queue.map(q=>btn('greet',CALLS[q.kind].i+' From '+esc(q.name),` data-id="${q.n}"`)).join('')}</div>`:'')
 +`<h2>Who can come in</h2><div class="grp">${D.map(([k,t])=>`<button data-a="door" data-id="${k}" class="${my.door===k?'on':''}">${t}</button>`).join('')}</div>`
 +(my.state!=='in'?'':`<h2>Neighbours</h2>${[...hood].sort((a,b)=>b.waiting-a.waiting||awake.includes(b.id)-awake.includes(a.id)||b.open-a.open).map(n=>row(n,(n.waiting?btn('yes','Let in',` data-id="${n.id}"`):n.open?btn('visit','Visit',` data-id="${n.id}" class="on"`):`<button data-a="knock" data-id="${n.id}" ${n.knocked?'disabled':''}>${n.knocked?'Knocked':'Knock'}</button>`)+btn('more','⋯',` data-id="${n.id}" aria-label="More for ${esc(n.name)}"`))+(more===n.id?`<div class="more">${callRow(n.id)}${giftRow(n.id)}<div class="grp">${PHRASES.map((t,i)=>`<button data-a="say" data-id="${n.id}" data-n="${i}">${t}</button>`).join('')}</div><div class="grp">${n.friend?btn('no','Remove friend',` data-id="${n.id}"`):btn('yes','Make friend',` data-id="${n.id}"`)}${btn('block','Block',` data-id="${n.id}"`)}</div>${desk&&!desk.open?`<div class="grp">${btn('tester',desk.testers.includes(n.id)?'🎈 Is trying Experience with you':'🎈 Let them try Experience',` data-id="${n.id}"${desk.testers.includes(n.id)?' class="on"':''}`)}</div>`:''}<h2>Report</h2><div class="grp">${REASONS.map((t,i)=>`<button data-a="report" data-id="${n.id}" data-n="${i}">${t}</button>`).join('')}</div></div>`:'')).join('')||'<p class="none">Nobody else has moved in yet</p>'}`
 +(notes.length?`<h2>Messages</h2>${notes.slice(0,12).map(n=>`<div class="who"><div><b>${esc(n.name)}</b><small>${PHRASES[n.say]} · ${ago(n.at)}</small></div></div>`).join('')}`:''))
 +(desk?`<h2>Founder’s desk</h2><div class="grp">${btn('link','🔗 Copy the way in')}${btn('inbox','📥 Inbox'+(desk.news?' ('+desk.news+')':''))}</div><div class="grp">${btn('open2',desk.open?'🎈 Experience is open to everyone':'🎈 Experience: only you',desk.open?' class="on"':'')}</div>${betaDesk()}${desk.reports.map(q=>`<div class="who"><div><b>${esc(q.name)}</b><small>${REASONS[q.why]} · ${ago(q.at)}</small></div></div><div class="grp">${q.design?btn('look','See the home',` data-n="${q.n}"`):''}${btn('ban','Ban',` data-id="${q.id}"`)}${btn('drop','Dismiss',` data-n="${q.n}"`)}</div>`).join('')}${desk.banned.map(n=>`<div class="who"><div><b>${esc(n.name)}</b><small>Banned</small></div>${btn('in','Undo',` data-id="${n.id}"`)}</div>`).join('')}`:'')
 +`<details${acct?' open':''}><summary>Account</summary><div class="grp">${btn('avatar','Change my look')}${my.mail?btn('moving','✉️ '+esc(my.mail),moving?' class="on"':''):''}${btn('others','Sign out other phones')}${my.play?btn('feedback','💬 Feedback')+btn('agents',agentsOk?'🚪 Agents may knock':'🚫 No agents, please',agentsOk?'':' class="on"'):''}${btn('erase','Delete account')}</div>${moving&&my.mail?mailBox+btn('newmail','Email a code to the new address',' class="go"'):''}<p class="note"><a href="/terms" target="_blank" rel="noopener" style="color:inherit">Terms of use</a></p></details>`;
 fillFaces(h);
 if(hoodOpen()&&notes[0])seen(notes[0].at)}
// invitations for one person each: by email once the server has a mail key, or as a link to send yourself
const betaDesk=()=>{const q=desk.beta;return`<h2>Beta invitations</h2>${q.mail?`<input type="text" inputmode="email" id="mailto" autocomplete="off" autocapitalize="none" spellcheck="false" placeholder="name@example.com" aria-label="Email addresses" value="${esc(mailTo)}">`:''}<div class="grp">${q.mail?btn('mail','✉️ Send',' class="on"'):''}${btn('onelink','🔗 Copy a one-person link')}</div>${q.open.map(n=>`<div class="who"><div><b class="mail">${n.to?esc(n.to):'One-person link'}</b><small>${n.to&&!n.sent?'May not have arrived · ':''}until ${new Date(n.until).toLocaleDateString('en-SG',{day:'numeric',month:'short'})}</small></div>${n.to&&q.mail?btn('mailagain','Send again',` data-id="${n.id}"`):''}${btn('mailoff','✕',` data-id="${n.id}" aria-label="Take back"`)}</div>`).join('')}${q.joined?`<p class="note">🎈 ${q.joined} joined with a code</p>`:''}`};
$('hood').addEventListener('input',e=>{if(e.target.id==='mailto')mailTo=e.target.value;
 // six digits typed, pasted or filled in by the phone: no need to tap the button
 if(e.target.id==='six'&&e.target.value.replace(/\D/g,'').length===6)$('hood').querySelector('[data-a=usecode]').click()});
$('hood').addEventListener('keydown',e=>{if(e.key==='Enter'&&['six','mailin','alias'].includes(e.target.id))$('hood').querySelector('.go').click()});
const twice=(b,t)=>{if(b.dataset.sure)return true;const was=b.innerHTML;b.dataset.sure=1;b.textContent=t;setTimeout(()=>{delete b.dataset.sure;b.innerHTML=was},3000);return false};
const DOES={
 keepit(){openJoin('open');return 1},newhome(){openJoin('open');return 1},
 code:()=>useCode($('betacode').value),
 // several addresses may be pasted at once; the ones that fail stay in the box
 async mail(){const all=[...new Set(mailTo.split(/[\s,;]+/).filter(Boolean))];if(!all.length)throw Error('Type an email address first.');let n=0,unsure=0,why='';const left=[];
  for(const to of all)if(why)left.push(to);else try{(await home('beta',{to})).sure?n++:unsure++}catch(e){left.push(to);if(e.code!==400||all.length===1)why=e.message}
  mailTo=left.join(', ');desk=await home('desk');toast(why||(left.length?'Check the addresses still in the box':unsure?'No answer from the email service. It may still arrive.':n===1?'Invitation sent':n+' invitations sent'))},
 async mailagain(b){const r=await home('beta',{again:b.dataset.id});desk=await home('desk');toast(r.sure?'Sent again with a new code':'No answer from the email service. It may still arrive.')},
 async mailoff(b){if(!twice(b,'Sure?'))return 1;await home('beta',{drop:b.dataset.id});desk=await home('desk')},
 async onelink(){const u=location.origin+'/#b='+(await home('beta',{link:true})).code;await navigator.clipboard.writeText(u).catch(()=>prompt('One-person link',u));desk=await home('desk');toast('Copied. Works once, for 14 days.')},
 gift:b=>giveSpare(b),
 async tester(b){await home('desk',{id:b.dataset.id,tester:!desk.testers.includes(b.dataset.id)});desk=await home('desk')},
 unwrap(){openParcel();return 1},inbox(){openInbox();return 1},feedback(){openFeedback();return 1},async open2(b){if(!desk.open&&!twice(b,'Tap again to open'))return 1;await home('desk',{open:!desk.open});desk=await home('desk')},
 // an emailed invitation has proved the address already; every other way in gets a code
 async join(){const p=newcomer();if(!joinMail)return askCode({invite:joinCode},p);try{await cameIn(await home('join',{invite:joinCode,...p}))}catch(e){if(e.code===409){signing=true;drawHoodTab()}throw e}},
 // an invitation in hand comes along, so a beta code also opens Experience for a home that exists
 mailcode:()=>askCode(byInvite()?{invite:joinCode}:{}),newmail:()=>askCode({add:true}),usecode:()=>giveCode(),resend:()=>askCode(mailAsk.more,mailAsk.p),other(){mailAsk=null;keepAsk()},
 ownmail(){joinMail='';keepAsk()},signin(){signing=true},signup(){signing=false},moving(){moving=!moving},
 async others(b){if(!twice(b,'Tap again to sign them out'))return 1;const{n}=await home('leave',{others:true});toast(n?n===1?'1 other phone signed out':n+' other phones signed out':'No other phone is signed in');return 1},
 avatar(){openMaker();return 1},
 async enter(){await cameIn(await useKey())},lost(){$('lostbox').hidden=false;$('lostcode').focus();return 1},async recover(){await cameIn(await home('recover',{code:$('lostcode').value.trim()}))},
 move(){setDrawer(false);welcome(true)},
 async leave(){await home('leave',{});my=desk=null;hood=[];notes=[];drawMode()},
 async keep(b){if(my.rev&&!twice(b,'Tap again to replace'))return 1;
  // the home that makes way becomes an automatic save
  if(my.rev){const r=await home('design');if(r.design&&(r.design.h===3)===R3)addRoll(cleanDesign(r.design),'home');my.rev=r.rev}homeRev(my.rev);state.src='home';saveCurrent();drawSide();await pushHome()},open:()=>openHome(),
 async door(b){my=await home('me',{door:b.dataset.id})},visit:b=>visit(b.dataset.id),async knock(b){await home('knock',{id:b.dataset.id})},more(b){more=more===b.dataset.id?'':b.dataset.id},
 async yes(b){await home('friend',{id:b.dataset.id,yes:true});if(my.door==='closed')toast('Friend added. Your door is still closed.')},async no(b){await home('friend',{id:b.dataset.id,yes:false})},
 async say(b){await home('say',{id:b.dataset.id,say:+b.dataset.n});toast('Sent: '+PHRASES[b.dataset.n]);more=''},async block(b){if(!twice(b,'Tap again to block'))return 1;await home('block',{id:b.dataset.id});more=''},
 async report(b){if(!twice(b,'Tap again to report'))return 1;await home('report',{id:b.dataset.id,why:+b.dataset.n});more='';toast('Reported. Thank you.')},
 async link(){const u=location.origin+'/#join';await navigator.clipboard.writeText(u).catch(()=>prompt('Link to join',u));toast('Copied. Anyone can join with it.')},
 async in(b){await home('desk',{id:b.dataset.id,to:'in'})},async ban(b){if(!twice(b,'Tap again to ban'))return 1;await home('desk',{id:b.dataset.id,to:'banned'})},async drop(b){await home('desk',{report:+b.dataset.n})},
 look(b){const q=desk.reports.find(q=>q.n===+b.dataset.n),i=new Image(),d=cleanDesign(q.design);i.src=planPic(d.pal,d.items,d.out||[]);i.alt='Reported home from above';i.style.width='100%';b.replaceWith(i);return 1},
 async look2(){my=await home('me',{look:myLook()});toast('Neighbours now see this look')},
 async erase(b){if(!twice(b,'Tap again to delete'))return 1;await home('me',null,'DELETE');my=desk=null;hood=[];notes=[];drawMode();toast('Account deleted. This phone keeps its own designs.')}};
$('hood').onclick=async e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.t2){setDrawer(true,b.dataset.t2);return}const f=DOES[b.dataset.a];if(!f||b.disabled)return;b.disabled=true;try{if(await f(b)!==1){if(['yes','no','knock','block','report','in','ban','drop','enter','door','recover','join','usecode'].includes(b.dataset.a))await freshen(true);else drawHoodTab()}}catch(x){toast(x.message)}finally{b.disabled=false}};
