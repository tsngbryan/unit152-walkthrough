/* ---------- movement and collision ---------- */
let R=.2;
const onFloor=(x,z)=>!liftHome&&inHome(x,z)||OBBS.some(o=>inObb(o,x,z,.05));
// outdoors the whole body needs floor under it, clear of the parapets and of everything standing there
const inWalk=(x,z)=>{if(!liftHome&&inHome(x,z))return true;const g=R+.07;if(!onFloor(x,z)||STAND.some(o=>inObb(o,x,z,g)))return false;for(let i=0;i<8;i++){const a=i*Math.PI/4;if(!onFloor(x+Math.cos(a)*(g+.05),z+Math.sin(a)*(g+.05)))return false}return true};
const shut=(x,z)=>!onFloor(x,z)||STAND.some(o=>inObb(o,x,z))||colliders.some(q=>x>q[0]&&x<q[2]&&z>q[1]&&z<q[3]);
// steps shorten when something is right in front, and the body leans clear of a wall beside it
const roomAhead=()=>{const a=Math.sin(player.face),b=Math.cos(player.face);for(let d=R+.04;d<R+.36;d+=.08)if(shut(player.x+a*d,player.z+b*d))return Math.max(.12,(d-R)/.36);return 1};
function nudge(){const g=R+.08;let x=0,z=0;for(const[a,b,c,d]of colliders){const dx=player.x-Math.max(a,Math.min(player.x,c)),dz=player.z-Math.max(b,Math.min(player.z,d)),l=Math.hypot(dx,dz);if(l>.01&&l<g){x+=dx/l*(g-l);z+=dz/l*(g-l)}}const l=Math.hypot(x,z);return l>.1?[x*.1/l,z*.1/l]:[x,z]}
const inBox=(x,z,[a,b,c,d])=>x+R>a&&x-R<c&&z+R>b&&z-R<d;
const hits=(x,z)=>colliders.some(q=>inBox(x,z,q)&&!inBox(player.x,player.z,q));
// stand on the nearest floor that connects to most of the flat: never inside a table, never boxed in by furniture
function standClear(){const s=.12,x0=X(OX),z0=Z(OY),nx=Math.ceil(1010*S/s),nz=Math.ceil(740*S/s),at=new Int32Array(nx*nz).fill(-1),free=(x,z)=>inWalk(x,z)&&!colliders.some(q=>inBox(x,z,q));for(let i=0;i<nx*nz;i++)if(free(x0+i%nx*s,z0+(i/nx|0)*s))at[i]=0;
 let best=0,most=0,id=0;for(let i=0;i<nx*nz;i++)if(at[i]===0){const q=[i];at[i]=++id;let n=0;while(q.length){const c=q.pop(),x=c%nx;n++;for(const[k,ok]of[[c-1,x>0],[c+1,x<nx-1],[c-nx,c>=nx],[c+nx,c<nx*(nz-1)]])if(ok&&at[k]===0){at[k]=id;q.push(k)}}if(n>most){most=n;best=id}}
 if(!most)return;let d=1e9,to=null;for(let i=0;i<nx*nz;i++)if(at[i]===best){const x=x0+i%nx*s,z=z0+(i/nx|0)*s,e=Math.hypot(x-player.x,z-player.z);if(e<d){d=e;to=[x,z]}}
 // already there, or out in the corridor
 if(d<s||free(player.x,player.z)&&(player.x<x0||player.z<z0+.5||player.x>x0+nx*s||player.z>z0+nz*s||!WALK.some(q=>inBox(player.x,player.z,q))))return;[player.x,player.z]=to;player.target=null;marker.visible=false}
// how much first person takes in, top to bottom, in degrees; and where its gaze rests, a little below the horizon so what stands on the floor shows
let wideFov=84;const REST=-.16;
// walking into something small, like a stool, a pot or the edge of a doorway: step round it on the shorter side
function sidestep(dx,dz,can){const l=Math.hypot(dx,dz);if(!l)return;const u=dx/l,v=dz/l,x=player.x,z=player.z,open=[1,1];for(let k=.05;k<.56;k+=.05)for(const i of[0,1]){if(!open[i])continue;const s=i?-1:1,a=x-v*k*s,b=z+u*k*s;if(!can(a,b)){open[i]=0;continue}if(can(a+u*.12,b+v*.12)&&can(a+u*.3,b+v*.3)){const m=Math.min(k,l*.8);player.x-=v*m*s;player.z+=u*m*s;return}}}
function tryMove(dx,dz){const lost=!inWalk(player.x,player.z),can=(x,z)=>!hits(x,z)&&(inWalk(x,z)||lost&&onFloor(x,z)),x=player.x,z=player.z,l=Math.hypot(dx,dz),a=can(x+dx,z);if(a)player.x+=dx;const b=can(player.x,z+dz);if(b)player.z+=dz;
 // held up on one side only: slide along at a fair pace, or step round it when barely moving
 if(a!==b){const d=a?dx:dz,e=Math.sign(d)*(.6*l-Math.abs(d));if(Math.abs(d)<.3*l)sidestep(dx,dz,can);else if(Math.abs(d)<.6*l&&(a?can(player.x+e,z):can(x,player.z+e)))a?player.x+=e:player.z+=e}else if(!a)sidestep(dx,dz,can);return Math.hypot(player.x-x,player.z-z)/(Math.hypot(dx,dz)||1)}
// Keys being held. A release can go missing (the window menu, an input method, a shortcut that ends in a letter), so nothing here relies on it alone:
// a key that was repeating and has gone quiet counts as lifted, and any loss of focus lets go of everything.
const keys={},press={k:'',rep:false,quiet:0,walked:0},isText=el=>!!el?.matches('textarea,input:not([type=range])');
const letGo=()=>{for(const k in keys)keys[k]=false;press.k=''};
addEventListener('keydown',e=>{if(isText(e.target)||e.target.matches('input')&&e.code.startsWith('Arrow'))return;
 if(e.ctrlKey||e.metaKey||e.altKey)letGo();else{keys[e.code]=true;if(press.k!==e.code){press.k=e.code;press.rep=false}if(e.repeat)press.rep=true;press.quiet=0}
 handleKey(e)});
addEventListener('keyup',e=>{keys[e.code]=false;press.k='';if(/^(Control|Meta|Alt|OS)/.test(e.key))letGo()},true);
addEventListener('blur',letGo);document.addEventListener('visibilitychange',letGo);addEventListener('contextmenu',letGo);document.addEventListener('focusin',e=>{if(isText(e.target))letGo()});
function keyWatch(dt){if(press.k&&press.rep&&(press.quiet+=dt)>.7){keys[press.k]=false;press.k=''}}
const joy={x:0,y:0};

