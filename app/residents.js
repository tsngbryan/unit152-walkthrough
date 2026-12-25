// Accounts for the virtual neighbourhood: anyone may join, with a code sent by email. Sign in the same way, keep one home, choose who may see it.
// Off unless NEIGHBOURS=on and ADDRESS_KEY (32 random bytes, base64) is set. FOUNDER_INVITE makes one resident the founder, who runs the place, then stops working.
// No phone number or password is stored. Email addresses, units and designs are encrypted; an address is found again by a keyed hash (codes.js). A home opens only to
// the people its owner chose, or to every resident if the owner said so; the unit shows only to chosen friends. Not even the founder can open a closed home here.
// Residents never type to each other: messages are numbers in the list below.
import crypto from 'node:crypto';
import zlib from 'node:zlib';
import { parcels } from './parcels.js';
import { petfinds } from './petfinds.js';
import { experience, levelOf } from './experience.js';
import { together } from './together.js';
import { weekly } from './week.js';
import { callers } from './callers.js';
import { betas } from './betas.js';
import { doorstep } from './doorstep.js';
import { codes } from './codes.js';
import { address as cleanMail, mailer, masked } from './mail.js';

const DAY = 86_400_000, MAX_HOME = 300_000, COOKIE = '__Host-home';
const TOKEN = /^[A-Za-z0-9_-]{32}$/, B64 = /^[A-Za-z0-9_-]{1,4000}$/;
const TOP = { 150: 28, 152: 28, 154: 28 }, UNITS = [130, 132, 134, 136, 138, 140, 142, 144, 146, 148, 150, 152, 154, 156];
// a message is a place in this list, so add new ones at the end. The page shows the same list
export const PHRASES = ['Hello!', 'Want to come visit?', 'Love this!', 'Thank you!', "You're welcome", 'Come again soon', 'On my way!', 'Not now, maybe later', 'Great idea!', 'Good night!'];
const WHY = 4, TERMS = 3, STAY = 365, SAVES = 40;
const sha = b => crypto.createHash('sha256').update(b).digest();
const same = (a, b) => a.length === b.length && crypto.timingSafeEqual(a, b);

export function residents({ db, tx, limit, count, siteLimit, json, room, Refuse, hash, newId, origin, env }) {
  const secret = Buffer.from(env.ADDRESS_KEY || '', 'base64');
  if (!db || env.NEIGHBOURS !== 'on' || secret.length !== 32) return null;
  const rpId = new URL(origin).hostname, rpHash = sha(rpId), founder = TOKEN.test(env.FOUNDER_INVITE || '') ? hash(env.FOUNDER_INVITE) : '';
  db.exec(`CREATE TABLE IF NOT EXISTS residents(id TEXT PRIMARY KEY, name TEXT NOT NULL, address BLOB, recovery TEXT NOT NULL, at INTEGER NOT NULL, state TEXT NOT NULL, founder INTEGER NOT NULL, door TEXT NOT NULL, look TEXT NOT NULL, terms INTEGER NOT NULL);
    CREATE TABLE IF NOT EXISTS passkeys(id TEXT PRIMARY KEY, resident TEXT NOT NULL REFERENCES residents(id) ON DELETE CASCADE, spki BLOB NOT NULL, count INTEGER NOT NULL);
    CREATE TABLE IF NOT EXISTS mails(resident TEXT PRIMARY KEY REFERENCES residents(id) ON DELETE CASCADE, mark TEXT NOT NULL UNIQUE, box BLOB NOT NULL);
    CREATE TABLE IF NOT EXISTS sessions(id TEXT PRIMARY KEY, resident TEXT NOT NULL REFERENCES residents(id) ON DELETE CASCADE, until INTEGER NOT NULL);
    CREATE TABLE IF NOT EXISTS kin(resident TEXT PRIMARY KEY REFERENCES residents(id) ON DELETE CASCADE, mark TEXT NOT NULL UNIQUE);
    CREATE TABLE IF NOT EXISTS friends(home TEXT NOT NULL REFERENCES residents(id) ON DELETE CASCADE, guest TEXT NOT NULL REFERENCES residents(id) ON DELETE CASCADE, ok INTEGER NOT NULL, PRIMARY KEY(home, guest));
    CREATE TABLE IF NOT EXISTS blocks(by TEXT NOT NULL REFERENCES residents(id) ON DELETE CASCADE, who TEXT NOT NULL REFERENCES residents(id) ON DELETE CASCADE, PRIMARY KEY(by, who));
    CREATE TABLE IF NOT EXISTS notes(n INTEGER PRIMARY KEY, owner TEXT NOT NULL REFERENCES residents(id) ON DELETE CASCADE, sender TEXT NOT NULL REFERENCES residents(id) ON DELETE CASCADE, say INTEGER NOT NULL, at INTEGER NOT NULL);
    CREATE TABLE IF NOT EXISTS reports(n INTEGER PRIMARY KEY, about TEXT NOT NULL REFERENCES residents(id) ON DELETE CASCADE, by TEXT NOT NULL, why INTEGER NOT NULL, home BLOB, at INTEGER NOT NULL);
    CREATE TABLE IF NOT EXISTS homes(resident TEXT PRIMARY KEY REFERENCES residents(id) ON DELETE CASCADE, rev INTEGER NOT NULL, data BLOB NOT NULL);
    CREATE TABLE IF NOT EXISTS saves(resident TEXT NOT NULL REFERENCES residents(id) ON DELETE CASCADE, id TEXT NOT NULL, rooms INTEGER NOT NULL, at INTEGER NOT NULL, data BLOB NOT NULL, PRIMARY KEY(resident, id));`);
  const post = parcels({ db, tx, Refuse, rand: n => crypto.randomInt(n) });
  const pets = petfinds({ db, tx, Refuse, rand: n => crypto.randomInt(n) });
  const game = experience({ db, tx, Refuse, seal, unseal });
  const calls = callers({ db, tx, Refuse, earn: game.earn });
  const week = weekly({ db, tx, Refuse, seal, unseal, earn: game.earn, rand: n => crypto.randomInt(n) });
  const mail = mailer({ db, origin, env, newId });
  const beta = betas({ db, Refuse, seal, unseal, secret, newId, origin, post: mail });
  const code = codes({ db, Refuse, secret, seal, unseal, hash, newId, post: mail });
  const step = doorstep({ db, tx, Refuse, rand: n => crypto.randomInt(n), seal, unseal });
  let changed = 0;
  // until 25 December 2026 the founder approved newcomers. Nobody waits any more
  db.exec("DROP TABLE IF EXISTS invites; UPDATE residents SET state='in' WHERE state='waiting'");
  for (const m of db.prepare('SELECT resident, box FROM mails WHERE resident NOT IN (SELECT resident FROM kin)').all()) db.prepare('INSERT OR IGNORE INTO kin VALUES(?,?)').run(m.resident, code.kinOf(unseal(m.resident, m.box)));
  const sweep = () => { const t = Date.now(); game.sweep(t); week.sweep(t); if (week.settle(t)) changed++; calls.sweep(t); beta.sweep(t); code.sweep(t); db.prepare('DELETE FROM sessions WHERE until<?').run(t); for (const [k, v] of asked) if (v.until < t) asked.delete(k); };
  const asked = new Map(); sweep(); setInterval(sweep, 60_000).unref();

  // the resident's id is bound in, so an address copied onto another row does not open
  function seal(id, a) {
    if (!a) return null; const iv = crypto.randomBytes(12), c = crypto.createCipheriv('aes-256-gcm', secret, iv).setAAD(Buffer.from(id));
    return Buffer.concat([iv, c.update(JSON.stringify(a)), c.final(), c.getAuthTag()]);
  }
  function unseal(id, blob) {
    if (!blob) return null; const b = Buffer.from(blob), d = crypto.createDecipheriv('aes-256-gcm', secret, b.subarray(0, 12)).setAAD(Buffer.from(id));
    d.setAuthTag(b.subarray(-16)); return JSON.parse(d.update(b.subarray(12, -16), undefined, 'utf8') + d.final('utf8'));
  }
  // a look is what the page's avatar maker saves: short names and whole numbers, never free text
  function cleanLook(l) {
    if (l === undefined) return '{}';
    if (!l || typeof l !== 'object' || Array.isArray(l) || Object.keys(l).length > 60 || !Object.entries(l).every(([k, v]) => /^[a-z][a-z0-9]{0,11}$/i.test(k) && Number.isInteger(v) && Math.abs(v) <= 1000)) throw new Refuse(400, 'That avatar could not be saved.');
    return JSON.stringify(l);
  }
  // letters only: a number in a name could give away a unit
  const cleanName = n => { n = typeof n === 'string' ? n.normalize('NFC').trim().replace(/\s+/g, ' ') : ''; if (!/^\p{L}[\p{L}\p{M} '.-]{1,19}$/u.test(n)) throw new Refuse(400, 'Use 2 to 20 letters for your name.'); return n; };
  function cleanAddress(a) {
    if (a === null || a === undefined) return null;
    if (!UNITS.includes(a.unit) || !Number.isInteger(a.storey) || a.storey < 2 || a.storey > (TOP[a.unit] || 40)) throw new Refuse(400, 'That home is not in these blocks.');
    return { unit: a.unit, storey: a.storey };
  }

  // Passkeys were how people signed in before 25 December 2026. Nobody can make one any more; one made earlier opens the home until its owner has added an email address
  function ask() {
    if (asked.size > 5000) throw new Refuse(429, 'The site is busy. Try again in a few minutes.');
    const challenge = crypto.randomBytes(32).toString('base64url'); asked.set(challenge, { until: Date.now() + 5 * 60_000 }); return challenge;
  }
  // each challenge works once
  function answered(clientData, authData) {
    let c; try { c = JSON.parse(clientData); } catch { throw new Refuse(400, 'Sign-in did not work. Try again.'); }
    const q = asked.get(c?.challenge); asked.delete(c?.challenge);
    if (!q || q.until < Date.now()) throw new Refuse(400, 'That took too long. Try again.');
    if (c.type !== 'webauthn.get' || c.origin !== origin || c.crossOrigin === true || authData.length < 37 || !same(authData.subarray(0, 32), rpHash) || (authData[32] & 5) !== 5) throw new Refuse(400, 'Sign-in did not work. Try again.');
  }
  const bin = v => { if (typeof v !== 'string' || !B64.test(v)) throw new Refuse(400, 'Sign-in did not work. Try again.'); return Buffer.from(v, 'base64url'); };
  const cookie = (res, v, age) => res.setHeader('Set-Cookie', `${COOKIE}=${v}; Path=/; Max-Age=${age}; Secure; HttpOnly; SameSite=Strict`);
  function enter(res, resident) { const s = newId(); db.prepare('INSERT INTO sessions VALUES(?,?,?)').run(hash(s), resident, Date.now() + STAY * DAY); cookie(res, s, STAY * 86_400); }
  const sessionOf = req => { const m = String(req.headers.cookie || '').match(/(?:^|;\s*)__Host-home=([A-Za-z0-9_-]{32})(?:;|$)/); return m ? hash(m[1]) : ''; };
  // a phone in use stays signed in: once a month its year starts again
  function stay(req, res) { const id = sessionOf(req), t = Date.now(); if (db.prepare('UPDATE sessions SET until=? WHERE id=? AND until>? AND until<?').run(t + STAY * DAY, id, t, t + (STAY - 30) * DAY).changes) cookie(res, req.headers.cookie.match(/__Host-home=([A-Za-z0-9_-]{32})/)[1], STAY * 86_400); }
  function who(req, inside = true) {
    const r = db.prepare('SELECT r.* FROM sessions s JOIN residents r ON r.id=s.resident WHERE s.id=? AND s.until>?').get(sessionOf(req), Date.now());
    if (!r) throw new Refuse(401, 'Sign in first.');
    // counted per resident: many phones share one address on a mobile network
    limit({ headers: { 'x-real-ip': r.id } }, 'resident', 600, 10); if (inside && r.state !== 'in') notBanned(r); return r;
  }
  const mailOf = id => { const m = db.prepare('SELECT box FROM mails WHERE resident=?').get(id); return m ? unseal(id, m.box) : null; };
  const livesAt = mark => db.prepare('SELECT r.* FROM mails m JOIN residents r ON r.id=m.resident WHERE m.mark=?').get(mark);
  const show = r => ({ id: r.id, name: r.name, look: JSON.parse(r.look), door: r.door, state: r.state, founder: !!r.founder, ...(game.plays(r) ? { play: true } : post.kept(r.id)), address: unseal(r.id, r.address), mail: masked(mailOf(r.id)), rev: db.prepare('SELECT rev FROM homes WHERE resident=?').get(r.id)?.rev || 0 });
  // The founder's link works until somebody runs the place, however many others have joined by then
  const hasFounder = () => !!db.prepare('SELECT 1 FROM residents WHERE founder=1').get();
  const isFounderLink = c => !!founder && typeof c === 'string' && TOKEN.test(c) && hash(c) === founder;
  const TAKEN = 'This link has been used already: somebody runs the place now. Sign in if it was you.';
  // Anyone may join: 'open', or one of the group links from before that. The founder's link and a beta code do more, so each works once.
  // A beta code that went out by email brings its address along
  function admit(invite) {
    if (isFounderLink(invite)) { if (hasFounder()) throw new Refuse(403, TAKEN); return { kind: 'founder', id: founder }; }
    if (invite === 'open' || typeof invite === 'string' && TOKEN.test(invite)) return { kind: 'open', id: '1' };
    const b = beta.find(invite); return { kind: 'beta', id: b.mark, to: b.to };
  }
  // what can be used once is spent here and checked again, so two people cannot both become the founder or share one code. Call inside a transaction
  function accept({ kind, id }) {
    if (kind === 'beta') beta.use(id);
    if (kind === 'founder' && hasFounder()) throw new Refuse(403, TAKEN);
    return kind === 'founder' ? 1 : 0;
  }
  // the same for somebody who lives here already
  function gain(r, { kind, id }) {
    if (kind === 'founder' && !hasFounder()) db.prepare('UPDATE residents SET founder=1 WHERE id=?').run(r.id);
    if (kind === 'beta' && !game.plays(r)) { beta.use(id); game.letTry(r.id, true); }
  }
  // one home for each mailbox: mei+2@ and mei@ are the same person, so a closed account is not opened again that way.
  // Only somebody who has proved the address hears this
  const kin = to => db.prepare('SELECT r.* FROM kin k JOIN residents r ON r.id=k.resident WHERE k.mark=?').get(code.kinOf(to));
  const keepKin = (id, to) => db.prepare('INSERT INTO kin VALUES(?,?) ON CONFLICT(resident) DO UPDATE SET mark=excluded.mark').run(id, code.kinOf(to));
  function onlyHome(to) { const r = kin(to); if (r) { notBanned(r); throw new Refuse(409, 'You already have a home here, under another spelling of this address. Sign in with that one.'); } }
  // what a newcomer fills in, checked
  function newcomer(b) {
    if (b.terms !== TERMS) throw new Refuse(403, 'Please accept the terms of use first.');
    return { name: cleanName(b.name), address: cleanAddress(b.address), look: cleanLook(b.look?.a25 || b.look?.a26 ? { ...b.look, a25: 0, a26: 0 } : b.look) };
  }
  // inside a transaction. The recovery column is from before email codes; it gets a value nobody knows
  function moveIn(res, inv, p, to) {
    onlyHome(to); const first = accept(inv), id = newId();
    db.prepare('INSERT INTO residents VALUES(?,?,?,?,?,?,?,?,?,?)').run(id, p.name, seal(id, p.address), hash(newId()), Date.now(), 'in', first, 'closed', p.look, TERMS);
    db.prepare('INSERT INTO mails VALUES(?,?,?)').run(id, code.markOf(to), seal(id, to)); keepKin(id, to); if (inv.kind === 'beta') game.letTry(id, true); enter(res, id); return id;
  }
  const byId = id => db.prepare('SELECT * FROM residents WHERE id=?').get(id);
  const notBanned = r => { if (r.state === 'banned') throw new Refuse(403, 'This account has been closed for breaking the terms of use.'); };
  const founderOnly = req => { const r = who(req); if (!r.founder) throw new Refuse(404, 'Not found.'); return r; };
  const GONE = 'That home is not open to you.';
  // another resident this one may deal with. Blocked either way, waiting, banned and unknown all look the same
  function other(me, id) {
    const o = typeof id === 'string' && id !== me.id && db.prepare("SELECT * FROM residents WHERE id=? AND state='in' AND NOT EXISTS(SELECT 1 FROM blocks WHERE (by=residents.id AND who=?) OR (by=? AND who=residents.id))").get(id, me.id, me.id);
    if (!o) throw new Refuse(404, GONE); return o;
  }
  const isFriend = (home, guest) => !!db.prepare('SELECT 1 FROM friends WHERE home=? AND guest=? AND ok=1').get(home, guest);
  const opens = (o, me) => o.door === 'all' || o.door === 'some' && isFriend(o.id, me.id);

  // may this resident be inside that home right now
  function may(guest, home) {
    const g = db.prepare("SELECT * FROM residents WHERE id=? AND state='in'").get(guest); if (!g || !game.plays(g)) return false; if (guest === home) return true;
    try { return opens(other(g, home), g); } catch { return false; }
  }
  const live = together({ Refuse, may, stayed: (guest, home) => game.visited(guest, home), phrases: PHRASES });

  // counts everything that can change what somebody sees in the list of neighbours
  const boot = newId();
  const homes = {
    async 'POST /api/home/ask'(req) {
      limit(req, 'ask', 600, 10); const { to, invite } = await json(req, 1000) || {};
      if (to === 'enter') return { challenge: ask(), rpId };
      if (to === 'join') { limit(req, 'code', 60, 10); return { mail: masked(admit(invite).to) }; }
      throw new Refuse(400, 'The request could not be read.');
    },
    // a code by email: to join with an invitation, to sign in, or (add) to change the address of the account that is signed in
    async 'POST /api/home/mail'(req) {
      limit(req, 'mail', 40, 10); siteLimit('mail', 3000); const { mail: m, invite, add } = await json(req, 1000) || {}, me = add === true ? who(req, false) : null, to = cleanMail(m);
      if (!to) throw new Refuse(400, 'That email address does not look right.'); if (!mail.on) throw new Refuse(503, 'Email is not connected yet.'); room();
      let inv = null; if (!me && invite !== undefined) { limit(req, 'code', 60, 10); inv = admit(invite); }
      // one connection may be a whole family or office, never sixty newcomers a day (codes.js has the site's share)
      if (inv?.kind === 'open') { limit(req, 'open', 10, 60); limit(req, 'openday', 25, 1440); }
      const mark = code.markOf(to); if (me) limit({ headers: { 'x-real-ip': me.id } }, 'newmail', 5, 1440); else count('mailto' + mark + (req.headers['x-real-ip'] || ''), 5, 60);
      const ticket = code.ask({ to, kind: me ? 'add' : 'in', who: me?.id, invite: inv ? inv.kind + ':' + inv.id : '', real: !!me || !!inv || !!livesAt(mark) });
      // old: somebody here still has a passkey, so the page offers that way in too
      return { ticket, ...(!me && db.prepare('SELECT 1 FROM passkeys').get() && { old: true }) };
    },
    // the code from the email. Only now does anyone learn whether the address has an account
    async 'POST /api/home/code'(req, url, res) {
      limit(req, 'try', 100, 10); const b = await json(req, 20_000) || {}, q = code.check(b.ticket, b.code), owner = livesAt(q.mark), [, kind, id] = q.invite.match(/^([a-z]+):(.+)$/) || [];
      if (q.kind === 'add') {
        const me = who(req, false); if (me.id !== q.who) throw new Refuse(403, 'Sign in first.'); if ([owner, kin(q.to)].some(r => r && r.id !== me.id)) throw new Refuse(409, 'That address already belongs to another home here.');
        const was = mailOf(me.id);
        tx(() => { code.done(q.id); db.prepare('INSERT INTO mails VALUES(?,?,?) ON CONFLICT(resident) DO UPDATE SET mark=excluded.mark, box=excluded.box').run(me.id, q.mark, seal(me.id, q.to)); keepKin(me.id, q.to); db.prepare('DELETE FROM passkeys WHERE resident=?').run(me.id); db.prepare('UPDATE residents SET recovery=? WHERE id=?').run(hash(newId()), me.id); });
        if (was && was.toLowerCase() !== q.to.toLowerCase()) mail.send({ to: was, from: 'code', subject: 'Your sign-in email was changed', text: 'Your home on Smart Home Picker now opens with another email address.\n\nWas this not you? Join again with this address and tell us through Account > Feedback. We will close the other account.\n' }).catch(() => {});
        return show(me);
      }
      if (owner) {
        notBanned(owner);
        tx(() => { code.done(q.id); gain(owner, { kind, id }); enter(res, owner.id); });
        return show(byId(owner.id));
      }
      if (!kind) throw new Refuse(410, 'That code has run out. Ask for a new one.');
      siteLimit('join', 600); const p = newcomer(b); return show(byId(tx(() => { code.done(q.id); return moveIn(res, { kind, id }, p, q.to); })));
    },
    // an emailed invitation was sent to one address only, so holding its code already proves that address
    async 'POST /api/home/join'(req, url, res) {
      limit(req, 'join', 200, 60); limit(req, 'code', 60, 10); siteLimit('join', 600); room();
      const b = await json(req, 20_000) || {}, inv = admit(b.invite), p = newcomer(b); if (!inv.to) throw new Refuse(400, 'Type your email address first.');
      // an invitation lasts two weeks, too long to open a home that exists
      if (livesAt(code.markOf(inv.to))) throw new Refuse(409, 'You already have a home here. Sign in with your email.');
      return show(byId(tx(() => moveIn(res, inv, p, inv.to))));
    },
    // someone who already lives here and opens the founder's link or gets a beta code. A code is not spent on a person who has Experience
    async 'POST /api/home/redeem'(req) {
      const r = who(req, false); limit({ headers: { 'x-real-ip': r.id } }, 'code', 20, 10); const { code } = await json(req, 1000) || {}; notBanned(r); if (game.plays(r) && !isFounderLink(code)) return show(r);
      const inv = admit(code); tx(() => gain(r, inv)); return show(byId(r.id));
    },
    async 'POST /api/home/enter'(req, url, res) {
      limit(req, 'enter', 600, 10); const b = await json(req, 20_000) || {}, client = bin(b.client), auth = bin(b.auth), sig = bin(b.sig); answered(client, auth);
      const k = typeof b.id === 'string' && db.prepare('SELECT * FROM passkeys WHERE id=?').get(b.id), n = auth.readUInt32BE(33);
      let ok = false; try { ok = !!k && crypto.verify('sha256', Buffer.concat([auth, sha(client)]), { key: Buffer.from(k.spki), format: 'der', type: 'spki' }, sig); } catch { /* a malformed signature */ }
      // a counter that goes backwards means the passkey was copied
      if (!ok || (k.count || n) && n <= k.count) throw new Refuse(401, 'That passkey does not open a home here.');
      const r = db.prepare('SELECT * FROM residents WHERE id=?').get(k.resident); notBanned(r);
      tx(() => { db.prepare('UPDATE passkeys SET count=? WHERE id=?').run(n, k.id); enter(res, k.resident); });
      return show(r);
    },
    // the recovery code from before email codes: for an account that has no address yet. It ends every other session
    async 'POST /api/home/recover'(req, url, res) {
      limit(req, 'recover', 10, 60); const { code } = await json(req, 1000) || {};
      const r = typeof code === 'string' && TOKEN.test(code) && db.prepare('SELECT * FROM residents WHERE recovery=? AND id NOT IN (SELECT resident FROM mails)').get(hash(code)); if (!r) throw new Refuse(401, 'That recovery code does not work.');
      notBanned(r); tx(() => { db.prepare('DELETE FROM sessions WHERE resident=?').run(r.id); enter(res, r.id); }); return show(r);
    },
    async 'GET /api/home/me'(req, url, res) { const r = who(req, false); stay(req, res); return show(r); },
    async 'POST /api/home/me'(req) {
      const r = who(req, false), b = await json(req, 5000) || {}, name = b.name === undefined ? r.name : cleanName(b.name), address = b.address === undefined ? unseal(r.id, r.address) : cleanAddress(b.address), look = b.look === undefined ? r.look : cleanLook(b.look), door = b.door === undefined ? r.door : b.door;
      if (!['closed', 'some', 'all'].includes(door)) throw new Refuse(400, 'The request could not be read.');
      if (b.look !== undefined) post.checkLook(r.id, b.look);
      db.prepare('UPDATE residents SET name=?, address=?, look=?, door=? WHERE id=?').run(name, seal(r.id, address), look, door, r.id); return show({ ...r, name, look, door, address: seal(r.id, address) });
    },
    async 'GET /api/home/design'(req) { const r = who(req, false), h = db.prepare('SELECT rev, data FROM homes WHERE resident=?').get(r.id); return h ? { rev: h.rev, design: unseal(r.id, h.data) } : { rev: 0 }; },
    // rev is the copy this phone started from, so an older phone cannot overwrite newer work
    async 'POST /api/home/design'(req) {
      const r = who(req, false), { rev, design: d } = await json(req, MAX_HOME) || {}; room();
      if (!d || typeof d !== 'object' || !Array.isArray(d.items) || d.items.length > 1000 || !Number.isInteger(rev)) throw new Refuse(400, 'That design could not be saved.'); post.checkHome(r.id, d.items);
      return tx(() => {
        const now = db.prepare('SELECT rev FROM homes WHERE resident=?').get(r.id)?.rev || 0; if (now !== rev) throw new Refuse(409, 'This home was changed on another phone.');
        db.prepare('INSERT INTO homes VALUES(?,?,?) ON CONFLICT(resident) DO UPDATE SET rev=excluded.rev, data=excluded.data').run(r.id, rev + 1, seal(r.id, d)); live.fresh(r.id); return { rev: rev + 1 };
      });
    },
    // saves: copies of a home its owner can go back to. Each is written once and only ever read or deleted, by its owner alone
    async 'GET /api/home/saves'(req, url) {
      const r = who(req, false), id = url.searchParams.get('id');
      if (id === null) return { ids: db.prepare('SELECT id FROM saves WHERE resident=? AND rooms=? ORDER BY at, id').all(r.id, url.searchParams.get('h') === '3' ? 3 : 4).map(q => q.id) };
      const q = db.prepare('SELECT data FROM saves WHERE resident=? AND id=?').get(r.id, id); if (!q) throw new Refuse(404, 'That save is gone.');
      return { save: JSON.parse(zlib.inflateRawSync(Buffer.from(unseal(r.id, q.data), 'base64'), { maxOutputLength: 2 * MAX_HOME })) };
    },
    async 'POST /api/home/saves'(req) {
      const r = who(req, false), { id, h, save, drop } = await json(req, MAX_HOME) || {};
      if (drop !== undefined) { db.prepare('DELETE FROM saves WHERE resident=? AND id=?').run(r.id, String(drop)); return { ok: true }; }
      room(); if (typeof id !== 'string' || !/^[a-z0-9]{4,24}$/.test(id) || ![3, 4].includes(h) || !save || typeof save !== 'object' || !Array.isArray(save.items) || save.items.length > 1000) throw new Refuse(400, 'That design could not be saved.');
      if (db.prepare('SELECT count(*) n FROM saves WHERE resident=? AND id<>?').get(r.id, id).n >= SAVES) throw new Refuse(409, 'Your saves are full. Delete one first.');
      db.prepare('INSERT OR IGNORE INTO saves VALUES(?,?,?,?,?)').run(r.id, id, h, Date.now(), seal(r.id, zlib.deflateRawSync(JSON.stringify(save)).toString('base64'))); return { ok: true };
    },
    // one parcel for somebody without an account, and handing its piece over once they have one (doorstep.js)
    async 'POST /api/home/doorstep'(req) { limit(req, 'doorstep', 120, 60); siteLimit('doorstep', 3000); return step.open(); },
    async 'POST /api/home/keep'(req) { const r = who(req, false); notBanned(r); room(); return step.keep(r.id, (await json(req, 1000))?.ticket); },
    // parcels are for approved residents. Opening one is what decides its contents
    async 'GET /api/home/parcels'(req) { const me = game.need(who(req)); return { ...post.round(me.id), ...game.state(me.id) }; },
    async 'POST /api/home/parcels'(req) { const me = game.need(who(req)), r = post.open(me.id, (await json(req, 1000))?.n, levelOf(game.total(me.id))), won = game.earn(me.id, 'parcel'); return { ...r, won, ...game.state(me.id) }; },
    // what a pet has brought: GET looks, POST picks it up
    async 'GET /api/home/petfind'(req) { return pets.look(game.need(who(req)).id); },
    async 'POST /api/home/petfind'(req) { return pets.take(game.need(who(req)).id); },
    // the day's small jobs. The smoking neighbour says sorry with a parcel
    async 'POST /api/home/did'(req) { const me = game.need(who(req)), { what } = await json(req, 1000) || {}, won = game.did(me, what); if (won && what === 'smoke') post.add(me.id, { sender: 'smoke', wrap: 4 }); return { won, ...post.round(me.id), ...game.state(me.id) }; },
    // a dance or an agent for a neighbour's door
    async 'GET /api/home/callers'(req) { return calls.list(game.need(who(req)).id); },
    async 'POST /api/home/call'(req) { const me = game.need(who(req)), { id, kind } = await json(req, 1000) || {}; limit({ headers: { 'x-real-ip': me.id } }, 'call', 20, 10); return calls.send(me.id, other(me, id).id, kind); },
    async 'POST /api/home/callers'(req) { const me = game.need(who(req)), { n, done, agents } = await json(req, 1000) || {}; if (typeof agents === 'boolean') { calls.allow(me.id, agents); return calls.list(me.id); } return { ...calls.greet(me.id, n, done), ...post.round(me.id), ...game.state(me.id) }; },
    // feedback goes to the founder alone, so residents still never read each other's typed words
    async 'GET /api/home/feedback'(req) { return game.sent(game.need(who(req)).id); },
    async 'POST /api/home/feedback'(req) { const me = game.need(who(req)); limit({ headers: { 'x-real-ip': me.id } }, 'feedback', 10, 60); room(); return game.send(me.id, await json(req, 450_000)); },
    async 'GET /api/home/inbox'(req, url) { founderOnly(req); const n = url.searchParams.get('n'); return n ? game.shot(n) : game.inbox(); },
    async 'POST /api/home/inbox'(req) { founderOnly(req); return game.sort(await json(req, 1000)); },
    // the list is long when many live here, so a phone that has this version already gets a short answer
    async 'GET /api/home/neighbours'(req, url) {
      const me = who(req), v = `${sha(boot + me.id).toString('base64url').slice(0, 8)}-${changed}`, awake = live.awake().filter(id => id !== me.id && may(me.id, id)); if (url.searchParams.get('v') === v) return { v, same: true, awake };
      const rows = db.prepare(`SELECT r.id, r.name, r.look, r.door, (SELECT ok FROM friends WHERE home=r.id AND guest=?1) mine, (SELECT ok FROM friends WHERE home=?1 AND guest=r.id) theirs FROM residents r
        WHERE r.state='in' AND r.id<>?1 AND NOT EXISTS(SELECT 1 FROM blocks WHERE (by=r.id AND who=?1) OR (by=?1 AND who=r.id)) ORDER BY r.name`).all(me.id);
      const holders = week.holders();
      // a closed door looks the same whether or not you are a friend
      return { v, awake, neighbours: rows.map(r => ({ id: r.id, name: r.name, look: JSON.parse(r.look), title: holders.has(r.id) ? week.titleOf(r.id) : -1, open: r.door === 'all' || r.door === 'some' && r.mine === 1, knocked: r.mine !== null, friend: r.theirs === 1, waiting: r.theirs === 0 })) };
    },
    async 'POST /api/home/visit'(req) {
      const me = who(req), o = other(me, (await json(req, 1000))?.id); if (!opens(o, me)) throw new Refuse(404, GONE);
      const h = db.prepare('SELECT data FROM homes WHERE resident=?').get(o.id), { name, ...design } = h ? unseal(o.id, h.data) : { items: [] }; // the design's name is typed text, so it stays home
      return { name: o.name, look: JSON.parse(o.look), design, address: isFriend(o.id, me.id) ? unseal(o.id, o.address) : null };
    },
    // doors to mark in the corridor: only homes whose owner chose this resident and has the door open now. A closed one is left out, just like a stranger's
    async 'GET /api/home/doors'(req) {
      const me = game.need(who(req));
      return { doors: db.prepare(`SELECT r.* FROM residents r JOIN friends f ON f.home=r.id AND f.guest=?1 AND f.ok=1 WHERE r.state='in' AND r.door<>'closed' AND r.address IS NOT NULL
        AND NOT EXISTS(SELECT 1 FROM blocks WHERE (by=r.id AND who=?1) OR (by=?1 AND who=r.id)) ORDER BY r.name`).all(me.id).filter(r => opens(r, me)).map(r => ({ id: r.id, name: r.name, ...unseal(r.id, r.address) })) };
    },
    // walking together (together.js). The answer stays open, and the moves that follow carry its ticket
    async 'GET /api/home/live'(req, url, res) { const me = game.need(who(req)), id = url.searchParams.get('id'); if (!may(me.id, id)) throw new Refuse(404, GONE); live.enter({ id: me.id, name: me.name, look: JSON.parse(me.look), title: week.titleOf(me.id) }, id, res); },
    async 'POST /api/home/move'(req) { return live.move(await json(req, 1500), (id, l) => { const s = cleanLook(l); post.checkLook(id, l); return JSON.parse(s); }); },
    async 'POST /api/home/gift'(req) { const me = game.need(who(req)), { id, item, tier, ask } = await json(req, 1000) || {}, o = other(me, id), h = db.prepare('SELECT data FROM homes WHERE resident=?').get(me.id), r = post.give(me.id, o.id, item, h ? unseal(me.id, h.data).items : [], Date.now(), tier || 0, ask === true); if (ask === true) return r; return { won: game.earn(me.id, 'gift'), ...r, ...game.state(me.id) }; },
    // the week (week.js): theme, votes, hearts and titles
    async 'GET /api/home/week'(req) { return week.view(game.need(who(req)).id); },
    async 'POST /api/home/week'(req) {
      const me = game.need(who(req)), b = await json(req, 40_000) || {}; let won = 0;
      if (b.enter !== undefined) { room(); post.checkHome(me.id, Array.isArray(b.enter?.items) ? b.enter.items : []); won = week.enter(me.id, b.enter); } else if (b.withdraw === true) week.withdraw(me.id);
      else if (b.flag !== undefined) { limit({ headers: { 'x-real-ip': me.id } }, 'report', 10, 60); const { about, design } = week.flagged(b.flag); db.prepare('INSERT INTO reports(about, by, why, home, at) VALUES(?,?,0,?,?)').run(about, me.id, seal(about, design), Date.now()); return { ok: true }; }
      else won = week.vote(me.id, b.yes, b.no);
      return { won, ...week.view(me.id), ...game.state(me.id) };
    },
    async 'POST /api/home/heart'(req) { const me = game.need(who(req)), o = other(me, (await json(req, 1000))?.id); if (!opens(o, me)) throw new Refuse(404, GONE); return week.heart(me.id, o.id); },
    async 'POST /api/home/wear'(req) { const me = game.need(who(req)); return week.wear(me.id, (await json(req, 1000))?.kind); },
    async 'POST /api/home/knock'(req) { const me = who(req), o = other(me, (await json(req, 1000))?.id); limit({ headers: { 'x-real-ip': me.id } }, 'knock', 30, 60); db.prepare('INSERT OR IGNORE INTO friends VALUES(?,?,0)').run(o.id, me.id); return { ok: true }; },
    // only the owner decides who is a friend of the home
    async 'POST /api/home/friend'(req) {
      const me = who(req), { id, yes } = await json(req, 1000) || {}, o = other(me, id);
      if (yes === true) db.prepare('INSERT INTO friends VALUES(?,?,1) ON CONFLICT(home, guest) DO UPDATE SET ok=1').run(me.id, o.id); else db.prepare('DELETE FROM friends WHERE home=? AND guest=?').run(me.id, o.id); return { ok: true };
    },
    async 'POST /api/home/say'(req) {
      const me = who(req), { id, say } = await json(req, 1000) || {}, o = other(me, id); limit({ headers: { 'x-real-ip': me.id } }, 'say', 40, 10); count('sayto' + me.id + o.id, 20, 1440);
      if (!Number.isInteger(say) || !PHRASES[say]) throw new Refuse(400, 'Pick a message from the list.');
      tx(() => { db.prepare('INSERT INTO notes(owner, sender, say, at) VALUES(?,?,?,?)').run(o.id, me.id, say, Date.now()); db.prepare('DELETE FROM notes WHERE owner=?1 AND n NOT IN (SELECT n FROM notes WHERE owner=?1 ORDER BY n DESC LIMIT 50)').run(o.id); }); return { ok: true };
    },
    async 'GET /api/home/notes'(req) { const me = who(req); return { notes: db.prepare("SELECT s.id, s.name, say, notes.at FROM notes JOIN residents s ON s.id=sender AND s.state='in' WHERE owner=? AND NOT EXISTS(SELECT 1 FROM blocks WHERE by=owner AND who=sender) ORDER BY n DESC").all(me.id) }; },
    async 'POST /api/home/block'(req) {
      const me = who(req), { id, yes } = await json(req, 1000) || {};
      if (yes === false) { db.prepare('DELETE FROM blocks WHERE by=? AND who=?').run(me.id, String(id)); return { ok: true }; }
      const o = other(me, id); tx(() => { db.prepare('INSERT INTO blocks VALUES(?,?)').run(me.id, o.id); db.prepare('DELETE FROM friends WHERE (home=?1 AND guest=?2) OR (home=?2 AND guest=?1)').run(me.id, o.id); }); return { ok: true };
    },
    // a report carries a copy of the home only when the person reporting could see it, so a report cannot be used to peek
    async 'POST /api/home/report'(req) {
      const me = who(req), { id, why } = await json(req, 1000) || {}, o = other(me, id); limit({ headers: { 'x-real-ip': me.id } }, 'report', 10, 60);
      if (!Number.isInteger(why) || why < 0 || why >= WHY) throw new Refuse(400, 'Pick a reason from the list.');
      const h = opens(o, me) && db.prepare('SELECT data FROM homes WHERE resident=?').get(o.id); db.prepare('INSERT INTO reports(about, by, why, home, at) VALUES(?,?,?,?,?)').run(o.id, me.id, why, h ? h.data : null, Date.now()); return { ok: true };
    },
    // the founder's desk: beta codes, reports, closing accounts. It never shows units, nor homes nobody reported
    // beta invitations, one person at a time (betas.js)
    async 'POST /api/home/beta'(req) {
      const me = founderOnly(req), { to, again, link, drop } = await json(req, 1000) || {}; limit({ headers: { 'x-real-ip': me.id } }, 'beta', 200, 60); room();
      if (drop !== undefined) { beta.drop(drop); return { ok: true }; }
      return link === true ? beta.link() : again !== undefined ? beta.again(again, me.name) : beta.send(to, me.name);
    },
    async 'GET /api/home/desk'(req) {
      founderOnly(req); return { open: game.open(), beta: beta.list(), testers: game.testers(), news: game.news(), banned: db.prepare("SELECT id, name FROM residents WHERE state='banned'").all(),
        reports: db.prepare('SELECT n, about id, r.name, why, reports.at, home FROM reports JOIN residents r ON r.id=about ORDER BY n DESC LIMIT 100').all().map(({ home, ...q }) => ({ ...q, design: home ? unseal(q.id, home) : null })) };
    },
    async 'POST /api/home/desk'(req) {
      const me = founderOnly(req), { id, to, report, open, tester } = await json(req, 1000) || {};
      if (typeof open === 'boolean') { game.openTo(open); return { ok: true }; }
      if (Number.isInteger(report)) { db.prepare('DELETE FROM reports WHERE n=?').run(report); return { ok: true }; }
      if (typeof tester === 'boolean') { game.letTry(other(me, id).id, tester); return { ok: true }; }
      const o = typeof id === 'string' && id !== me.id && db.prepare('SELECT id FROM residents WHERE id=?').get(id); if (!o || !['in', 'banned'].includes(to)) throw new Refuse(400, 'The request could not be read.');
      tx(() => { db.prepare('UPDATE residents SET state=? WHERE id=?').run(to, o.id); if (to === 'banned') db.prepare('DELETE FROM sessions WHERE resident=?').run(o.id); }); return { ok: true };
    },
    // others: a lost phone, so every other phone is signed out and this one stays
    async 'POST /api/home/leave'(req, url, res) { if ((await json(req, 1000))?.others === true) { const r = who(req, false); return { ok: true, n: db.prepare('DELETE FROM sessions WHERE resident=? AND id<>?').run(r.id, sessionOf(req)).changes }; } db.prepare('DELETE FROM sessions WHERE id=?').run(sessionOf(req)); cookie(res, '', 0); return { ok: true }; },
    async 'DELETE /api/home/me'(req, url, res) { db.prepare('DELETE FROM residents WHERE id=?').run(who(req, false).id); cookie(res, '', 0); return { ok: true }; },
  };
  const QUIET = ['doorstep', 'keep', 'ask', 'mail', 'enter', 'recover', 'design', 'saves', 'visit', 'say', 'report', 'beta', 'leave', 'parcels', 'petfind', 'feedback', 'inbox', 'did', 'gift', 'week', 'heart', 'move', 'call', 'callers'].map(k => 'POST /api/home/' + k);
  for (const [k, f] of Object.entries(homes)) if (!k.startsWith('GET ') && !QUIET.includes(k)) homes[k] = async (...a) => { try { return await f(...a); } finally { changed++; live.check(); } };
  return { api: homes, mail: mail.health };
}
