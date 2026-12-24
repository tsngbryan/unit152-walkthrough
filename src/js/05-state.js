/* ---------- state ---------- */
let state={name:'Japandi calm',pal:'japandi',lay:'minimal',kitchen:R3?'open':'slide',out:[],items:[],src:''};
// designs saved before the scale was corrected move with the walls, once (m:2 marks a corrected one)
const fitItem=o=>({...o,x:+(o.x*FIT).toFixed(3),z:+(o.z*FIT).toFixed(3)}),
// designs from before m:3 had the kitchen and bathrooms built into the flat, so they get those pieces once
 withFixtures=(l,three)=>{const has=new Set(l.map(o=>o.id));return[...STANDARD(three).filter(o=>!has.has(o.id)),...l]},
 fit=(d,three=R3)=>!d||!Array.isArray(d.items)||d.m>=3?d:{...d,m:3,items:withFixtures(d.m===2?d.items:d.items.map(fitItem),three)};
// pieces that belong to the kitchen, yard, bathrooms and store: another layout for the rooms leaves them where they are
const isFixed=o=>FIXT.has(o.t)||/^fx\d/.test(o.id)||/^tile/.test(ROOMS[roomOf(o.x,o.z)]?.f);
let saved=[];try{saved=JSON.parse(localStorage.getItem(LS+'designs')||'[]').map(d=>fit(d))}catch(e){}
let view='third',wallMode='cut',evening=false,real=false,rsMin=600,editing=false,showLabels=true;
let nextId=1;const uid=()=>'i'+(nextId++)+Math.random().toString(36).slice(2,10);
const PAL=()=>PALS[state.pal]||PALS.japandi;

