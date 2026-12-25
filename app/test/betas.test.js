import test from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import { spawn } from 'node:child_process';
import { DatabaseSync } from 'node:sqlite';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { mailbox as fakeMail } from '../../tools/check/mailbox.mjs';

const HOST = 'homes.test', FOUNDER = 'f'.repeat(32);
async function boot(t, port, env = {}) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'homes-')), u = 'http://127.0.0.1:' + port;
  const p = spawn(process.execPath, [path.join(import.meta.dirname, '../server.js')], { env: { ...process.env, PORT: port, DATA_DIR: dir, SITE_HOST: HOST, NEIGHBOURS: 'on', ADDRESS_KEY: crypto.randomBytes(32).toString('base64'), FOUNDER_INVITE: FOUNDER, ...env } }); t.after(() => p.kill());
  for (let i = 0; i < 50; i++) { try { await fetch(u + '/health'); break; } catch { await new Promise(r => setTimeout(r, 100)); } }
  const phone = () => { let jar = ''; const c = async (m, q, body) => { const r = await fetch(u + '/api/home/' + q, { method: m, headers: { cookie: jar }, body: body && JSON.stringify(body) }), k = r.headers.get('set-cookie'); if (k) { c.set = k; jar = k.split(';')[0]; } return { s: r.status, j: await r.json() }; }; return c; };
  return { dir, u, phone };
}
// asks for a code, reads the email and types it
async function pass(m, c, mail, body, more) { const n = m.count(mail), q = await c('POST', 'mail', { mail, ...body }); return q.s === 200 ? c('POST', 'code', { ticket: q.j.ticket, code: await m.code(mail, n + 1), ...more }) : q; }
const NEW = { terms: 2, name: 'Mei', address: { unit: 152, storey: 7 } };
// the way through a group, founder or one-person link; `walk` is an emailed invitation, which needs no second code
const join = (m, c, name, invite) => pass(m, c, name.toLowerCase() + '@example.com', { invite }, { ...NEW, name }), walk = (c, invite, more) => c('POST', 'join', { ...NEW, name: 'Raj', invite, ...more });
async function mailbox(t) { const m = await fakeMail(); t.after(m.close); return m; }
const codeIn = m => m.text.match(/#b=([A-Z0-9-]+)/)[1], rows = a => { const db = new DatabaseSync(path.join(a.dir, 'plans.db')); try { return db.prepare('SELECT * FROM betas').all(); } finally { db.close(); } };

test('an emailed code lets one person straight in, once, and the address is wiped', async t => {
  const m = await mailbox(t), a = await boot(t, 4290, m.env), f = a.phone(); await join(m, f, 'Mei', FOUNDER);
  m.got.length = 0; assert.deepEqual((await f('POST', 'beta', { to: ' raj+home@example.com ' })).j, { ok: true, sure: true });
  const [e] = m.got; assert.deepEqual(e.to, ['raj+home@example.com']); assert.equal(e.h.authorization, 'Bearer re_test'); assert.ok(e.h['user-agent'] && e.h['idempotency-key']); assert.equal(e.from, 'Smart Home Picker <invite@homes.test>');
  const code = codeIn(e); assert.match(code, /^[A-HJKMNP-Z2-9]{4}(-[A-HJKMNP-Z2-9]{4}){2}$/); assert.ok(e.html.includes(`https://homes.test/#b=${code}`) && e.subject.startsWith('Mei '));
  const [row] = rows(a); assert.doesNotMatch(JSON.stringify(row) + Buffer.from(row.box).toString('latin1'), /raj|example/); assert.ok(!JSON.stringify(row).includes(code.replace(/-/g, '')));
  assert.equal((await f('GET', 'desk')).j.beta.open[0].to, 'raj+home@example.com');
  assert.equal((await a.phone()('POST', 'ask', { to: 'join', invite: code })).j.mail, 'ra•••@example.com');
  const raj = a.phone(), r = await walk(raj, code.toLowerCase().replace(/-/g, ' ')); assert.equal(r.s, 200); assert.equal(r.j.state, 'in'); assert.equal(r.j.play, true); assert.equal(r.j.founder, false); assert.equal(m.got.length, 1);
  assert.equal((await raj('GET', 'parcels')).s, 200); assert.equal((await walk(a.phone(), code)).s, 403); assert.equal((await pass(m, a.phone(), 'raj+home@example.com')).j.id, r.j.id);
  assert.equal(rows(a)[0].box, null); const { beta } = (await f('GET', 'desk')).j; assert.deepEqual([beta.open.length, beta.joined], [0, 1]);
});
test('two phones racing with one code: one gets in', async t => {
  const m = await mailbox(t), a = await boot(t, 4291, m.env), f = a.phone(); await join(m, f, 'Mei', FOUNDER); await f('POST', 'beta', { to: 'raj@example.com' }); const code = codeIn(m.got.at(-1));
  const r = await Promise.all([a.phone(), a.phone()].map(p => walk(p, code))); assert.deepEqual(r.map(x => x.s).sort(), [200, 403]);
});
test('another address than the invited one, and people who live here already', async t => {
  const m = await mailbox(t), a = await boot(t, 4298, m.env), f = a.phone(); await join(m, f, 'Mei', FOUNDER); const send = async to => { await f('POST', 'beta', { to }); return codeIn(m.got.at(-1)); };
  // the invitation went to one address, its reader wants to use another
  const c1 = await send('raj@example.com'), raj = a.phone(); assert.equal((await pass(m, raj, 'raj.home@example.com', { invite: c1 }, { ...NEW, name: 'Raj' })).j.play, true); assert.equal((await walk(a.phone(), c1)).s, 403);
  // an old invitation never opens a home that exists: that takes a fresh code
  const { invite } = (await f('POST', 'invite')).j, siti = a.phone(); assert.equal((await join(m, siti, 'Siti', invite)).j.state, 'waiting'); const c2 = await send('siti@example.com');
  assert.equal((await walk(a.phone(), c2)).s, 409); const r = await pass(m, a.phone(), 'siti@example.com', { invite: c2 }); assert.deepEqual([r.j.name, r.j.state, r.j.play], ['Siti', 'in', true]); assert.equal((await walk(a.phone(), c2)).s, 403);
  // a one-person link carries no address, so it asks for one
  const { code } = (await f('POST', 'beta', { link: true })).j; assert.equal((await f('POST', 'ask', { to: 'join', invite: code })).j.mail, null); assert.equal((await walk(a.phone(), code)).s, 400);
});
test('only the founder invites, and nobody guesses, reuses or outlives a code', async t => {
  const m = await mailbox(t), a = await boot(t, 4292, m.env), f = a.phone(); await join(m, f, 'Mei', FOUNDER); const { code } = (await f('POST', 'beta', { link: true })).j, raj = a.phone(); await join(m, raj, 'Raj', code); m.got.length = 0;
  assert.equal((await raj('POST', 'beta', { to: 'x@example.com' })).s, 404); assert.equal((await a.phone()('POST', 'beta', { link: true })).s, 401);
  for (const to of ['', 'x', 'a@b', 'a b@example.com', 'a@example.com\nBcc: c@example.com', 'a@example.com,b@example.com', '<a@example.com>', 'a..b@example.com', ['a@example.com'], null, 'a'.repeat(300) + '@example.com']) assert.equal((await f('POST', 'beta', { to })).s, 400, String(to));
  assert.equal(m.got.length, 0);
  // taken back, sent again, run out
  const gone = (await f('POST', 'beta', { link: true })).j.code; await f('POST', 'beta', { drop: (await f('GET', 'desk')).j.beta.open[0].id }); assert.equal((await walk(a.phone(), gone)).s, 403);
  await f('POST', 'beta', { to: 'siti@example.com' }); await f('POST', 'beta', { to: 'Siti@Example.com' }); let { open } = (await f('GET', 'desk')).j.beta; assert.equal(open.length, 1);
  assert.equal((await f('POST', 'beta', { again: open[0].id })).s, 200); const [c1, c2, c3] = m.got.map(codeIn); for (const c of [c1, c2]) assert.equal((await walk(a.phone(), c)).s, 403);
  const db = new DatabaseSync(path.join(a.dir, 'plans.db')); db.prepare('UPDATE betas SET until=1 WHERE used=0').run(); db.close(); assert.equal((await walk(a.phone(), c3)).s, 403);
  let last; for (let i = 0; i < 61; i++) last = await a.phone()('POST', 'ask', { to: 'join', invite: 'AAAA-AAAA-AAAA' }); assert.equal(last.s, 429);
});
test('a refused email leaves the earlier invitation alone; no answer keeps the new one', async t => {
  const m = await mailbox(t), a = await boot(t, 4293, m.env), f = a.phone(); await join(m, f, 'Mei', FOUNDER); m.got.length = 0; await f('POST', 'beta', { to: 'raj@example.com' });
  m.answer = [403, { name: 'validation_error', message: 'raj@example.com' }]; let r = await f('POST', 'beta', { to: 'raj@example.com' }); assert.equal(r.s, 502); assert.match(r.j.error, /domain/); assert.equal((await f('GET', 'desk')).j.beta.open.length, 1);
  m.answer = [429, { name: 'daily_quota_exceeded' }]; r = await f('POST', 'beta', { to: 'raj@example.com' }); assert.match(r.j.error, /used up/);
  assert.equal((await a.phone()('POST', 'ask', { to: 'join', invite: codeIn(m.got[0]) })).s, 200);
  m.answer = null; r = await f('POST', 'beta', { to: 'raj@example.com' }); assert.deepEqual(r.j, { ok: true, sure: false }); const { open } = (await f('GET', 'desk')).j.beta; assert.deepEqual([open.length, open[0].sent], [1, 0]);
  assert.equal((await a.phone()('POST', 'ask', { to: 'join', invite: codeIn(m.got.at(-1)) })).s, 200);
});
test('a resident can use a code too', async t => {
  const m = await mailbox(t), a = await boot(t, 4294, m.env), f = a.phone(); await join(m, f, 'Mei', FOUNDER);
  const raj = a.phone(), { invite } = (await f('POST', 'invite')).j; assert.equal((await join(m, raj, 'Raj', invite)).j.state, 'waiting');
  assert.equal((await raj('POST', 'redeem', { code: 'AAAA-AAAA-AAAA' })).s, 403); const { code } = (await f('POST', 'beta', { link: true })).j;
  assert.equal((await f('POST', 'redeem', { code })).s, 200); // the founder has everything already, so the code is not spent
  const r = await raj('POST', 'redeem', { code }); assert.deepEqual([r.j.state, r.j.play], ['in', true]); assert.equal((await raj('GET', 'me')).j.play, true); assert.equal((await a.phone()('POST', 'ask', { to: 'join', invite: code })).s, 403);
});
test('a code can never make a founder', async t => {
  const a = await boot(t, 4295, { FOUNDER_INVITE: '' }); assert.equal((await a.phone()('POST', 'ask', { to: 'join', invite: 'AAAA-AAAA-AAAA' })).s, 403); // no founder link at all
  const m = await mailbox(t), b = await boot(t, 4296, m.env), f = b.phone(); await join(m, f, 'Mei', FOUNDER); await f('POST', 'beta', { to: 'raj@example.com' }); const code = codeIn(m.got.at(-1)); await f('DELETE', 'me');
  const r = await walk(b.phone(), code); assert.equal(r.s, 200); assert.equal(r.j.founder, false);
});
test('the picture in the email may be shown by mail programs', async t => { const a = await boot(t, 4297), r = await fetch(a.u + '/mail.jpg'); assert.equal(r.status, 200); assert.equal(r.headers.get('content-type'), 'image/jpeg'); assert.equal(r.headers.get('cross-origin-resource-policy'), 'cross-origin'); assert.equal((await fetch(a.u + '/')).headers.get('cross-origin-resource-policy'), 'same-origin'); });
