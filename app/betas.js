// Beta invitations: the founder sends one person an email with an activation code. The code works once, for 14 days, and lets
// that person straight in, Experience included. Emails go out through Resend, since Railway's Hobby plan has no SMTP.
// Off until RESEND_API_KEY is set (small letters work too) (a "sending access" key). MAIL_FROM changes the sender. One-person links work without either.
// An address is kept encrypted, only until the code is used, runs out or is taken back. Codes are kept as a keyed hash.
import crypto from 'node:crypto';

const LETTERS = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789', LONG = 12, DAYS = 14, MOST = 200; // no I, L, O, 0 or 1: they are easily mixed up
const MAIL = /^[A-Za-z0-9.!#$%&'*+/=?^_`{|}~-]{1,64}@(?:[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?\.)+[A-Za-z]{2,24}$/;
const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
export const tidy = c => typeof c === 'string' && c.length < 40 ? c.toUpperCase().replace(/[^A-Z0-9]/g, '') : '';

export function letter({ from, code, until, origin }) {
  const site = new URL(origin).host, link = `${origin}/#b=${code}`, day = new Date(until).toLocaleDateString('en-SG', { day: 'numeric', month: 'long', timeZone: 'Asia/Singapore' }), a = esc(from);
  const p = 'margin:0 0 16px;font:16px/1.5 -apple-system,Segoe UI,Roboto,Arial,sans-serif;color:#22201d', small = p.replace('16px/1.5', '13px/1.5').replace('#22201d', '#6d665d');
  return {
    subject: `${from} invited you to try Smart Home Picker`,
    text: `${from} invited you to try Smart Home Picker.\n\nDesign your flat in 3D, walk through it and visit your neighbours.\n\nJoin here: ${link}\n\nOr open ${site}, tap Friends and type this code: ${code}\n\nIt works once, until ${day}. Use Safari or Chrome.\n\nNot expecting this? Ignore this email and nothing happens. Replies are not read.\nTerms and what is stored: ${origin}/terms\n`,
    html: `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"></head><body style="margin:0;background:#f6f2ec"><table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:24px 12px"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:520px;background:#fffdfa;border-radius:16px">
<tr><td><img src="${origin}/mail.jpg" width="520" alt="A furnished flat seen from above" style="display:block;width:100%;height:auto;border-radius:16px 16px 0 0"></td></tr>
<tr><td style="padding:26px 24px 12px"><h1 style="${p.replace('16px/1.5', '700 23px/1.3')}">${a} invited you to try Smart Home Picker</h1><p style="${p}">Design your flat in 3D, walk through it and visit your neighbours.</p>
<p style="margin:0 0 22px"><a href="${link}" style="display:block;background:#b04823;color:#ffffff;text-decoration:none;text-align:center;font:700 17px/1 -apple-system,Segoe UI,Roboto,Arial,sans-serif;padding:17px;border-radius:12px">Join the beta</a></p>
<p style="${p.replace('0 0 16px', '0 0 8px')}">Or open ${esc(site)}, tap Friends and type this code:</p><p style="margin:0 0 16px;background:#ece5da;border-radius:12px;padding:15px 6px;text-align:center;font:700 21px/1.2 Menlo,Consolas,monospace;letter-spacing:1px;color:#22201d">${code}</p>
<p style="${small}">It works once, until ${day}. Use Safari or Chrome.</p><p style="${small}">Not expecting this? Ignore this email and nothing happens. Replies are not read. <a href="${origin}/terms" style="color:#6d665d">Terms and what is stored</a></p></td></tr></table></td></tr></table></body></html>`,
  };
}

export function betas({ db, Refuse, seal, unseal, secret, newId, origin, env }) {
  const key = (env.RESEND_API_KEY || env.resend_api_key || '').trim(), sender = env.MAIL_FROM || `Smart Home Picker <invite@${new URL(origin).hostname}>`, post = env.MAIL_URL || 'https://api.resend.com/emails';
  db.exec('CREATE TABLE IF NOT EXISTS betas(id TEXT PRIMARY KEY, code TEXT NOT NULL UNIQUE, box BLOB, at INTEGER NOT NULL, until INTEGER NOT NULL, sent INTEGER NOT NULL DEFAULT 0, used INTEGER NOT NULL DEFAULT 0)');
  // keyed, so a copy of the database is no help in guessing the short codes
  const mark = c => crypto.createHmac('sha256', secret).update('beta:' + c).digest('hex');
  const waiting = () => db.prepare('SELECT * FROM betas WHERE used=0 AND until>? ORDER BY at DESC, rowid DESC').all(Date.now()).map(({ box, code, ...q }) => ({ ...q, to: unseal(q.id, box) }));
  const drop = id => db.prepare('DELETE FROM betas WHERE id=? AND used=0').run(String(id));

  function make(to) {
    if (waiting().length >= MOST) throw new Refuse(409, `${MOST} invitations are still open. Take some back first.`);
    const c = Array.from({ length: LONG }, () => LETTERS[crypto.randomInt(LETTERS.length)]).join(''), id = newId(), at = Date.now(), until = at + DAYS * 86_400_000;
    db.prepare('INSERT INTO betas(id, code, box, at, until) VALUES(?,?,?,?,?)').run(id, mark(c), seal(id, to), at, until); return { id, until, code: c.match(/.{4}/g).join('-') };
  }
  // the code as it is kept, or a reason why it does not work
  function find(c) {
    c = tidy(c); const q = c.length === LONG && db.prepare('SELECT code, until, used FROM betas WHERE code=?').get(mark(c));
    if (q?.used) throw new Refuse(403, 'This code has been used. If it was you, tap Sign in.');
    if (!q || q.until <= Date.now()) throw new Refuse(403, 'This code does not work. Check the letters, or ask for a new one.'); return q.code;
  }
  // once only, and the address goes with it. Call inside the transaction that lets the person in
  const use = code => { if (!db.prepare('UPDATE betas SET used=1, box=NULL WHERE code=? AND used=0 AND until>?').run(code, Date.now()).changes) throw new Refuse(403, 'This code has been used or has run out. Ask for a new one.'); };

  async function send(to, from) {
    if (!key) throw new Refuse(503, 'Email is not connected yet. Copy a one-person link instead.');
    to = typeof to === 'string' ? to.trim() : ''; if (to.length > 254 || !MAIL.test(to) || /^\.|\.\.|\.@/.test(to)) throw new Refuse(400, 'That email address does not look right.');
    const { id, code, until } = make(to); let r, why = '';
    // the address and the code never go into the log
    try { r = await fetch(post, { method: 'POST', signal: AbortSignal.timeout(12_000), headers: { Authorization: 'Bearer ' + key, 'Content-Type': 'application/json', 'User-Agent': 'smart-home-picker', 'Idempotency-Key': id }, body: JSON.stringify({ from: sender, to: [to], ...letter({ from, code, until, origin }) }) }); if (!r.ok) why = String((await r.json().catch(() => null))?.name || ''); } catch (e) { console.error('Invitation: no answer from the email service', e?.name); }
    if (r && !r.ok) {
      drop(id); console.error('Invitation refused by the email service', r.status, why.replace(/[^\w-]/g, '').slice(0, 40));
      throw new Refuse(502, /quota/.test(why) ? 'The free emails are used up for now. They come back at 8 am, or next month.' : r.status === 401 || r.status === 403 ? 'Resend refused the email. Check there that the domain is verified and the key is active.' : 'The email could not be sent. Try again in a minute.');
    }
    // the newest email is the one that counts, so an earlier code for the same address stops working
    for (const q of waiting()) if (q.id !== id && q.to?.toLowerCase() === to.toLowerCase()) drop(q.id);
    if (r) db.prepare('UPDATE betas SET sent=1 WHERE id=?').run(id);
    return { ok: true, sure: !!r };
  }
  const again = (id, from) => { const q = waiting().find(q => q.id === id); if (!q?.to) throw new Refuse(404, 'That invitation is gone.'); return send(q.to, from); };
  const link = () => ({ code: make(null).code });
  const list = () => ({ mail: !!key, open: waiting(), joined: db.prepare('SELECT count(*) n FROM betas WHERE used=1').get().n });
  const sweep = (now = Date.now()) => db.prepare('DELETE FROM betas WHERE used=0 AND until<=?').run(now);
  return { find, use, send, again, link, drop, list, sweep };
}
