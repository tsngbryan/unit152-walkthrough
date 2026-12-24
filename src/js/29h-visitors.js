/* ---------- walking together: residents inside the same home see each other move, wave and say things from the list ---------- */
// the server (app/together.js) sends who comes, goes and moves. Where I am goes out only while somebody is there to see it
const EMOTES=['👋','❤️','👏','😂','🎉','🙏'],folk=new Map();
let line=null,lineOf='',ticket='',lineWait=0,sentAt='',sendingAt=false,sentAs='',selfTag=null,folkQ=Promise.resolve(),freshSoon=0,hiddenAt=0;
const inside=()=>my?.state==='in'&&my.play&&!duel?VISIT?VISIT.id:state.src==='home'?my.id:'':'';
/* looks travel as short names and whole numbers, as in myLook() */
function asNow(){const w=KINFOLK.indexOf(who),l=lookOf(who);return WHO[who].you?{w,...Object.fromEntries(l.map((v,i)=>['a'+i,v]))}:{w,h:l[0],b:l[1],t:l[2],l:l[3],r:l[4],a:l[5]}}
function figureOf(l){const w=WHO[KINFOLK[l?.w]]?KINFOLK[l.w]:'man';if(WHO[w].you){const a=youFrom(l);return[w,isYou(a)?a:newYou(0)]}const a=[l?.h,l?.b,l?.t,l?.l,l?.r,l?.a].map((v,i)=>v??(i>1?-1:0));return[w,isLook(a,w)?a:[0,0,-1,-1,-1,-1]]}
function tagFor(name,o={}){const el=document.createElement('div');el.className='tag';const d=document.createElement('div');el.append(d);if(o.title>=0){const i=document.createElement('i');i.textContent=TITLES1[o.title];d.append(i)}if(name){const b=document.createElement('b');b.textContent=name;if(o.host)b.className='hosts';d.append(b)}$('folk').append(el);return el}
// one bubble at a time over each head
function bubble(el,text,big){el.querySelector('p')?.remove();const p=document.createElement('p');p.textContent=text;if(big)p.className='big';el.firstChild.prepend(p);clearTimeout(el.soon);el.soon=setTimeout(()=>p.remove(),big?2400:5000)}
function comeIn(o,here){goOut(o.k);const g=new THREE.Group(),[x,z,f,a]=o.at,m={k:o.k,name:o.name,g,p:null,x,z,f,a,t:0,el:tagFor(o.name,o)};g.position.set(x,0,z);g.rotation.y=f;g.visible=false;scene.add(g);folk.set(o.k,m);wearAs(m,o.look);if(!here)toast(o.name+' is here');countFolk()}
// figures are made one after another, so a full house doesn't freeze a phone
function wearAs(m,look){const[w,l]=figureOf(look);folkQ=folkQ.then(async()=>{if(folk.get(m.k)!==m)return;const p=await makePerson(w,l);if(folk.get(m.k)!==m){scrap(p.g);return}dress(p,l[0]?l:l.map((v,i)=>i?v:WHO[w].h));if(m.p){m.g.remove(m.p.g);scrap(m.p.g)}m.p=p;m.g.add(p.g);bringIn(p.g);redraw=true}).catch(()=>{})}
function goOut(k){const m=folk.get(k);if(!m)return;folk.delete(k);scene.remove(m.g);if(m.p)scrap(m.p.g);clearTimeout(m.el.soon);m.el.remove();countFolk();redraw=true}
function countFolk(){const n=folk.size;$('chatb').hidden=!n;$('chatb').lastElementChild.textContent=n?n+1:'';if(!n)$('chat').hidden=true}
function hangUp(){line?.close();line=null;lineOf=ticket='';for(const k of[...folk.keys()])goOut(k)}
function meetFolk(){const to=document.hidden&&Date.now()-hiddenAt>30000?'':inside();if(to===lineOf||to&&Date.now()<lineWait)return;hangUp();if(!to)return;
 lineOf=to;const l=line=new EventSource('./api/home/live?id='+encodeURIComponent(to));
 l.onmessage=e=>{if(l===line)hear(JSON.parse(e.data))};
 // the browser joins again by itself after a dropped line, and gets the whole list anew. Refused (closed or full): try later
 l.onerror=()=>{if(l!==line)return;ticket='';if(l.readyState===2){hangUp();lineWait=Date.now()+30000}}}
function hear(d){
 if(d.you){const now=new Map(d.all.map(o=>[o.k,o]));for(const[k,m]of[...folk])if(!d.back||now.get(k)?.name!==m.name)goOut(k);ticket=d.ticket;sentAt=sentAs='';arrive(d.all);for(const o of d.all)if(!folk.has(o.k))comeIn(o,true);if(VISIT&&d.all.length&&!d.back)toast(d.all.map(o=>o.name).join(', ')+(d.all.length>1?' are':' is')+' here');tellWhere()}
 else if(d.in){comeIn(d.in);sentAt='';tellWhere()}
 else if(d.out){const m=folk.get(d.out);if(m)toast(m.name+' left');goOut(d.out)}
 else if(d.m){for(const[k,x,z,f,a]of d.m){const m=folk.get(k);if(m)Object.assign(m,{x,z,f,a})}}
 else if(d.say){const m=folk.get(d.say[0]);if(m)bubble(m.el,PHRASES[d.say[1]])}
 else if(d.do){const m=folk.get(d.do[0]);if(m){bubble(m.el,EMOTES[d.do[1]],true);act(m.p,d.do[1])}}
 else if(d.as){const m=folk.get(d.as[0]);if(m)wearAs(m,d.as[1])}
 else if(d.home)again();
 else if(d.won){if(!VISIT)postDay=0;toast(d.from==='visit'?`+${d.won} ⭐ Thanks for visiting`:`+${d.won} ⭐ You had a visitor`);if(!VISIT)fetchPost().catch(()=>{})}
 // moved: this account is in a home on another phone. It gets the line back when this one is picked up again
 else if(d.bye){hangUp();lineWait=d.bye==='moved'?Infinity:Date.now()+30000;if(d.bye==='closed'&&VISIT){toast('This home has closed its door');setTimeout(goHome,1800)}}}
// a guest starts just inside the front door, a step away from anybody already there
let arrived=!VISIT;function arrive(all){if(!arrived){arrived=true;player.x=X(R3?705:906);player.z=Z(R3?262:268)+.9;player.target=null;player.yaw=2.5;player.face=0;standClear()}for(let i=0;i<12&&all.some(o=>Math.hypot(player.x-o.at[0],player.z-o.at[1])<.6);i++){const a=Math.random()*6.3;tryMove(Math.cos(a)*.3,Math.sin(a)*.3)}}
const act=(p,n)=>{if(p&&!p.cat&&(n===0||n===4))p.wave=.7};
// the owner moved something: look again, at most every few seconds
function again(){clearTimeout(freshSoon);freshSoon=setTimeout(async()=>{const d=await seeHome();if(!d)return;const at=[player.x,player.z];loadDesign(d,'visit');[player.x,player.z]=at;standClear()},2500)}
async function tell(o){if(!ticket)return;await home('move',{t:ticket,...o})}
async function tellWhere(){if(!ticket||!folk.size||sendingAt)return;const as=JSON.stringify(asNow()),
 // out of the home nobody is told where: a way along the corridor would give the unit away
 out=liftHome||!inHome(player.x,player.z),at=out?[0,0,0,1]:[+player.x.toFixed(2),+player.z.toFixed(2),+player.face.toFixed(1),roam?1:0],o={};if(at+''!==sentAt)o.at=at;if(as!==sentAs)o.as=JSON.parse(as);if(!o.at&&!o.as)return;
 sendingAt=true;try{await tell(o);if(o.at)sentAt=at+'';if(o.as)sentAs=as}catch(e){if(o.as&&e.code===400)sentAs=as;if(e.code===404&&line?.readyState===1&&ticket)hangUp()}finally{sendingAt=false}}
setInterval(tellWhere,250);setInterval(meetFolk,3000);
addEventListener('visibilitychange',()=>{if(document.hidden)hiddenAt=Date.now();else{lineWait=Math.min(lineWait,Date.now());meetFolk()}});
/* in the frame loop */
const headOf=p=>(p?.eye||1.5)+(p?.cat?.25:.32);
function walkFolk(dt){for(const m of folk.values()){m.g.visible=!m.a&&!duel&&!!m.p;if(m.g.visible){if(Math.abs(m.x-m.g.position.x)+Math.abs(m.z-m.g.position.z)>.03)redraw=true;pace(m,dt)}}}
function drawFolk(){eventOn?.draw?.();for(const m of folk.values())pin(m.el,m.g.visible,m.g.position.x,headOf(m.p),m.g.position.z);if(eventOn?.tag)pin(eventOn.tag,!!eventOn.tag.querySelector('p'),...eventOn.head());if(selfTag)pin(selfTag,view!=='first'&&!!selfTag.querySelector('p'),avatar.position.x,headOf(person),avatar.position.z)}
/* saying something */
$('emotes').innerHTML=EMOTES.map((e,i)=>`<button data-do="${i}">${e}</button>`).join('');$('lines').innerHTML=PHRASES.map((t,i)=>`<button data-say="${i}">${t}</button>`).join('');
$('chatb').onclick=()=>{$('chat').hidden=!$('chat').hidden};
$('chat').onclick=async e=>{const b=e.target.closest('button');if(!b)return;const d=b.dataset.do,o=d?{do:+d}:{say:+b.dataset.say};$('chat').hidden=true;try{await tell(o);selfTag||=tagFor('');bubble(selfTag,d?EMOTES[d]:PHRASES[o.say],!!d);if(d)act(person,+d)}catch(x){toast(x.message)}};
