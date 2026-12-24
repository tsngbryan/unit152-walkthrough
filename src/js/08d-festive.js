/* ---------- the festive garden below each block. It is dressed in steps as the block's goal fills: 0 bare posts, 1 lights, 2 lanterns, 3 pieces around it, 4 the big centrepiece. LOOKS holds one look for every season. Everything is joined into a few meshes ---------- */
// where it stands in the block's own frame: middle, the way it faces, half its width and depth, and the columns of the block that carry a string of lights
const GARDEN={a:{x:25,z:16.2,ry:-.52,w:5.6,d:3.1,cols:[[12.9,7.7],[16.2,8.9],[22,8.9],[27.9,10.6],[32.7,13.9],[35.4,15.7],[38.7,16]]},b:{x:39.6,z:-15.6,ry:Math.PI+.36,w:4.8,d:2.7,cols:[[26.3,-11],[32.1,-11],[32.6,-6.2],[34.5,-.1],[40.9,-.5],[51.8,-4.8],[51.4,-8.7],[52.4,-13.1]]}};
const festM=[1,2].map(()=>new THREE.MeshBasicMaterial({vertexColors:true}));
// the strings light the painted pieces around them after dark: no lamps are added, each colour shines a little by itself
const festK={value:0},festPaint=()=>cg('festP',()=>{const m=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.65,envMapIntensity:.3});m.onBeforeCompile=o=>{o.uniforms.festK=festK;o.fragmentShader='uniform float festK;\n'+o.fragmentShader.replace('#include <emissivemap_fragment>','totalEmissiveRadiance+=vColor.rgb*vec3(1.,.86,.66)*festK;')};m.customProgramCacheKey=()=>'festP';return m});
function festLight(k){for(const m of festM)m.color.setScalar(1+.25*k);festK.value=.42*k}
// gathers coloured shapes and joins them: bag 0 is painted, 1 and 2 are lit
function festHeap(){const bags=[0,1,2].map(()=>({v:[],n:[],c:[],i:[]})),p=new THREE.Vector3(),c=new THREE.Color(),m=new THREE.Matrix4(),nm=new THREE.Matrix3(),o=new THREE.Object3D(),frames=[new THREE.Matrix4()];
 const put=(bag,g,col,x,y,z,sx=1,sy=sx,sz=sx,rx=0,ry=0,rz=0)=>{if(g===fBall()&&Math.max(sx,sy,sz)<.16)g=cg('fPea',()=>new THREE.SphereGeometry(1,7,5));const b=bags[bag],P=g.attributes.position,N=g.attributes.normal,from=b.v.length/3;o.position.set(x,y,z);o.rotation.set(rx,ry,rz,'YXZ');o.scale.set(sx,sy,sz);o.updateMatrix();m.multiplyMatrices(frames.at(-1),o.matrix);nm.getNormalMatrix(m);c.set(col);
  for(let i=0;i<P.count;i++){p.fromBufferAttribute(P,i).applyMatrix4(m);b.v.push(p.x,p.y,p.z);p.fromBufferAttribute(N,i).applyMatrix3(nm).normalize();b.n.push(p.x,p.y,p.z);b.c.push(c.r,c.g,c.b)}
  if(g.index)for(const i of g.index.array)b.i.push(from+i);else for(let i=0;i<P.count;i++)b.i.push(from+i)};
 // what is put inside f stands at (x, y, z), turned by ry
 const inside=(x,y,z,ry,f,s=1)=>{o.position.set(x,y,z);o.rotation.set(0,ry,0);o.scale.setScalar(s);o.updateMatrix();frames.push(frames.at(-1).clone().multiply(o.matrix));f();frames.pop()};
 const done=()=>{const g=new THREE.Group();bags.forEach((b,k)=>{if(!b.i.length)return;const q=new THREE.Mesh(geoOf(b.v,b.n,null,b.c,b.i),k?festM[k-1]:festPaint());q.userData.own=1;g.add(q)});return g};
 return{put,inside,done}}
const fBall=()=>cg('fBall',()=>new THREE.SphereGeometry(1,12,8)),fBulb=()=>cg('fBulb',()=>new THREE.IcosahedronGeometry(1,0)),fRod=()=>cg('fRod',()=>new THREE.CylinderGeometry(1,1,1,8)),fDrum=()=>cg('fDrum',()=>new THREE.CylinderGeometry(1,1,1,20)),fPot=()=>cg('fPot',()=>new THREE.CylinderGeometry(1,.72,1,14)),fCone=()=>cg('fCone',()=>new THREE.ConeGeometry(1,1,14)),fDome=()=>cg('fDome',()=>new THREE.SphereGeometry(1,20,8,0,Math.PI*2,0,Math.PI/2)),fRing=()=>cg('fRing',()=>new THREE.TorusGeometry(1,.09,6,28)),
 fStar=()=>extrude('fstar',Array.from({length:10},(_,i)=>{const r=i%2?.42:1,a=i*Math.PI/5;return[Math.sin(a)*r,Math.cos(a)*r]}),.3),
 fMoon=()=>extrude('fmoon',(()=>{const s=new THREE.Shape();s.absarc(0,0,1,.62,Math.PI*2-.62,false);const x=Math.cos(.62),y=Math.sin(.62),c=.42,r=Math.hypot(x-c,y),a=Math.atan2(y,x-c);s.absarc(c,0,r,-a,a,true);return s})(),.3),
 fHeart=()=>extrude('fheart',(()=>{const s=new THREE.Shape();s.moveTo(0,-1);s.bezierCurveTo(-1.6,.1,-.95,1.25,0,.45);s.bezierCurveTo(.95,1.25,1.6,.1,0,-1);return s})(),.3);
const GOLD='#e2ac3f',GLOW='#ffc65c';
// a flame in a small clay bowl
const diya=(h,x,y,z,s=1)=>{h.put(0,fPot(),'#a8552c',x,y+.05*s,z,.13*s,.1*s,.13*s);h.put(1,fBall(),'#ffb03a',x,y+.17*s,z,.035*s,.09*s,.035*s)};
const pots=(h,x,z,f)=>{h.put(0,fPot(),'#b8322c',x,.28,z,.34,.56,.34);f(x,.56,z)};
// a round paper lantern with caps and a tassel; its top hangs at y
const paper=(h,x,y,z,r,col,bag=1,squash=.86)=>{h.put(bag,fBall(),col,x,y-r,z,r,r*squash,r);for(const s of[-1,1])h.put(0,fDrum(),GOLD,x,y-r+s*r*squash,z,r*.42,r*.14,r*.42);h.put(0,fRod(),GOLD,x,y-r*2.25,z,r*.09,r*.7,r*.09)};
const giftBox=(h,x,z,s,a,b,ry=0)=>h.inside(x,0,z,ry,()=>{h.put(0,BOX,a,0,s/2,0,s,s,s);h.put(0,BOX,b,0,s/2,0,s*.16,s*1.03,s*1.03);h.put(0,BOX,b,0,s/2,0,s*1.03,s*1.03,s*.16);for(const q of[-1,1])h.put(0,fRing(),b,q*s*.16,s*1.12,0,s*.17,s*.12,s*.3,0,.5*q,0)});
// bulbs: colours along the strings. hang: what the strings carry. side: a piece at each front corner and along both sides (i counts them). big: the centrepiece
const LOOKS={
 cny:{bulbs:[GLOW,'#ff5a3c'],hang(h,x,y,z,i){paper(h,x,y,z,.27,'#f0301c')},
  side(h,i){if(i%2)for(let k=0;k<3;k++)paper(h,0,2.5-k*.72,0,.29,'#f0301c'),k||h.put(0,fRod(),'#7a1d18',0,1.3,-.35,.04,2.6,.04),k||h.put(0,BOX,'#7a1d18',0,2.58,-.15,.06,.06,.45);else pots(h,0,0,(x,y,z)=>{h.put(0,fRod(),'#6b4a2b',x,y+.2,z,.05,.5,.05);h.put(0,fBall(),'#2f7a35',x,y+.85,z,.52,.68,.52);for(let k=0;k<34;k++){const a=k*2.4,b=-.75+k/33*1.6,c=Math.cos(b);h.put(0,fBulb(),'#f59a1e',x+Math.sin(a)*c*.52,y+.85+Math.sin(b)*.68,z+Math.cos(a)*c*.52,.07)}})},
  // three great lanterns under a gate, gold ingots at its feet
  big(h){for(const s of[-1,1]){h.put(0,fDrum(),'#a5211b',s*2.3,2.1,0,.17,4.2,.17);h.put(0,fDrum(),GOLD,s*2.3,.12,0,.3,.24,.3);h.put(0,BOX,GOLD,s*2.3,3.55,0,.42,.12,.42)}h.put(0,BOX,'#a5211b',0,4.15,0,5.5,.26,.34);h.put(0,BOX,GOLD,0,4.32,0,5.7,.08,.44);h.put(0,BOX,'#1f6b4b',0,4.52,0,6.1,.3,.8);h.put(0,BOX,'#a5211b',0,4.74,0,5.4,.16,.5);for(const s of[-1,1])h.put(0,BOX,'#1f6b4b',s*3.1,4.66,0,.7,.16,.82,0,0,s*.45);
   paper(h,0,3.9,0,.95,'#f0301c');for(const s of[-1,1])paper(h,s*1.5,3.95,0,.46,'#ff7a1f',2);
   for(const[x,s]of[[-1.1,.8],[0,1.15],[1.1,.8]]){h.put(0,fPot(),'#f2b632',x,.2*s,.75,.5*s,.4*s,.3*s);h.put(0,fBall(),'#ffd35e',x,.4*s,.75,.26*s,.2*s,.24*s);for(const q of[-1,1])h.put(0,fCone(),'#f2b632',x+q*.46*s,.46*s,.75,.13*s,.3*s,.2*s,0,0,-q*.5)}}},
 raya:{bulbs:['#d9ff9a',GLOW],hang(h,x,y,z,i){const a=i%2?'#c9b23a':'#3f8f3a',b=i%2?'#e8d77a':'#9ccf4e';h.put(0,fRod(),b,x,y-.08,z,.012,.2,.012);h.put(0,BOX,a,x,y-.42,z,.34,.34,.2,0,0,Math.PI/4);for(const s of[-.09,.09]){h.put(0,BOX,b,x,y-.42,z,.36,.075,.215,0,0,Math.PI/4+(s>0?0:Math.PI/2));}for(const s of[-1,1])h.put(0,BOX,b,x+s*.05,y-.78,z,.04,.36,.02,0,0,s*.12)},
  // bamboo stands with oil lamps
  side(h,i){for(const s of[-1,1])h.put(0,fRod(),'#c09a52',s*.62,.55,0,.045,1.1,.045);for(const y of[.62,1.08])h.put(0,fRod(),'#c09a52',0,y,0,.035,1.5,.035,0,0,Math.PI/2);for(let k=0;k<4;k++){const x=-.54+k*.36;h.put(0,fDrum(),'#8b5a2a',x,1.2,0,.065,.17,.065);h.put(1,fBall(),'#ffb03a',x,1.37,0,.032,.085,.032);if(k<3){h.put(0,fDrum(),'#8b5a2a',x+.18,.74,0,.065,.17,.065);h.put(1,fBall(),'#ffb03a',x+.18,.91,0,.032,.085,.032)}}},
  // a gate with three green domes, and the crescent and star above it
  big(h){for(const x of[-2.2,-1.05,1.05,2.2])h.put(0,fDrum(),'#f4efe2',x,1.35,0,.14,2.7,.14);h.put(0,BOX,'#f4efe2',0,2.75,0,4.9,.22,.6);h.put(0,BOX,GOLD,0,2.9,0,5,.07,.66);for(const[x,r]of[[-1.65,.5],[1.65,.5],[0,.85]]){h.put(0,fDrum(),'#f4efe2',x,3.03,0,r*.96,.22,r*.5);h.put(0,fDome(),'#2f8f62',x,3.12,0,r,r*1.15,r*.55);h.put(0,fRod(),GOLD,x,3.12+r*1.25,0,.03,r*.5,.03)}
   h.put(1,fMoon(),GLOW,-.1,5.15,0,.68,.68,.6,0,0,.35);h.put(2,fStar(),'#ffe08a',.38,5.3,0,.26,.26,.6);for(const s of[-1,1]){h.put(1,fRing(),'#8fe05a',s*1.62,2.62,.05,.55,.55,.5,0,0,0);LOOKS.raya.hang(h,s*1.62,2.6,.06,s>0?1:0)}
   for(let k=0;k<7;k++)h.put(1,fBulb(),GLOW,-1.02+k*.34,2.6-Math.sin(k/6*Math.PI)*.0,.32,.06)}},
 national:{bulbs:['#ff4a3a','#fff3e2'],hang(h,x,y,z,i){if(i%3===1)h.put(1,fStar(),'#fff3e2',x,y-.3,z,.25,.25,.4);else for(let k=-2;k<3;k++)h.put(0,fCone(),k&1?'#ffffff':'#d8232a',x+k*.24,y-.2,z,.13,.32,.02,Math.PI)},
  // balloon columns
  side(h,i){for(let k=0;k<7;k++)for(let a=0;a<4;a++){const q=a*Math.PI/2+k*.78;h.put(0,fBall(),(k+a)%2?'#f7f7f5':'#d8232a',Math.sin(q)*.17,.16+k*.27,Math.cos(q)*.17,.17)}h.put(1,fStar(),GLOW,0,2.2,0,.3,.3,.4)},
  // the flag, with a rim of lights
  big(h){for(const s of[-1,1])h.put(0,fDrum(),'#d9dcde',s*1.98,2.1,0,.06,4.2,.06);h.put(0,BOX,'#e02b32',0,3.45,0,3.8,1.27,.08);h.put(0,BOX,'#f8f8f6',0,2.18,0,3.8,1.27,.08);for(const s of[-1,1]){h.put(1,fMoon(),'#ffffff',-1.22,3.45,.045*s,.46,.46,.05);for(let k=0;k<5;k++){const a=k*Math.PI*.4;h.put(1,fStar(),'#ffffff',-.58+Math.sin(a)*.26,3.45+Math.cos(a)*.26,.045*s,.105,.105,.05)}}
   for(let k=0;k<15;k++)for(const y of[1.48,4.15])h.put(1+k%2,fBulb(),GLOW,-1.9+k*3.8/14,y,0,.06);for(let k=1;k<10;k++)for(const s of[-1,1])h.put(1+k%2,fBulb(),GLOW,s*1.98,1.48+k*.267,.06,.06);
   for(let k=0;k<13;k++){h.put(0,fPot(),'#f2f0ea',-1.8+k*.3,.16,.35,.16,.32,.16);for(let q=0;q<3;q++)h.put(0,fBall(),q%2?'#f3b3d3':'#c0489a',-1.86+k*.3+q*.06,.4+q*.08,.35,.08)}}},
 town:{bulbs:['#ffe2a8','#ffd07a'],hang(h,x,y,z,i){paper(h,x,y,z,.24,['#ffd9a0','#ffb9a8','#bfe3c4','#b9d8f2'][i%4],1,1)},
  // planters full of flowers
  side(h,i){h.put(0,BOX,'#a9774a',0,.24,0,1.3,.48,.5);for(let k=0;k<16;k++){const x=-.56+k%8*.16,z=k<8?-.12:.12,y=.58+(k*7%5)*.05;h.put(0,fBall(),'#4d8a45',x,y-.08,z,.12,.14,.12);h.put(0,fBall(),['#f28fb1','#f7d154','#ffffff','#e8734f'][k%4],x,y+.07,z,.065)}},
  // a heart of lights between two trees in tubs
  big(h){for(const s of[-1,1]){h.put(0,fPot(),'#7c8a86',s*2.1,.3,0,.45,.6,.45);h.put(0,fRod(),'#6b4a2b',s*2.1,1.2,0,.07,1.5,.07);h.put(0,fBall(),'#4d8a45',s*2.1,2.3,0,.8,.85,.8);for(let k=0;k<26;k++){const a=k*2.4,b=-1.1+k/25*2.4,c=Math.cos(b);h.put(1+k%2,fBulb(),GLOW,s*2.1+Math.sin(a)*c*.82,2.3+Math.sin(b)*.87,Math.cos(a)*c*.82,.05)}}
   h.put(0,BOX,'#a9774a',0,.42,.1,2,.08,.5);for(const s of[-1,1])h.put(0,BOX,'#5f4a40',s*.8,.2,.1,.08,.4,.42);h.put(1,fHeart(),'#ff7d8a',0,2.2,-.1,1.05,1.05,.5);for(let k=0;k<30;k++){const t=k/30*Math.PI*2;h.put(2,fBulb(),'#ffe2a8',1.22*Math.sin(t)**3,2.12+1.22*(13*Math.cos(t)-5*Math.cos(2*t)-2*Math.cos(3*t)-Math.cos(4*t))/16,.02,.06)}}},
 moon:{bulbs:['#ffe08a','#ffb65c'],hang(h,x,y,z,i){const c=['#ff6b4a','#ffc64a','#7ccf6a','#6ab8f0','#e88ad0'][i%5];paper(h,x,y,z,.26,c,1,i%2?.7:1.05);for(const s of[-.45,0,.45])h.put(0,fRing(),'#fff3d6',x,y-.26+s*.26,z,.26*Math.sqrt(1-s*s*.8),.26*Math.sqrt(1-s*s*.8),.1,Math.PI/2)},
  // rabbit lanterns
  side(h,i){h.inside(0,0,0,i%2?.6:-.6,()=>{h.put(1,fBall(),'#fff0d2',0,.42,0,.36,.4,.5);h.put(1,fBall(),'#fff6e6',0,.95,.34,.27);for(const s of[-1,1]){h.put(1,fBall(),'#fff0d2',s*.11,1.38,.28,.07,.3,.05,0,0,-s*.16);h.put(2,fBall(),'#ffa9a0',s*.115,1.38,.325,.035,.2,.02,0,0,-s*.16);h.put(0,fBall(),'#4a2a22',s*.11,1,.57,.032)}h.put(0,fBall(),'#e0705f',0,.91,.605,.03);h.put(1,fBall(),'#ffffff',0,.45,-.5,.13)},.95)},
  // the full moon with a rabbit in front of it, over clouds
  big(h){h.put(1,cg('fFull',()=>new THREE.SphereGeometry(1,32,20)),'#ffdf8c',0,2.75,-.3,1.75);for(const[x,y,r]of[[-.7,3.5,.3],[.75,3.25,.38],[.2,3.95,.2],[-1,2.4,.22]])h.put(2,fBall(),'#f5c766',x,y,Math.sqrt(Math.max(0,3.06-x*x-(y-2.75)**2))-.32,r,r,.06);
   for(const[x,y,r]of[[-1.7,.6,.6],[-.95,.75,.72],[0,.6,.8],[.9,.78,.7],[1.7,.6,.6],[-2.2,.38,.4],[2.2,.38,.4]])h.put(0,fBall(),'#eef1f6',x,y,.15,r,r*.72,r*.6);
   h.inside(0,1.15,1.45,-.3,()=>{h.put(1,fBall(),'#ffffff',0,.35,0,.33,.38,.42);h.put(1,fBall(),'#ffffff',0,.88,.24,.25);for(const s of[-1,1]){h.put(1,fBall(),'#ffffff',s*.1,1.28,.2,.065,.28,.05,0,0,-s*.14);h.put(0,fBall(),'#4a2a22',s*.1,.93,.45,.03)}h.put(0,fBall(),'#e88a90',0,.85,.49,.028)})}},
 deepavali:{bulbs:['#ff5fa8','#ffb03a','#b48cff'],hang(h,x,y,z,i){for(let k=0;k<7;k++)h.put(0,fBall(),(k+i)%2?'#f59a1e':'#ffcf3a',x,y-.08-k*.12,z,.075,.06,.075);h.put(1,fBall(),['#ff5fa8','#ffb03a','#b48cff'][i%3],x,y-1,z,.13,.17,.13)},
  // a kolam on the ground with a ring of oil lamps
  side(h,i){h.put(0,fDrum(),'#c23f86',0,.03,0,.95,.03,.95);h.put(0,fDrum(),'#f2a83a',0,.045,0,.74,.03,.74);h.put(0,fDrum(),'#4aa39a',0,.06,0,.5,.03,.5);for(let k=0;k<8;k++){const a=k*Math.PI/4;h.put(0,fBall(),k%2?'#fff3e2':'#c23f86',Math.sin(a)*.42,.075,Math.cos(a)*.42,.1,.015,.2,0,a,0);diya(h,Math.sin(a+.39)*.85,.05,Math.cos(a+.39)*.85,.9)}diya(h,0,.07,0,1.9)},
  // a peacock with its fan open, behind a great oil lamp
  big(h){const F=(n,r,a0,s,A,B,C,z)=>{for(let k=0;k<n;k++){const a=-a0+k/(n-1)*a0*2,x=Math.sin(a)*r,y=1.15+Math.cos(a)*r;h.put(0,fRod(),'#c79a3a',x/2,1.15+Math.cos(a)*r/2,z,.025,r,.025,0,0,-a);h.put(0,fBall(),A,x,y,z,s*.72,s*1.12,.05,0,0,-a);h.put(1,fBall(),B,x,y,z+.03,s*.46,s*.66,.05,0,0,-a);h.put(2,fBall(),C,x,y,z+.07,s*.22,s*.3,.04,0,0,-a)}};
   F(15,2.75,1.45,.42,'#1f7a6a','#ffc23a','#2f6fe0',-.45);F(12,2.05,1.3,.36,'#2a8f88','#ff8f3a','#8a4ae0',-.36);F(9,1.4,1.15,.3,'#3aa39a','#ffd86a','#ff5fa8',-.27);
   h.put(0,fBall(),'#1c55b8',0,1.05,0,.42,.6,.42);h.put(0,fRod(),'#1c55b8',0,1.75,.1,.12,.8,.12,.12);h.put(0,fBall(),'#2463cc',0,2.2,.16,.2);h.put(0,fCone(),GOLD,0,2.17,.4,.05,.2,.05,Math.PI/2);for(let k=-1;k<2;k++){h.put(0,fRod(),GOLD,k*.07,2.48,.14,.012,.26,.012,0,0,-k*.3);h.put(1,fBall(),'#ffc23a',k*.11,2.63,.14,.045)}for(const s of[-1,1])h.put(0,fBall(),'#ffffff',s*.1,2.25,.32,.035);
   h.put(0,fDrum(),GOLD,0,.1,.75,.55,.2,.55);h.put(0,fPot(),'#c98a2a',0,.4,.75,.62,.36,.62);h.put(1,fBall(),'#ffa02a',0,.86,.75,.13,.36,.13);h.put(2,fBall(),'#fff0b0',0,.8,.78,.07,.2,.12);for(let k=0;k<9;k++){const a=-1.2+k*.3;diya(h,Math.sin(a)*1.5,0,.55+Math.cos(a)*1,1)}}},
 christmas:{bulbs:['#ffe2a8','#ff5a4a','#7fe08a'],hang(h,x,y,z,i){if(i%2)h.put(1,fStar(),GLOW,x,y-.32,z,.28,.28,.35);else{h.put(0,fRod(),GOLD,x,y-.1,z,.012,.2,.012);h.put(0,fBall(),i%4?'#c8303a':'#2f8f62',x,y-.4,z,.2);h.put(0,fDrum(),GOLD,x,y-.2,z,.06,.06,.06)}},
  side(h,i){if(i%2){h.put(0,fRod(),'#f7f7f5',0,.85,0,.075,1.7,.075);for(let k=0;k<6;k++)h.put(0,fDrum(),'#d0303a',0,.14+k*.29,0,.08,.13,.08);for(let k=0;k<9;k++){const a=k/8*Math.PI;h.put(0,fBall(),k%2?'#d0303a':'#f7f7f5',.3-Math.cos(a)*.3,1.7+Math.sin(a)*.3,0,.085)}giftBox(h,.55,.2,.42,'#2f8f62','#f2d27a',.3)}else{giftBox(h,0,0,.72,'#c8303a','#f2d27a',.3);giftBox(h,.62,.3,.46,'#f4efe2','#c8303a',-.4);giftBox(h,-.5,.42,.36,'#2f6f9f','#ffffff',.7)}},
  big(h){h.put(0,fRod(),'#6b4a2b',0,.35,0,.2,.7,.2);const T=[[1.75,1.7,1.35],[1.42,1.6,2.25],[1.08,1.5,3.1],[.72,1.35,3.9]];for(const[r,q,y]of T){h.put(0,fCone(),y>2&&y<3||y>3.5?'#2f7f4a':'#276f40',0,y,0,r,q,r)}
   for(let k=0;k<120;k++){const t=k/119,y=.75+t*3.75,a=k*.52,r=1.78*(1-t)+.12;h.put(1+k%2,fBulb(),['#ffe2a8','#ffd07a','#ff6a5a','#8fe0ff'][k%4],Math.sin(a)*r,y,Math.cos(a)*r,.05)}for(let k=0;k<26;k++){const t=k/26,a=k*2.4,r=1.72*(1-t)+.12;h.put(0,fBall(),['#d0303a',GOLD,'#f4efe2'][k%3],Math.sin(a)*r,.72+t*3.6,Math.cos(a)*r,.13)}
   h.put(1,fStar(),'#ffd86a',0,4.85,0,.42,.42,.5);giftBox(h,-1.5,1.15,.6,'#c8303a','#f2d27a',.4);giftBox(h,1.45,1.2,.7,'#2f6f9f','#ffffff',-.3);giftBox(h,.6,1.75,.42,'#f2d27a','#c8303a',.2);giftBox(h,-.6,1.8,.36,'#2f8f62','#ffffff',-.5)}},
};
let deckNow={look:'town',step:-1},deckG=null;
function dressBlock(){if(deckG){deckG.traverse(m=>m.geometry?.dispose());deckG.removeFromParent();deckG=null}if(!ctxBuilt||deckNow.step<0)return;
 const q=GARDEN[B5?'b':'a'],L=LOOKS[deckNow.look]||LOOKS.town,n=deckNow.step,h=festHeap(),{w,d}=q,Hp=3.7;let hung=0,lamp=0;
 // a string of lights that sags between two points; it carries 'hangs' pieces
 const string=(a,b,sag,hangs)=>{const l=Math.hypot(b[0]-a[0],b[2]-a[2]),N=Math.max(4,Math.round(l/.42)),at=t=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t-sag*4*t*(1-t),a[2]+(b[2]-a[2])*t],ry=Math.atan2(b[0]-a[0],b[2]-a[2]);
  for(let i=0;i<N;i++){const p=at(i/N),e=at((i+1)/N),s=Math.hypot(e[0]-p[0],e[1]-p[1],e[2]-p[2]);h.put(0,BOX,'#3a3632',(p[0]+e[0])/2,(p[1]+e[1])/2,(p[2]+e[2])/2,.018,.018,s,Math.atan2(p[1]-e[1],Math.hypot(e[0]-p[0],e[2]-p[2])),ry);if(i){lamp++;h.put(n?1+lamp%2:0,fBulb(),n?L.bulbs[lamp%L.bulbs.length]:'#b9b6ae',p[0],p[1]-.06,p[2],.065)}}
  if(n>1)for(let i=1;i<=hangs;i++){const p=at(i/(hangs+1));L.hang(h,p[0],p[1]-.05,p[2],hung++)}};
 h.inside(q.x,0,q.z,q.ry,()=>{const top=[];for(const x of[-w,0,w])for(const z of[-d,d]){if(!x&&z>0)continue;top.push([x,Hp,z]);h.put(0,fRod(),'#6d5a48',x,Hp/2,z,.06,Hp,.06);h.put(0,fDrum(),'#8d8a84',x,.09,z,.26,.18,.26)}
  const[a,b,m,c,e]=top;string(a,m,.35,2);string(m,c,.35,2);string(a,b,.35,2);string(c,e,.35,2);string(b,m,.4,2);string(m,e,.4,2);
  if(n>2)[[-w+.1,d+.75,.3],[w-.1,d+.75,-.3],[-w+.9,0,.5],[w-.9,0,-.5],[-w*.62,-d+.2,.25],[w*.62,-d+.2,-.25]].forEach(([x,z,ry],i)=>h.inside(x,0,z,ry,()=>L.side(h,(i>>1)+i%2)));
  if(n>3)h.inside(0,0,-.55,0,()=>L.big(h),1.08)});
 q.cols.forEach((p,i)=>{const e=q.cols[i+1];if(e&&Math.hypot(e[0]-p[0],e[1]-p[1])<9)string([p[0],VD-.35,p[1]],[e[0],VD-.35,e[1]],.4,2)});
 deckG=h.done();deckG.position.y=GY+.02;
 if(n){const v=[],uv=[],c=Math.cos(q.ry),s=Math.sin(q.ry);for(const[x,z,r]of[[-w*.55,.4,4],[w*.55,.4,4],...n>3?[[0,.8,4.6]]:[]]){const X0=q.x+x*c+z*s,Z0=q.z-x*s+z*c;for(const[a,b]of[[-1,-1],[-1,1],[1,1],[-1,-1],[1,1],[1,-1]]){v.push(X0+a*r,.1,Z0+b*r);uv.push(a/2+.5,b/2+.5)}}const m=new THREE.Mesh(geoOf(v,null,uv),poolM);m.renderOrder=3;deckG.add(m)}
 ctx.add(deckG);deckG.updateMatrixWorld(true)}
function setDeck(look,step){if(deckNow.look===look&&deckNow.step===step)return;deckNow={look,step};dressBlock();if(deckG)bringIn(deckG);redraw=true}
