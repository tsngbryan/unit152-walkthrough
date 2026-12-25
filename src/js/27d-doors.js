/* ---------- doors: whoever comes to a shut one takes the handle, opens it, walks through and shuts it behind them. A tap on a door opens or shuts it for good. Pets, babies and a wheelchair find it opening by itself ---------- */
// the floor an open leaf takes up where it stays. A door that rests shut takes none, since people open it
function leafBoxes(){const bb=new THREE.Box3();return doorLeaves.filter(g=>g.userData.dr.rest).map(g=>{const D=g.userData.dr,k=D.k,y=g.scale.y;D.k=1;g.scale.y=1;setLeaf(g);g.updateMatrixWorld(true);bb.setFromObject(g);D.k=k;g.scale.y=y;setLeaf(g);g.updateMatrixWorld(true);const q=[bb.min.x,bb.min.z,bb.max.x,bb.max.z];q.leaf=1;return q})}
const dV=new THREE.Vector3(),clamp1=v=>Math.max(0,Math.min(1,v));
// from the door's own measure (c along the opening from the hinge, o out on the side it swings to) to the home, and back
const doorSpotAt=(D,c,o)=>[D.hx+D.c[0]*c+D.o[0]*o,D.hz+D.c[1]*c+D.o[1]*o],doorIn=(D,x,z)=>[(x-D.hx)*D.c[0]+(z-D.hz)*D.c[1],(x-D.hx)*D.o[0]+(z-D.hz)*D.o[1]];
// the grip that faces side s (1 where the leaf swings to), with the leaf open by k: its place, the way the grip runs and the way it looks
function gripOf(g,s,k=g.userData.dr.k){const D=g.userData.dr,was=D.k,y=g.scale.y,at=k=>{D.k=k;setLeaf(g);g.updateMatrixWorld(true)},out=h=>dV.set(0,0,Math.sign(h.z)).transformDirection(h.g.matrixWorld);g.scale.y=1;
 if(D.hand[0].side===undefined){at(0);for(const h of D.hand){out(h);h.side=dV.x*D.o[0]+dV.z*D.o[1]>0?1:-1}}
 at(k);const h=D.hand.find(h=>h.side===s),p=new THREE.Vector3(h.x,1,h.z).applyMatrix4(h.g.matrixWorld),a=new THREE.Vector3(1,0,0).transformDirection(h.g.matrixWorld);out(h);const q={x:p.x,y:1,z:p.z,up:h.up,axis:h.up?[0,1,0]:[a.x,0,a.z],face:[dV.x,dV.z]};
 g.scale.y=y;at(was);return q}
const handy=d=>canUse(d)&&!d.b.chair,hereOf=d=>d.ME?player:d;
// how far off, over the floor, a hand still gets hold of something at height y
const reachOf=(p,y=1)=>{const u=tallOf(p),r=.6*u,h=1.42*u-y;return .88*(Math.sqrt(Math.max(.03,r*r-h*h))+.25*u)};
// how far a leaf sweeps out from its hinge
const sweepOf=D=>D.m==='slide'?0:D.m==='fold'?D.len/2:D.len;
// the first shut door on somebody's way, and how far off it is
function doorAhead(d,pts,far=1.25){const me=hereOf(d);let x=me.x,z=me.z,run=0;for(const[X1,Z1]of pts){const L=Math.hypot(X1-x,Z1-z);if(L>1e-6)for(const g of doorLeaves){const D=g.userData.dr;if(D.rest||D.k>.9&&(!D.by||D.by===d))continue;const[c0,o0]=doorIn(D,x,z),[c1,o1]=doorIn(D,X1,Z1);if(o0*o1>0||Math.abs(o0-o1)<1e-6)continue;const t=o0/(o0-o1),c=c0+(c1-c0)*t;if(c<-.05||c>D.len+.1)continue;const at=run+L*t;if(at<far)return{g,D,at,s:o0>=0?1:-1}}run+=L;if(run>far)return null;x=X1;z=Z1}return null}
const freeFor=(x,z,fat)=>inHome(x,z)&&!colliders.some(([a,b,c,e])=>x>a-fat&&x<c+fat&&z>b-fat&&z<e+fat);
/* where to stand at a door: `near` with the handle in front of you, `clear` out of the way of the leaf */
function standsOf(D,s,fat,p){const n0=p?Math.max(.32,Math.min(.44,reachOf(p)*.72)):.44;const w=sweepOf(D),L=D.len,at=(c,o)=>doorSpotAt(D,c,o*s);
 const pick=(c0,o0,min)=>{let b=null,bd=1e9;for(let c=.1;c<L+.75;c+=.07)for(let o=.3;o<1.15;o+=.07){if(s>0&&Math.hypot(Math.max(0,c),o)<min)continue;const d=Math.hypot(c-c0,(o-o0)*1.15);if(d<bd&&freeFor(...at(c,o),fat)){bd=d;b=[c,o]}}return b||[c0,o0]};
 const f=Math.max(.16,fat-.02),sl=D.m==='slide',near=pick(sl?L*.55:L-.16,n0,0),clear=s>0&&w?pick(D.b?L*.85:L+.1,.56,w+f+.05):sl?near:pick(L*.62,.44,0);return{near:at(...near),clear:at(...clear),nc:near,cc:clear}}
// is anybody else standing where the leaf would go
function inSweep(D,but){if(D.m==='slide')return bodies().some(q=>q!==but&&(([c,o])=>c>-.1&&c<D.len&&Math.abs(o)<.28)(doorIn(D,q.x,q.z)));const w=sweepOf(D);return bodies().some(q=>{if(q===but)return false;const[c,o]=doorIn(D,q.x,q.z);if(Math.abs(o)<.3&&c>0&&c<D.len)return true;return o>0&&c>-.1&&Math.hypot(c,o)<w+.16&&Math.atan2(o,Math.max(.01,c))/(Math.PI/2)<D.k+.05})}
function bodies(){const l=[...castIn.values()];if(!liftHome&&person)l.push(player);for(const p of pals4.values())if(p.b)l.push(p);for(const m of folk.values())if(m.g.visible)l.push(m.g.position);if(mate?.g.visible)l.push(mate.g.position);return l}
/* starting: `to` is 1 or 0 when the door is to stay that way, and absent when somebody only wants to get through */
function doorAct(d,g,s,o={}){const D=g.userData.dr;if(D.by)return false;const st=standsOf(D,s,d.fat||R,d.b);D.by=d;d.dr={g,D,s,st,ph:'to',t:0,k:0,w:0,all:0,...o};return true}
function doorEnd(d,linger=0){const a=d.dr;if(!a)return;a.D.by=null;a.D.linger=linger;d.dr=null;if(d.b?.used&&!(d.stage&&d.stage!=='go')){melt(d.b,.4);loosen(d.b)}
 // on from here
 if(d.ME){if(d.stage==='go'&&d.spot){const e=d.spot.way.at(-1);if(e){player.target=null;d.way=wayTo({x:player.x,z:player.z,fat:R},nearest(...e))||d.way}}else if(stroll.length||player.target){const e=stroll.at(-1)||[player.target.x,player.target.z];if(indoors(...e)){const w=wayTo({x:player.x,z:player.z,fat:R},nearest(...e));if(w?.length){player.target=null;stroll=w}}}}
 else if(d.way?.length){const e=d.way.at(-1);d.way=wayTo(d,nearest(...e))||d.way}}
const setRest=(D,v)=>{D.rest=v;v===D.home?doorRest.delete(D.id):doorRest.set(D.id,v);colliders=[...colliders.filter(q=>!q.leaf),...leafBoxes()];persistUI()};
// a step of it: answers with the pace, below nought when walking backwards
function doorStep(d,dt){const a=d.dr,D=a.D,g=a.g,me=hereOf(d),L=D.len,u=tallOf(d.b),reachR=reachOf(d.b);if(!doorLeaves.includes(g)||!handy(d)){doorEnd(d);return 0}
 a.t+=dt;a.all+=dt;if(a.all>14){doorEnd(d,.5);return 0}let sp=0;
 const look=(x,z,r=6)=>{const w=Math.atan2(x-me.x,z-me.z);if(!d.ME)turnTo(d,w,dt*r);else if(view!=='first'){const f={face:player.face};turnTo(f,w,dt*r);player.face=f.face}},faceNow=()=>d.ME?player.face:d.face;
 const go=(x,z,v)=>{const dx=x-me.x,dz=z-me.z,n=Math.hypot(dx,dz),m=Math.min(n,v*dt);if(n>1e-4){me.x+=dx/n*m;me.z+=dz/n*m}const f=faceNow(),along=n>1e-4?(dx*Math.sin(f)+dz*Math.cos(f))/n:1;sp=n>.02?(along<-.2?-1:1)*m/dt:0;return n-m<.015};
 const grip=()=>gripOf(g,a.gs??=a.s),far=q=>Math.hypot(q.x-me.x,q.z-me.z),
  // the body turns towards the door more than towards the handle
  turnIn=(q,r)=>{const n=[-D.o[0]*a.s,-D.o[1]*a.s];look(me.x+n[0]*.3+(q.x-me.x)*.75,me.z+n[1]*.3+(q.z-me.z)*.75,r)};
 // the hand holds the face it can see. When the leaf turns edge-on it lets go, and takes the other lever if it is still near
 const holdOn=(w,q)=>{const e=D.m==='slide'?0:doorIn(D,me.x,me.z),n=D.k*Math.PI/2,sees=e?(e[1]*Math.cos(n)-e[0]*Math.sin(n))/(Math.hypot(...e)||1):0,v=sees>.06?1:sees<-.06?-1:0;if(e&&!D.b&&v!==a.gs){w=0;if(v&&a.w<.15)a.gs=v}a.want=w*clamp1(1-(far(q)-reachR-.06*u)/.12)};a.want=0;
 // the hand on the side of the hinge, so that the leaf passes in front of nobody; for shutting from inside, the other one
 const choose=q=>{const f=Math.atan2(-D.o[0]*a.s,-D.o[1]*a.s),h=doorSpotAt(D,0,0),x=(h[0]-me.x)*Math.cos(f)-(h[1]-me.z)*Math.sin(f);a.hand=d.b.elder?'l':(x>0?'l':'r')};
 if(a.ph==='walk'){// to a door that was tapped from further off
  const w=a.way[0];if(!w){a.ph=a.to===0?'shut':'to';a.t=0;return 0}const n=Math.hypot(w[0]-me.x,w[1]-me.z);look(w[0],w[1],9);const o=off(Math.atan2(w[0]-me.x,w[1]-me.z),faceNow());if(go(w[0],w[1],(n<.05?.5:1.5)*(view!=='first'&&o>1.1?.2:1)))a.way.shift();return sp}
 if(a.ph==='to'){const[x,z]=a.st.near,n=Math.hypot(x-me.x,z-me.z);if(n>.5)look(x,z,9);else turnIn(grip(),8);const there=go(x,z,n>.4?1.25:.8),q=grip(),w=Math.atan2(q.x-me.x,q.z-me.z);if(there&&(view==='first'&&d.ME||off(w,faceNow())<.75)||a.t>3){a.ph='open';a.t=0;a.k0=D.k;choose()}return sp}
 if(a.ph==='open'){const k=smooth(clamp1((a.t-.55)/1.05));D.k=Math.max(D.k,a.k0+(1-a.k0)*k);a.press=clamp1((a.t-.4)/.12)*clamp1((1-a.t)/.3);const q=grip();holdOn(1,q);if(a.t<.55)turnIn(q,6);
  if(a.s>0){const e=smooth(clamp1((a.t-.55)/.7));if(e>0){const[x0,z0]=a.st.near,[x1,z1]=a.st.clear;go(x0+(x1-x0)*e,z0+(z1-z0)*e,1.2)}turnIn(q,4)}
  else if(k>.22&&D.m!=='slide'){const[x,z]=doorSpotAt(D,L*.6,a.to===1?-.18:-.05);go(x,z,.75);turnIn(q,3)}else turnIn(q,4);
  if(a.to===1){if(a.t>1.75){if(!D.rest)setRest(D,1);a.ph='end';a.t=0}}
  else if(a.keys&&a.t>1.2){doorEnd(d,1.6);return sp}
  else if(a.s>0?a.t>1.35:a.t>1){a.ph='thru';a.t=0;const c=D.b?L*.66:a.s>0?Math.min(L*.58,.43):L*.6;a.go=a.s>0?[doorSpotAt(D,c,.3),doorSpotAt(D,c,-(D.m==='steel'?.55:.5))]:[doorSpotAt(D,c,0),doorSpotAt(D,c,.62)]}
  return sp}
 if(a.ph==='thru'){D.k=Math.min(1,D.k+dt*1.5);const[x,z]=a.go[0];if(a.s<0){const q=grip();holdOn(1,q)}look(x,z,7);const near=go(x,z,1.05*(WHO[d.ME?who:d.k]?.v||1));if(near)a.go.shift();
  const[,o]=doorIn(D,me.x,me.z),next=a.go.length?0:1;
  if(D.rest){if(next)doorEnd(d);return sp}
  if(!next&&!(a.s>0?o<.38:o>.5))return sp;
  // somebody else is coming, or the door is wanted open: leave it to them
  if(performance.now()-(D.asked||-1e9)<500||bodies().some(q=>q!==me&&(([c,o])=>c>-.1&&c<L+.1&&Math.abs(o)<.35)(doorIn(D,q.x,q.z)))){doorEnd(d,1.2);return sp}
  a.s=a.gs=-a.s;if(a.s>0&&!D.b&&D.m!=='slide')a.gs=-1;a.st=standsOf(D,a.s,d.fat||R,d.b);a.ph='shut';a.t=0;a.w=Math.min(a.w,.3);return sp}
 if(a.ph==='shut'){
  if(a.hand2===undefined){a.hand2=1;a.stand=a.s>0?a.st.clear:doorSpotAt(D,L*(D.b?.62:.55),-.42);
   // which hand: the one that will be nearest the handle once the body has turned to the door
   const f=Math.atan2(-D.o[0]*a.s,-D.o[1]*a.s),q=gripOf(g,a.s,a.s>0?.6:.15),x=(q.x-a.stand[0])*Math.cos(f)-(q.z-a.stand[1])*Math.sin(f);const h=d.b.elder?'l':x>0?'l':'r';if(h!==a.hand){a.hand=h;a.w=0;melt(d.b,.35)}a.caught=0}
  const q=grip(),dist=far(q);turnIn(q,a.t<.6?7:5);
  if(!a.caught){holdOn(clamp1(a.t/.25),q);if(a.w>.75||a.t>1.1)a.caught=1;
   // on the inside the walk goes on while the hand finds the handle
   if(a.s<0&&dist>reachR*.8)go(...doorSpotAt(D,Math.min(L*.5,.36),D.b?.2:Math.min(.5,L*.45)),.5);return sp}
  const slow=D.k>.05&&dist>reachR?.08:a.s>0?.62:.55,still=go(a.stand[0],a.stand[1],slow);
  // the leaf follows the hand: as far shut as it must be to stay within reach, and on by itself once the feet are still
  let k=D.k;for(;k>0;k-=.02){const e=gripOf(g,a.s,k);if(Math.hypot(e.x-me.x,e.z-me.z)<=reachR)break}k=Math.max(0,k);let to=still?0:Math.min(D.k,k);
  if(a.s>0&&sweepOf(D)){const[c,o]=doorIn(D,me.x,me.z);if(Math.hypot(c,o)<sweepOf(D)+.17)to=Math.max(to,Math.min(D.k,Math.atan2(o,Math.max(.01,c))/(Math.PI/2)+.3))}
  if(to<D.k&&!inSweep(D,me)){a.v=Math.min(1.15,(a.v||0)+dt*3);const pace=a.v*Math.min(1,.3+D.k*3);D.k=Math.max(to,D.k-pace*dt)}else a.v=0;
  holdOn(1,grip());if(D.k<=.001){D.k=0;a.done=(a.done||0)+dt;if(a.done>.16){if(a.to===0&&D.rest)setRest(D,0);a.ph='end';a.t=0}}else if(a.t>6){doorEnd(d,.3)}return sp}
 // let go of the handle
 a.want=0;if(a.t>.3)doorEnd(d);return sp}
/* the hand on the handle, laid over walking or standing. Called once the figure is in its place */
const dA=new THREE.Vector3(),dF=new THREE.Vector3();
function reachOut(d,grp,q,w,hand,o={}){const p=d.b,B=p.B,u=tallOf(p),yaw=grp.rotation.y,C=Math.cos(yaw),N=Math.sin(yaw),X=q.x-grp.position.x,Z=q.z-grp.position.z,lx=X*C-Z*N,lz=X*N+Z*C,turn=(v,x,z)=>v.set(x*C-z*N,v.y,x*N+z*C),g=sideOf(hand);
 // the back gives a little towards something further off
 const more=clamp1((Math.hypot(lx,lz)-.36*u)/(.3*u))*w;B.spine_01.rotation.x+=.13*more;B.spine_02.rotation.x+=.08*more;B.spine_02.rotation.y+=-g*.2*more+.22*Math.max(-1,Math.min(1,Math.atan2(lx,Math.max(.1,lz))))*w;B.neck_01.rotation.x+=.1*w;B.head.rotation.y+=.35*Math.max(-1,Math.min(1,Math.atan2(lx,Math.max(.1,lz))))*w;
 dA.set(0,q.axis[1],0);turn(dA,q.axis[0],q.axis[2]);dF.set(0,0,0);turn(dF,-q.face[0],-q.face[1]);
 if(q.up){// an upright bar: the thumb is on top
  holdAt(p,hand,[lx,q.y,lz],dA,dF,.012,[g*.7,-1,-.35],w,1.15,.8,.7)}
 else{// a lever: the palm lies on it with the fingers over the far side, and turns on it as the leaf swings
  dA.copy(dF);dA.y=0;handAt(p,hand,[lx,q.y+.013,lz],dA,[dF.x*.25,-1,dF.z*.25],[g*.6,-1,-.35],w,1.0,.65,.92,-.35)}}
function doorHand(d,grp,dt){const a=d.dr;if(!a)return;const p=d.b;a.w+=Math.max(-dt*3.6,Math.min(dt*3.2,(a.want||0)-a.w));if(a.w<.004||!a.hand)return;
 p.used=1;p.idle=0;p.fid='';unfidget(p);p.nk=1;for(const s of['l','r']){curl(p,s,.35,.2);limp(p,s)}const q=gripOf(a.g,a.gs??a.s);q.y=1.0-.022*(a.press||0);reachOut(d,grp,q,smooth(a.w),a.hand)}
/* you: the door takes over for the second or so it needs, and hands the walk back. Answers with the pace, or null when there is no door in it */
function doorMe(dt,ix,iz,yaw){const d=self1;d.b=person;d.fat=R;if(!d.stage||d.stage==='go'){d.x=player.x;d.z=player.z;d.face=avatar.rotation.y}const keys1=(ix||iz)&&view!=='top';if(liftHome||eventOn?.scene||editing||!person){if(d.dr)doorEnd(d);return null}
 let dir=null;if(keys1){const l=Math.hypot(ix,iz);dir=[(Math.cos(yaw)*ix+Math.sin(yaw)*iz)/l,(-Math.sin(yaw)*ix+Math.cos(yaw)*iz)/l]}
 if(d.dr){const a=d.dr;if(!keys1||a.keys&&dir[0]*a.dir[0]+dir[1]*a.dir[1]>-.2&&a.ph!=='shut'&&a.ph!=='end'){return doorStep(d,dt)}doorEnd(d,1.2)}
 if(d.stage&&d.stage!=='go')return null;
 const pts=keys1?[[player.x+dir[0]*.8,player.z+dir[1]*.8]]:player.target?[[player.target.x,player.target.z],...(d.stage==='go'?d.way:stroll)]:null,h=pts&&doorAhead(d,pts,keys1?.62:1.1);if(!h)return null;
 if(handy(d)&&!stand){if(doorAct(d,h.g,h.s,keys1?{keys:1,dir}:{}))return doorStep(d,dt);h.D.asked=performance.now();return 0}
 h.D.call=performance.now();return h.D.k<.8&&h.at<(h.s>0?sweepOf(h.D)+R+.12:.5)?0:null}
// the others: true while they wait for a door that opens by itself or that somebody else has in hand
function doorWait(f){const h=f.way?.length&&(!f.stage||f.stage==='go')&&doorAhead(f,f.way);if(!h)return false;if(handy(f)&&!editing&&doorAct(f,h.g,h.s))return false;if(h.D.by)h.D.asked=performance.now();else h.D.call=performance.now();return h.D.k<.85&&h.at<(h.s>0?sweepOf(h.D)+f.fat+.2:.55)}
// doors nobody has a hand on
function liveDoors(dt){const now=performance.now();for(const g of doorLeaves){const D=g.userData.dr;if(D.by){if(D.by.dr?.D===D){setLeaf(g);continue}D.by=null}D.linger=Math.max(0,(D.linger||0)-dt);let to=D.rest;
  if(!D.rest){if(D.linger>0||now-(D.call||-1e9)<600)to=1;else for(const q of bodies()){const[c,o]=doorIn(D,q.x,q.z);if(c<-.15||c>D.len+.15||Math.abs(o)>.95)continue;const own=q===player&&!stand&&handy({b:person})||castIn.size&&[...castIn.values()].includes(q)&&handy(q);if(Math.abs(o)<.4||!own)to=1}}
  if(to<D.k&&inSweep(D))to=D.k;if(to!==D.k){D.v=Math.min(1.3,(D.v||0)+dt*2.5);const n=D.v*Math.min(1,.25+4*Math.min(1,Math.abs(to-D.k)));D.k=to>D.k?Math.min(to,D.k+n*dt):Math.max(to,D.k-n*dt);redraw=true;setLeaf(g)}else D.v=0}}
// a tap on a leaf: you go there and open it, or shut it, and so it stays
function doorTap(e){if(eventOn&&!eventOn.hall||calling||duel||liftHome||!person)return false;setRay(e);const seen=g=>g.visible&&(g.userData.k??1)>.5,h=ray.intersectObjects(doorLeaves.filter(seen),true)[0];if(!h)return false;
 const it=ray.intersectObjects(furn.children,true).find(q=>q.object.visible&&q.object.parent.visible&&!CAT[q.object.userData.root?.userData.item.t]?.flat),w=ray.intersectObjects(wallMeshes.filter(m=>m.visible),false)[0];if(it&&it.distance<h.distance||w&&w.distance<h.distance-.03)return false;
 let g=h.object;while(g&&!doorLeaves.includes(g))g=g.parent;const D=g.userData.dr,to=D.rest?0:1;if(D.by)return true;if(stand||person.crawl)return false;if(self1.dr)doorEnd(self1);
 if(!handy(self1)){if(!canUse(self1))return false;setRest(D,to);return true}
 // from whichever side is nearer on foot
 let best=null,bl=1e9;for(const s of[1,-1]){const st=standsOf(D,s,R,person),p=to?st.near:doorSpotAt(D,D.len*.6,s>0?(D.m==='slide'?.44:D.b?.6:.62):.3*s),w=wayTo({x:player.x,z:player.z,fat:R},nearest(...p));if(!w)continue;const e=w.at(-1)||[player.x,player.z];if(Math.hypot(e[0]-p[0],e[1]-p[1])>.5)continue;let l=0,x=player.x,z=player.z,cross=0;for(const[a,b]of w){l+=Math.hypot(a-x,b-z);const o0=doorIn(D,x,z),o1=doorIn(D,a,b);if(o0[1]*o1[1]<0&&!D.rest)cross=3;x=a;z=b}l+=cross;if(l<bl){bl=l;best={s,way:[...w,p]}}}
 if(!best)return false;quit(self1,true);self1.fat=R;player.target=null;stroll=[];marker.visible=false;return doorAct(self1,g,best.s,{to,ph:'walk',way:best.way,all:-Math.min(20,bl)})}
