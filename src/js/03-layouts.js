/* ---------- furniture layouts, in plan pixels; r is the way the front faces: 0 south, 90 east, 180 north, -90 west ---------- */
const P=(t,x,y,r=0,o={})=>({t,x:+X(x).toFixed(3),z:+Z(y).toFixed(3),r,...o});
const A=(t,x,y,f,o={})=>({t,x:+X(x).toFixed(3),z:+Z(y).toFixed(3),r:{s:0,e:90,n:180,w:-90}[f],wall:1,snap:1,...o});
const CURT=slot=>(R3?[[192,338,790],[426,572,790],[668,853,688]]:[[170,365,800],[410,585,800],[645,785,800],[865,1090,688]]).map(([a,b,y])=>({t:'curtain',x:+X((a+b)/2).toFixed(3),z:+(Z(y)-.02).toFixed(3),y:1.31,r:180,wall:1,w:+((b-a)*S+.2).toFixed(2),...(slot?{slot}:{})}));
// the 3-room layouts use the corner of their own plan
const Q=(t,x,y,...o)=>P(t,x+120,y+113,...o),B=(t,x,y,...o)=>A(t,x+120,y+113,...o);
// what the flat comes with in the kitchen, service yard, bathrooms and store, for the 4-room and the 3-room plan. The ids stay the same in every home, so that two people who open an old design together get one set
const STANDARD=three=>{const o=three?[120,113]:[0,0],n=[],F=(t,st,x,y,r=0,q={})=>{n.push({id:'fx'+n.length,...P(t,x+o[0],y+o[1],r,{st,...q})})},
  // on a wall: v is the middle of the piece above the floor. on a worktop: metres to the right and towards the front from the middle of what it stands on
  W=(t,st,x,y,r,v,q={})=>{F(t,st,x,y,r,q);const e=n[n.length-1],a=r*D2R;e.x=+(e.x+Math.sin(a)*.005).toFixed(3);e.z=+(e.z+Math.cos(a)*.005).toFixed(3);e.y=v},
  T=(t,st,a,b,q={})=>{const g=n[at],c=Math.cos(g.r*D2R),s=Math.sin(g.r*D2R);n.push({id:'fx'+n.length,t,st,x:+(g.x+a*c+b*s).toFixed(3),z:+(g.z-a*s+b*c).toFixed(3),r:g.r,y:.898,...q})};let at=0;
 if(three){
  F('kbase','sink',434,45,0,{w:1.45});T('ktop','jar',.45,-.18);W('kwall','plain',434,22,0,1.85,{w:1.45});
  at=n.length;F('kbase','hob',467,112.5,-90,{w:1.17});T('ktop','boards',-.44,-.2);W('kwall','hood',490,112.5,-90,1.85,{w:1.17});
  F('fridge','duo',350,186.5,180);F('washer','stack',350,46);F('laundry','two',297,139);
  at=n.length;F('basin','round',47,258,90);T('sprout','herb',-.2,-.07,{y:.78});W('bmirror','lit',30,258,90,1.5);F('toilet','classic',53,336,90);F('screen','towels',127,257,180);W('shower','rain',158,222,0,1.5);
  at=n.length;F('basin','round',298,239);T('sprout','herb',-.2,-.07,{y:.78});W('bmirror','lit',298,222,0,1.5);F('toilet','classic',219,338,90);F('screen','towels',258,257);W('shower','rain',196,257,90,1.5);
  F('bmat','plain',88,261,90);F('bmat','plain',298,283);F('srack','boxes',714,119);F('condenser','fan1',60,183,0,{y:-.15});F('condenser','fan1',140,183,0,{y:-.15})}
 else{
  F('kbase','sinkhob',668,148.6,0,{w:2.35});T('ktop','boards',-.32,-.2);T('ktop','jar',.52,-.18);T('counter','ricecooker',.93,-.08);W('kwall','hood',668,125,0,1.85,{w:2.35});F('fridge','duo',787.5,152.6);
  at=n.length;F('kbase','plain',664,305,180,{w:1.9,d:.5});T('counter','kettle',-.72,-.02);T('ktop','fruit',.1,0);T('sprout','minifern',.8,-.06);
  F('washer','stack',500,150);F('laundry','two',477,215);
  for(const[b,m,t,s,w,x]of[[[368,400],385,[361,342,-90],[278,348],[239.5,312],[332,398]],[[523,350],540,[419,418,90],[447,348],[421,312],[486,352]]]){at=n.length;F('basin','round',...b,-90);T('sprout','herb',-.2,-.07,{y:.78});W('bmirror','lit',m,b[1],-90,1.5);F('toilet','classic',...t);F('screen','towels',...s);W('shower','rain',...w,0,1.5);F('bmat','plain',...x,90)}
  F('srack','boxes',1043,233.6);F('condenser','fan1',260,268,0,{y:-.15});F('condenser','fan1',340,268,0,{y:-.15})}
 return n};
// the furniture of each ready-made design is in 12o-themes.js
const LAYOUTS={empty:{n:'Bare shell',items:[]}};
// lay: the furniture, out: walls taken out (letters in WALLS). Saved work names a theme by its place here, so add new ones at the end and never reorder
const PRESETS=[
 {name:'Japandi calm',pal:'japandi',lay:'tearoom'},
 {name:'Maximalist jewel',pal:'jewel',lay:'library'},
 {name:'Scandi studio',pal:'scandi',lay:'studio',out:['a','b']},
 {name:'Midnight lounge',pal:'midnight',lay:'cinema'},
 {name:'Terracotta warm',pal:'terracotta',lay:'arches'},
 {name:'Coastal light',pal:'coastal',lay:'family'},
 {name:'Bare shell',pal:'scandi',lay:'empty'},
 {name:'Sunlit jungle',pal:'jungle',lay:'garden'},
 {name:'Walnut and stone',pal:'walnut',lay:'longtable'},
 {name:'Concrete loft',pal:'loft',lay:'loft',out:['a','b']},
 {name:'Modern luxe',pal:'luxe',lay:'luxe'},
 {name:'Sage and blush',pal:'blush',lay:'softfamily'},
 {name:'Wabi-sabi',pal:'wabi',lay:'wabi'},
 {name:'Mid-century',pal:'century',lay:'century'},
 {name:'Peranakan',pal:'nyonya',lay:'shophouse'},
];
// the order they are shown in, so that neighbours look different
const THEMES=[6,0,8,7,10,12,9,11,3,14,2,4,13,5,1];
