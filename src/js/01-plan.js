/* ---------- plan geometry, in pixels of the north-up floor plan ---------- */
let WALLS=[],GLASS=[],THRESH=[];
// g: the removable wall a piece belongs to, one letter for each; pieces without one stay
let g_=null;
const sw=(x1,y1,x2,y2,k='s')=>WALLS.push({r:[x1,y1,x2,y2],a:0,b:H,k,g:g_});
const dr=(x1,y1,x2,y2,k='s',leaf=null,nofloor=false)=>{WALLS.push({r:[x1,y1,x2,y2],a:2.1,b:H,k,g:g_});const t=[x1,y1,x2,y2];t.g=g_;t.leaf=leaf;t.nofloor=nofloor;THRESH.push(t)};
const wn=(x1,y1,x2,y2,sill=.9,head=2.2,glass=true,k='s')=>{const r=[x1,y1,x2,y2];if(sill>0)WALLS.push({r,a:0,b:sill,k});if(head<H)WALLS.push({r,a:head,b:H,k});if(glass)GLASS.push({r,a:sill,b:head})};
if(!R3){
// north: kitchen, yard
sw(450,103,838,125);sw(815,103,838,245);sw(815,245,860,325);
// entrance
sw(838,245,865,270);dr(865,245,960,270,'s',{h:0,d:[0,1],m:'main'});sw(960,245,975,270);
// shelter
sw(975,195,1115,218);sw(975,218,995,290);dr(975,290,995,350,'s',{h:1,d:[0,-1],m:'steel'});sw(975,350,995,420);sw(1092,218,1115,420);sw(995,398,1092,420);
// living east (party wall) and south
sw(1098,420,1108,540,'p');sw(1090,535,1118,700);sw(815,675,865,830);wn(865,688,1090,700,.55,2.3);
// bedroom 3
g_='a';sw(815,547,822,675,'h');g_='b';sw(598,540,605,547,'h');dr(605,540,680,547,'h',{h:0,d:[0,1]});sw(680,540,822,547,'h');g_=null;
sw(590,800,645,830);wn(645,800,785,812,.55);sw(785,800,815,830);
g_='c';sw(585,540,600,800,'h');g_=null;
// bedroom 2
g_='d';sw(365,540,508,547,'h');dr(508,540,580,547,'h',{h:1,d:[0,1]});sw(580,540,585,547,'h');g_=null;
sw(365,800,410,830);wn(410,800,585,812,.55);sw(585,800,590,830);
g_='e';sw(365,547,375,800,'h');g_=null;sw(365,800,375,830);
// main bedroom
g_='f';sw(437,450,443,458,'h');dr(437,458,443,535,'h',{h:1,d:[-1,0]});sw(437,535,443,540,'h');g_=null;
sw(120,800,170,830);wn(170,800,365,812,.55);sw(312,830,430,852);
sw(120,435,150,830);
sw(120,435,210,455);
// bathrooms
g_='g';sw(210,445,275,455,'h');dr(275,445,330,455,'h',{h:0,d:[0,1],m:'fold'});sw(330,445,385,455,'h');
g_='h';sw(385,445,475,455,'h');dr(475,445,530,455,'h',{h:1,d:[0,1],m:'fold'});sw(530,445,540,455,'h');
g_='i';sw(385,312,395,445,'h');g_=null;sw(180,300,210,455);
sw(180,300,275,312);wn(275,300,330,312,1.6,2.2);sw(330,300,470,312);wn(470,300,520,312,1.6,2.2);sw(520,300,575,312);
sw(540,312,588,455);
// yard and kitchen
g_='j';sw(568,125,575,200,'h');dr(568,200,575,265,'h',{h:0,d:[-1,0],m:'glass'});sw(568,265,575,312,'h');g_=null;
wn(452,103,462,300,1.0,H,false);
}else{
// the 3-room plan, traced from the brochure with its own corner at 0,0
const at3=f=>(a,b,c,d,...o)=>f(a+120,b+113,c+120,d+113,...o),w=at3(sw),d=at3(dr),g=at3(wn);
// kitchen and utility
w(275,0,525,22);w(275,22,322,75);w(275,75,283,83);g(275,83,283,195,1,2.2);w(275,195,283,214);w(490,22,525,130);w(490,130,537,158);w(510,158,533,233);
// entrance and shelter
d(537,128,634,155,'s',{h:0,d:[0,1],m:'main'});w(634,128,645,155);
w(645,80,783,103);w(645,103,668,175);d(645,175,668,238,'s',{h:1,d:[0,-1],m:'steel'});w(645,238,668,249);w(645,249,783,273);w(760,103,783,249);
// living: party wall and windows
w(760,273,783,303);w(768,303,776,420,'p');w(757,420,788,575);w(733,575,788,587);g(548,575,733,587,.55,2.3);w(525,575,548,587);
// second bedroom
w(480,565,525,690);g_='a';w(493,450,503,565,'h');g_='b';w(235,450,270,458,'h');d(270,450,343,458,'h',{h:0,d:[0,1]});w(343,450,493,458,'h');g_=null;
g_='e';w(250,458,260,677,'h');g_=null;w(218,677,306,690);g(306,677,452,690,.55);w(452,677,480,690);
// main bedroom
w(0,222,30,690);w(30,677,72,690);g(72,677,218,690,.55);g_='f';w(235,365,243,370,'h');d(235,370,243,445,'h',{h:0,d:[-1,0]});w(235,445,243,450,'h');g_=null;
// bathrooms and aircon ledge
w(0,214,67,222);g(67,214,127,222,1.6,2.2);w(127,214,203,222);g(203,214,250,222,1.6,2.2);w(250,214,338,222);w(338,214,378,365);g_='i';w(189,222,196,357,'h');g_=null;
g_='g';w(30,357,87,365,'h');d(87,357,160,365,'h',{h:0,d:[0,-1],m:'fold'});w(160,357,196,365,'h');g_='h';w(196,357,258,365,'h');d(258,357,333,365,'h',{h:1,d:[0,-1],m:'fold'});w(333,357,338,365,'h');g_=null;
}
const NB=GLASS.length,BASE={w:[...WALLS],t:[...THRESH]};
// what each removable wall divides, by place in ROOMS; the walls of a bathroom carry its tiles
const SIDES=R3?{a:[0,6],b:[0,6],e:[5,6],f:[0,5],g:[5,3],h:[0,4],i:[3,4]}:{a:[0,7],b:[0,7],c:[6,7],d:[0,6],e:[5,6],f:[0,5],g:[5,3],h:[0,4],i:[3,4],j:[1,2]},cleanOut=a=>Array.isArray(a)?[...new Set(a)].filter(g=>/^[a-j]$/.test(g)):[];
// kitchen front: closed with a frosted sliding door (default), closed with a solid door, or open
function setKitchen(mode){const gone=new Set(state.out);WALLS.length=THRESH.length=0;GLASS.length=NB;WALLS.push(...BASE.w.filter(w=>!gone.has(w.g)));THRESH.push(...BASE.t.filter(t=>!gone.has(t.g)));
 // where a wall is gone the floor runs through
 for(const q of[...BASE.w.filter(w=>w.a<1).map(w=>[w.g,w.r]),...BASE.t.map(t=>[t.g,t])])if(gone.has(q[0])){const t=q[1].slice(0,4);t.open=q[0];THRESH.push(t)}
 if(mode!=='open'){g_='k';kitchenFront(mode);g_=null}walkable()}
function kitchenFront(mode){if(R3){sw(498,339,555,346,'h');dr(555,339,630,346,'h',mode==='solid'?{h:0,d:[0,-1]}:{m:'slide'},true);return}sw(575,325,740,333,'h');dr(740,325,812,333,'h',mode==='solid'?{h:1,d:[0,-1]}:{m:'slide'},true);sw(812,325,815,333,'h')}

const shift=r=>r.map(([a,b,c,d])=>[a+120,b+113,c+120,d+113]);
const ROOMS=R3?[
 {n:'Living / dining',f:'wood',r:[[243,365,525,450],[525,273,768,420],[525,420,757,450],[503,450,757,575],[533,233,645,273],[537,155,645,233]],lab:[610,430],sz:'about 19 m²'},
 {n:'Dry kitchen',f:'wood',r:[[378,226,510,233],[378,233,533,273],[378,273,525,365]],lab:[450,285]},
 {n:'Kitchen / utility',f:'tile',r:[[283,75,322,214],[322,22,490,214],[378,214,490,226],[490,158,510,226]],lab:[380,130],sz:'about 6 m²'},
 {n:'Bath',f:'tile2',r:[[30,222,189,357]],lab:[105,290]},
 {n:'Bath',f:'tile2',r:[[196,222,338,357]],lab:[270,290]},
 {n:'Main bedroom',f:'wood',r:[[30,365,235,677],[235,458,250,677]],lab:[140,440],sz:'about 11 m²'},
 {n:'Bedroom 2',f:'wood',r:[[260,458,493,565],[260,565,480,677]],lab:[370,560],sz:'about 8 m²'},
 {n:'Household shelter',f:'conc',r:[[668,103,760,249]],lab:[714,180]},
].map(r=>({...r,r:shift(r.r),lab:[r.lab[0]+120,r.lab[1]+113]})):[
 {n:'Living / dining',f:'wood',r:[[588,325,975,540],[975,420,1098,540],[440,455,588,540],[822,540,1090,690],[860,258,975,325]],lab:[930,480],sz:'about 27 m²'},
 {n:'Kitchen',f:'tile',r:[[575,125,815,325]],lab:[690,230],sz:'closed'},
 {n:'Service yard',f:'tile',r:[[462,125,568,300]],lab:[515,215]},
 {n:'Bath',f:'tile2',r:[[210,312,385,445]],lab:[250,380]},
 {n:'Bath',f:'tile2',r:[[395,312,540,445]],lab:[430,380]},
 {n:'Main bedroom',f:'wood',r:[[150,455,437,540],[150,540,365,800]],lab:[260,560],sz:'about 14 m²'},
 {n:'Bedroom 2',f:'wood',r:[[375,547,585,800]],lab:[480,600],sz:'about 9 m²'},
 {n:'Bedroom 3',f:'wood',r:[[600,547,815,800]],lab:[705,600],sz:'about 9 m²'},
 {n:'Household shelter',f:'conc',r:[[995,218,1092,398]],lab:[1043,300]},
];
const LEDGE=R3?shift([[6,151,200,214]]):[[184,236,452,300]];
const CORRIDOR=R3?[[645,103,765,245]]:[[838,40,1140,195],[838,195,975,258]],ENTRY=R3?[645,90,765,262]:[838,80,975,258],START=R3?[720,560]:[930,600],MID=R3?[515,458]:[620,470];
// every home on the storey, in units of 1/FIT metres in the frame of the block's first home, 152 or 138: corner, turn in degrees, mirrored or not (traced from the storey plan)
const UNITS=[{152:[0,0,0,1],156:[35.96,-1.45,180,1],148:[33.1,2.7,35,1],146:[40.13,24.92,-55,1],144:[54.28,4.72,125,-1],150:[22.35,0,180,-1],154:[10.93,-3.5,0,-1]},
 {138:[0,0,0,1],136:[22.35,0,180,-1],134:[28.26,0,0,1],140:[7.46,-1.56,0,-1],142:[32.54,-1.56,180,1],130:[53.5,-17.22,103,-1],132:[47.89,7.16,-77,1]}],UNIT=UNITS[+B5],READY=Object.keys(UNIT).map(Number);
// how far each block is turned from true north, and where its first home sits on the site plan
const TILT=B5?26:5,SITE=B5?[285,569]:[416,424];
let unit=B5?138:152;
// a mirrored home uses the same flat: the world outside is mirrored around it, and the picture is flipped on screen
let mir=1;const px=e=>mir<0?innerWidth-e.clientX:e.clientX;
const onStorey=(u,x,z)=>{const[ox,oz,t,m]=UNITS[+in125(+u)][u],c=Math.cos(t*D2R),s=Math.sin(t*D2R);return[ox+x*c-z*m*s,oz+x*s+z*m*c]};
// from the block's frame to the frame of the chosen unit
const toHome=(x,z)=>{const[ox,oz,t,m]=UNIT[unit],c=Math.cos(t*D2R),s=Math.sin(t*D2R),a=(x-ox)*FIT,b=(z-oz)*FIT;return[a*c+b*s,(b*c-a*s)*m]};
// homes 150, 152 and 154 stop at the 28th storey, the rest of the block goes to the 40th
const topOf=u=>[150,152,154].includes(+u)?28:40;
const tilt=()=>TILT+UNIT[unit][2];
const obb=(x1,z1,x2,z2,w,ext=0)=>{const a=Math.atan2(z2-z1,x2-x1),L=Math.hypot(x2-x1,z2-z1);return{x:(x1+x2)/2,z:(z1+z2)/2,a,hl:L/2+ext,hw:w/2}};
let WALK;function walkable(){WALK=[...ROOMS.flatMap(r=>r.r),...THRESH,ENTRY].map(([a,b,c,d])=>[X(a),Z(b),X(c),Z(d)])}walkable();
// the corridor, the lift lobby and the short corridor to units 144 and 146
const WAYS=[{HALL:[[8.98,-.75,12.75,1.19],[8.75,-2.06,23.4,.05],[23.4,-1.5,30.4,.05],[10.7,-3.65,20.8,-2.06],[20.8,-4.2,23.1,-2.06]],LOB:{x:47.52,z:6.05,a:-55*D2R,hl:4.1,hw:1.7},LINK:obb(48.24,12.4,44.76,17.36,1.35),DIAG:obb(30.17,-.25,48.81,12.8,1.6)},
 {HALL:[[6.5,-1.53,40.9,0],[40.9,-1.53,43.4,-.5],[38.75,-3.8,43.4,-1.53],[43.4,-3.8,47.7,-2.3],[47.7,-8.5,50.3,-2.3],[43.4,-2.3,45.2,3.05]],LOB:{x:43.6,z:-7.94,a:-90*D2R,hl:4.1,hw:1.7},LINK:obb(50.35,-9.2,48.6,-1.7,1.6),DIAG:null}],{HALL,LOB,LINK,DIAG}=WAYS[+B5];
// block 126A above the 28th storey: homes 150, 152 and 154 have ended, and the corridor runs from the stairs past 156 and on over the slanted part to the lifts
const HIGH=[[20.8,-2.06,23.4,.05],WAYS[0].HALL[2],WAYS[0].HALL[4]],hallsAt=(k5,n)=>k5||n<29?WAYS[+k5].HALL:HIGH;
// a point beside the slanted corridor, t metres along it; the refuse room walls stand on these lines
const onDiag=(t,side)=>{const c=Math.cos(DIAG.a),n=Math.sin(DIAG.a),w=DIAG.hw+.08,u=t-DIAG.hl;return[DIAG.x+c*u-n*side*w,DIAG.z+n*u+c*side*w]};
const REFUSE=[B5?[45.3,-2.22,45.3,3.1]:[...onDiag(11,-1),...onDiag(14,-1)]];
const inHome=(x,z)=>WALK.some(([a,b,c,d])=>x>a-.02&&x<c+.02&&z>b-.02&&z<d+.02);
// outside the home: the floors that are drawn, and what stands on them (homes, lifts, stairs, plants and shoe cabinets by the doors)
const OBBS=[],STAND=[],PROPS=[];
// co and si are what inObb() keeps of an angle: the slanted corridor, the lobby and the link are shared, so theirs must not come along into a home that is turned. The small rectangle closes a crack in the floor beside door 156 that feet caught on
function setWalk(){const t=UNIT[unit][2]*D2R,put=(to,l)=>{to.length=0;for(const o of l){const[x,z]=toHome(o.x,o.z);to.push({...o,co:undefined,si:undefined,x,z,a:(o.a-t)*mir,hl:o.hl*FIT,hw:o.hw*FIT})}};put(OBBS,B5?areas():[...areas(),rectO(23,-2.6,23.4,-2)]);put(STAND,[...solids().filter(o=>o.of!==unit||liftHome),...PROPS])}
const CEN=new THREE.Vector3(X(MID[0]),0,Z(MID[1]));

