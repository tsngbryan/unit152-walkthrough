/* ---------- today: homemaker level, the day's small jobs, and pins that stand on things in the home ---------- */
// the same list as in app/experience.js
const LEVELS=[0,20,50,100,170,260,380,550],LEVEL_NAME=['New neighbour','Settling in','Homebody','Homemaker','Proud homemaker','Great host','Heart of the block','Top homemaker'];
const WORTH={parcel:5,water:3,smoke:20,rain:15,visit:10,host:10,bless:5,agent:5,enter:10,vote:3,gift:5};
// what a level lets parcels hold: places in FINDS, as in app/parcels.js
const OPENS={2:[19,24],3:[3,25],4:[14,17,26],5:[2,27]};
const levelOf=n=>LEVELS.filter(v=>v<=n).length,didToday=w=>!!post.today?.includes(w);
const findPic=i=>{const[t,k]=FINDS[i];return t==='wear'?`<i class="fp">${['','🎅','👒','👑','🌸','🎧','🧢','🦌'][k]}</i>`:`<img class="fp" src="${asset('shop/'+t+'.'+k+'.webp')}" alt="${calledOf(t,k)}">`};
function drawStars(){const p=post.points||0,l=levelOf(p),a=LEVELS[l-1],b=LEVELS[l];$('stars').innerHTML=`<span>⭐</span><b>${l}</b><i class="bar"><u style="width:${b?Math.round((p-a)/(b-a)*100):100}%"></u></i>`;$('stars').setAttribute('aria-label',`Homemaker level ${l}, ${p} points`)}
// everything the server sends after a job is done comes through here
function reward(r,from){const was=levelOf(post.points||0);gotPost(r);const now=levelOf(r.points);if(now>was){$('lvn').textContent='Level '+now;$('lvt').textContent=LEVEL_NAME[now-1];$('lvo').innerHTML=(OPENS[now]||[]).map(findPic).join('');$('lvo').previousElementSibling.hidden=!OPENS[now];$('lvup').hidden=false}else if(r.won)toast(`+${r.won} ⭐ ${from||''}`);if(!$('today').hidden)drawToday()}
const doneJob=async(what,from)=>{const r=await home('did',{what});reward(r,from);return r};
const EVENT={smoke:['💨','Something smells'],rain:['🌧️','Rain is coming']};
function drawToday(){const p=post.points||0,l=levelOf(p),b=LEVELS[l],ev=EVENT[post.event],row=(k,i,t,done,go,off)=>`<button data-j="${k}" class="job${done?' did':''}"${done&&!off||!go?' disabled':''}><span>${i}</span><b>${t}</b><em>${done?'✓':'+'+WORTH[k]}</em></button>`,pl=thirsty(true).length;
 $('today').innerHTML=`<div class="row"><h3>${LEVEL_NAME[l-1]}</h3><button data-j="x" aria-label="Close">✕</button></div><div class="lv"><b>${l}</b><i class="bar"><u style="width:${b?Math.round((p-LEVELS[l-1])/(b-LEVELS[l-1])*100):100}%"></u></i><b>${b?l+1:'★'}</b></div>`
 +(OPENS[l+1]?`<div class="opens"><small>Level ${l+1} opens</small>${OPENS[l+1].map(findPic).join('')}</div>`:'')
 +row('parcel','📦',post.waiting.length?'Open a parcel':'Next parcel tomorrow',didToday('parcel')&&!post.waiting.length,post.waiting.length)
 +row('water','💧',pl?'Water the plants':'Put a plant in your home',didToday('water'),pl)
 +row('visit','🚪',hood.some(n=>n.open)?'Visit a neighbour':'Meet your neighbours',didToday('visit'),true)
 +queue.map(q=>`<button data-j="call" data-n="${q.n}" class="job"><span>${CALLS[q.kind].i}</span><b>From ${esc(q.name)}</b><em>+${WORTH[CALLS[q.kind].w]}</em></button>`).join('')
 +(ev?row(post.event,ev[0],ev[1],didToday(post.event),!!window.EVENTS_ON):'')
 +(state.items.some(o=>CAT[o.t]?.pet)?'':`<button data-j="pick" class="job"><span>🐾</span><b>Choose a pet</b></button>`)
 +`<button data-j="week" class="job"><span>🏆</span><b>This week</b><em>${WEEKLY[weekNow()%WEEKLY.length][0]}</em></button>`
 +`<button data-j="book" class="job"><span>📖</span><b>Collections</b><em>${setCount().join(' / ')}</em></button>`+blockRow()
 +(my?.founder&&window.EVENTS_ON?`<div class="grp try"><button data-j="smoke!">Try 💨</button><button data-j="rain!">Try 🌧️</button><button data-j="pet!">Try 🐾</button><button data-j="deck!">Try 🏮</button>${CALLS.map((q,i)=>`<button data-j="try" data-n="${i}" aria-label="Try the ${q.t.toLowerCase()}">Try ${q.i}</button>`).join('')}${TIER.map((n,i)=>i?`<button data-j="tier" data-n="${i}" data-ra="${i}" aria-label="Try a parcel: ${n}">📦 ${n}</button>`:'').join('')}</div>`:'')}
function openToday(on){$('today').hidden=!on;if(on)drawToday()}
$('stars').onclick=()=>openToday($('today').hidden);
$('today').onclick=e=>{const b=e.target.closest('button');if(!b||b.disabled)return;const j=b.dataset.j;openToday(false);if(j==='parcel')openParcel();else if(j==='tier')openParcel(0,+b.dataset.n);else if(j==='visit'){if(!hood.some(n=>n.open)||!stepOut())setDrawer(true,'hood')}else if(j==='call')letIn(queue.find(q=>q.n===+b.dataset.n));else if(j==='try')letIn({kind:+b.dataset.n});else if(j==='water'){const t=thirsty()[0];if(t)walkBy(t.x,t.z);toast('Tap the 💧 on each plant')}else if(j==='pick'){borrowDesign();aisle='Pets';setShop(true)}else if(j==='week')openWeek(true);else if(j==='book')openBook(true);else if(j==='pet!')tryFind();else if(j==='deck'||j==='deck!')seeDeck(j==='deck!');else if(j!=='x')startEvent?.(j.replace('!',''))};
$('lvok').onclick=()=>{$('lvup').hidden=true};
let startEvent=null;
/* pins: small round buttons that stay on a spot in the 3D view, with a ring that fills */
const pinList=[];
function addPin(icon,x,y,z,fn,label=''){const el=document.createElement('button');el.className='pin';el.innerHTML=`<span>${icon}</span>`;if(label)el.setAttribute('aria-label',label);const p={el,x,y,z,fn,show:null};el.onclick=e=>{e.stopPropagation();p.fn?.(p)};$('pins').append(el);pinList.push(p);redraw=true;return p}
const dropPin=p=>{const i=pinList.indexOf(p);if(i>=0)pinList.splice(i,1);p.el.remove()},fillPin=(p,k)=>p.el.style.setProperty('--k',Math.round(k*100)+'%');
const inPlay=()=>canPlay()&&playing&&!editing&&!unboxing&&!making;
function drawPins(){const on=inPlay()&&view!=='top'&&!document.body.classList.contains('writing');for(const p of pinList)pin(p.el,on&&(!p.show||p.show()),p.x,p.y,p.z);drawFolk()}
// walk to a free spot near (x, z), or as near as the way there allows
function walkBy(x,z){const w=wayTo(player,nearest(x,z));if(!w?.length)return false;stroll=w.slice(0,-1);const[a,b]=w[w.length-1];stroll.push([a,b]);return true}
let stroll=[];
function strollOn(){if(!stroll.length)return;if(player.target)return;const[x,z]=stroll.shift();player.target={x,z}}
/* watering */
const PLANTY=['grow','green','sprout','plant','tall'];
let soaked=new Set(),waterDay=0,waterPins=[],splash1=[];
const thirsty=all=>state.items.filter(o=>PLANTY.includes(o.t)&&objById.get(o.id)&&(all||!soaked.has(o.id))).sort((a,b)=>(b.t==='grow')-(a.t==='grow')).slice(0,5);
function sprinkle(x,y,z){const n=70,r=Math.random,P=new Float32Array(n*3),V=[];for(let i=0;i<n;i++){P.set([x+(r()-.5)*.12,y+.12+r()*.1,z+(r()-.5)*.12],i*3);V.push([(r()-.5)*.5,.2+r()*.5,(r()-.5)*.5])}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(P,3));const o=new THREE.Points(g,cg('dropM',()=>new THREE.PointsMaterial({color:'#8fd0f2',size:.022,transparent:true,opacity:.9})));o.frustumCulled=false;scene.add(o);splash1.push({o,V,t:0})}
function watchPlants(){const want=inPlay()&&!didToday('water')&&!eventOn;if(!want){if(waterPins.length){waterPins.forEach(dropPin);waterPins=[]}return}if(waterDay!==today8()){waterDay=today8();soaked.clear()}
 const l=thirsty(),k=l.map(o=>[o.id,o.x,o.z,o.y||0]).join('|');if(k===watchPlants.k&&waterPins.length===l.length)return;watchPlants.k=k;waterPins.forEach(dropPin);waterPins=l.map(o=>{const b=new THREE.Box3().setFromObject(objById.get(o.id));return addPin('💧',o.x,b.max.y+.12,o.z,p=>{sprinkle(o.x,b.max.y,o.z);soaked.add(o.id);dropPin(p);waterPins=waterPins.filter(q=>q!==p);if(!thirsty().length)doneJob('water','The plants say thank you').catch(e=>toast(e.message))},'Water the plant')})}
let eventOn=null,daySeen=today8();
function playFrame(dt){if(splash1.length){redraw=true;for(const d of[...splash1]){d.t+=dt;const p=d.o.geometry.attributes.position;for(let i=0;i<d.V.length;i++){const v=d.V[i];v[1]-=dt*4;p.setXYZ(i,p.getX(i)+v[0]*dt,p.getY(i)+v[1]*dt,p.getZ(i)+v[2]*dt)}p.needsUpdate=true;if(d.t>.9){scene.remove(d.o);d.o.geometry.dispose();splash1.splice(splash1.indexOf(d),1)}}}
 strollOn();walkFolk(dt);eventOn?.tick(dt);maybeEvent(dt);if((playFrame.n=(playFrame.n||0)+1)%15===0){watchPlants();
  // past midnight the seedlings have grown
  if(daySeen!==today8()){daySeen=today8();for(const o of state.items)if(o.t==='grow')buildItem(o)}}}
