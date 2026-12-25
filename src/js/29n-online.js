// tells the server that this page is on somebody's screen, for the number of people online on the introduction page (app/online.js). The mark is made up anew at each load and says nothing about who it is
{const s=Array.from(crypto.getRandomValues(new Uint8Array(14)),b=>(b%36).toString(36)).join('');let timer=0;
const beat=async()=>{clearTimeout(timer);if(document.hidden)return;timer=setTimeout(beat,3e4);try{const r=await fetch('/api/here',{method:'POST',body:JSON.stringify({s})});if(r.status===404)clearTimeout(timer)}catch{}};
const away=()=>{clearTimeout(timer);navigator.sendBeacon('/api/here',JSON.stringify({s,bye:1}))};
if(!window.claude&&!navigator.webdriver&&!/\.github\.io$/.test(location.hostname)){addEventListener('visibilitychange',()=>document.hidden?away():beat());addEventListener('pagehide',away);addEventListener('pageshow',e=>e.persisted&&beat());beat()}}
