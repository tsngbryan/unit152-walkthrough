import test from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import { spawn } from 'node:child_process';
import { DatabaseSync } from 'node:sqlite';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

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
const join = async (c, key, invite, more = {}, o) => { const q = await c('POST', 'ask', { to: 'join', invite }); return q.s === 200 ? c('POST', 'join', { adult: true, name: 'Mei', address: { unit: 152, storey: 7 }, passkey: key.make(q.j.challenge, o), ...more }) : q; };
const enter = async (c, key, o) => c('POST', 'enter', key.use((await c('POST', 'ask', { to: 'enter' })).j.challenge, o));

test('off unless switched on with a key', async t => {
  for (const [i, env] of [{ NEIGHBOURS: '' }, { ADDRESS_KEY: '' }].entries()) { const a = await boot(t, 4110 + i, env); assert.equal((await a.phone()('POST', 'ask', { to: 'enter' })).s, 404); assert.equal((await (await fetch(a.u + '/health')).json()).neighbours, false); }
});
test('joining needs an invite, an adult, a clean name and a real home', async t => {
  const a = await boot(t, 4112), c = a.phone(), k = chip();
  assert.equal((await join(c, k, 'x'.repeat(32))).s, 403); assert.equal((await join(c, k, FOUNDER, { adult: false })).s, 403);
  for (const name of ['Unit 152', 'x', '<b>hi</b>', 'a'.repeat(21), 5]) assert.equal((await join(c, k, FOUNDER, { name })).s, 400);
  for (const address of [{ unit: 152, storey: 29 }, { unit: 151, storey: 7 }, { unit: 146, storey: 1 }]) assert.equal((await join(c, k, FOUNDER, { address })).s, 400);
  for (const o of [{ origin: 'https://evil.test' }, { rp: 'evil.test' }, { flags: 1 }]) assert.equal((await join(c, k, FOUNDER, {}, o)).s, 400);
  const j = await join(c, k, FOUNDER); assert.equal(j.s, 200); assert.match(c.set, /^__Host-home=.{32}; Path=\/; Max-Age=\d+; Secure; HttpOnly; SameSite=Strict$/);
  assert.equal((await join(a.phone(), chip(), FOUNDER)).s, 403);
  const { invite } = (await c('POST', 'invite')).j, [x, y] = await Promise.all([join(a.phone(), chip(), invite), join(a.phone(), chip(), invite)]); assert.deepEqual([x.s, y.s].sort(), [200, 403]);
  for (let i = 0; i < 5; i++) assert.equal((await c('POST', 'invite')).s, 200); assert.equal((await c('POST', 'invite')).s, 429);
  const db = new DatabaseSync(path.join(a.dir, 'plans.db')), row = db.prepare('SELECT address, recovery FROM residents').get(); db.close();
  assert.doesNotMatch(Buffer.from(row.address).toString('latin1'), /152|storey/); assert.notEqual(row.recovery, j.j.recovery);
});
test('signing in on another phone, and refusing forged or replayed sign-ins', async t => {
  const a = await boot(t, 4113), k = chip(); await join(a.phone(), k, FOUNDER);
  const c = a.phone(); assert.equal((await c('GET', 'me')).s, 401); assert.deepEqual((await enter(c, k)).j, { name: 'Mei', address: { unit: 152, storey: 7 }, rev: 0 });
  assert.equal((await enter(a.phone(), k, { key: crypto.generateKeyPairSync('ec', { namedCurve: 'prime256v1' }).privateKey })).s, 401);
  assert.equal((await enter(a.phone(), k, { count: 1 })).s, 401); assert.equal((await enter(a.phone(), k, { origin: 'https://evil.test' })).s, 400); assert.equal((await enter(a.phone(), chip())).s, 401);
  const d = a.phone(), once = k.use((await d('POST', 'ask', { to: 'enter' })).j.challenge); assert.equal((await d('POST', 'enter', once)).s, 200); assert.equal((await d('POST', 'enter', once)).s, 400);
  const k2 = chip(), q = (await c('POST', 'ask', { to: 'add' })).j; assert.equal((await c('POST', 'add', { passkey: k2.make(q.challenge) })).s, 200); assert.equal((await enter(a.phone(), k2)).s, 200);
  await c('POST', 'leave'); assert.equal((await c('GET', 'me')).s, 401);
});
test('home design, recovery and deletion', async t => {
  const a = await boot(t, 4114), c = a.phone(), k = chip(), { recovery } = (await join(c, k, FOUNDER)).j, d = a.phone(); await enter(d, k);
  assert.deepEqual((await c('GET', 'design')).j, { rev: 0 }); assert.equal((await c('POST', 'design', { rev: 0, design: { name: 'Calm', items: [{ t: 'sofa' }] } })).j.rev, 1);
  assert.equal((await d('GET', 'design')).j.design.items[0].t, 'sofa'); assert.equal((await d('POST', 'design', { rev: 0, design: { items: [] } })).s, 409);
  assert.equal((await d('POST', 'design', { rev: 1, design: { items: 'no' } })).s, 400); assert.equal((await d('POST', 'design', { rev: 1, design: { items: [], x: 'x'.repeat(300_000) } })).s, 413);
  assert.deepEqual((await c('POST', 'me', { name: 'Mei Ling', address: null })).j, { name: 'Mei Ling', address: null, rev: 1 });
  const e = a.phone(), r = await e('POST', 'recover', { code: recovery }); assert.equal(r.s, 200); assert.notEqual(r.j.recovery, recovery);
  assert.equal((await c('GET', 'me')).s, 401); assert.equal((await enter(a.phone(), k)).s, 401); assert.equal((await e('POST', 'recover', { code: recovery })).s, 401);
  assert.equal((await e('DELETE', 'me')).s, 200); assert.equal((await e('GET', 'me')).s, 401);
  const db = new DatabaseSync(path.join(a.dir, 'plans.db')); for (const n of ['residents', 'passkeys', 'sessions', 'invites', 'homes']) assert.equal(db.prepare('SELECT count(*) n FROM ' + n).get().n, 0); db.close();
});
