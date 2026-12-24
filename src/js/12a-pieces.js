/* ---------- more styles: scanned pieces that keep their own cloth and wood until somebody picks a colour ---------- */
// the true size of each style in metres, [width, depth, height], by type and style
// small pieces that go on top of whatever they are dropped on (13)
const SMALL_MORE=['plant','teddyb','amp'];
const STYDIM={},sizeOf=o=>STYDIM[o.t+'/'+o.st];
const addKinds=(t,l)=>{KINDS[t]||=[];for(const[k,w,d,h]of l){KINDS[t].push(k);if(w)STYDIM[t+'/'+k]={w,d,h}}};
// what is shown for the moment it takes a scan to arrive
const waiting=(g,{w,d,h},c)=>rbox(g,w,h*.5,d,M(c||'#d9d1c4',{roughness:1}),0,h*.25,0,.04);
// l lists [style, w, d, h]; dress adds what stands on it, glow is the height above which a lamp lights up, r turns the scan to face forward
function scans(t,base,l,{dress,glow={},turn={},ceil=false}={}){if(!KINDS[t])addKinds(t,[[base]]);BASEMIX[t]??=base;addKinds(t,l);const old=CAT[t].b,own=new Set(l.map(q=>q[0]));
 CAT[t].b=(g,o,p,c)=>{const k=own.has(o.st)?o.st:null;if(!k&&old)return old(g,o,p,c);const z=STYDIM[t+'/'+(k||base)],m=MADE[t]||'',w=m.includes('w')&&o.w||z.w,d=m.includes('d')&&o.d||z.d,h=m.includes('h')&&o.h||z.h,r=turn[k||base]||0;
  const y=ceil?H-h:CAT[t].wall?-h/2:0,s=r?{w:d,d:w}:{w,d};if(!scan(g,k||base,{...s,h,y,z:CAT[t].wall?d/2:0,r,c:o.c||null,glow:glow[k||base]??99})){if(!ceil)waiting(g,CAT[t].wall?{w,d,h:0.02}:z,o.c);return}dress?.(g,o,p,w,d,h)}}
// a type that has only scans
const scanType=(t,n,c,col,l,o={},more={})=>{const[k,w,d,h]=l[0];CAT[t]={n,c,w,d,h:o.wall?h:undefined,col,...o,b:null};if(!o.wall)delete CAT[t].h;KINDS[t]=[];BASEMIX[t]=k;scans(t,k,l,more)};
for(const[k,w,d,h,s]of[['sofa12',2.21,.89,.77,'none'],['sofa13',1.63,.91,.84,'none'],['sofa14',1.57,.86,.9,'one'],['sofa15',2.09,1.1,.7,'low'],['sofa16',1.93,.87,.83,'none'],['sofa17',2.35,.97,.98,'none'],['sofa18',2.06,.98,.87,'pair'],['sofa19',2.18,1.51,.87,'chaise'],['sofa20',2.36,.9,.9,'lumbar'],['sofa21',1.39,.88,1.03,'none'],['sofa22',2.13,.99,.7,'duo'],['sofa23',2.21,.89,.78,'none'],['sofa24',.7,1,.82,'none']]){COUCH[k]=[w,d,h,s];addKinds('sofa',[[k,w,d,h]])}
scans('arm','arm',[['arm3',.83,.91,.84],['arm4',.81,.81,.97],['arm5',.82,.91,.92],['arm6',.79,.91,.95],['arm7',.71,.76,.87],['arm8',.89,1.44,1.14],['arm9',.69,.86,.83],['arm10',.85,.93,1.02],['arm11',.62,.86,.79],['arm12',.76,.86,.88],['arm13',.6,.69,.68],['arm14',.92,.85,.77],['arm15',.68,.71,.86],['arm16',.65,.66,.72]]);
scanType('seat','Dining chair','Dining','wood',[['dchair',.46,.5,.76],['dchair2',.5,.56,.84],['dchair3',.57,.57,.74],['dchair4',.55,.56,.78],['dchair5',.57,.68,.83],['dchair6',.51,.52,.86],['dchair7',.54,.52,.8],['dchair8',.59,.64,.78],['dchair9',.47,.56,.8],['dchair10',.55,.6,.82]]);
scans('stool','stool',[['stool2',.48,.4,.68],['stool3',.51,.44,.97],['stool4',.5,.37,.74],['stool5',.45,.49,.99]]);
scans('pouf','pouf',[['pouf2',.4,.4,.41],['pouf3',.48,.48,.43],['pouf4',.77,.77,.46],['pouf5',.85,.85,.48]]);
CAT.bench.b=(g,o,p,c)=>{const m=wood(c);rbox(g,1.4,.045,.38,m,0,.45,0,.012);box(g,1.18,.05,.03,m,0,.4,.13);box(g,1.18,.05,.03,m,0,.4,-.13);feet(g,1.36,.36,.42,m,.12,.1)};
scans('bench','plank',[['bench3',.96,.48,.47],['bench4',1.15,.61,.84],['bench5',.68,.37,.47],['bench6',1.1,.43,.46]]);
scans('coffee','coffee',[['coffee2',1.3,.74,.43],['coffee3',1.2,.6,.36],['coffee4',1,1,.44],['coffee5',.76,.5,.5],['coffee6',1.39,.77,.47],['coffee7',1.33,.69,.44]],{turn:{coffee5:Math.PI/2}});
scans('coffeeR','coffeeR',[['coffeer3',1,1,.41]]);
scans('side','side',[['side2',.4,.4,.46],['side3',.53,.58,.71],['side4',.41,.41,.45],['side5',.5,.5,.56],['side6',.31,.31,.4],['side7',.33,.32,.39]]);
scans('night','night',[['night2',.65,.45,.6],['night3',.51,.41,.56],['night5',.46,.41,.56],['night6',.6,.45,.69]],{dress:(g,o,p,w,d,h)=>scan(g,'tlamp',{h:.42,y:h,glow:.2})});
scans('dresser','dresser',[['dresser2',1.26,.48,.83],['dresser3',1.55,.49,.83],['dresser4',.9,.46,.72],['dresser5',1.08,.56,1.43],['dresser6',.9,.46,.69]]);
scans('sideboard','sideboard',[['sideb2',1.2,.4,.81],['sideb3',1.63,.48,.89]]);
const CONS=[['tvc2',1.8,.45,.57],['tvc3',1.5,.4,.51],['tvc4',1.5,.42,.57],['tvc5',1.52,.39,.45],['tvc6',1.4,.4,.56]];
scans('tv','console',CONS,{dress:(g,o,p,w,d,h)=>{const s=Math.min(1.45,w-.1);rbox(g,s,s*.565,.035,M('#15171a',{roughness:.5}),0,h+.13+s*.29,-.1,.008);box(g,s-.02,s*.565-.02,.004,M('#07080a',{roughness:.12,envMapIntensity:1}),0,h+.13+s*.29,-.081,false);box(g,.12,.16,.02,M('#15171a'),0,h+.08,-.115);rbox(g,.4,.012,.2,M('#15171a'),0,h+.006,-.08,.005)}});
scanType('tvcab','TV console','Living','wood',[['console',1.8,.4,.5],...CONS]);
const DESKS=[['desk2',1.02,.47,.76],['desk3',1.4,.55,.76],['desk5',1.6,.73,.78],['desk6',1.29,.63,.86]];
scans('desk','desk',DESKS,{dress:(g,o,p,w,d,h)=>screen(g,0,o.st==='desk6'?.8:h,-d*.22,.6)});
scanType('wdesk','Writing desk','Work','wood',[['desk',1.4,.7,.75],...DESKS]);
scans('bed','bed',[['bed4',1.68,2.32,1.35],['bed5',1.6,2.1,.97],['bed6',1.63,2.18,1.44],['bed7',1.86,2.2,1.5],['bed8',1.71,2.15,1.04],['bed9',1.61,2.18,1.3]]);
scans('shelf','shelf1',[['shelf7',.82,.35,.95],['shelf8',1.14,.35,.78],['shelf9',1.02,.38,1.88]]);
scanType('dtable','Dining table alone','Dining','wood',[['table',1.6,.9,.75],['table2',1.61,.81,.76],['table3',1.5,.92,.74],['table5',.99,.99,.75],['table6',2.03,.9,.75]]);
scans('lamp','lamp',[['lamp4',.42,.25,1.64],['lamp5',.67,.52,1.62],['lamp6',.25,.51,1.48],['lamp7',.43,.38,1.47],['lamp8',.42,.43,1.72],['lamp9',.38,.38,1.48]],{glow:{lamp4:1.1,lamp5:1.35,lamp6:1.25,lamp7:1.2,lamp8:1.3,lamp9:1.2}});
scanType('tlight','Table lamp','Lighting','fab3',[['tlamp',.28,.28,.46],['tlight2',.15,.15,.48],['tlight3',.25,.25,.39],['tlight4',.38,.38,.54],['tlight5',.42,.4,.55],['tlight6',.17,.27,.38],['tlight7',.38,.38,.69],['tlight8',.23,.23,.43],['tlight9',.32,.32,.68],['tlight10',.2,.32,.56]],{light:.4},{glow:{tlamp:.2,tlight2:.33,tlight3:.21,tlight4:.29,tlight5:.36,tlight6:.33,tlight7:.42,tlight8:.23,tlight9:.42,tlight10:.3}});
scans('pendant','pendant2',[['pend3',.36,.36,.9],['pend5',.5,.5,.95],['pend6',.27,.28,1.15],['pend7',.49,.48,.95],['pend8',.45,.45,.72],['pend9',.5,.5,.85],['pend10',.25,.24,.95]],{ceil:true,glow:{pend6:0,pend7:0,pend8:0}});
scanType('sconce','Wall light','Lighting','metal',[['sconce1',.4,.43,.26],['sconce2',.21,.72,.7],['sconce3',.13,.21,.46],['sconce5',.22,.35,.38]],{wall:1,y0:1.7,light:.02},{glow:{sconce3:.18,sconce5:.16}});
scanType('vases','Vase','Decor','fab3',[['vase',.16,.16,.27],['vase2',.16,.16,.27],['vase3',.16,.16,.25],['vase4',.2,.2,.17],['vase5',.22,.24,.24],['vase6',.18,.18,.24],['vase7',.31,.12,.25],['vase8',.2,.2,.29],['vase9',.2,.2,.23],['vase10',.14,.14,.3],['vase11',.16,.16,.3],['candle',.12,.12,.2]]);
scanType('clockw','Wall clock','Decor','metal',[['clock1',.32,.04,.32],['clock3',.84,.03,.84],['clock4',.45,.04,.45],['clock5',.32,.03,.32]],{wall:1,y0:1.8});
scanType('baskets','Baskets','Storage','wood',[['basket2',.92,.35,.36],['basket3',.8,.36,.4],['lantern1',.44,.25,.31]],{},{turn:{basket2:Math.PI/2}});
scanType('utility','Around the house','Storage','metal',[['shoer1',1.17,.23,.67],['steps1',.46,.54,.81],['bin1',.3,.21,.31]]);
scanType('coolheat','Fan, heater, portable aircon','Appliances','metal',[['pac1',.45,.41,.79],['deskfan1',.27,.26,.28],['heater1',.24,.29,.24]]);
for(const t of['tlight','vases'])SMALL_MORE.push(t);
// rug patterns: 'auto' follows the design's own theme
KINDS.rug=['auto','japandi','scandi','terracotta','midnight','jewel','coastal','chevron','berber','kilim','moroccan','medallion','splash','stripe','brush','herring','persian','trellis','desert','confetti','shards','blush','sunny','damask'];BASEMIX.rug='auto';
KINDS.rugR=['jute','coil','splash','confetti','brush'];BASEMIX.rugR='jute';
{const f=(t,k)=>KINDS[t].includes(k)&&k!=='auto'?k:null,a=CAT.rug.b,b=CAT.rugR.b;CAT.rug.b=(g,o,p,c)=>{const k=f('rug',o.st);if(!k||!rugOn(g,'rug'+k,o.w||2,o.d||1.6,false,o.c))a(g,o,p,c)};CAT.rugR.b=(g,o,p,c)=>{const k=f('rugR',o.st);if(!k||!rugOn(g,'rug'+k,o.w||1.6,o.w||1.6,true,o.c))b(g,o,p,c)}}
/* mirrors in other shapes */
addKinds('mirror',[['rect'],['round',.8,.04,.8],['arch',.8,.04,1.7],['pill',.5,.04,1.5],['sun',.95,.04,.95],['blob',.7,.04,1.1],['panes',.9,.04,1.5]]);BASEMIX.mirror='rect';
{const old=CAT.mirror.b,face=(g,k,f,z=.0315)=>{const m=new THREE.Mesh(cg('mir'+k,f),mirM());m.position.z=z;m.userData.mirror=1;g.add(m)},
 slab=(g,k,s,m,d=.03)=>{const q=new THREE.Mesh(cg('mirf'+k,()=>new THREE.ExtrudeGeometry(s,{depth:d-.008,bevelEnabled:true,bevelSize:.004,bevelThickness:.004,bevelSegments:2,curveSegments:40})),m);q.position.z=.004;q.castShadow=q.receiveShadow=true;g.add(q)},
 round=(w,h,r)=>{const s=new THREE.Shape(),x=w/2,y=h/2;s.moveTo(-x+r,-y);s.lineTo(x-r,-y);s.absarc(x-r,-y+r,r,-Math.PI/2,0);s.lineTo(x,y-r);s.absarc(x-r,y-r,r,0,Math.PI/2);s.lineTo(-x+r,y);s.absarc(-x+r,y-r,r,Math.PI/2,Math.PI);s.lineTo(-x,-y+r);s.absarc(-x+r,-y+r,r,Math.PI,Math.PI*1.5);return s},
 arch=(w,h)=>{const s=new THREE.Shape(),x=w/2,y=h/2;s.moveTo(-x,-y);s.lineTo(x,-y);s.lineTo(x,y-x);s.absarc(0,y-x,x,0,Math.PI);s.lineTo(-x,-y);return s},
 blob=k=>{const s=new THREE.Shape();s.setFromPoints(new THREE.CatmullRomCurve3([[-.1,-.53],[.2,-.46],[.31,-.15],[.2,.12],[.29,.38],[.1,.54],[-.18,.46],[-.32,.18],[-.23,-.1],[-.33,-.36]].map(([x,y])=>new THREE.Vector3(x*k,y*k,0)),true).getPoints(100).map(v=>new THREE.Vector2(v.x,v.y)));return s};
 CAT.mirror.b=(g,o,p,c)=>{const st=KINDS.mirror.includes(o.st)?o.st:'rect',m=o.c||p.frame===c?M(c,{roughness:.4,metalness:.2}):M(c),sg=(s,d=24)=>()=>new THREE.ShapeGeometry(s,d);
  if(st==='round'){slab(g,st,round(.8,.8,.399),m);face(g,st,()=>new THREE.CircleGeometry(.375,64))}
  else if(st==='arch'){slab(g,st,arch(.8,1.7),m);face(g,st,sg(arch(.75,1.65),32))}
  else if(st==='pill'){slab(g,st,round(.5,1.5,.249),m);face(g,st,sg(round(.46,1.46,.229),32))}
  else if(st==='blob'){slab(g,st,blob(1.04),m);face(g,st,sg(blob(1)))}
  else if(st==='sun'){for(let i=0;i<40;i++){const a=i*Math.PI/20,r=i%2?.38:.47;rod(g,[Math.cos(a)*.24,Math.sin(a)*.24,.012],[Math.cos(a)*r,Math.sin(a)*r,.012],.007,m,.003)}slab(g,st,round(.54,.54,.269),m);face(g,st,()=>new THREE.CircleGeometry(.245,48))}
  else if(st==='panes'){slab(g,st,arch(.9,1.5),m,.02);face(g,st,sg(arch(.85,1.45),32),.0225);for(const x of[-.14,.14])box(g,.016,1.36,.014,m,x,-.03,.03);for(const y of[-.4,-.06,.28])box(g,.86,.016,.014,m,0,y,.03)}
  else old(g,o,p,c)}}
/* window dressing */
KINDS.curtain=['drape','sheer','blackout','roman','venetian','roller','shutter'];BASEMIX.curtain='drape';
{const old=CAT.curtain.b;CAT.curtain.b=(g,o,p,c)=>{const st=o.st,w=o.w||2,h=2.42,rail=()=>{cyl(g,.014,.014,w+.24,M(p.metal,{metalness:.6,roughness:.3}),0,h/2+.04,.07,10).rotation.z=Math.PI/2;for(const s of[-1,1])sph(g,.026,M(p.metal,{metalness:.6,roughness:.3}),s*(w/2+.13),h/2+.04,.07)};
 if(st==='sheer'){rail();for(const s of[-1,1]){const d=drape(w/2+.02,h,new THREE.MeshPhysicalMaterial({color:o.c||'#fffdf9',transparent:true,opacity:.45,roughness:1,side:THREE.DoubleSide,sheen:.6,depthWrite:false}),true);d.position.set(s*w/4,-.02,.08);g.add(d)}}
 else if(st==='blackout'){rail();for(const s of[-1,1]){const d=drape(w/2+.04,h,MF(c,{side:THREE.DoubleSide}),false);d.position.set(s*(w/4+.01),-.02,.1);g.add(d)}}
 else if(st==='roman'){const m=MF(c,{side:THREE.DoubleSide});rbox(g,w,.06,.06,m,0,h/2,.05,.01);for(let i=0;i<4;i++){const q=rbox(g,w,.2-i*.012,.035,m,0,h/2-.12-i*.15,.05+i*.012,.016);q.rotation.x=.1}}
 else if(st==='roller'){const m=M(c,{roughness:.95,side:THREE.DoubleSide});cyl(g,.032,.032,w,m,0,h/2,.06,20).rotation.z=Math.PI/2;box(g,w-.04,.9,.004,m,0,h/2-.47,.088);rbox(g,w-.03,.025,.018,M(shade(c,.8)),0,h/2-.92,.088,.006);for(let i=0;i<18;i++)sph(g,.006,M('#f3efe6'),w/2-.02,h/2-.06-i*.045,.1)}
 else if(st==='venetian'){const m=wood(c);rbox(g,w,.05,.07,m,0,h/2,.055,.008);for(let i=0;i<26;i++){const q=box(g,w-.02,.004,.05,m,0,h/2-.06-i*.045,.055,false);q.rotation.x=.55}rbox(g,w-.02,.022,.05,m,0,h/2-.06-26*.045,.055,.006);for(const s of[-1,0,1])for(const z of[.03,.08])box(g,.003,26*.045,.003,M('#efe9dc'),s*(w/2-.18),h/2-.05-13*.045,z,false)}
 else if(st==='shutter'){const m=M(c,{roughness:.55}),n=Math.max(2,Math.round(w/.55)),k=w/n,y=.42,Hh=1.5;for(let i=0;i<n;i++){const x=-w/2+k*(i+.5);for(const s of[-1,1])box(g,.045,Hh,.03,m,x+s*(k/2-.026),y,.04);for(const s of[-1,0,1])box(g,k-.01,.06,.03,m,x,y+s*(Hh/2-.03),.04);for(let j=0;j<22;j++){if(j===10||j===11)continue;const q=box(g,k-.1,.006,.05,m,x,y-Hh/2+.09+j*.063,.04,false);q.rotation.x=.6}}}
 else old(g,o,p,c)}}
/* the colour a scan really has, for pieces that otherwise take the theme's: the shop shows and places them in it */
const TRUE_C={sofa:{sofa:'#cbbca5',sofa2:'#30423f',sofa3:'#845a28',sofa4:'#84542a',sofa5:'#a8620f',sofa6:'#dfe1df',sofa7:'#bdad9f',sofa8:'#2f3e34',sofa9:'#10283f',sofa10:'#94782c',sofa11:'#ccc0b4'},arm:{arm:'#969696',arm2:'#a35626'},lounge:{'':'#4e525c'},pouf:{pouf:'#cdb9a5'},bean:{'':'#8fa58a'},chair:{'':'#d9cdc4'},stool:{stool:'#5f615c'},coffee:{coffee:'#c9a268'},coffeeR:{coffeeR:'#a06a2a',coffeeR2:'#9a744c'},night:{night:'#a98462'},dresser:{dresser:'#a98462'},sideboard:{sideboard:'#7a481a'},tv:{console:'#4a443d'},desk:{desk:'#b37a52'},bed:{bed2:'#24524a'},pendant:{pendant:'#6e6e6e'},shelf:{shelf1:'#a88b6c',shelf2:'#cdb48c',shelf3:'#6a452b',shelf4:'#94774e'}},trueC=(t,st)=>TRUE_C[t]?.[st||'']||null;
