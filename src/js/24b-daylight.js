/* ---------- day, dusk and night ---------- */
// nightK runs from 0 (day) to 1 (night) with the height of the sun, lampK is how far the lights at home are up, and hallK the lights that run by the clock: corridors, streets and neighbours, 7pm to 7am.
// Everything that changes with the light is mixed between its day and its night value in paintLight(), so nothing switches over in one step
const ramp=(v,a,b)=>{const k=Math.min(1,Math.max(0,(v-a)/(b-a)));return k*k*(3-2*k)},mix=(a,b,k)=>a+(b-a)*k,LB=new THREE.Color(),blend=(to,day,nt,k)=>to.set(day).lerp(LB.set(nt),k);
const nightGoal=()=>evening?1:real?1-ramp(solar(rsDate,rsMin).al,-.13,.06):0,lampGoal=()=>ramp(nightGoal(),.05,.7),hallGoal=()=>evening||real&&(rsMin>=1140||rsMin<420)?1:0,dark=()=>nightGoal()>.05;
let nightK=-1,lampK=0,hallK=0,wasDark=false,sunDay=4.2,hemiDay=1.05,hemiC='#fff9f0';const FILL=2.2;let shadeMs=new Set();
let sunTo=1;
function placeSun(){sunTo=1;
 if(!real){sun.position.set(CEN.x-11,12.5,CEN.z+11);sun.color.set('#fff0d8');sunDay=4.2;hemiDay=1.05;hemiC='#fff9f0';skyMix.uS.value=1;skyMix.uD.value=0;return}
 const{al,az}=solar(rsDate,rsMin),up=al>.01,a=az-tilt()*D2R,dx=Math.sin(a),dz=-Math.cos(a)*mir;
 const open=[-16,-8,0,8,16].reduce((n,k)=>n+sunShare(rsDate,rsMin+k),0)/5,c=Math.cos(al)*25;
 sun.position.set(CEN.x+dx*c,Math.sin(al)*25,CEN.z+dz*c);sunTo=open;sunDay=5*ramp(al,-.01,.4);sun.color.set('#ffa468').lerp(LB.set('#fff0d8'),ramp(al,.02,.5));hemiDay=.3+(.45+.4*Math.min(1,Math.max(0,al)))*ramp(al,-.12,.15);hemiC='#f4f2ec';skyMix.uS.value=.45+.55*ramp(al,-.05,.2);skyMix.uD.value=.92*ramp(al,-.17,-.03)*(1-ramp(al,.02,.24))
 const wins=up&&dz>.02&&open>0,into=sunIndoors(rsDate,rsMin)>0;$('rsn').textContent=clock(rsMin);$('rst').setAttribute('aria-valuetext',clock(rsMin)+'. '+(!up?'The sun is down.':wins&&!into?'The sun is too high or too far to the side, so the hoods and walls shade the '+facing()+' windows.':wins?(open<1?'Sun reaches some of the '+facing()+' windows, and other blocks hide it from the rest.':'Sun reaches the '+facing()+' windows.'):dz>.02?'Other blocks hide the sun from the '+facing()+' windows.':'The sun is on the corridor side, so only sky light comes in.'))}
function applyLighting(){placeSun();drawSunPath();if(nightK<0){nightK=nightGoal();lampK=lampGoal();hallK=hallGoal();wasDark=dark()}paintLight()}
function paintLight(){const n=nightK,l=lampK,h=hallK;hallOn.value=h;litOn.value=lampOn.value=l;fill.value=mix(FILL,1,n);skyK.value=envK.value=1-n;
 sun.intensity=sunDay*(1-n);setLights();skyFill();blend(hemi.color,hemiC,'#6878a0',n);blend(hemi.groundColor,'#efe6da','#a08c74',n);
 skyMix.uN.value=n;renderer.toneMappingExposure=mix(.85,1.15,n);const u=skyMix.uD.value;if(scene.background?.isColor)blend(scene.background,'#cfdde6','#0f1424',n);if(scene.fog)blend(scene.fog.color,'#dfe7ec','#141a2a',n).lerp(LB.set('#d9a58a'),u*.55*(1-n*.75));
 PLAMP.emissiveIntensity=mix(.2,2.4,h);M('#fdfcf8',LAMP).emissiveIntensity=mix(.8,2.2,h);hallCeil().emissiveIntensity=mix(.5,.06,n);blend(wallPaint.color,'#ffffff','#7d8494',n);airK.value=mix(.26,.02,n);
 paneM[1].emissive.set('#ffffff');paneM[1].emissiveIntensity=1.25*h;glowHere();for(const m of litOnM)m.emissiveIntensity=2.6*l;for(const m of glowMs.values())m.opacity=.75*l;haloM.opacity=l;townLight();streetLight(h)}
// after dark the sun is not among the lights. When day comes back it joins once its shaders are built, and until then the sky gives its share, so that nothing outside turns black
const skyFill=()=>{const n=Math.max(0,nightK);hemi.intensity=mix(hemiDay,.2,n)+(lit3.sun?0:sunDay*(1-n)*.3)};
const glowHere=()=>{for(const m of shadeMs)m.emissiveIntensity=.9*lampK;for(const q of lampLights)q.intensity=q.userData.full*lampK};
// eases towards the time that was picked, so that a tap on Evening fades too
function tickLight(dt){const G=[nightGoal(),lampGoal(),hallGoal()],N=[nightK,lampK,hallK];if(dark()!==wasDark){wasDark=dark();eachHome(refreshLights)}if(G.every((g,i)=>g===N[i]))return;const k=Math.min(1,dt*4.5);[nightK,lampK,hallK]=N.map((v,i)=>Math.abs(G[i]-v)<.004?G[i]:v+(G[i]-v)*k);paintLight()}
// Every material's shader depends on how many lights there are, so a change of lights means new shaders. They are built in the background, and the lights change once they are ready, so nothing stops meanwhile
let lit3={sun:true,lamps:[]},shadersFor='';const shaderSets=new Set(),built=()=>renderer.info.programs.every(p=>p.isReady()),lightKey=q=>q.sun+'/'+q.lamps.length;
function putLights(q){for(const l of lit3.lamps)if(!q.lamps.includes(l))scene.remove(l);for(const l of q.lamps)if(l.parent!==scene)scene.add(l);sun.visible=q.sun;scene.environment=q.sun?envTex:null;lit3=q;skyFill()}
const whenBuilt=(f,t0=performance.now())=>built()||performance.now()-t0>8000?f():setTimeout(whenBuilt,30,f,t0);
function shadersReady(key,on,off){if(!drawn||shaderSets.has(key))return true;if(shadersFor)return false;shadersFor=key;on();buildShaders();off();setTimeout(whenBuilt,30,()=>{shadersFor='';shaderSets.add(key);setLights()});return false}
function setLights(){const q={sun:nightK<=.99,lamps:lampLights},was=lit3;if(q.sun===was.sun&&q.lamps===was.lamps)return;const k=lightKey(q);if(k===lightKey(was)||shadersReady(k,()=>putLights(q),()=>putLights(was)))putLights(q)}
// a home opened in the evening gets its daylight ready beforehand
function dayAhead(){if(!lit3.sun&&drawn){const was=lit3,q={sun:true,lamps:was.lamps};shadersReady(lightKey(q),()=>putLights(q),()=>putLights(was))}}
// lamps that take the place of others at once: only the first ones after dark wait for their shaders
function hangLamps(old){if(old.length&&lampLights.length&&lit3.lamps===old){putLights({...lit3,lamps:lampLights});if(drawn)shaderSets.add(lightKey(lit3))}else setLights()}
// shows a group once its shaders are ready
function bringIn(g,show=()=>true){g.visible=false;buildShaders();whenBuilt(()=>{g.visible=show()})}
