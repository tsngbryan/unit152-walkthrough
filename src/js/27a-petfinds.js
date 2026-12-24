/* ---------- in Experience a pet now and then brings you something small: it trots over with it, lays it at your feet, and a tap picks it up. app/petfinds.js decides what and when; it waits there until it is picked up ---------- */
let gift1=null,giftDay=0,giftT=12;
const mouthAt=b=>b.B.head.localToWorld(v0.set(0,-b.usual*.0009,b.usual*(b.dog?.0052:.0035)));
// it was picked up, or the scene is over: what was not picked up comes again
function dropGift(){if(!gift1)return;const{p,g,pin}=gift1;gift1=null;if(pin)dropPin(pin);giftDay=0;if(p.do==='bring'){p.do='sit';p.left=2;p.way=null}scene.remove(g);unbake(g);}
// looks once a day, a little while after you came home, and only while nothing else is going on
function liveFind(dt){if(gift1){const G=gift1,{g,p}=G;if(!inPlay()||VISIT||!pals4.has(p.item.id)&&G.held){dropGift();giftT=5;return}
  if(G.held){if(!p.b)return;mouthAt(p.b);g.position.set(v0.x,v0.y-.012,v0.z);g.rotation.y=p.face+Math.PI/2}
  else{G.t+=dt;if(G.y>0){G.v-=9.8*dt;G.y=Math.max(0,G.y+G.v*dt)}g.position.y=G.y+(G.y?0:.012+.012*Math.sin(G.t*3));g.rotation.y+=dt*.8}return}
 if((giftT-=dt)>0)return;giftT=4;if(!inPlay()||VISIT||eventOn||editing||unboxing||making||!indoors(player.x,player.z))return;const p=[...pals4.values()].find(q=>q.b&&!q.me&&q.y<.2&&!q.toy&&!q.jump&&q.do!=='nap');if(!p)return;
 const d=Math.floor((Date.now()+288e5)/864e5);if(d===giftDay)return;giftT=30;home('petfind').then(r=>{giftDay=d;if(r.item>=0)bringFind(p,r.item)}).catch(()=>{})}
// the founder can try it: the same scene, with nothing kept
function tryFind(){const p=[...pals4.values()].find(q=>q.b&&!q.me);if(!p)return toast('Get a pet first, with the paw button');const l=FINDS.flatMap((f,i)=>f[0]==='petfind'?[i]:[]);bringFind(p,oneOf(l),true)}
function bringFind(p,item,trial){const f=FINDS[item];if(gift1||!f||!p.b||p.gone||p.me)return;const g=new THREE.Group(),o={t:f[0],st:f[1],x:0,z:0,r:0,y:0};CAT[f[0]].b(g,o,PAL(),catColor(f[0],o,PAL()));bake(g);scene.add(g);gift1={p,g,item,trial,held:true,t:0,y:0,v:0};Object.assign(p,{do:'bring',act:'',way:null,hops:null,aim:null,toy:null,ask:0,glad:20,left:20,lie:Math.min(p.lie,.5)});petSay(p,'🎁')}
function bringOn(p,dt){const G=gift1;p.left-=dt;if(!G||G.p!==p||!G.held){p.do='sit';p.left=4;return}
 const d=Math.hypot(player.x-p.x,player.z-p.z);if(d<R+p.b.eye+.16||p.left<0||p.ask>0&&!p.way?.length){mouthAt(p.b);Object.assign(G,{held:false,y:v0.y,v:0});const m=floorMap(),k=[v0.x,v0.z];if(!m.ok[cellOf(m,...k)]){k[0]=p.x;k[1]=p.z}G.g.position.set(k[0],v0.y,k[1]);Object.assign(p,{do:'near',left:8,glad:6,way:null});
  // it is small and may lie behind a pot or the pet, so a button stands over it
  G.pin=addPin('🎁',k[0],.3,k[1],()=>{if(!G.asked){G.asked=true;pickFind(G)}},'Pick up what your pet brought');petSay(p,'❤️');return}
 if((p.ask-=dt)<=0){p.ask=.8;p.way=wayTo(p,nearest(player.x,player.z))}}
function tapFind(r){const G=gift1;if(!G||G.held||G.asked)return false;v0.copy(G.g.position);v0.y+=.03;if(r.distanceSqToPoint(v0)>.2**2||r.origin.distanceTo(v0)>12)return false;G.asked=true;pickFind(G);return true}
async function pickFind(G){try{const r=G.trial?null:await home('petfind',{take:true}),f=FINDS[r?r.item:G.item];if(gift1===G)dropGift();if(r){giftDay=Math.floor((Date.now()+288e5)/864e5);gotPost({...post,finds:r.finds,prizes:r.prizes})}const b=$('petgift');b.querySelector('img').src=asset(`shop/${f[0]}.${f[1]}.webp`);b.querySelector('b').textContent=calledOf(f[0],f[1]);b.dataset.f=f.slice(0,2).join('.');$('pguse').hidden=!!G.trial;b.hidden=false;if(G.p.b)petSay(G.p,'💛')}catch(e){G.asked=false;toast(e.message)}}
$('pgkeep').onclick=()=>{const t=!$('pguse').hidden;$('petgift').hidden=true;if(t)toast('Kept in the shop, under Parcels')};
$('pguse').onclick=()=>{const[t,st]=$('petgift').dataset.f.split('.');$('petgift').hidden=true;setMode(false);setEdit(true);putDown({t,st})};
