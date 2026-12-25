import test from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import { spawn } from 'node:child_process';
import { DatabaseSync } from 'node:sqlite';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import http from 'node:http';

const HOST = 'homes.test', FOUNDER = 'f'.repeat(32), b64 = b => Buffer.from(b).toString('base64url'), sha = b => crypto.createHash('sha256').update(b).digest();
async function boot(t, port, env = {}) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'homes-')), u = 'http://127.0.0.1:' + port;
  const p = spawn(process.execPath, [path.join(import.meta.dirname, '../server.js')], { env: { ...process.env, PORT: port, DATA_DIR: dir, SITE_HOST: HOST, NEIGHBOURS: 'on', ADDRESS_KEY: crypto.randomBytes(32).toString('base64'), FOUNDER_INVITE: FOUNDER, ...env } }); t.after(() => p.kill());
  for (let i = 0; i < 50; i++) { try { await fetch(u + '/health'); break; } catch { await new Promise(r => setTimeout(r, 100)); } }
  const phone = () => { let jar = ''; const c = async (m, q, body) => { const r = await fetch(u + '/api/home/' + q, { method: m, headers: { cookie: jar }, body: body && JSON.stringify(body) }), k = r.headers.get('set-cookie'); if (k) { c.set = k; jar = k.split(';')[0]; } return { s: r.status, j: await r.json() }; }; return c; };
  return { dir, u, phone };
}
// a stand-in for the phone's passkey chip
function chip() {
  const { publicKey, privateKey } = crypto.generateKeyPairSync('ec', { namedCurve: 'prime256v1' }), id = crypto.randomBytes(20); let n = 0;
  const auth = (o, made) => { const h = Buffer.alloc(5); h[0] = (o.flags ?? 5) | (made ? 64 : 0); h.writeUInt32BE(o.count ?? ++n, 1); const l = Buffer.alloc(18); l.writeUInt16BE(id.length, 16); return Buffer.concat([sha(o.rp || HOST), h, ...(made ? [l, id, Buffer.from('cose')] : [])]); };
  const client = (type, challenge, o) => Buffer.from(JSON.stringify({ type, challenge, origin: o.origin || 'https://' + HOST }));
  return {
    make: (ch, o = {}) => ({ client: b64(client('webauthn.create', ch, o)), auth: b64(auth(o, true)), key: b64(publicKey.export({ type: 'spki', format: 'der' })) }),
    use: (ch, o = {}) => { const c = client('webauthn.get', ch, o), a = auth(o); return { id: b64(id), client: b64(c), auth: b64(a), sig: b64(crypto.sign('sha256', Buffer.concat([a, sha(c)]), o.key || privateKey)) }; },
  };
}
const join = async (c, key, invite, more = {}, o) => { const q = await c('POST', 'ask', { to: 'join', invite }); return q.s === 200 ? c('POST', 'join', { terms: 1, name: 'Mei', address: { unit: 152, storey: 7 }, passkey: key.make(q.j.challenge, o), ...more }) : q; };

// a stand-in for Resend that keeps what it was sent
async function mailbox(t) {
  const m = { got: [], answer: [200, { id: 'x' }] };
  const s = http.createServer(async (q, r) => { let b = ''; for await (const c of q) b += c; m.got.push({ h: q.headers, ...JSON.parse(b) }); if (!m.answer) return q.socket.destroy(); r.writeHead(m.answer[0]); r.end(JSON.stringify(m.answer[1])); });
  await new Promise(r => s.listen(0, '127.0.0.1', r)); t.after(() => s.close()); m.env = { resend_api_key: ' re_test\n', MAIL_URL: `http://127.0.0.1:${s.address().port}/` }; return m;
}
const codeIn = m => m.text.match(/#b=([A-Z0-9-]+)/)[1], rows = a => { const db = new DatabaseSync(path.join(a.dir, 'plans.db')); try { return db.prepare('SELECT * FROM betas').all(); } finally { db.close(); } };

test('an emailed code lets one person straight in, once, and the address is wiped', async t => {
  const m = await mailbox(t), a = await boot(t, 4290, m.env), f = a.phone(); await join(f, chip(), FOUNDER);
  assert.deepEqual((await f('POST', 'beta', { to: ' raj+home@example.com ' })).j, { ok: true, sure: true });
  const [e] = m.got; assert.deepEqual(e.to, ['raj+home@example.com']); assert.equal(e.h.authorization, 'Bearer re_test'); assert.ok(e.h['user-agent'] && e.h['idempotency-key']); assert.equal(e.from, 'Smart Home Picker <invite@homes.test>');
  const code = codeIn(e); assert.match(code, /^[A-HJKMNP-Z2-9]{4}(-[A-HJKMNP-Z2-9]{4}){2}$/); assert.ok(e.html.includes(`https://homes.test/#b=${code}`) && e.subject.startsWith('Mei '));
  const [row] = rows(a); assert.doesNotMatch(JSON.stringify(row) + Buffer.from(row.box).toString('latin1'), /raj|example/); assert.ok(!JSON.stringify(row).includes(code.replace(/-/g, '')));
  assert.equal((await f('GET', 'desk')).j.beta.open[0].to, 'raj+home@example.com');
  const raj = a.phone(), r = await join(raj, chip(), code.toLowerCase().replace(/-/g, ' '), { name: 'Raj' }); assert.equal(r.s, 200); assert.equal(r.j.state, 'in'); assert.equal(r.j.play, true); assert.equal(r.j.founder, false);
  assert.equal((await raj('GET', 'parcels')).s, 200); assert.equal((await join(a.phone(), chip(), code)).s, 403);
  assert.equal(rows(a)[0].box, null); const { beta } = (await f('GET', 'desk')).j; assert.deepEqual([beta.open.length, beta.joined], [0, 1]);
});
test('two phones racing with one code: one gets in', async t => {
  const a = await boot(t, 4291), f = a.phone(); await join(f, chip(), FOUNDER); const { code } = (await f('POST', 'beta', { link: true })).j;
  const P = [a.phone(), a.phone()], K = [chip(), chip()], q = await Promise.all(P.map(p => p('POST', 'ask', { to: 'join', invite: code })));
  const r = await Promise.all(P.map((p, i) => p('POST', 'join', { terms: 1, name: 'Raj', address: null, passkey: K[i].make(q[i].j.challenge) }))); assert.deepEqual(r.map(x => x.s).sort(), [200, 403]);
});
test('only the founder invites, and nobody guesses, reuses or outlives a code', async t => {
  const m = await mailbox(t), a = await boot(t, 4292, m.env), f = a.phone(); await join(f, chip(), FOUNDER); const { code } = (await f('POST', 'beta', { link: true })).j, raj = a.phone(); await join(raj, chip(), code, { name: 'Raj' });
  assert.equal((await raj('POST', 'beta', { to: 'x@example.com' })).s, 404); assert.equal((await a.phone()('POST', 'beta', { link: true })).s, 401);
  for (const to of ['', 'x', 'a@b', 'a b@example.com', 'a@example.com\nBcc: c@example.com', 'a@example.com,b@example.com', '<a@example.com>', 'a..b@example.com', ['a@example.com'], null, 'a'.repeat(300) + '@example.com']) assert.equal((await f('POST', 'beta', { to })).s, 400, String(to));
  assert.equal(m.got.length, 0);
  // taken back, sent again, run out
  const gone = (await f('POST', 'beta', { link: true })).j.code; await f('POST', 'beta', { drop: (await f('GET', 'desk')).j.beta.open[0].id }); assert.equal((await join(a.phone(), chip(), gone)).s, 403);
  await f('POST', 'beta', { to: 'siti@example.com' }); await f('POST', 'beta', { to: 'Siti@Example.com' }); let { open } = (await f('GET', 'desk')).j.beta; assert.equal(open.length, 1);
  assert.equal((await f('POST', 'beta', { again: open[0].id })).s, 200); const [c1, c2, c3] = m.got.map(codeIn); for (const c of [c1, c2]) assert.equal((await join(a.phone(), chip(), c)).s, 403);
  const db = new DatabaseSync(path.join(a.dir, 'plans.db')); db.prepare('UPDATE betas SET until=1 WHERE used=0').run(); db.close(); assert.equal((await join(a.phone(), chip(), c3)).s, 403);
  let last; for (let i = 0; i < 61; i++) last = await a.phone()('POST', 'ask', { to: 'join', invite: 'AAAA-AAAA-AAAA' }); assert.equal(last.s, 429);
});
test('a refused email leaves the earlier invitation alone; no answer keeps the new one', async t => {
  const m = await mailbox(t), a = await boot(t, 4293, m.env), f = a.phone(); await join(f, chip(), FOUNDER); await f('POST', 'beta', { to: 'raj@example.com' });
  m.answer = [403, { name: 'validation_error', message: 'raj@example.com' }]; let r = await f('POST', 'beta', { to: 'raj@example.com' }); assert.equal(r.s, 502); assert.match(r.j.error, /domain/); assert.equal((await f('GET', 'desk')).j.beta.open.length, 1);
  m.answer = [429, { name: 'daily_quota_exceeded' }]; r = await f('POST', 'beta', { to: 'raj@example.com' }); assert.match(r.j.error, /used up/);
  assert.equal((await a.phone()('POST', 'ask', { to: 'join', invite: codeIn(m.got[0]) })).s, 200);
  m.answer = null; r = await f('POST', 'beta', { to: 'raj@example.com' }); assert.deepEqual(r.j, { ok: true, sure: false }); const { open } = (await f('GET', 'desk')).j.beta; assert.deepEqual([open.length, open[0].sent], [1, 0]);
  assert.equal((await a.phone()('POST', 'ask', { to: 'join', invite: codeIn(m.got.at(-1)) })).s, 200);
});
test('without a mail key links still work, and a resident can use a code too', async t => {
  const a = await boot(t, 4294), f = a.phone(); await join(f, chip(), FOUNDER); assert.equal((await f('POST', 'beta', { to: 'raj@example.com' })).s, 503); assert.equal((await f('GET', 'desk')).j.beta.mail, false);
  const raj = a.phone(), { invite } = (await f('POST', 'invite')).j; assert.equal((await join(raj, chip(), invite, { name: 'Raj' })).j.state, 'waiting');
  assert.equal((await raj('POST', 'redeem', { code: 'AAAA-AAAA-AAAA' })).s, 403); const { code } = (await f('POST', 'beta', { link: true })).j;
  assert.equal((await f('POST', 'redeem', { code })).s, 200); // the founder has everything already, so the code is not spent
  const r = await raj('POST', 'redeem', { code }); assert.deepEqual([r.j.state, r.j.play], ['in', true]); assert.equal((await raj('GET', 'me')).j.play, true); assert.equal((await a.phone()('POST', 'ask', { to: 'join', invite: code })).s, 403);
});
test('a code can never make a founder', async t => {
  const a = await boot(t, 4295, { FOUNDER_INVITE: '' }), db = new DatabaseSync(path.join(a.dir, 'plans.db')); db.close(); // no founder link at all
  assert.equal((await a.phone()('POST', 'ask', { to: 'join', invite: 'AAAA-AAAA-AAAA' })).s, 403);
  const b = await boot(t, 4296), f = b.phone(); await join(f, chip(), FOUNDER); const { code } = (await f('POST', 'beta', { link: true })).j; await f('DELETE', 'me');
  const r = await join(b.phone(), chip(), code); assert.equal(r.s, 200); assert.equal(r.j.founder, false);
});
test('the picture in the email may be shown by mail programs', async t => { const a = await boot(t, 4297), r = await fetch(a.u + '/mail.jpg'); assert.equal(r.status, 200); assert.equal(r.headers.get('content-type'), 'image/jpeg'); assert.equal(r.headers.get('cross-origin-resource-policy'), 'cross-origin'); assert.equal((await fetch(a.u + '/')).headers.get('cross-origin-resource-policy'), 'same-origin'); });
