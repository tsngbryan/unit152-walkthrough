// Small web server for the renovation planner. No dependencies: Node's own http and sqlite.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import zlib from 'node:zlib';
import { promisify } from 'node:util';
import { Worker } from 'node:worker_threads';
import { DatabaseSync } from 'node:sqlite';
import { residents } from './residents.js';
import { daily, restore } from './backup.js';
import { brotli } from './tight.js';
import { online } from './online.js';

const here = import.meta.dirname, root = path.join(here, '..');
const onRailway = !!process.env.RAILWAY_ENVIRONMENT_ID || !!process.env.RAILWAY_ENVIRONMENT;
// On Railway, only a volume survives a redeploy. Without one, sharing stays off so nobody's plan is lost.
const dir = process.env.DATA_DIR || process.env.RAILWAY_VOLUME_MOUNT_PATH || (onRailway ? '' : path.join(root, '.data'));
let db;
if (dir) {
  fs.mkdirSync(path.join(dir, 'photos'), { recursive: true });
  await restore({ dir, env: process.env });
  db = new DatabaseSync(path.join(dir, 'plans.db'));
  // NORMAL: a save does not wait for the disk, which would hold up everybody. A crash of the server loses nothing; only a power cut could lose the last moments
  db.exec(`PRAGMA journal_mode=WAL; PRAGMA synchronous=NORMAL; PRAGMA foreign_keys=ON;
    CREATE TABLE IF NOT EXISTS plans(id TEXT PRIMARY KEY, rev INTEGER NOT NULL, at INTEGER NOT NULL);
    CREATE TABLE IF NOT EXISTS docs(plan TEXT NOT NULL REFERENCES plans(id) ON DELETE CASCADE, path TEXT NOT NULL, data TEXT NOT NULL, PRIMARY KEY(plan, path));
    CREATE TABLE IF NOT EXISTS photos(id TEXT PRIMARY KEY, plan TEXT NOT NULL REFERENCES plans(id) ON DELETE CASCADE);`);
}
// Set SITE_HOST once a custom domain works. The old address then offers to carry saved plans over to it.
const SITE = /^[a-z0-9.-]+$/.test(process.env.SITE_HOST || '') ? process.env.SITE_HOST : '';
const OLD = process.env.OLD_HOST || 'reno-planner-production-5f21e71f.up.railway.app';
const COLLECTIONS = 'profile|tasks|points|carpentry|ideas|defects|measures|decisions|item|design';
const PATH = new RegExp(`^(${COLLECTIONS})/[a-z0-9]{1,24}$`), ID = /^[A-Za-z0-9_-]{32}$/;
const SHARED = /^(points|carpentry|ideas|decisions)\//;
const LIVE = /^(item\/[a-z0-9]{1,24}|design\/main)$/;
const MAX = { doc: 8000, docs: 1000, photo: 1_500_000, photos: 80 };
const newId = () => crypto.randomBytes(24).toString('base64url');
// the database holds a hash of the plan key, so a leaked backup does not open anyone's plan
const hash = s => crypto.createHash('sha256').update(s).digest('hex');

class Refuse extends Error { constructor(code, msg) { super(msg); this.code = code; } }
const hits = new Map();
setInterval(() => { const t = Date.now(); for (const [k, v] of hits) if (v.until < t) hits.delete(k); }, 60_000).unref();
// many phones share one address on a mobile network, so an address gets room for a crowd and each design or resident has a limit of its own
const limit = (req, kind, max, minutes) => count(kind + netOf(req.headers['x-real-ip'] || req.socket.remoteAddress || ''), max, minutes);
// a home or phone gets a whole /64 of IPv6 addresses, so those count as one
function netOf(ip) {
  if (!ip.includes(':') || ip.includes('.')) return ip;
  const [a, b] = ip.split('::').map(s => s.split(':').filter(Boolean)); if (b) while (a.length + b.length < 8) a.push('0');
  return a.concat(b || []).slice(0, 4).join(':');
}
function count(k, max, minutes) {
  const t = Date.now();
  let h = hits.get(k); if (!h || h.until < t) hits.set(k, h = { n: 0, until: t + minutes * 60_000 });
  if (++h.n > max) throw new Refuse(429, 'Too many requests. Try again in a few minutes.');
}
// a ceiling for the whole site, so nobody can fill the disk or run up the bill from many addresses
function siteLimit(kind, max) {
  const k = 'site-' + kind, t = Date.now(); let h = hits.get(k);
  if (!h || h.until < t) hits.set(k, h = { n: 0, until: t + 3_600_000 });
  if (++h.n > max) throw new Refuse(429, 'The site is busy. Try again in an hour.');
}
const room = () => { const s = fs.statfsSync(dir); if (s.bavail * s.bsize < 300_000_000) throw new Refuse(507, 'The site is out of storage. Nothing was saved.'); };
async function body(req, max) {
  const parts = []; let n = 0;
  for await (const c of req) { n += c.length; if (n > max) throw new Refuse(413, 'That is too large to save.'); parts.push(c); }
  return Buffer.concat(parts);
}
async function json(req, max) { try { return JSON.parse(await body(req, max)); } catch (e) { if (e instanceof Refuse) throw e; throw new Refuse(400, 'The request could not be read.'); } }
function plan(req) {
  const key = String(req.headers['x-plan'] || '');
  const p = ID.test(key) && db.prepare('SELECT id, rev FROM plans WHERE id=?').get(hash(key));
  if (!p) throw new Refuse(404, 'This shared plan no longer exists.');
  return p;
}
function check(p, data) {
  if (!PATH.test(p) || !data || typeof data !== 'object' || Array.isArray(data)) throw new Refuse(400, 'That item could not be saved.');
  const s = JSON.stringify(data); if (s.length > MAX.doc) throw new Refuse(413, 'That item is too long to save.'); return s;
}
function tx(f) { db.exec('BEGIN IMMEDIATE'); try { const r = f(); db.exec('COMMIT'); return r; } catch (e) { db.exec('ROLLBACK'); throw e; } }
const put = (id, p, s) => db.prepare('INSERT INTO docs VALUES(?,?,?) ON CONFLICT(plan,path) DO UPDATE SET data=excluded.data').run(id, p, s);
const photoFile = id => path.join(dir, 'photos', id + '.jpg');

const near = new Map(), crowd = online();
setInterval(() => { const t = Date.now(); for (const [k, m] of near) if (![...m.values()].some(v => t - v.t < 8000)) near.delete(k); }, 60_000).unref();

const api = {
  async 'POST /api/plans'(req) {
    limit(req, 'new', 60, 60); siteLimit('new', 200); room();
    const docs = Object.entries((await json(req, 2_000_000)).docs || {});
    if (docs.length > MAX.docs) throw new Refuse(413, 'This plan has too many items.');
    const rows = docs.map(([p, d]) => [p, check(p, d)]), key = newId(), id = hash(key);
    tx(() => { db.prepare('INSERT INTO plans VALUES(?,1,?)').run(id, Date.now()); for (const [p, s] of rows) put(id, p, s); });
    return { key };
  },
  async 'GET /api/plan'(req, url) {
    limit(req, 'read', 1200, 10);
    const p = plan(req); if (url.searchParams.get('rev') === String(p.rev)) return { rev: p.rev };
    const docs = {}; for (const r of db.prepare('SELECT path, data FROM docs WHERE plan=?').all(p.id)) docs[r.path] = JSON.parse(r.data);
    return { rev: p.rev, docs };
  },
  async 'POST /api/doc'(req) {
    limit(req, 'write', 600, 10);
    const { path: q, data } = await json(req, 20_000), p = plan(req);
    const s = data === null ? (PATH.test(q) ? null : check(q, null)) : check(q, data);
    return tx(() => {
      if (s === null) db.prepare('DELETE FROM docs WHERE plan=? AND path=?').run(p.id, q);
      else {
        if (!db.prepare('SELECT 1 FROM docs WHERE plan=? AND path=?').get(p.id, q) && db.prepare('SELECT count(*) n FROM docs WHERE plan=?').get(p.id).n >= MAX.docs) throw new Refuse(413, 'This plan has too many items.');
        put(p.id, q, s);
      }
      return { rev: db.prepare('UPDATE plans SET rev=rev+1, at=? WHERE id=? RETURNING rev').get(Date.now(), p.id).rev };
    });
  },
  // loading a seed swaps these parts of a plan in one step
  async 'POST /api/replace'(req) {
    limit(req, 'write', 600, 10);
    const docs = Object.entries((await json(req, 2_000_000)).docs || {}), p = plan(req);
    if (docs.length > MAX.docs) throw new Refuse(413, 'This plan has too many items.');
    const rows = docs.map(([q, d]) => { if (!SHARED.test(q)) throw new Refuse(400, 'That item could not be saved.'); return [q, check(q, d)]; });
    return tx(() => {
      for (const c of ['points', 'carpentry', 'ideas', 'decisions']) db.prepare("DELETE FROM docs WHERE plan=? AND path LIKE ? || '/%'").run(p.id, c);
      for (const [q, s] of rows) put(p.id, q, s);
      return { rev: db.prepare('UPDATE plans SET rev=rev+1, at=? WHERE id=? RETURNING rev').get(Date.now(), p.id).rev };
    });
  },
  // the 3D page sends every changed piece of a shared design together, so a partner never sees half a change
  async 'POST /api/edit'(req) {
    limit(req, 'edit', 6000, 10);
    const { set = {}, del = [] } = await json(req, 2_000_000) || {}, p = plan(req); count('edit-' + p.id, 1200, 10);
    if (!set || typeof set !== 'object' || !Array.isArray(del) || del.length > MAX.docs || ![...Object.keys(set), ...del].every(q => typeof q === 'string' && LIVE.test(q))) throw new Refuse(400, 'That item could not be saved.');
    const rows = Object.entries(set).map(([q, d]) => [q, check(q, d)]);
    return tx(() => {
      for (const q of del) db.prepare('DELETE FROM docs WHERE plan=? AND path=?').run(p.id, q);
      for (const [q, x] of rows) put(p.id, q, x);
      if (db.prepare('SELECT count(*) n FROM docs WHERE plan=?').get(p.id).n > MAX.docs) throw new Refuse(413, 'This design has too many items.');
      return { rev: db.prepare('UPDATE plans SET rev=rev+1, at=? WHERE id=? RETURNING rev').get(Date.now(), p.id).rev };
    });
  },
  // what changed, and where the other person is standing. Positions stay in memory and are gone after a few seconds
  async 'POST /api/sync'(req) {
    limit(req, 'sync', 60_000, 10);
    const { rev, me } = await json(req, 1000) || {}, t = Date.now(); let p;
    try { p = plan(req); } catch (e) { if (e.code === 404) return { gone: true }; throw e; }
    count('sync-' + p.id, 4500, 10);
    let here = near.get(p.id); if (!here) near.set(p.id, here = new Map());
    for (const [k, v] of here) if (t - v.t > 8000) here.delete(k);
    if (me && /^[a-z0-9]{8,16}$/.test(me.s) && [me.x, me.z, me.f].every(Number.isFinite) && (here.has(me.s) || here.size < 6)) here.set(me.s, { x: me.x, z: me.z, f: me.f, w: PEOPLE.includes(me.w) ? me.w : 'man', ...(isLook(me.l) && { l: me.l }), t });
    const others = [...here].filter(([k]) => k !== me?.s).map(([, { t, ...v }]) => v);
    if (rev === p.rev) return { rev, others };
    const docs = {}; for (const r of db.prepare('SELECT path, data FROM docs WHERE plan=?').all(p.id)) docs[r.path] = JSON.parse(r.data);
    return { rev: p.rev, docs, others };
  },
  // a page says that it is on somebody's screen, or that it was put away, and hears how many are
  async 'POST /api/here'(req) {
    limit(req, 'here', 240, 1);
    const { s, bye } = await json(req, 200) || {}; if (typeof s !== 'string' || !/^[a-z0-9]{12,16}$/.test(s)) throw new Refuse(400, 'The request could not be read.');
    return { n: bye ? crowd.left(s) : crowd.here(s) };
  },
  async 'POST /api/photo'(req) {
    limit(req, 'photo', 60, 10); siteLimit('photo', 600); room();
    const p = plan(req), b = await body(req, MAX.photo);
    if (b[0] !== 0xff || b[1] !== 0xd8 || b[2] !== 0xff) throw new Refuse(415, 'Only photos can be added.');
    if (db.prepare('SELECT count(*) n FROM photos WHERE plan=?').get(p.id).n >= MAX.photos) throw new Refuse(413, `A plan can hold ${MAX.photos} photos.`);
    const id = newId(); fs.writeFileSync(photoFile(id), b); db.prepare('INSERT INTO photos VALUES(?,?)').run(id, p.id); return { id };
  },
  async 'DELETE /api/plan'(req) {
    const p = plan(req), ph = db.prepare('SELECT id FROM photos WHERE plan=?').all(p.id);
    db.prepare('DELETE FROM plans WHERE id=?').run(p.id); near.delete(p.id);
    for (const x of ph) fs.rmSync(photoFile(x.id), { force: true });
    return { ok: true };
  },
};

const SCANS = fs.readdirSync(path.join(root, 'furniture')).filter(f => /^[a-zA-Z0-9]+\.(bin|webp)$/.test(f));
const SHOP = fs.readdirSync(path.join(root, 'shop')).filter(f => /^[a-zA-Z0-9.]+\.webp$/.test(f));
const THEMES = fs.readdirSync(path.join(root, 'themes')).filter(f => /^[34]-\d+\.webp$/.test(f));
const PEOPLE = ['man', 'woman', 'tall', 'elder', 'chair', 'child', 'cook', 'baby', 'cat', 'british', 'siamese', 'ragdoll', 'singapura', 'calico', 'poodle', 'shihtzu', 'pug', 'chihuahua', 'jack', 'pom', 'schnauzer', 'special', 'me', 'meold', 'mechair'], AVATAR = fs.readdirSync(new URL('../people/', import.meta.url)).filter(f => /^you-[a-z0-9-]+\.(bin|webp)$/.test(f));
const homes = residents({ db, tx, limit, count, siteLimit, json, room, Refuse, hash, newId, origin: 'https://' + (SITE || OLD), env: process.env });
if (homes) Object.assign(api, homes.api);
const backedUp = daily({ db, dir, env: process.env });
// a figure's look: height, build and four colour choices, all whole numbers
const isLook = l => Array.isArray(l) && (l.length === 6 || l.length === 25 || l.length === 26 || l.length === 27 || l.length === 45) && l.every(n => Number.isInteger(n) && n >= -100 && n <= 210);
const TYPES = { html: 'text/html; charset=utf-8', js: 'text/javascript; charset=utf-8', webmanifest: 'application/manifest+json', png: 'image/png', jpg: 'image/jpeg', webp: 'image/webp', bin: 'application/octet-stream', ivf: 'video/x-ivf', json: 'application/json' };
// only scripts written in our own pages may run: each inline one is allowed by its hash
const csp = html => {
  const hashes = [...html.matchAll(/<script(?:\s[^>]*)?>([\s\S]*?)<\/script>/g)].filter(m => m[1].trim()).map(m => `'sha256-${crypto.createHash('sha256').update(m[1]).digest('base64')}'`);
  return `default-src 'none'; script-src 'self' ${hashes.join(' ')}; style-src 'unsafe-inline' https://fonts.googleapis.com; font-src https://fonts.gstatic.com; img-src 'self' blob: data:; connect-src 'self'; manifest-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'`;
};
const files = new Map();
// a file is packed the first time somebody asks for it, so that the start stays quick
// text travels as Brotli, about a tenth smaller than gzip; models do too when the page can put them back together (tight.js)
const add = (url, file, b = fs.readFileSync(path.join(root, file))) => { const ext = file.split('.').pop(); files.set(url, { b, z: ext !== 'png' && ext !== 'jpg' && ext !== 'webp' && ext !== 'ivf', br: ['html', 'js', 'json'].includes(ext) ? brotli(b) : null, type: TYPES[ext], csp: ext === 'html' && csp(b.toString()), long: file.startsWith('vendor/'), tag: '"' + crypto.createHash('sha1').update(b).digest('base64url') + '"' }); };
// the 3D walkthrough is the site; /planner/ stays only so earlier plans and private links still open
add('/planner/', 'app/public/index.html');
add('/terms', 'app/public/terms.html');
// the picture in invitation emails, which mail programs show on their own pages
add('/mail.jpg', 'app/public/mail.jpg');
// the introduction page: one day in the flat, told by scrolling
for (const f of fs.readdirSync(path.join(root, 'welcome/img'), { recursive: true })) if (/\.(webp|ivf)$/.test(f)) add('/welcome/img/' + f, 'welcome/img/' + f);
// a mark of all its films and pictures, written into the page: the mark changes when any of them does, so phones and the CDN can keep them for good
const FILMS = crypto.createHash('sha256').update([...files].filter(([u]) => u.startsWith('/welcome/img/')).map(([u, f]) => u + f.tag).sort().join()).digest('hex').slice(0, 12);
add('/welcome/', 'welcome/index.html', Buffer.from(fs.readFileSync(path.join(root, 'welcome/index.html'), 'utf8').replace('?v=FILMS', '?v=' + FILMS)));
for (const f of ['manifest.webmanifest', 'icon-192.png', 'icon-512.png', 'surroundings.json', 'surroundings-far.json', 'vendor/three/three.module.min.js', 'vendor/three/RoundedBoxGeometry.js', 'vendor/three/RoomEnvironment.js', ...SCANS.map(f => 'furniture/' + f), ...SHOP.map(f => 'shop/' + f), ...THEMES.map(f => 'themes/' + f), ...PEOPLE.filter(p => !p.startsWith('me')).flatMap(p => [`people/${p}.bin`, `people/${p}.webp`]), ...AVATAR.map(f => 'people/' + f)]) add('/' + f, f);
add('/', 'index.html');
// the page asks for models with a mark of their contents (tools/build.mjs), so a match can be kept for good
const MARK = files.get('/').b.toString().match(/\?v=([0-9a-f]{12})/)?.[1];
const SAFE = { 'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'no-referrer', 'X-Frame-Options': 'DENY', 'Strict-Transport-Security': 'max-age=31536000', 'Cross-Origin-Opener-Policy': 'same-origin', 'Cross-Origin-Resource-Policy': 'same-origin', 'Permissions-Policy': 'camera=(), microphone=(), geolocation=()' };

// models are packed one after another as soon as the server is up. Until its turn comes a model goes out as it is, which the page also reads
const models = [...files].filter(([u]) => u.endsWith('.bin')).map(([u]) => [u, path.join(root, u)]);
new Worker(new URL('./pack.js', import.meta.url), { workerData: models }).on('message', ([u, b]) => { if (b) files.get(u).tight = Buffer.from(b); }).on('error', e => console.error(e)).unref();
const gzip = promisify(zlib.gzip);

http.createServer(async (req, res) => {
  const send = (code, b, h = {}) => { res.writeHead(code, { ...SAFE, ...h }); res.end(req.method === 'HEAD' ? undefined : b); };
  const sendJson = (code, o) => send(code, JSON.stringify(o), { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' });
  try {
    const url = new URL(req.url, 'http://x'), p = url.pathname;
    if (p === '/health') return sendJson(200, { ok: true, sharing: !!db, neighbours: !!homes, backup: backedUp(), mail: homes?.mail() });
    if (p === '/site') return sendJson(200, { host: SITE, old: OLD });
    const host = String(req.headers.host || '').toLowerCase();
    if (SITE && host === 'www.' + SITE) return send(301, '', { Location: 'https://' + SITE + '/' });
    if (p.startsWith('/api/')) {
      const f = api[req.method + ' ' + p]; if (!f) throw new Refuse(404, 'Not found.');
      if (req.headers['sec-fetch-site'] && req.headers['sec-fetch-site'] !== 'same-origin') throw new Refuse(403, 'Not allowed.');
      if (!db) throw new Refuse(503, 'Sharing is not set up on this site yet.');
      const s = JSON.stringify(await f(req, url, res)); if (res.headersSent) return; // an answer that stays open
      if (s.length < 2000 || !/\bgzip\b/.test(req.headers['accept-encoding'] || '')) return send(200, s, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' });
      return send(200, await gzip(s, { level: 1 }), { 'Content-Type': 'application/json', 'Cache-Control': 'no-store', 'Content-Encoding': 'gzip', Vary: 'Accept-Encoding' });
    }
    if (req.method !== 'GET' && req.method !== 'HEAD') throw new Refuse(405, 'Not allowed.');
    if (p.startsWith('/photo/')) {
      const id = p.slice(7); if (!db || !ID.test(id) || !fs.existsSync(photoFile(id))) throw new Refuse(404, 'Not found.');
      return send(200, fs.readFileSync(photoFile(id)), { 'Content-Type': 'image/jpeg', 'Cache-Control': 'private, max-age=31536000, immutable' });
    }
    if (p === '/welcome') return send(301, '', { Location: '/welcome/' });
    if (p === '/walkthrough' || p === '/walkthrough/') return send(302, '', { Location: '/' });
    // old address: the planner page hands saved plans and designs over to the new one
    const f = files.get(SITE && host === OLD && p === '/' ? '/planner/' : p); if (!f) throw new Refuse(404, 'Not found.');
    const h = { 'Content-Type': f.type, ETag: f.tag, Vary: 'Accept-Encoding', 'Cache-Control': MARK && url.searchParams.get('v') === (p.startsWith('/welcome/') ? FILMS : MARK) && !f.csp ? 'public, max-age=31536000, immutable' : f.long || f.type.startsWith('image/') ? 'public, max-age=86400' : 'no-cache' };
    if (p === '/mail.jpg') h['Cross-Origin-Resource-Policy'] = 'cross-origin';
    if (f.csp) h['Content-Security-Policy'] = f.csp;
    if (req.headers['if-none-match'] === f.tag) return send(304, undefined, h);
    if (f.type === TYPES.bin && url.searchParams.has('tight') && /\bbr\b/.test(req.headers['accept-encoding'] || '')) {
      if (f.tight) return send(200, f.tight, { ...h, ETag: f.tag.slice(0, -1) + 't"', 'Content-Encoding': 'br' });
    }
    if (f.br && /\bbr\b/.test(req.headers['accept-encoding'] || '')) { h['Content-Encoding'] = 'br'; return send(200, f.br, h); }
    if (f.z && /\bgzip\b/.test(req.headers['accept-encoding'] || '')) { if (f.z === true) f.z = await gzip(f.b); h['Content-Encoding'] = 'gzip'; return send(200, f.z, h); }
    // the length lets the CDN tell a download that broke off from a whole one, which it may keep for a year
    send(200, f.b, { ...h, 'Content-Length': f.b.length });
  } catch (e) {
    if (!(e instanceof Refuse)) console.error(e);
    if (!res.headersSent) sendJson(e.code >= 400 && e.code < 600 ? e.code : 500, { error: e instanceof Refuse ? e.message : 'Something went wrong. Try again.' }); else res.end();
  }
}).listen(process.env.PORT || 3000, () => console.log('Planner running, sharing ' + (db ? 'on' : 'off: attach a volume')));
process.on('SIGTERM', () => { db?.close(); process.exit(0); });
