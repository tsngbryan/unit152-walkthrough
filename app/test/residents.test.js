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
const join = async (c, key, invite, more = {}, o) => { const q = await c('POST', 'ask', { to: 'join', invite }); return q.s === 200 ? c('POST', 'join', { terms: 1, name: 'Mei', address: { unit: 152, storey: 7 }, passkey: key.make(q.j.challenge, o), ...more }) : q; };
const enter = async (c, key, o) => c('POST', 'enter', key.use((await c('POST', 'ask', { to: 'enter' })).j.challenge, o));

test('off unless switched on with a key', async t => {
  for (const [i, env] of [{ NEIGHBOURS: '' }, { ADDRESS_KEY: '' }].entries()) { const a = await boot(t, 4110 + i, env); assert.equal((await a.phone()('POST', 'ask', { to: 'enter' })).s, 404); assert.equal((await (await fetch(a.u + '/health')).json()).neighbours, false); }
});
test('joining needs an invite, the terms, a clean name and a real home', async t => {
  const a = await boot(t, 4112), c = a.phone(), k = chip();
  assert.equal((await join(c, k, 'x'.repeat(32))).s, 403); assert.equal((await join(c, k, FOUNDER, { terms: 0 })).s, 403);
  for (const name of ['Unit 152', 'x', '<b>hi</b>', 'a'.repeat(21), 5]) assert.equal((await join(c, k, FOUNDER, { name })).s, 400);
  for (const address of [{ unit: 152, storey: 29 }, { unit: 151, storey: 7 }, { unit: 146, storey: 1 }]) assert.equal((await join(c, k, FOUNDER, { address })).s, 400);
  for (const o of [{ origin: 'https://evil.test' }, { rp: 'evil.test' }, { flags: 1 }]) assert.equal((await join(c, k, FOUNDER, {}, o)).s, 400);
  const j = await join(c, k, FOUNDER); assert.equal(j.s, 200); assert.match(c.set, /^__Host-home=.{32}; Path=\/; Max-Age=\d+; Secure; HttpOnly; SameSite=Strict$/);
  assert.equal((await join(a.phone(), chip(), FOUNDER)).s, 403);
  const old = (await c('POST', 'invite')).j.invite, { invite } = (await c('POST', 'invite')).j; assert.equal((await join(a.phone(), chip(), old)).s, 403);
  assert.equal((await join(a.phone(), chip(), invite, { look: { hair: 'red' } })).s, 400); assert.equal((await join(a.phone(), chip(), invite, { look: { hair: 3 } })).j.state, 'waiting');
  const db = new DatabaseSync(path.join(a.dir, 'plans.db')), row = db.prepare('SELECT address, recovery FROM residents').get(); db.close();
  assert.doesNotMatch(Buffer.from(row.address).toString('latin1'), /152|storey/); assert.notEqual(row.recovery, j.j.recovery);
});
test('signing in on another phone, and refusing forged or replayed sign-ins', async t => {
  const a = await boot(t, 4113), k = chip(); await join(a.phone(), k, FOUNDER);
  const c = a.phone(); assert.equal((await c('GET', 'me')).s, 401); assert.deepEqual((({ id, ...o }) => o)((await enter(c, k)).j), { name: 'Mei', look: {}, door: 'closed', state: 'in', founder: true, play: true, address: { unit: 152, storey: 7 }, rev: 0 });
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
  { const m = (await c('POST', 'me', { name: 'Mei Ling', address: null })).j; assert.deepEqual([m.name, m.address, m.rev], ['Mei Ling', null, 1]); }
  const e = a.phone(), r = await e('POST', 'recover', { code: recovery }); assert.equal(r.s, 200); assert.notEqual(r.j.recovery, recovery);
  assert.equal((await c('GET', 'me')).s, 401); assert.equal((await enter(a.phone(), k)).s, 401); assert.equal((await e('POST', 'recover', { code: recovery })).s, 401);
  assert.equal((await e('DELETE', 'me')).s, 200); assert.equal((await e('GET', 'me')).s, 401);
  const db = new DatabaseSync(path.join(a.dir, 'plans.db')); for (const n of ['residents', 'passkeys', 'sessions', 'homes', 'friends', 'notes']) assert.equal(db.prepare('SELECT count(*) n FROM ' + n).get().n, 0); db.close();
});
test('homes stay private, messages come from the list, and abuse can be stopped', async t => {
  const a = await boot(t, 4115), mei = a.phone(), arif = a.phone(), tan = a.phone(), ka = chip(); await join(mei, chip(), FOUNDER); const { invite } = (await mei('POST', 'invite')).j;
  const A = (await join(arif, ka, invite, { name: 'Arif', address: { unit: 146, storey: 12 } })).j.id, T = (await join(tan, chip(), invite, { name: 'Uncle Tan' })).j.id, M = (await mei('GET', 'me')).j.id;
  assert.equal((await arif('POST', 'design', { rev: 0, design: { name: 'typed text', items: [{ t: 'bed' }] } })).s, 200);
  for (const r of [await arif('GET', 'neighbours'), await arif('POST', 'visit', { id: M })]) assert.equal(r.s, 403);
  assert.deepEqual((await mei('GET', 'neighbours')).j.neighbours, []); for (const id of [A, T]) assert.equal((await mei('POST', 'desk', { id, to: 'in' })).s, 200);
  for (const c of [arif, tan]) { assert.equal((await c('GET', 'desk')).s, 404); assert.equal((await c('POST', 'invite')).s, 404); assert.equal((await c('POST', 'desk', { id: M, to: 'banned' })).s, 404); }
  const visit = async c => (await c('POST', 'visit', { id: A }));
  // closed to everyone, the founder included, and to a friend while the door is closed
  assert.equal((await visit(mei)).s, 404); await tan('POST', 'knock', { id: A }); assert.equal((await visit(tan)).s, 404); await arif('POST', 'friend', { id: T, yes: true }); assert.equal((await visit(tan)).s, 404);
  assert.equal((await tan('GET', 'neighbours')).j.neighbours.find(n => n.id === A).open, false);
  { const { v } = (await tan('GET', 'neighbours')).j; assert.deepEqual((await tan('GET', 'neighbours?v=' + v)).j, { v, same: true, awake: [] }); assert.ok((await mei('GET', 'neighbours?v=' + v)).j.neighbours); await tan('POST', 'me', { door: 'closed' }); assert.ok((await tan('GET', 'neighbours?v=' + v)).j.neighbours); }
  await arif('POST', 'me', { door: 'some' }); const v = (await visit(tan)).j; assert.deepEqual(v.design, { items: [{ t: 'bed' }] }); assert.deepEqual(v.address, { unit: 146, storey: 12 }); assert.equal((await visit(mei)).s, 404);
  // the corridor marks a door only for a friend, and only while it is open; asking needs the game
  const doors = async c => (await c('GET', 'doors')); assert.equal((await doors(tan)).s, 404); await mei('POST', 'desk', { open: true });
  assert.deepEqual((await doors(tan)).j, { doors: [{ id: A, name: 'Arif', unit: 146, storey: 12 }] }); assert.deepEqual((await doors(mei)).j, { doors: [] });
  await arif('POST', 'me', { door: 'all' }); assert.deepEqual((await doors(mei)).j, { doors: [] }); assert.equal((await doors(tan)).j.doors.length, 1);
  await arif('POST', 'me', { door: 'closed' }); assert.deepEqual((await doors(tan)).j, { doors: [] }); await arif('POST', 'me', { door: 'some' });
  // a report from someone who cannot see the home carries no copy of it
  await mei('POST', 'report', { id: A, why: 1 }); assert.equal((await mei('GET', 'desk')).j.reports[0].design, null);
  await arif('POST', 'me', { door: 'all' }); assert.equal((await visit(mei)).j.address, null); assert.doesNotMatch(JSON.stringify((await mei('GET', 'neighbours')).j) + JSON.stringify((await mei('GET', 'desk')).j), /\b146\b|storey/);
  await tan('POST', 'report', { id: A, why: 0 }); assert.equal((await mei('GET', 'desk')).j.reports[0].design.items.length, 1);
  assert.equal((await tan('POST', 'say', { id: A, say: 2 })).s, 200); for (const say of ['hi', 99, -1, 1.5]) assert.equal((await tan('POST', 'say', { id: A, say })).s, 400);
  assert.deepEqual((await arif('GET', 'notes')).j.notes.map(n => [n.name, n.say]), [['Uncle Tan', 2]]);
  await arif('POST', 'block', { id: T }); assert.equal((await visit(tan)).s, 404); assert.deepEqual((await doors(tan)).j, { doors: [] }); assert.equal((await tan('POST', 'say', { id: A, say: 0 })).s, 404); assert.deepEqual((await arif('GET', 'notes')).j.notes, []); assert.equal((await tan('GET', 'neighbours')).j.neighbours.some(n => n.id === A), false);
  await mei('POST', 'desk', { id: A, to: 'banned' }); assert.equal((await arif('GET', 'me')).s, 401); assert.equal((await enter(a.phone(), ka)).s, 403); assert.equal((await visit(mei)).s, 404);
  const db = new DatabaseSync(path.join(a.dir, 'plans.db')); assert.doesNotMatch(Buffer.from(db.prepare('SELECT data FROM homes').get().data).toString('latin1'), /bed|typed/); db.close();
});
