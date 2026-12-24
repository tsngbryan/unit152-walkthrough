/* ---------- three.js setup ---------- */
const canvas=$('c');
const renderer=new THREE.WebGLRenderer({canvas,antialias:true});
renderer.setPixelRatio(matchMedia('(pointer:coarse)').matches?1:Math.min(devicePixelRatio,1.5));
renderer.debug.checkShaderErrors=false;renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFShadowMap;
renderer.outputColorSpace=THREE.SRGBColorSpace;THREE.ShaderChunk.tonemapping_pars_fragment=THREE.ShaderChunk.tonemapping_pars_fragment.replace('vec3 CustomToneMapping( vec3 color ) { return color; }',`// Khronos PBR Neutral: colours stay true to the palette, only the brightest highlights are eased
vec3 CustomToneMapping(vec3 c){c*=toneMappingExposure;float x=min(c.r,min(c.g,c.b)),o=x<.08?x-6.25*x*x:.04;c-=o;float p=max(c.r,max(c.g,c.b));if(p>=.76){float n=1.-.0576/(p+.24-.76);c*=n/p;c=mix(vec3(n),c,1./(.15*(p-n)+1.));}return mix(vec3(dot(c,vec3(.2126,.7152,.0722))),c,.84);}`);renderer.toneMapping=THREE.CustomToneMapping;renderer.toneMappingExposure=1.05;
const scene=new THREE.Scene();
const camera=new THREE.PerspectiveCamera(55,1,.05,1500);
const hemi=new THREE.HemisphereLight('#e8f0ff','#a08c74',.35);scene.add(hemi);
const sun=new THREE.DirectionalLight('#fff0d8',3.2);sun.position.set(CEN.x-11,12.5,CEN.z+11);sun.target.position.copy(CEN);
const pmrem=new THREE.PMREMGenerator(renderer);const envTex=pmrem.fromScene(new RoomEnvironment(),.04).texture;
const coarse=matchMedia('(pointer:coarse)').matches;
// the sky mixes three pictures: day, dusk and night
const skyMix={dusk:{value:null},nite:{value:null},uS:{value:1},uD:{value:0},uN:{value:0}};
let sky;{const mk=(top,mid,bot)=>texCanvasRaw(4,256,(x,w,h)=>{const g=x.createLinearGradient(0,0,0,h);g.addColorStop(0,top);g.addColorStop(.48,mid);g.addColorStop(.52,mid);g.addColorStop(1,bot);x.fillStyle=g;x.fillRect(0,0,w,h)});
 sky=new THREE.Mesh(new THREE.SphereGeometry(260,32,16),new THREE.MeshBasicMaterial({side:THREE.BackSide,fog:false,depthWrite:false}));sky.userData.day=texCanvasRaw(1024,512,(x,w,h)=>{const g=x.createLinearGradient(0,0,0,h);[[0,'#4f86c4'],[.3,'#8fb6da'],[.49,'#dfe9ee'],[.52,'#dfe7ec'],[1,'#c9d2c4']].forEach(q=>g.addColorStop(...q));x.fillStyle=g;x.fillRect(0,0,w,h);
  // loose tropical cloud: soft puffs piled into banks, flatter and paler towards the horizon
  const r=rng(41);for(let i=0;i<34;i++){const cy=h*(.12+r()*.34),far=(cy/h-.1)/.36,cx=r()*w,sz=(46-28*far)*(.6+r()),n=16;for(let k=0;k<n;k++){const u=(r()+r()-1)*sz*2.6,a=cx+u,b=cy-r()*sz*.42*(1-Math.abs(u)/(sz*2.8)),q=sz*(.22+r()*.4);for(const o of[-w,0,w]){if(a+o<-q||a+o>w+q)continue;const c=x.createRadialGradient(a+o,b,0,a+o,b,q);c.addColorStop(0,'rgba(255,255,255,.17)');c.addColorStop(.5,'rgba(252,253,255,.08)');c.addColorStop(1,'rgba(250,252,255,0)');x.fillStyle=c;x.fillRect(a+o-q,b-q,2*q,2*q)}}}});sky.userData.night=mk('#0b1022','#2a3150','#141824');sky.userData.dusk=mk('#46568f','#e9a07a','#8d8078');sky.position.copy(CEN);sky.renderOrder=-1;scene.add(sky);
 const m=sky.material;m.map=sky.userData.day;skyMix.dusk.value=sky.userData.dusk;skyMix.nite.value=sky.userData.night;m.onBeforeCompile=o=>{Object.assign(o.uniforms,skyMix);o.fragmentShader='uniform sampler2D dusk,nite;uniform float uS,uD,uN;\n'+o.fragmentShader.replace('#include <map_fragment>','vec3 q=mix(texture2D(map,vMapUv).rgb*uS,texture2D(dusk,vMapUv).rgb,uD);diffuseColor.rgb*=mix(q,texture2D(nite,vMapUv).rgb,uN);')}}
// soft shadow edges: five taps settle most spots, and only the ones on an edge take the other twelve
{const C='texture2DCompare( shadowMap, shadowCoord.xy',five=['dx0, dy0','dx1, dy0','dx0, dy1','dx1, dy1'].map(q=>C+` + vec2( ${q} ), shadowCoord.z )`).concat(C+', shadowCoord.z )'),k=THREE.ShaderChunk.shadowmap_pars_fragment,a=k.indexOf('shadow = (',k.indexOf('float getShadow(')),e='* ( 1.0 / 17.0 );',b=k.indexOf(e,a)+e.length,all=k.slice(a,b).match(/texture2DCompare\( shadowMap, shadowCoord\.xy(?: \+ vec2\([^)]*\))?, shadowCoord\.z \)/g);
 if(a>0&&all?.length===17&&five.every(q=>all.includes(q)))THREE.ShaderChunk.shadowmap_pars_fragment=k.slice(0,a)+`float s5=${five.join('+')};shadow=s5<.5?0.:s5>4.5?1.:(s5+${all.filter(q=>!five.includes(q)).join('+')})/17.;`+k.slice(b)}
sun.castShadow=true;{const n=matchMedia('(pointer:coarse)').matches?1024:2048;sun.shadow.mapSize.set(n,n)}Object.assign(sun.shadow.camera,{left:-10,right:10,top:10,bottom:-10,near:1,far:50});sun.shadow.radius=3;sun.shadow.bias=-.0004;sun.shadow.normalBias=.02;
scene.add(sun,sun.target);

// corridor lights: the light that falls on the storey is worked out once as a small picture seen from above, and every material reads it, so any number of lamps costs one lookup
const hallMap={value:null},hallOn={value:0},hallInv={value:new THREE.Matrix4()},sunIn={value:1},envK={value:1},HB=[-4,-22,70,46],LAMP={emissive:'#fff0d8',emissiveIntensity:.25,roughness:.5};
{const t=new THREE.DataTexture(new Uint8Array(4),1,1);t.needsUpdate=true;hallMap.value=t}
// soft light indoors, worked out in advance as a small picture of the flat seen from above and read by every material:
// red is contact shadow under furniture, green the wider dimming around it (full green means outdoors), blue how close the walls are, alpha how much daylight comes in through the windows and the open door
const RL={x:-1.2,z:-1.2,w:15.6,d:12.4,s:.05},roomMap={value:null},litMap={value:null},litOn={value:0},fill={value:1},skyK={value:1};
// moving air: the leaves of a material marked by swayM() bend by themselves, worked out on the graphics chip. k is how far a tip goes in metres; h is the height of the plant when its picture doesn't run from stalk to tip
const wind={value:0},swayM=(m,k=.012,h=0)=>{m.defines={...m.defines,SWAY:''};m.userData.sway=[k,h];return m};
{const t=new THREE.DataTexture(new Uint8Array([0,255,0,128]),1,1);t.needsUpdate=true;roomMap.value=t;litMap.value=t.clone();litMap.value.needsUpdate=true}
// sunIn: how much of the direct sun gets past the other blocks to this home's windows. It dims the sun indoors only, so the world outside stays sunlit
THREE.ShaderChunk.envmap_physical_pars_fragment='uniform float envK;\n'+THREE.ShaderChunk.envmap_physical_pars_fragment.replaceAll('* envMapIntensity','* envMapIntensity * envK');
// light that adds nothing is not worked out: lamps out of reach, surfaces facing away from the sun or in full shade. The picture stays the same
const SUNNY=THREE.ShaderChunk.lights_fragment_begin.replaceAll('RE_Direct( directLight, geometryPosition','if(directLight.color.r>0.)RE_Direct( directLight, geometryPosition').replace('( directLight.visible && receiveShadow ) ? getShadow( directionalShadowMap','( directLight.color.r>0.&&receiveShadow&&dot(geometryNormal,directLight.direction)>0. ) ? getShadow( directionalShadowMap').replace('getDirectionalLightInfo( directionalLight, directLight );','getDirectionalLightInfo( directionalLight, directLight );directLight.color*=sunK;');
THREE.MeshStandardMaterial.prototype.onBeforeCompile=function(o){Object.assign(o.uniforms,{hallMap,hallOn,hallInv,sunIn,roomMap,fill,skyK,litMap,litOn,envK});if(this.defines?.SWAY!==undefined){const[k,h]=this.userData.sway;Object.assign(o.uniforms,{wind,swayK:{value:new THREE.Vector2(k,h)}})}
 o.vertexShader='uniform mat4 hallInv;varying vec3 vHP,vHN,vRP,vRN;\n#ifdef SWAY\nuniform float wind;uniform vec2 swayK;\n#endif\n'+o.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
 #ifdef SWAY
 {vec3 w=(modelMatrix*vec4(position,1.)).xyz;float a=w.x*1.9+w.z*2.7+w.y*.8,k=swayK.y>0.?smoothstep(.3,1.,position.y/swayK.y):uv.y*uv.y;k*=swayK.x*(.65+.35*sin(wind*.41+w.x*.5+w.z*.4));transformed+=k*vec3(sin(wind*1.35+a)+.35*sin(wind*3.1+a*2.3),.45*sin(wind*1.8+a*1.4),cos(wind*1.15+a*1.2)+.3*sin(wind*2.7+a*1.9));}
 #endif`).replace('#include <fog_vertex>',`#include <fog_vertex>
 vec4 hp=vec4(transformed,1.);vec3 hn=objectNormal;
 #ifdef USE_INSTANCING
 hp=instanceMatrix*hp;hn=mat3(instanceMatrix)*hn;
 #endif
 vRP=(modelMatrix*hp).xyz;vRN=mat3(modelMatrix)*hn;vRN/=max(length(vRN),1e-5);vHP=(hallInv*modelMatrix*hp).xyz;hn=mat3(hallInv)*mat3(modelMatrix)*hn;vHN=hn/max(length(hn),1e-5);
 #ifdef USE_SKINNING
 vHN=vec3(0.);
 #endif`);
 o.fragmentShader='uniform sampler2D hallMap,roomMap,litMap;uniform float hallOn,sunIn,fill,skyK,litOn;varying vec3 vHP,vHN,vRP,vRN;\n'+o.fragmentShader.replace('#include <lights_fragment_begin>',SUNNY).replace('#include <aomap_fragment>',`#include <aomap_fragment>
 {vec2 q=(vRP.xz+vRN.xz*.16-vec2(${RL.x},${RL.z}))/vec2(${RL.w},${RL.d});if(vRP.y>-.06&&vRP.y<${(2.75).toFixed(2)}&&q.x>0.&&q.y>0.&&q.x<1.&&q.y<1.){vec4 r=texture2D(roomMap,q);float in1=1.-smoothstep(.86,.96,r.g),up=smoothstep(.5,.8,vRN.y),dn=smoothstep(.5,.8,-vRN.y),sd=1.-up-dn,low=1.-smoothstep(0.,.1,vRP.y),y=vRP.y;
  float ao=1.-up*low*(.6*r.r+.42*min(r.g*1.15,1.));ao*=1.-(up*low*.5+dn*step(2.3,y)*.4)*smoothstep(.12,.75,r.b);
  ao*=1.-sd*(.34*exp(-y*7.)+.2*exp(-max(0.,2.6-y)*6.)+.3*smoothstep(.5,.95,r.b));ao*=1.-dn*(1.-step(2.,y))*.55;
  float k=mix(1.,ao*fill*mix(1.,mix(.62,1.22,r.a),skyK),in1);reflectedLight.indirectDiffuse*=k;reflectedLight.indirectSpecular*=mix(1.,ao*mix(.7,1.1,r.a),in1);reflectedLight.directDiffuse*=mix(1.,.45+.55*ao,in1);
  if(litOn>.01){vec4 L=texture2D(litMap,q);float e=3.*(y<1.2?mix(L.r,L.g,max(y,0.)/1.2):mix(L.g,L.b,min((y-1.2),1.)));e=e*(up+sd*.8)+dn*3.*L.r*(y>2.3?.36:.2);reflectedLight.indirectDiffuse+=diffuseColor.rgb*mix(vec3(1.,.76,.5),vec3(.84,.92,1.),L.a)*e*ao*in1*.42*litOn;}}}`).replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
 float sunK=1.;if(vHP.y>-1.2&&vHP.y<2.95){vec2 h=(vHP.xz+vHN.xz*.32-vec2(${HB[0].toFixed(1)},${HB[1].toFixed(1)}))/vec2(${HB[2].toFixed(1)},${HB[3].toFixed(1)});
  float k=vHN.y>.5?(vHP.y>2.5?0.:1.):vHN.y<-.5?.38:mix(.5,1.05,smoothstep(0.,2.3,vHP.y));
  totalEmissiveRadiance+=diffuseColor.rgb*texture2D(hallMap,h).rgb*vec3(1.,.93,.82)*k*hallOn;if(sunIn<.999)sunK=mix(1.,sunIn,smoothstep(.4,.6,texture2D(hallMap,h-vHN.xz*.32/vec2(${HB[2].toFixed(1)},${HB[3].toFixed(1)})).a));}`)};
const matCache=new Map();
const M=(c,o={})=>{const k=c+JSON.stringify(o);if(!matCache.has(k))matCache.set(k,new THREE.MeshStandardMaterial({color:c,roughness:.8,metalness:0,envMapIntensity:.3,...o}));return matCache.get(k)};
const MF=(c,o={})=>{const k='F'+c+JSON.stringify(o);if(!matCache.has(k))matCache.set(k,new THREE.MeshPhysicalMaterial({color:c,roughness:.9,sheen:1,sheenRoughness:.55,sheenColor:new THREE.Color(shade(c,1.4)),envMapIntensity:.25,...o}));return matCache.get(k)};
// puts a new picture of the light in place of the one a shader reads
const lightPic=(u,d,W,D)=>{u.value.dispose();const t=new THREE.DataTexture(d,W,D);t.magFilter=t.minFilter=THREE.LinearFilter;t.needsUpdate=true;u.value=t};
// a shape from plain lists: points, normals (worked out when null), picture positions, colours and triangles
const geoOf=(v,n,uv,c,ix)=>{const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(v,3));if(n)g.setAttribute('normal',new THREE.Float32BufferAttribute(n,3));if(uv)g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));if(c)g.setAttribute('color',new THREE.Float32BufferAttribute(c,3));if(ix)g.setIndex(ix);if(!n)g.computeVertexNormals();return g};
const geoC=new Map();
// gives back the shapes made for this group alone; those kept by cg() stay for the next one
const freeOwn=g=>{const kept=new Set(geoC.values());g.traverse(o=>{if(o.geometry&&!kept.has(o.geometry))o.geometry.dispose()})};
const cg=(k,f)=>{if(!geoC.has(k))geoC.set(k,f());return geoC.get(k)};
const rbox=(g,w,h,d,m,x=0,y=0,z=0,r=.03,sh=true)=>{r=Math.max(.002,Math.min(r,w/2-.002,h/2-.002,d/2-.002));const b=new THREE.Mesh(cg('r'+[w,h,d,r].map(v=>v.toFixed(3)),()=>new RoundedBoxGeometry(w,h,d,3,r)),m);b.position.set(x,y,z);b.castShadow=sh;b.receiveShadow=true;g.add(b);return b};
const BOX=new THREE.BoxGeometry(1,1,1);
const box=(g,w,h,d,m,x=0,y=0,z=0,sh=true)=>{const b=new THREE.Mesh(BOX,m);b.scale.set(w,h,d);b.position.set(x,y,z);b.castShadow=sh;b.receiveShadow=true;g.add(b);return b};
const cyl=(g,rt,rb,h,m,x=0,y=0,z=0,seg=20)=>{const b=new THREE.Mesh(cg('c'+[rt,rb,h,seg],()=>new THREE.CylinderGeometry(rt,rb,h,seg)),m);b.position.set(x,y,z);b.castShadow=true;b.receiveShadow=true;g.add(b);return b};
const sph=(g,r,m,x=0,y=0,z=0,sx=1,sy=1,sz=1)=>{const b=new THREE.Mesh(cg('s',()=>new THREE.SphereGeometry(1,20,14)),m);b.position.set(x,y,z);b.scale.set(r*sx,r*sy,r*sz);b.castShadow=true;g.add(b);return b};
function rng(a){return()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
const shade=(hex,f)=>{const c=new THREE.Color(hex);const h={};c.getHSL(h);c.setHSL(h.h,h.s,Math.min(1,Math.max(0,h.l*f)));return '#'+c.getHexString()};

/* procedural textures */
function texCanvasRaw(w,h,draw){const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return t}
function texCanvas(w,h,draw){const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=4;return t}
function woodTex(col){const r=rng(7);return texCanvas(512,512,(x,w,h)=>{const ph=h/8;for(let i=0;i<8;i++){let off=(i%2)*w*.5+r()*80;for(let k=-2;k<3;k++){x.fillStyle=shade(col,.9+r()*.2);x.fillRect(off+k*w*.62,i*ph,w*.62,ph);for(let g=0;g<6;g++){x.strokeStyle=shade(col,.82+r()*.1);x.globalAlpha=.35;x.beginPath();const yy=i*ph+r()*ph;x.moveTo(off+k*w*.62,yy);x.bezierCurveTo(off+k*w*.62+100,yy+r()*6-3,off+k*w*.62+200,yy+r()*6-3,off+(k+1)*w*.62,yy);x.stroke();x.globalAlpha=1}x.fillStyle=shade(col,.8);x.fillRect(off+k*w*.62,i*ph,1.5,ph)}x.fillStyle=shade(col,.7);x.fillRect(0,i*ph,w,2)}})}
function tileTex(col,n=4){return texCanvas(256,256,(x,w,h)=>{x.fillStyle=col;x.fillRect(0,0,w,h);const r=rng(3);for(let i=0;i<n;i++)for(let j=0;j<n;j++){x.fillStyle=shade(col,.97+r()*.06);x.fillRect(i*w/n+2,j*h/n+2,w/n-4,h/n-4)}x.fillStyle=shade(col,.8);for(let i=0;i<=n;i++){x.fillRect(i*w/n-1,0,2,h);x.fillRect(0,i*h/n-1,w,2)}})}
// prints drawn on the device: simple shapes in the palette's own colours, on paper with a light grain
function artTex(seed,st,cols,W,Hh){const r=rng(seed*977+3),lum=c=>{const q=new THREE.Color(c);return q.r*.3+q.g*.59+q.b*.11},by=[...cols].sort((a,b)=>lum(a)-lum(b)),dark=by[0],light=by[by.length-1],mid=by.slice(1,-1);let n=Math.floor(r()*mid.length);const next=()=>mid[n++%mid.length];
 return texCanvas(Math.round(W*512),Math.round(Hh*512),(x,w,h)=>{const m=Math.min(w,h),C=(c,X,Y,R)=>{x.fillStyle=c;x.beginPath();x.arc(X,Y,R,0,7);x.fill()},leaf=(X,Y,L,B,a,c,vein)=>{x.save();x.translate(X,Y);x.rotate(a);x.fillStyle=c;x.beginPath();x.moveTo(0,0);x.bezierCurveTo(B,-L*.3,B*.8,-L*.75,0,-L);x.bezierCurveTo(-B*.8,-L*.75,-B,-L*.3,0,0);x.fill();x.strokeStyle=vein;x.lineWidth=m*.006;x.beginPath();x.moveTo(0,0);x.lineTo(0,-L*.94);x.stroke();x.restore()};
  const land=()=>{const sky=next();x.fillStyle=sky;x.fillRect(0,0,w,h);C(light,w*(.3+r()*.4),h*(.24+r()*.1),m*.12);const L=[shade(next(),.85),next(),shade(light,.94),next(),dark];for(let i=0;i<4;i++){x.fillStyle=L[i];x.beginPath();const y=h*(.46+i*.14),a=(r()-.5)*h*.2;x.moveTo(0,y+a);x.bezierCurveTo(w*.3,y-h*.14-a,w*.6,y+h*.14,w,y-a*.8);x.lineTo(w,h);x.lineTo(0,h);x.fill()}};
  if(st==='hills'||st==='waves'&&W>1.3)land();
  else if(st==='arch'){x.fillStyle=light;x.fillRect(0,0,w,h);x.fillStyle=shade(light,.9);x.fillRect(0,h*.74,w,h);const cx=w*.52,R=m*.34,y=h*.46;const cs=[dark,next(),light,next(),dark,light];cs.forEach((c,i)=>{const q=R*(1-i*.15);x.fillStyle=c;x.beginPath();x.arc(cx,y,q,Math.PI,0);x.lineTo(cx+q,h*.8);x.lineTo(cx-q,h*.8);x.fill()});C(next(),cx-R*.95,h*.74,m*.13)}
  else if(st==='circles'){x.fillStyle=light;x.fillRect(0,0,w,h);const c=[next(),dark,next(),next()];x.save();x.translate(w*.5,h*.5);x.rotate(-.35);x.fillStyle=c[0];x.beginPath();x.ellipse(-m*.08,-m*.1,m*.3,m*.36,0,0,7);x.fill();x.fillStyle=c[1];x.beginPath();x.arc(m*.02,-m*.04,m*.26,1.2,4.34);x.fill();for(let i=0;i<6;i++){x.strokeStyle=light;x.lineWidth=m*.011;x.beginPath();x.arc(m*.02,-m*.04,m*(.06+i*.036),1.25,4.29);x.stroke()}x.restore();C(c[2],w*.64,h*.68,m*.14);C(light,w*.64,h*.68,m*.05);C(c[3],w*.3,h*.8,m*.06)}
  else if(st==='lines'){x.fillStyle=shade(next(),1.25);x.fillRect(0,0,w,h);const g1=dark,g2=shade(next(),.8);x.strokeStyle=g1;x.lineWidth=m*.016;x.beginPath();x.moveTo(w*.42,h*1.02);x.quadraticCurveTo(w*.46,h*.5,w*.62,h*.1);x.stroke();for(let i=0;i<8;i++){const t=.12+i*.1,X=w*(.42+.2*t*t+.04*t),Y=h*(1.02-t*.95);leaf(X,Y,m*(.42-i*.025),m*.1,(i%2?1:-1)*(1.05-i*.07)+.15,i%3?g1:g2,shade(light,.95))}}
  else if(st==='waves'){x.fillStyle=light;x.fillRect(0,0,w,h);for(let i=0;i<7;i++){x.fillStyle=i%3===2?dark:next();x.beginPath();const y=h*(.12+i*.125);x.moveTo(0,y);for(let k=0;k<=24;k++)x.lineTo(w*k/24,y+Math.sin(k*.42+i*.7)*h*.05);for(let k=24;k>=0;k--)x.lineTo(w*k/24,y+h*.075+Math.sin(k*.42+i*.7+.35)*h*.05);x.fill()}}
  else{ // a vase of flowers
   x.fillStyle=dark;x.fillRect(0,0,w,h);x.fillStyle=next();x.fillRect(0,h*.68,w,h);const vx=w*.5,vy=h*.62,V=m*.15,f=[next(),light,next()],S=[];for(let i=0;i<9;i++){const a=-1.15+i*.29+(r()-.5)*.12,L=h*(.3+r()*.16);S.push([vx+Math.sin(a)*L*.9,vy-Math.cos(a)*L,i])}x.lineWidth=m*.009;x.strokeStyle='#6f8f55';for(const[X,Y]of S){x.beginPath();x.moveTo(vx,vy);x.quadraticCurveTo(vx,(vy+Y)/2,X,Y);x.stroke()}for(let i=0;i<6;i++)leaf(vx,vy-h*.03,m*.26,m*.05,-1.2+i*.48,'#5e7d49','#8aa56f');
   for(const[X,Y,i]of S){const c=f[i%3];for(let k=0;k<7;k++){const a=k*.9;x.save();x.translate(X,Y);x.rotate(a);x.fillStyle=c;x.beginPath();x.ellipse(0,-m*.042,m*.021,m*.042,0,0,7);x.fill();x.restore()}C(i%3===1?'#e0a52a':light,X,Y,m*.016)}
   x.fillStyle=light;x.beginPath();x.moveTo(vx-V*.55,vy-V*.2);x.bezierCurveTo(vx-V*1.3,vy+V*.9,vx-V*1.1,vy+V*1.9,vx-V*.6,vy+V*2);x.lineTo(vx+V*.6,vy+V*2);x.bezierCurveTo(vx+V*1.1,vy+V*1.9,vx+V*1.3,vy+V*.9,vx+V*.55,vy-V*.2);x.fill();x.strokeStyle=dark;x.lineWidth=m*.008;for(let i=-3;i<=3;i++){x.beginPath();x.moveTo(vx+i*V*.17,vy-V*.15);x.quadraticCurveTo(vx+i*V*.36,vy+V,vx+i*V*.19,vy+V*1.98);x.stroke()}C(next(),w*.2,h*.8,m*.07);C(next(),w*.82,h*.78,m*.06)}
  x.globalAlpha=.05;for(let i=0;i<w*h/90;i++){x.fillStyle=r()>.5?'#000':'#fff';x.fillRect(r()*w,r()*h,1.5,1.5)}x.globalAlpha=1})}

