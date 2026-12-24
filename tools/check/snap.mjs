// pictures and saved state of one home with a stopped clock, the same on every run.
// node tools/check/snap.mjs <repo folder> <output folder> <unit-storey[-ph]>
import {open} from './open.mjs';import fs from 'node:fs';const [,,root,out,job]=process.argv;const [unit,storey,ph]=job.split('-');fs.mkdirSync(out,{recursive:true});
const x=await open(root,{ui:{unit:+unit,storey:+storey||7,view:'third',rsd:'2026-06-21'},...(ph?{w:844,h:390,mobile:true}:{w:960,h:600}),init:`Date.now=()=>1782000000000;let T=0;performance.now=()=>T+=.01;const raf=requestAnimationFrame;window.requestAnimationFrame=f=>window.__go?raf(f):0`});
const idle=async()=>{await x.p.waitForLoadState('networkidle');await x.p.waitForTimeout(900)};
await idle();await x.p.waitForTimeout(6000);await idle();
const dump={};// a change of lights waits for its shaders, so the picture is drawn once more after a moment
const step=async n=>{const go=n=>x.ev(`for(let i=0;i<${n};i++)update(.03);renderer.shadowMap.needsUpdate=true;draw()`);await go(n);await x.p.waitForTimeout(120);await go(1);await x.p.waitForTimeout(120);await go(1)};
const shot=async n=>{await x.ev(`(()=>{let a=7;Math.random=()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}})()`);await x.p.screenshot({path:`${out}/${job}-${n}.png`,animations:'disabled',caret:'hide'})};
const st=async n=>dump[n]=await x.ev(`JSON.stringify({items:state.items.map(({id,...o})=>o),out:state.out,pal:state.pal,col:colliders.map(q=>q.map(v=>+v.toFixed(3))),p:[player.x,player.z].map(v=>+v.toFixed(3)),ver:renderer.info.memory.geometries*0,lamps:lampLights.length})`);
const views=ph?['third','first']:['third','first','top','free'];
for(const v of views){await x.ev(`setView('${v}')`);if(v==='free'){await idle();await x.p.waitForTimeout(3000);await idle()}await step(80);await shot(v)}
await x.ev(`setView('third')`);await st('start');
await x.ev('setEvening(true)');await step(80);await shot('eve');await x.ev(`setView('first')`);await step(60);await shot('evefirst');await x.ev(`setView('third');setEvening(false)`);
const n=await x.ev('PRESETS.length');for(let i=0;i<n;i++){await x.ev(`(()=>{const d=presetDesign(${i});loadDesign(d,'p${i}')})()`);await idle();if(!ph&&(i<4||job==='152-7')){await step(60);await shot('p'+i)}await st('p'+i)}
await x.ev(`setWalls('up')`);await step(80);await shot('up');await x.ev(`setWalls('down')`);await step(80);await shot('down');await x.ev(`setWalls('cut')`);
for(const t of ['designs','custom','people','view','share','hood']){await x.ev(`document.querySelector('.tabs [data-tab="${t}"]')&&setDrawer(true,'${t}')`);if(t==='custom')await idle();else await x.p.waitForTimeout(200);await step(20);await shot('tab-'+t)}
await x.ev(`setDrawer(false);{const d=presetDesign(0);loadDesign(d,'p0')}setEdit(true)`);await idle();await idle();await step(40);await x.ev(`select(state.items[0].id)`);await step(20);await shot('edit');await x.ev(`undo();rotateSel(90);dupSel();delSel()`);await st('edit');await x.ev('undo();undo();undo()');await st('undo');
dump.err=x.err;fs.writeFileSync(`${out}/${job}.json`,JSON.stringify(dump,null,1));console.log(job,'ok',x.err.join('|'));await x.close()
