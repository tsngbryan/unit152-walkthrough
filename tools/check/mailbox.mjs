// a stand-in for Resend that keeps what it was sent, for tests and checks. Nothing goes out
import http from 'node:http';
export async function mailbox(){const got=[],m={got,answer:[200,{id:'x'}]};
 const s=http.createServer(async(q,r)=>{let b='';for await(const c of q)b+=c;got.push({h:q.headers,...JSON.parse(b)});if(!m.answer)return q.socket.destroy();r.writeHead(m.answer[0]);r.end(JSON.stringify(m.answer[1]))});
 await new Promise(r=>s.listen(0,'127.0.0.1',r));m.env={RESEND_API_KEY:'re_test',MAIL_URL:`http://127.0.0.1:${s.address().port}/`};m.close=()=>{s.close();s.closeAllConnections()};
 const codes=to=>got.filter(e=>e.to[0].toLowerCase()===to.toLowerCase()&&/^\d{6} is/.test(e.subject));
 // the n-th six-digit code sent to an address, waiting for it if need be
 m.code=async(to,n=1)=>{for(let i=0;i<200;i++){const c=codes(to)[n-1];if(c)return c.subject.slice(0,6);await new Promise(r=>setTimeout(r,50))}throw Error('no code for '+to)};
 m.count=to=>codes(to).length;
 // through the join form of a page (Playwright): alias, address, terms, then the six digits
 m.join=async(p,name)=>{const to=name.toLowerCase().replace(/\W/g,'')+'@example.com',n=codes(to).length;
  await p.evaluate(([n,t])=>{document.getElementById('alias').value=n;const m=document.getElementById('mailin');if(m)m.value=t;document.getElementById('agree').checked=true;document.querySelector('[data-a=join]').click()},[name,to]);
  await p.waitForFunction(()=>document.getElementById('six')||document.querySelector('[data-a=door]'),null,{timeout:25000});if(!await p.evaluate(()=>!!document.getElementById('six')))return;
  const c=await m.code(to,n+1);await p.evaluate(c=>{const i=document.getElementById('six');i.value=c;i.dispatchEvent(new Event('input',{bubbles:true}))},c);await p.waitForSelector('[data-a=door]',{state:'attached',timeout:25000})};
 return m}
