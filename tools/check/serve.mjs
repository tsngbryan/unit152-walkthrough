// static server; adds an eval hook inside the page's module scope
import http from 'node:http';import fs from 'node:fs';import path from 'node:path';
export const serve=(root)=>new Promise(r=>{const T={html:'text/html',js:'text/javascript',json:'application/json',webp:'image/webp',png:'image/png',css:'text/css'};
const s=http.createServer((q,a)=>{let p=new URL(q.url,'http://x').pathname;if(p==='/')p='/index.html';const f=path.join(root,p);if(p.startsWith('/api')||!fs.existsSync(f)||fs.statSync(f).isDirectory()){a.writeHead(404,{'content-type':'application/json'});return a.end('{}')}let b=fs.readFileSync(f);
 if(p==='/index.html'){b=b.toString().replace(/\nlet running=true;/,'\nlet running=true;window.__ev=s=>eval(s);')}
 a.writeHead(200,{'content-type':T[f.split('.').pop()]||'application/octet-stream'});a.end(b)});s.listen(0,()=>r({s,url:'http://localhost:'+s.address().port+'/'}))});
