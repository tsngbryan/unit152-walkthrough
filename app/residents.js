// Accounts for the virtual neighbourhood: join by invite, sign in with a passkey, keep one home design.
// Off unless NEIGHBOURS=on and ADDRESS_KEY (32 random bytes, base64) is set. FOUNDER_INVITE admits the first resident, then stops working.
// No email, phone number or password is stored. The real unit is encrypted, and nothing here shows it to anyone but its owner.
import crypto from 'node:crypto';

const DAY = 86_400_000, MAX_HOME = 300_000, COOKIE = '__Host-home';
const TOKEN = /^[A-Za-z0-9_-]{32}$/, B64 = /^[A-Za-z0-9_-]{1,4000}$/;
const TOP = { 150: 28, 152: 28, 154: 28 }, UNITS = [130, 132, 134, 136, 138, 140, 142, 144, 146, 148, 150, 152, 154, 156];
const sha = b => crypto.createHash('sha256').update(b).digest();
const same = (a, b) => a.length === b.length && crypto.timingSafeEqual(a, b);

export function residents({ db, tx, limit, siteLimit, json, room, Refuse, hash, newId, origin, env }) {
  const secret = Buffer.from(env.ADDRESS_KEY || '', 'base64');
  if (!db || env.NEIGHBOURS !== 'on' || secret.length !== 32) return null;
  const rpId = new URL(origin).hostname, rpHash = sha(rpId), founder = TOKEN.test(env.FOUNDER_INVITE || '') ? hash(env.FOUNDER_INVITE) : '';
  db.exec(`CREATE TABLE IF NOT EXISTS residents(id TEXT PRIMARY KEY, name TEXT NOT NULL, address BLOB, recovery TEXT NOT NULL, at INTEGER NOT NULL);
    CREATE TABLE IF NOT EXISTS passkeys(id TEXT PRIMARY KEY, resident TEXT NOT NULL REFERENCES residents(id) ON DELETE CASCADE, spki BLOB NOT NULL, count INTEGER NOT NULL);
    CREATE TABLE IF NOT EXISTS sessions(id TEXT PRIMARY KEY, resident TEXT NOT NULL REFERENCES residents(id) ON DELETE CASCADE, until INTEGER NOT NULL);
    CREATE TABLE IF NOT EXISTS invites(id TEXT PRIMARY KEY, resident TEXT NOT NULL REFERENCES residents(id) ON DELETE CASCADE, until INTEGER NOT NULL);
    CREATE TABLE IF NOT EXISTS homes(resident TEXT PRIMARY KEY REFERENCES residents(id) ON DELETE CASCADE, rev INTEGER NOT NULL, data TEXT NOT NULL);`);
  const sweep = () => { const t = Date.now(); db.prepare('DELETE FROM sessions WHERE until<?').run(t); db.prepare('DELETE FROM invites WHERE until<?').run(t); for (const [k, v] of asked) if (v.until < t) asked.delete(k); };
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
  // letters only: a number in a name could give away a unit
  const cleanName = n => { n = typeof n === 'string' ? n.normalize('NFC').trim().replace(/\s+/g, ' ') : ''; if (!/^\p{L}[\p{L}\p{M} '.-]{1,19}$/u.test(n)) throw new Refuse(400, 'Use 2 to 20 letters for your name.'); return n; };
  function cleanAddress(a) {
    if (a === null || a === undefined) return null;
    if (!UNITS.includes(a.unit) || !Number.isInteger(a.storey) || a.storey < 2 || a.storey > (TOP[a.unit] || 40)) throw new Refuse(400, 'That home is not in these blocks.');
    return { unit: a.unit, storey: a.storey };
  }

  function ask(kind, more = {}) {
    if (asked.size > 5000) throw new Refuse(429, 'The site is busy. Try again in a few minutes.');
    const challenge = crypto.randomBytes(32).toString('base64url'); asked.set(challenge, { kind, until: Date.now() + 5 * 60_000, ...more }); return challenge;
  }
  // each challenge works once, for the one thing it was given for
  function answered(kind, clientData, authData) {
    let c; try { c = JSON.parse(clientData); } catch { throw new Refuse(400, 'Sign-in did not work. Try again.'); }
    const q = asked.get(c?.challenge); asked.delete(c?.challenge);
    if (!q || q.kind !== kind || q.until < Date.now()) throw new Refuse(400, 'That took too long. Try again.');
    if (c.type !== (kind === 'enter' ? 'webauthn.get' : 'webauthn.create') || c.origin !== origin || c.crossOrigin === true || authData.length < 37 || !same(authData.subarray(0, 32), rpHash) || (authData[32] & 5) !== 5) throw new Refuse(400, 'Sign-in did not work. Try again.');
    return q;
  }
  const bin = v => { if (typeof v !== 'string' || !B64.test(v)) throw new Refuse(400, 'Sign-in did not work. Try again.'); return Buffer.from(v, 'base64url'); };
  function newKey(kind, r = {}) {
    const auth = bin(r?.auth), spki = bin(r?.key), q = answered(kind, bin(r?.client), auth), n = auth.length > 55 ? auth.readUInt16BE(53) : 0;
    if (!(auth[32] & 64) || n < 16 || n > 1023 || auth.length < 55 + n) throw new Refuse(400, 'Sign-in did not work. Try again.');
    let k; try { k = crypto.createPublicKey({ key: spki, format: 'der', type: 'spki' }); } catch { throw new Refuse(400, 'This phone\'s passkey is not supported.'); }
    const d = k.asymmetricKeyDetails;
    if (!(k.asymmetricKeyType === 'ec' && d.namedCurve === 'prime256v1') && !(k.asymmetricKeyType === 'rsa' && d.modulusLength >= 2048)) throw new Refuse(400, 'This phone\'s passkey is not supported.');
    return { q, id: auth.subarray(55, 55 + n).toString('base64url'), spki, count: auth.readUInt32BE(33) };
  }
  const saveKey = (resident, k) => {
    if (db.prepare('SELECT 1 FROM passkeys WHERE id=?').get(k.id)) throw new Refuse(409, 'This passkey is already in use.');
    if (db.prepare('SELECT count(*) n FROM passkeys WHERE resident=?').get(resident).n >= 10) throw new Refuse(409, 'You have 10 passkeys already.');
    db.prepare('INSERT INTO passkeys VALUES(?,?,?,?)').run(k.id, resident, k.spki, k.count);
  };

  const cookie = (res, v, age) => res.setHeader('Set-Cookie', `${COOKIE}=${v}; Path=/; Max-Age=${age}; Secure; HttpOnly; SameSite=Strict`);
  function enter(res, resident) { const s = newId(); db.prepare('INSERT INTO sessions VALUES(?,?,?)').run(hash(s), resident, Date.now() + 90 * DAY); cookie(res, s, 90 * 86_400); }
  const sessionOf = req => { const m = String(req.headers.cookie || '').match(/(?:^|;\s*)__Host-home=([A-Za-z0-9_-]{32})(?:;|$)/); return m ? hash(m[1]) : ''; };
  function who(req) {
    const r = db.prepare('SELECT r.* FROM sessions s JOIN residents r ON r.id=s.resident WHERE s.id=? AND s.until>?').get(sessionOf(req), Date.now());
    if (!r) throw new Refuse(401, 'Sign in first.');
    // counted per resident: many phones share one address on a mobile network
    limit({ headers: { 'x-real-ip': r.id } }, 'resident', 600, 10); return r;
  }
  const show = r => ({ name: r.name, address: unseal(r.id, r.address), rev: db.prepare('SELECT rev FROM homes WHERE resident=?').get(r.id)?.rev || 0 });
  // the founder's code works only while nobody lives here
  const invited = code => {
    if (typeof code !== 'string' || !TOKEN.test(code)) return null; const id = hash(code);
    if (founder && id === founder && !db.prepare('SELECT 1 FROM residents').get()) return id;
    return db.prepare('SELECT 1 FROM invites WHERE id=? AND until>?').get(id, Date.now()) ? id : null;
  };
  const NOT_INVITED = 'This invite has been used or has run out. Ask your neighbour for a new one.';
  const recovery = () => newId();

  return {
    async 'POST /api/home/ask'(req) {
      limit(req, 'ask', 60, 10); const { to, invite } = await json(req, 1000) || {};
      if (to === 'enter') return { challenge: ask('enter'), rpId };
      if (to === 'join') { const id = invited(invite); if (!id) throw new Refuse(403, NOT_INVITED); const user = newId(); return { challenge: ask('join', { invite: id, user }), rpId, user }; }
      if (to === 'add') { const r = who(req); return { challenge: ask('add', { user: r.id }), rpId, user: r.id }; }
      throw new Refuse(400, 'The request could not be read.');
    },
    async 'POST /api/home/join'(req, url, res) {
      limit(req, 'join', 20, 60); siteLimit('join', 100); room();
      const b = await json(req, 20_000) || {}; if (b.adult !== true) throw new Refuse(403, 'The neighbourhood is for adults, 18 and over.');
      const name = cleanName(b.name), address = cleanAddress(b.address), k = newKey('join', b.passkey), id = k.q.user, code = recovery();
      tx(() => {
        // checked again here, so two people cannot use one invite at the same moment
        const first = k.q.invite === founder && !db.prepare('SELECT 1 FROM residents').get();
        if (!first && !db.prepare('DELETE FROM invites WHERE id=? AND until>?').run(k.q.invite, Date.now()).changes) throw new Refuse(403, NOT_INVITED);
        db.prepare('INSERT INTO residents VALUES(?,?,?,?,?)').run(id, name, seal(id, address), hash(code), Date.now()); saveKey(id, k); enter(res, id);
      });
      return { name, address, rev: 0, recovery: code };
    },
    async 'POST /api/home/enter'(req, url, res) {
      limit(req, 'enter', 60, 10); const b = await json(req, 20_000) || {}, client = bin(b.client), auth = bin(b.auth), sig = bin(b.sig); answered('enter', client, auth);
      const k = typeof b.id === 'string' && db.prepare('SELECT * FROM passkeys WHERE id=?').get(b.id), n = auth.readUInt32BE(33);
      let ok = false; try { ok = !!k && crypto.verify('sha256', Buffer.concat([auth, sha(client)]), { key: Buffer.from(k.spki), format: 'der', type: 'spki' }, sig); } catch { /* a malformed signature */ }
      // a counter that goes backwards means the passkey was copied
      if (!ok || (k.count || n) && n <= k.count) throw new Refuse(401, 'That passkey does not open a home here.');
      tx(() => { db.prepare('UPDATE passkeys SET count=? WHERE id=?').run(n, k.id); enter(res, k.resident); });
      return show(db.prepare('SELECT * FROM residents WHERE id=?').get(k.resident));
    },
    // a lost phone: the recovery code signs in once, ends every other session and is replaced
    async 'POST /api/home/recover'(req, url, res) {
      limit(req, 'recover', 10, 60); const { code } = await json(req, 1000) || {};
      const r = typeof code === 'string' && TOKEN.test(code) && db.prepare('SELECT * FROM residents WHERE recovery=?').get(hash(code)); if (!r) throw new Refuse(401, 'That recovery code does not work.');
      const next = recovery();
      tx(() => { db.prepare('UPDATE residents SET recovery=? WHERE id=?').run(hash(next), r.id); db.prepare('DELETE FROM sessions WHERE resident=?').run(r.id); db.prepare('DELETE FROM passkeys WHERE resident=?').run(r.id); enter(res, r.id); });
      return { ...show(r), recovery: next };
    },
    async 'POST /api/home/add'(req) { const r = who(req), k = newKey('add', (await json(req, 20_000))?.passkey); if (k.q.user !== r.id) throw new Refuse(400, 'Sign-in did not work. Try again.'); tx(() => saveKey(r.id, k)); return { ok: true }; },
    async 'GET /api/home/me'(req) { return show(who(req)); },
    async 'POST /api/home/me'(req) {
      const r = who(req), b = await json(req, 1000) || {}, name = b.name === undefined ? r.name : cleanName(b.name), address = b.address === undefined ? unseal(r.id, r.address) : cleanAddress(b.address);
      db.prepare('UPDATE residents SET name=?, address=? WHERE id=?').run(name, seal(r.id, address), r.id); return show({ ...r, name, address: seal(r.id, address) });
    },
    async 'GET /api/home/design'(req) { const h = db.prepare('SELECT rev, data FROM homes WHERE resident=?').get(who(req).id); return h ? { rev: h.rev, design: JSON.parse(h.data) } : { rev: 0 }; },
    // rev is the copy this phone started from, so an older phone cannot overwrite newer work
    async 'POST /api/home/design'(req) {
      const r = who(req), { rev, design: d } = await json(req, MAX_HOME) || {}; room();
      if (!d || typeof d !== 'object' || !Array.isArray(d.items) || d.items.length > 1000 || !Number.isInteger(rev)) throw new Refuse(400, 'That design could not be saved.');
      return tx(() => {
        const now = db.prepare('SELECT rev FROM homes WHERE resident=?').get(r.id)?.rev || 0; if (now !== rev) throw new Refuse(409, 'This home was changed on another phone.');
        db.prepare('INSERT INTO homes VALUES(?,?,?) ON CONFLICT(resident) DO UPDATE SET rev=excluded.rev, data=excluded.data').run(r.id, rev + 1, JSON.stringify(d)); return { rev: rev + 1 };
      });
    },
    async 'POST /api/home/invite'(req) {
      const r = who(req); if (db.prepare('SELECT count(*) n FROM invites WHERE resident=? AND until>?').get(r.id, Date.now()).n >= 5) throw new Refuse(429, 'You have 5 invites waiting. Each lasts 7 days.');
      const code = newId(); db.prepare('INSERT INTO invites VALUES(?,?,?)').run(hash(code), r.id, Date.now() + 7 * DAY); return { invite: code };
    },
    async 'POST /api/home/leave'(req, url, res) { db.prepare('DELETE FROM sessions WHERE id=?').run(sessionOf(req)); cookie(res, '', 0); return { ok: true }; },
    async 'DELETE /api/home/me'(req, url, res) { db.prepare('DELETE FROM residents WHERE id=?').run(who(req).id); cookie(res, '', 0); return { ok: true }; },
  };
}
