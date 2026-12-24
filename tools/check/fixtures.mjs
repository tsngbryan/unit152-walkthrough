// kitchen, yard and bathroom pieces: older designs get them once, what is removed stays removed, double tap and Replace work.
// node tools/check/fixtures.mjs <repo folder> <free port> [picture folder]
import {createRequire} from 'node:module';import {spawn,execSync} from 'node:child_process';import fs from 'node:fs';import os from 'node:os';
const {chromium}=createRequire(process.env.PW||execSync('npm root -g').toString().trim()+'/')('playwright'),[root,port,out]=process.argv.slice(2),s=spawn('node',['app/server.js'],{cwd:root,env:{...process.env,PORT:port,DATA_DIR:fs.mkdtempSync(os.tmpdir()+'/d-')},stdio:'ignore'}),err=[];let ok=true;const say=(n,v,x='')=>{console.log(v?'ok  ':'FAIL',n,x);if(!v)ok=false};
try{await new Promise(r=>setTimeout(r,3500));const b=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
for(const unit of[152,150]){const three=unit===150,LS=three?'unit152.3.':'unit152.',c=await b.newContext({viewport:{width:390,height:780},hasTouch:true,isMobile:true}),p=await c.newPage();p.on('pageerror',e=>err.push(unit+' '+e.message));
 await p.route('**/',async r=>{const f=await r.fetch();const t=(await f.text()).replace('window.claude?.hot?.ready?','window.X=c=>eval(c);window.claude?.hot?.ready?'),h=f.headers();for(const k of['content-security-policy','content-length','content-encoding'])delete h[k];await r.fulfill({status:200,headers:h,body:t})});
 await p.addInitScript(([u,LS])=>{if(!localStorage.getItem('unit152.ui')){localStorage.setItem('unit152.ui',JSON.stringify({view:'top',unit:u,storey:7,nomini:1}));const old={m:2,name:'Old one',pal:'scandi',kitchen:'open',out:[],items:[{t:'sofa',x:9,z:6,r:0,id:'iold1'}]};localStorage.setItem(LS+'designs',JSON.stringify([old]));localStorage.setItem(LS+'current.v2',JSON.stringify({...old,src:'s0'}))}const q=window.requestAnimationFrame;window.requestAnimationFrame=f=>setTimeout(()=>f(performance.now()),250)},[unit,LS]);
 const open=async()=>{await p.goto(`http://localhost:${port}/`);await p.waitForFunction(()=>window.X&&!document.getElementById('load'),null,{timeout:60000});await p.waitForTimeout(2500)},x=c=>p.evaluate(c=>window.X(c),c),n=t=>x(`state.items.filter(o=>o.t==='${t}').length`);
 const pic=async k=>out&&p.screenshot({path:`${out}/fixtures-${unit}-${k}.png`,timeout:90000}).catch(()=>{});
 await open();say(unit+' an older design gets its fixtures',await n('toilet')===2&&await n('basin')===2&&await n('fridge')===1&&await n('sofa')===1,await x('state.items.length'));
 say(unit+' they stay out of the home meter',await x('homeLoad()')<.12,await x('homeLoad().toFixed(3)'));
 await x(`{const o=state.items.find(o=>o.t==='toilet');select(o.id);delSel()}`);await p.waitForTimeout(600);await open();say(unit+' a removed toilet stays removed after a reload',await n('toilet')===1);
 const code=await x(`pack('HOME1-',{...curDesign(),${three?'h:3':''}})`);say(unit+' a seed carries them',await x(`unpack('HOME1-','${code}').then(d=>cleanDesign(d).items.filter(o=>o.t==='toilet'||o.t==='screen').length)`)===3);
 say(unit+' an old seed gets them',await x(`cleanDesign({m:2,${three?'h:3,':''}pal:'scandi',items:[]}).items.filter(o=>o.t==='toilet').length`)===2);
 // two taps on the basin
 const at=await x(`(()=>{const o=state.items.find(o=>o.t==='basin');topCam.x=o.x;topCam.z=o.z;topCam.dist=5;topCam.pitch=1.25;return new Promise(r=>setTimeout(()=>{const v=new THREE.Vector3(o.x,.8,o.z).project(camera),q=canvas.getBoundingClientRect();r([q.left+(v.x*mir+1)/2*q.width,q.top+(1-v.y)/2*q.height,o.id])},2500))})()`);
 await p.touchscreen.tap(at[0],at[1]);await p.waitForTimeout(60);await p.touchscreen.tap(at[0],at[1]);await p.waitForTimeout(1200);const sel=await x(`findItem(selected)?.t`);say(unit+' a double tap picks a piece',!!sel,sel);
 await x(`select('${at[2]}')`);say(unit+' it can be replaced',await x(`!$('swapb').hidden`));await p.evaluate(()=>document.getElementById('swapb').click());await p.waitForTimeout(1200);await pic('replace');
 const was=await x(`JSON.stringify([findItem('${at[2]}').x,findItem('${at[2]}').z])`);await p.evaluate(()=>document.querySelector('#swaps button[data-st=pedestal]').click());await p.waitForTimeout(600);say(unit+' another basin takes its place',await x(`findItem('${at[2]}').st`)==='pedestal',was+' '+await x(`JSON.stringify([findItem('${at[2]}').x,findItem('${at[2]}').z])`));
 await x('undo()');say(unit+' undo brings the first one back',await x(`(findItem('${at[2]}').st||'round')`)==='round');
 // moving: the counter takes along what stands on it
 say(unit+' the counter carries its things',await x(`(()=>{const o=state.items.find(o=>o.t==='kbase');return ridersOf(o).length})()`)>=(three?1:2));
 await x(`select(null);setEdit(false)`);await p.waitForTimeout(2500);say(unit+' still pieces are drawn together',await x(`[...wares.get(furn).values()].reduce((n,w)=>n+w.parts.length,0)`)>40,await x(`[...wares.get(furn).values()].map(w=>w.parts.length+'>'+w.g.children.length).join(' ')`));await pic('home');
 await x(`$('layouts').querySelector('button').click()`);await p.waitForTimeout(800);say(unit+' another layout leaves the kitchen alone',await n('kbase')===2&&await n('fridge')===1);await c.close()}
await b.close()}catch(e){say(e.message.slice(0,400),false)}finally{s.kill()}
console.log('errors',err);process.exit(ok&&!err.length?0:1)
