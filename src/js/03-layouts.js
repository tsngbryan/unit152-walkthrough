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
// a layout without a name isn't offered in the menu: no ready-made design uses wfh any more, but saved work and links still point to it
const LAYOUTS=R3?{
 empty:{n:'Bare shell',items:[]},
minimal:{n:'Minimal',items:[
  Q('rug',632,503,90,{w:2.2,d:1.7}),Q('sofa',720,501,-90,{w:1.8}),Q('coffee',634,503,90),Q('tv',522,508,90,{w:1.45}),B('slats',503,508,'e',{y:1.3,w:1.45}),B('artL',757,500,'w',{y:1.65,s:11,st:'arch'}),
  Q('dining',699,342,0,{n:4}),Q('pendant',699,342),B('artS',768,342,'w',{y:1.6,s:7,st:'circles'}),
  Q('basecab',452,342,180,{w:1.86,d:.58}),Q('stool',428,381),Q('stool',478,381),
  Q('bed',116,577,90,{w:1.6}),Q('night',48,493,90),Q('wardrobe',55,419,90,{w:1.3}),Q('rug',140,577,90,{w:2,d:2.3}),B('artW',30,577,'e',{y:1.55,s:4,st:'waves'}),Q('plant',228,645),
  Q('bed',394,607,-90,{w:1.4}),Q('night',475,528,-90),Q('wardrobe',436,482,0,{w:1.4}),B('artS',260,607,'e',{y:1.5,s:3,st:'hills'}),Q('lit',632,503,0,{st:'cove'}),Q('lit',130,520,0,{st:'fan'}),Q('lit',370,620,0,{st:'fan'}),...CURT(),
 ]},
 maximal:{n:'Maximal',items:[
  Q('rug',632,503,90,{w:2.2,d:1.9}),Q('rugR',626,503,0,{w:1.4}),Q('sofa',720,501,-90,{w:1.8}),Q('coffeeR',626,503),Q('pouf',650,556),Q('tv',522,508,90,{w:1.45}),
  B('artL',757,500,'w',{y:1.75,s:21,st:'blocks'}),
  Q('dining',699,342,0,{n:4}),Q('pendant',674,342),Q('pendant',724,342),B('artS',768,342,'w',{y:1.6,s:26,st:'arch'}),
  Q('basecab',452,342,180,{w:1.86,d:.58}),Q('stool',428,381),Q('stool',478,381),B('artL',378,290,'e',{y:1.65,s:25,st:'waves'}),
  Q('bed',116,577,90,{w:1.6}),Q('night',48,493,90),Q('wardrobe',55,419,90,{w:1.3}),Q('rug',140,577,90,{w:2.2,d:2.4}),B('artSq',30,533,'e',{y:1.6,s:31,st:'circles'}),B('artSq',30,621,'e',{y:1.6,s:32,st:'blocks'}),B('artS',250,577,'w',{y:1.55,s:33,st:'lines'}),Q('plant',228,645),
  Q('bed',394,607,-90,{w:1.4}),Q('night',475,528,-90),Q('wardrobe',436,482,0,{w:1.4}),Q('rug',375,607,90,{w:1.9,d:2.2}),B('artS',260,570,'e',{y:1.55,s:51,st:'hills'}),B('artS',260,630,'e',{y:1.55,s:52,st:'arch'}),Q('plant',284,648),Q('lit',632,503,0,{st:'down'}),Q('lit',130,520,0,{st:'fan'}),Q('lit',370,620,0,{st:'single'}),...CURT(),
 ]},
 wfh:{items:[
  Q('rug',632,503,90,{w:2.2,d:1.7}),Q('sofa',720,501,-90,{w:1.8}),Q('coffee',634,503,90),Q('tv',522,508,90,{w:1.45}),B('artL',757,500,'w',{y:1.65,s:61,st:'hills'}),
  Q('dining',699,342,0,{n:4}),Q('pendant',699,342),Q('basecab',452,342,180,{w:1.86,d:.58}),Q('stool',428,381),Q('stool',478,381),
  Q('bed',116,577,90,{w:1.6}),Q('night',48,493,90),Q('wardrobe',55,419,90,{w:1.3}),B('artW',30,577,'e',{y:1.55,s:62,st:'waves'}),Q('plant',228,645),
  Q('desk',378,636,180,{w:2.4}),Q('chair',332,588,0),Q('chair',424,588,0),Q('shelf',479,515,-90),Q('shelf',400,472,0),B('artS',480,620,'w',{y:1.55,s:63,st:'circles'}),Q('lit',632,503,0,{st:'single'}),Q('lit',130,520,0,{st:'fan'}),Q('lit',370,620,0,{st:'down'}),...CURT(),
 ]},
}:{
 empty:{n:'Bare shell',items:[]},
 minimal:{n:'Minimal',items:[
  P('rug',955,605,90,{w:2.4,d:1.7}),P('sofa',1053,600,-90),P('coffee',950,605,90),P('tv',841,600,90),P('lamp',1072,498),P('plant',846,515),
  A('slats',822,607,'e',{y:1.3}),A('artL',1090,600,'w',{y:1.65,s:11,st:'arch'}),
  P('dining',684,416,0,{n:4}),P('pendant',684,416),P('sideboard',606,395,90),
  P('bed',236,684,90,{w:1.8}),P('night',168,589,90),P('wardrobe',176,515,90,{w:1.5}),P('rug',260,684,90,{w:2.2,d:2.6}),A('artW',152,684,'e',{y:1.55,s:4,st:'waves'}),P('plant',342,768),
  P('desk',480,759,180),P('chair',480,711,0),P('shelf',391,640,90),P('lounge',545,680,-100),A('artS',585,700,'w',{y:1.5,s:7,st:'circles'}),
  P('bed',733,711,-90,{w:1.6}),P('wardrobe',757,572,0,{w:1.4}),P('night',796,624,-90),A('artS',600,705,'e',{y:1.5,s:3,st:'hills'}),
  P('cabinet',961,386,-90),P('lit',781,432,0,{st:'cove'}),P('lit',257,670,0,{st:'fan'}),P('lit',480,673,0,{st:'fan'}),P('lit',707,673,0,{st:'fan'}),...CURT(),
 ]},
 maximal:{n:'Maximal',items:[
  P('rug',950,605,90,{w:2.6,d:2.0}),P('rugR',935,600,0,{w:1.5}),P('sofa',1053,600,-90,{w:2.2}),P('coffeeR',950,605),P('side',1045,494),
  P('arm',955,504,-20),P('pouf',980,665),P('tv',841,600,90),P('shelf',1082,456,-90),P('lamp',888,662),P('plant',846,515),P('plant',995,445),
  A('artL',1090,574,'w',{y:1.7,s:21,st:'blocks'}),A('artS',1090,654,'w',{y:1.7,s:23,st:'arch'}),
  A('paint',1090,611.5,'w',{y:1.3,w:1.985,h:2.6}),A('paint',1093.6,535,'n',{y:1.3,w:.13,h:2.6}),A('paint',1098,479,'w',{y:1.3,w:1.5,h:2.6}),
  P('dining',684,416,0,{n:4}),P('pendant',675,410),P('pendant',729,410),P('sideboard',606,395,90),A('artL',690,334,'s',{y:1.65,s:25,st:'waves'}),A('artS',588,395,'e',{y:1.65,s:26,st:'arch'}),
  P('bed',236,684,90,{w:1.8}),P('night',168,589,90),P('night',168,779,90),P('wardrobe',176,515,90,{w:1.5}),P('rug',255,684,90,{w:2.4,d:2.7}),
  A('artSq',152,630,'e',{y:1.6,s:31,st:'circles'}),A('artSq',152,738,'e',{y:1.6,s:32,st:'blocks'}),A('artS',365,690,'w',{y:1.55,s:33,st:'lines'}),P('plant',342,768),
  P('gdesk',480,759,180),P('gchair',480,709,0),P('bean',545,675,-90),P('shelf',391,610,90),P('shelf',391,690,90),P('rugR',480,660,0,{w:1.6}),A('artW',585,675,'w',{y:1.6,s:41,st:'lines'}),P('plant',397,768),
  P('bed',733,711,-90,{w:1.6}),P('wardrobe',757,572,0,{w:1.4}),P('night',796,624,-90),P('rug',715,711,90,{w:2.0,d:2.4}),A('artS',600,660,'e',{y:1.55,s:51,st:'hills'}),A('artS',600,745,'e',{y:1.55,s:52,st:'arch'}),P('plant',622,768),
  P('cabinet',961,386,-90),P('lit',781,432,0,{st:'fan'}),P('lit',257,670,0,{st:'cove'}),P('lit',480,673,0,{st:'down'}),P('lit',707,673,0,{st:'single'}),...CURT(),
 ]},
 wfh:{items:[
  P('rug',955,605,90,{w:2.4,d:1.7}),P('sofa',1053,600,-90),P('coffee',930,605,90),P('arm',955,504,-20),P('tv',841,600,90),P('lamp',1072,498),P('plant',995,445),
  A('artL',1090,600,'w',{y:1.65,s:61,st:'hills'}),
  P('dining',684,416,0,{n:4}),P('pendant',684,416),P('sideboard',606,395,90),
  P('bed',236,684,90,{w:1.8}),P('night',168,589,90),P('night',168,779,90),P('wardrobe',176,515,90,{w:1.5}),A('artW',152,684,'e',{y:1.55,s:62,st:'waves'}),
  P('desk',480,759,180,{w:2.4}),P('chair',434,711,0),P('chair',526,711,0),P('shelf',391,610,90),P('shelf',391,681,90),P('plant',560,660),A('artS',585,680,'w',{y:1.55,s:63,st:'circles'}),
  P('gdesk',783,715,-90),P('gchair',733,715,90),P('rack',635,762,90),P('bean',645,685,90),P('wardrobe',757,572,0,{w:1.4}),A('artS',600,680,'e',{y:1.6,s:64,st:'lines'}),
  P('cabinet',961,386,-90),P('lit',781,432,0,{st:'down'}),P('lit',257,670,0,{st:'fan'}),P('lit',480,673,0,{st:'down'}),P('lit',707,673,0,{st:'down'}),...CURT(),
 ]},
};
const PRESETS=[
 {name:'Japandi calm',pal:'japandi',lay:'minimal'},
 {name:'Maximalist jewel',pal:'jewel',lay:'maximal'},
 {name:'Scandi studio',pal:'scandi',lay:'minimal'},
 {name:'Midnight lounge',pal:'midnight',lay:'maximal'},
 {name:'Terracotta warm',pal:'terracotta',lay:'minimal'},
 {name:'Coastal light',pal:'coastal',lay:'minimal'},
 {name:'Bare shell',pal:'scandi',lay:'empty'},
];
// the order they are shown in. Saved work names a theme by its place in PRESETS, so that order never changes
const THEMES=[6,0,1,2,3,4,5];

