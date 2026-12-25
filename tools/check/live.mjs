// residents walk together on the real server over https: come in, see each other move, talk, watch the home change, and leave when the door closes.
// node tools/check/live.mjs <repo folder> <free port, and the two after it> [folder for pictures]
import {mailbox} from './mailbox.mjs';
import {createRequire} from 'node:module';import {spawn,execSync} from 'node:child_process';import fs from 'node:fs';import os from 'node:os';import http from 'node:http';import net from 'node:net';import https from 'node:https';import crypto from 'node:crypto';const {chromium}=createRequire(execSync('npm root -g').toString().trim()+'/')('playwright');
const [,,root,port,out]=process.argv,F='f'.repeat(32),dir=fs.mkdtempSync(os.tmpdir()+'/live-');
const box=await mailbox();
const srv=spawn('npx',['--yes','node@24',root+'/app/server.js'],{detached:true,stdio:'ignore',env:{...process.env,PORT:port,DATA_DIR:dir,SITE_HOST:'homes.test',NEIGHBOURS:'on',ADDRESS_KEY:crypto.randomBytes(32).toString('base64'),FOUNDER_INVITE:F,...box.env}});
for(let i=0;i<80;i++){try{await fetch(`http://127.0.0.1:${port}/health`);break}catch{await new Promise(r=>setTimeout(r,150))}}
// the sign-in cookie needs https, so a throwaway certificate stands in front of the server
execSync(`openssl req -x509 -newkey ec -pkeyopt ec_paramgen_curve:prime256v1 -nodes -keyout ${dir}/k.pem -out ${dir}/c.pem -days 2 -subj /CN=homes.test -addext subjectAltName=DNS:homes.test 2>/dev/null`);const cert=fs.readFileSync(dir+'/c.pem'),pin=crypto.createHash('sha256').update(new crypto.X509Certificate(cert).publicKey.export({type:'spki',format:'der'})).digest('base64');
https.createServer({key:fs.readFileSync(dir+'/k.pem'),cert},(q,r)=>{const u=http.request({port,host:'127.0.0.1',path:q.url,method:q.method,headers:q.headers},a=>{r.writeHead(a.statusCode,a.headers);a.pipe(r)});u.on('error',()=>r.destroy());r.on('close',()=>u.destroy());q.pipe(u)}).listen(+port+1);
// the browser's own little proxy: homes.test is the server above, and nothing else is reachable
http.createServer((q,r)=>{r.writeHead(502);r.end()}).on('connect',(q,c)=>{c.on('error',()=>{});if(q.url!=='homes.test:443'){c.end('HTTP/1.1 502 No\r\n\r\n');return}const s=net.connect(+port+1,'127.0.0.1',()=>{c.write('HTTP/1.1 200 OK\r\n\r\n');s.pipe(c);c.pipe(s)});s.on('error',()=>c.destroy())}).listen(+port+2);
const H='https://homes.test/',b=await chromium.launch({proxy:{server:'http://127.0.0.1:'+(+port+2)},args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-certificate-errors-spki-list='+pin]}),err=[];let ok=true;const say=(n,v)=>{console.log(v?'ok  ':'FAIL',n);if(!v)ok=false};
async function phone(name,unit,link){const c=await b.newContext({viewport:{width:390,height:780},hasTouch:true,isMobile:true,deviceScaleFactor:out?1.5:.5}),p=await c.newPage();p.on('pageerror',e=>err.push(name+' '+e));p.on('console',m=>m.type()==='error'&&!/ERR_TUNNEL|ERR_FAILED|fonts/.test(m.text())&&err.push(name+' '+m.text().slice(0,200)));
 await p.addInitScript(u=>{localStorage.getItem('unit152.ui')||localStorage.setItem('unit152.ui',JSON.stringify({unit:u,storey:7,view:'third',nomini:1}));const raf=requestAnimationFrame;window.requestAnimationFrame=f=>raf(()=>setTimeout(()=>f(performance.now()),200))},unit);
 await p.goto(link);await p.waitForSelector('#alias',{timeout:60000});await box.join(p,name);return p}
const api=(p,m,q,j)=>p.evaluate(async([m,q,j])=>{const r=await fetch('/api/home/'+q,{method:m,body:j&&JSON.stringify(j)});return r.json()},[m,q,j]),until=(p,f,a,t=30000)=>p.waitForFunction(f,a,{timeout:t}).then(()=>true,()=>false),pic=(p,n)=>out&&p.screenshot({path:`${out}/${n}.jpg`,type:'jpeg',quality:85});
const tag=(p,n)=>until(p,n=>[...document.querySelectorAll('.tag b')].some(b=>b.textContent===n),n),where=(p,n)=>p.evaluate(n=>{const t=[...document.querySelectorAll('.tag')].find(t=>t.textContent.includes(n));return t?.style.transform||''},n);
try{
const A=await phone('Mei',152,H+'#j='+F);await A.click('[data-a=keep]',{force:true}).catch(()=>{});await A.waitForTimeout(2500);await api(A,'POST','desk',{open:true});await api(A,'POST','me',{door:'all'});
const P=[];for(const[n,u]of[['Raj',146],['Siti',150]]){const p=await phone(n,u,H+'#join');P.push(p)}const[B,C]=P;
await A.reload();await A.waitForTimeout(6000);say('the switch is there',await until(A,()=>!document.getElementById('mode').hidden));
const idA=(await api(A,'GET','me')).id;await B.reload();await until(B,()=>document.querySelector('[data-a=visit]'));say('the list says Mei is at home',await B.evaluate(()=>document.getElementById('hood').textContent.includes('At home now')));
await B.evaluate(()=>document.querySelector('[data-a=visit]').click());say('Raj sees Mei',await tag(B,'Mei'));say('Mei sees Raj',await tag(A,'Raj'));await B.waitForTimeout(6000);
await until(A,()=>[...document.querySelectorAll('.tag')].some(t=>t.style.display==='block'));await pic(A,'1-host');await pic(B,'1-guest');
const w0=await where(A,'Raj');await B.keyboard.down('KeyS');await B.waitForTimeout(3000);await B.keyboard.up('KeyS');await A.waitForTimeout(2500);say('Raj moves on Mei’s phone',await where(A,'Raj')!==w0);await pic(A,'2-moved');
await B.tap('#chatb');await B.waitForTimeout(300);await pic(B,'3-chat');await B.tap('#chat [data-say="2"]');say('words over a head',await until(A,()=>[...document.querySelectorAll('.tag p')].some(p=>p.textContent==='Love this!')));say('and over my own',await until(B,()=>[...document.querySelectorAll('.tag')].some(t=>t.style.display==='block'&&!t.querySelector('b')&&t.querySelector('p')),null,4000));await pic(A,'4-said');await pic(B,'4-self');
await B.tap('#chatb');await B.tap('#chat [data-do="0"]');say('a wave',await until(A,()=>document.querySelector('.tag p.big')));await pic(A,'5-wave');
await C.reload();await until(C,()=>document.querySelector('[data-a=visit]'));await C.evaluate(id=>document.querySelector(`[data-a=visit][data-id="${id}"]`).click(),idA);say('Siti joins, everyone sees everyone',await tag(C,'Mei')&&await tag(C,'Raj')&&await tag(B,'Siti'));await C.waitForTimeout(7000);await pic(C,'6-three');
await A.evaluate(()=>document.getElementById('m-play').click());await B.waitForTimeout(1000);say('both gain points for the visit',(await api(B,'GET','parcels')).today.includes('visit')&&(await api(A,'GET','parcels')).today.includes('host'));
const d=await api(A,'GET','design');d.design.items=d.design.items.slice(0,3);const asked=B.waitForResponse(r=>r.url().endsWith('/visit'),{timeout:20000}).then(()=>true,()=>false);await api(A,'POST','design',{rev:d.rev,design:d.design});say('a change in the home reaches the guests',await asked);
await api(A,'POST','me',{door:'closed'});say('a closed door sends guests home',await until(B,()=>document.getElementById('guestbar')?.hidden));
}catch(e){say(String(e).slice(0,400),false)}
if(err.length)ok=false;console.log('errors',err);await b.close();process.kill(-srv.pid);fs.rmSync(dir,{recursive:true,force:true});process.exit(ok?0:1)
