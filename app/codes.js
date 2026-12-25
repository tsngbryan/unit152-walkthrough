// Six-digit codes by email, for joining, signing in on another phone and changing the address.
// A code lasts 10 minutes, works once and only for the browser that asked for it: the browser holds a ticket, and a code without its ticket is worth nothing.
// Five wrong tries end it, and an address gets at most 10 codes a day, so guessing is hopeless.
// Whoever asks cannot tell whether an address has an account: a stranger's address gets the same answer, but no email.
import crypto from 'node:crypto';

const LAST = 10 * 60_000, TRIES = 5, PER_DAY = 10, HOUR = 3_600_000, DAY = 86_400_000, TICKET = /^[A-Za-z0-9_-]{32}$/;
const font = '-apple-system,Segoe UI,Roboto,Arial,sans-serif';
export const letter = code => ({
  subject: `${code} is your Smart Home Picker code`,
  text: `Your code is ${code}\n\nType it on the page that asked for it. It works once, for 10 minutes.\n\nNever give this code to anyone. Didn't ask for it? Ignore this email and nothing happens. Replies are not read.\n`,
  html: `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"></head><body style="margin:0;background:#f6f2ec"><table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:24px 12px"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:440px;background:#fffdfa;border-radius:16px"><tr><td style="padding:26px 24px 12px">
<h1 style="margin:0 0 16px;font:700 21px/1.3 ${font};color:#22201d">Your code</h1><p style="margin:0 0 16px;background:#ece5da;border-radius:12px;padding:18px 6px;text-align:center;font:700 34px/1.2 Menlo,Consolas,monospace;letter-spacing:6px;color:#22201d">${code}</p>
<p style="margin:0 0 16px;font:16px/1.5 ${font};color:#22201d">Type it on the page that asked for it. It works once, for 10 minutes.</p><p style="margin:0 0 16px;font:13px/1.5 ${font};color:#6d665d">Never give this code to anyone. Didn’t ask for it? Ignore this email and nothing happens. Replies are not read.</p></td></tr></table></td></tr></table></body></html>`,
});

export function codes({ db, Refuse, secret, seal, unseal, hash, newId, post }) {
  // mark: the address as a keyed hash, kept a day to count codes. box: the address itself, encrypted, gone with the code
  db.exec('CREATE TABLE IF NOT EXISTS mailcodes(id TEXT PRIMARY KEY, kind TEXT NOT NULL, who TEXT NOT NULL, invite TEXT NOT NULL, mark TEXT NOT NULL, code TEXT NOT NULL, box BLOB, at INTEGER NOT NULL, until INTEGER NOT NULL, tries INTEGER NOT NULL DEFAULT 0, sent INTEGER NOT NULL)');
  const mac = (...a) => crypto.createHmac('sha256', secret).update(a.join(':')).digest('hex');
  const markOf = to => mac('mail', to.toLowerCase());
  // the same mailbox however it is written: no +tag, and Gmail ignores dots
  const kinOf = to => { let [, a, at] = to.toLowerCase().match(/^(.*)@([^@]*)$/); a = a.replace(/(.)\+.*/, '$1'); if (/^(gmail|googlemail)\.com$/.test(at)) { a = a.replaceAll('.', ''); at = 'gmail.com'; } return mac('kin', a + '@' + at); };

  // kind 'in' joins or signs in, 'add' gives account `who` this address. The email goes out only when `real`
  function ask({ to, kind, who = '', invite = '', real }) {
    if (post.down()) throw new Refuse(503, 'Email is not working right now. Try again in a few minutes.');
    const mark = markOf(to), t = Date.now(), n = (q, back, ...a) => db.prepare('SELECT count(*) n FROM mailcodes WHERE at>? AND ' + q).get(t - back, ...a).n;
    if (n('mark=?', DAY, mark) >= PER_DAY) throw new Refuse(429, 'That is a lot of codes for one address. Try again tomorrow.');
    // Anyone may ask to join, with any address. So newcomers get 60% of the day's emails and 20% in one hour: the rest is kept for people
    // who already live here. One address gets four such emails a day, and that leaves it six for signing in
    if (invite.startsWith('open:')) {
      const OPEN = "invite LIKE 'open:%'";
      if (n(OPEN + ' AND mark=?', DAY, mark) >= 4) throw new Refuse(429, 'That is a lot of codes for one address. Try again tomorrow.');
      if (n(OPEN, DAY) >= post.perDay * .6) throw new Refuse(429, 'Many people joined today. Try again tomorrow. Your design stays on this phone.');
      if (n(OPEN, HOUR) >= Math.max(3, post.perDay * .2)) throw new Refuse(429, 'Many people are joining right now. Try again in an hour. Your design stays on this phone.');
    }
    const ticket = newId(), id = hash(ticket), code = String(crypto.randomInt(1_000_000)).padStart(6, '0');
    db.prepare('INSERT INTO mailcodes(id, kind, who, invite, mark, code, box, at, until, sent) VALUES(?,?,?,?,?,?,?,?,?,?)').run(id, kind, who, invite, mark, mac('code', id, code), seal(id, to), t, t + LAST, real ? 1 : 0);
    // sent after the answer, so the time it takes gives nothing away
    if (real) setImmediate(() => post.send({ to, from: 'code', id: id.slice(0, 40), ...letter(code) }).catch(() => {}));
    return ticket;
  }
  // a try is counted before the code is looked at. The caller ends the code with done(), in the same transaction as what it was for
  function check(ticket, code) {
    const q = typeof ticket === 'string' && TICKET.test(ticket) && db.prepare('UPDATE mailcodes SET tries=tries+1 WHERE id=? AND box IS NOT NULL AND until>? AND tries<? RETURNING *').get(hash(ticket), Date.now(), TRIES);
    if (!q) throw new Refuse(410, 'That code has run out. Ask for a new one.');
    const c = typeof code === 'string' ? code.replace(/\s/g, '') : '';
    if (!crypto.timingSafeEqual(Buffer.from(mac('code', q.id, c)), Buffer.from(q.code)) || !q.sent) throw q.tries >= TRIES ? new Refuse(410, 'Too many tries. Ask for a new code.') : new Refuse(400, 'That code is not right. Look in the newest email.');
    return { ...q, to: unseal(q.id, q.box) };
  }
  const done = id => db.prepare('UPDATE mailcodes SET box=NULL WHERE id=?').run(id);
  const sweep = (t = Date.now()) => { db.prepare('UPDATE mailcodes SET box=NULL WHERE until<=? AND box IS NOT NULL').run(t); db.prepare('DELETE FROM mailcodes WHERE at<=?').run(t - DAY); };
  return { ask, check, done, sweep, markOf, kinOf };
}
