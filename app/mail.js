// Email through Resend's web address, since Railway's Hobby plan has no SMTP. Off until RESEND_API_KEY is set (small letters work too; a "sending access" key).
// MAIL_FROM changes the sender, MAIL_DAY says how many emails a day the plan allows, MAIL_URL points tests at a stand-in.
// Addresses and codes never go into the log.
const MAIL = /^[A-Za-z0-9.!#$%&'*+/=?^_`{|}~-]{1,64}@(?:[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?\.)+[A-Za-z]{2,24}$/, DAY = 86_400_000;
// a tidy address, or null
export const address = to => { to = typeof to === 'string' ? to.trim() : ''; return to.length > 254 || !MAIL.test(to) || /^\.|\.\.|\.@/.test(to) ? null : to; };
// enough for its owner to know it again: ra•••@example.com
export const masked = to => { if (!to) return null; const [a, b] = to.split('@'); return a.slice(0, a.length > 3 ? 2 : 1) + '•••@' + b; };

export function mailer({ db, origin, env, newId }) {
  const key = (env.RESEND_API_KEY || env.resend_api_key || '').trim(), host = new URL(origin).hostname, post = env.MAIL_URL || 'https://api.resend.com/emails';
  let well = null, downUntil = 0; // whether the service took the last email: null until one was tried
  // sure: the service took it. No answer at all is not a refusal: the email may still arrive
  async function send({ to, from, id = newId(), ...letter }, tries = 4) {
    let r, why = '';
    try { r = await fetch(post, { method: 'POST', signal: AbortSignal.timeout(12_000), headers: { Authorization: 'Bearer ' + key, 'Content-Type': 'application/json', 'User-Agent': 'smart-home-picker', 'Idempotency-Key': id }, body: JSON.stringify({ from: env.MAIL_FROM || `Smart Home Picker <${from}@${host}>`, to: [to], ...letter }) }); if (!r.ok) why = String((await r.json().catch(() => null))?.name || ''); } catch (e) { console.error('Email: no answer from the service', e?.name); }
    // only a few go through each second, so a busy moment waits its turn. The id keeps a letter from going out twice
    if (r?.status === 429 && !/quota/.test(why) && tries > 1) { await new Promise(f => setTimeout(f, 800 + Math.random() * 800)); return send({ to, from, id, ...letter }, tries - 1); }
    if (r && !r.ok) console.error('Email refused by the service', r.status, why.replace(/[^\w-]/g, '').slice(0, 40));
    // one odd address says nothing about the service
    if (r?.ok) { well = true; downUntil = 0; } else if (!r || [401, 403, 429].includes(r.status) || r.status >= 500) { well = false; downUntil = Date.now() + 60_000; }
    return { sure: !!r?.ok, refused: !!r && !r.ok, error: !r || r.ok ? '' : /quota/.test(why) ? 'The free emails are used up for now. They come back at 8 am, or next month.' : r.status === 401 || r.status === 403 ? 'Resend refused the email. Check there that the domain is verified and the key is active.' : 'The email could not be sent. Try again in a minute.' };
  }
  // nobody can sign in without email, so once a day one goes to Resend's own test address. /health shows how it went
  if (key && (env.MAIL_CHECK ? env.MAIL_CHECK === 'on' : !env.MAIL_URL)) {
    db.exec('CREATE TABLE IF NOT EXISTS mailcheck(one INTEGER PRIMARY KEY CHECK(one=1), at INTEGER NOT NULL)');
    const check = async () => {
      const last = db.prepare('SELECT at FROM mailcheck').get()?.at || 0; if (last > Date.now() - DAY) { well ??= true; return; }
      if ((await send({ to: 'delivered@resend.dev', from: 'code', subject: 'Daily check', text: 'Email works.' })).sure) db.prepare('INSERT INTO mailcheck VALUES(1,?) ON CONFLICT(one) DO UPDATE SET at=excluded.at').run(Date.now());
    };
    const go = () => check().catch(e => console.error('Email check', e?.name)); go(); setInterval(go, 3_600_000).unref();
  }
  return { send, on: !!key, down: () => Date.now() < downUntil, health: () => key ? well : false, perDay: Number(env.MAIL_DAY) > 0 ? Number(env.MAIL_DAY) : 100 };
}
