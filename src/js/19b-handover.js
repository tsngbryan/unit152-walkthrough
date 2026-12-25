/* ---------- overhead stays by the home. Pushed on past its edge towards the corridor, or when the character walks out there, it hands over to third person and takes itself back once you are home. A view picked by hand always stays: setView() forgets the handover ---------- */
// back: how overhead looked before it handed over, null when it did not. push: metres the camera was pushed past its edge. t: seconds left of the glide between the two. hold: the stick has to be let go first. home: the character was indoors while overhead was on
const hand={back:null,push:0,shoved:false,t:0,hold:false,home:false};
const GLIDE=1.1,easing=(dt,rate)=>hand.t>0?1-Math.exp(-dt*(2.5+45*(1-hand.t/GLIDE)**3)):rate;
const mayHand=()=>showCtx&&ctxBuilt&&!placing&&!carry&&!drag?.item&&!measuring&&!duel&&!calling&&!making&&!unboxing&&(!eventOn||!!eventOn.hall&&!eventOn.busy);
// the free spot of the corridor nearest to x, z
function outBy(x,z){for(let r=0;r<3;r+=.2)for(let i=0,n=r?20:1;i<n;i++){const a=i/n*Math.PI*2,u=x+Math.sin(a)*r,v=z+Math.cos(a)*r;if(!indoors(u,v)&&!inHome(u,v)&&inWalk(u,v)&&!colliders.some(q=>inBox(u,v,q)))return[u,v]}return null}
// changes the view and lets the camera glide there from where it is
function glideTo(v,back){const a={...arm},g=[glide.x,glide.z];setView(v);hand.back=back;Object.assign(arm,a);[glide.x,glide.z]=g;hand.t=still.matches?0:GLIDE;hand.push=0;look3=null;drag=two=null;clearTimeout(hold);if(back)persistUI()}
function downTo3(at){const{yaw,pitch,dist}=topCam;if(at){quit(self1,true);stroll=[];player.target=null;marker.visible=false;[player.x,player.z]=at;player.face=yaw+Math.PI;avatar.rotation.y=player.face}player.yaw=yaw;glideTo('third',{yaw,pitch,dist})}
function upAgain(){const b=hand.back;glideTo('top',null);Object.assign(topCam,b,{x:player.x,z:player.z});hand.hold=true}
// x, z: where overhead was pushed to; edge: how far past its limit that is
function handOver(edge){if(view!=='top'||roam)return;const push=hand.shoved&&edge>.001;hand.shoved=false;
 if(push)hand.push+=edge;else if(!drag&&!two)hand.push=0;
 if(hand.push>.6){hand.push=0;const at=mayHand()&&outBy(topCam.x,topCam.z);if(at)return downTo3(at)}
 if(indoors(player.x,player.z))hand.home=true;else if(hand.home&&(player.target||stroll.length)&&mayHand()&&pastHome(player)>.6){hand.home=false;downTo3()}}
// home again: a metre in from the front door
function handBack(){if(!hand.back||view!=='third'||drag||two||!mayHand()||!indoors(player.x,player.z))return;const[x,z]=doorAt();if(Math.hypot(player.x-x,player.z-z)>1)upAgain()}
