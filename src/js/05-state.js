/* ---------- state ---------- */
let state={name:'Japandi calm',pal:'japandi',lay:'minimal',kitchen:R3?'open':'slide',out:[],items:[],src:''};
// designs saved before the scale was corrected move with the walls, once (m:2 marks a corrected one)
const fitItem=o=>({...o,x:+(o.x*FIT).toFixed(3),z:+(o.z*FIT).toFixed(3)}),fit=d=>d&&Array.isArray(d.items)&&d.m!==2?{...d,m:2,items:d.items.map(fitItem)}:d;
let saved=[];try{saved=JSON.parse(localStorage.getItem(LS+'designs')||'[]').map(fit)}catch(e){}
// night: the evening button, or 7pm to 6am on the sun slider
const dark=()=>evening||real&&(rsMin>=1140||rsMin<360);let night=false;
let view='third',wallMode='cut',evening=false,real=false,rsMin=600,editing=false,walling=false,showLabels=true;
let nextId=1;const uid=()=>'i'+(nextId++)+Math.random().toString(36).slice(2,10);
const PAL=()=>PALS[state.pal]||PALS.japandi;

