import test from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import { spawn } from 'node:child_process';
import { DatabaseSync } from 'node:sqlite';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { mailbox } from '../../tools/check/mailbox.mjs';

const HOST = 'homes.test', FOUNDER = 'f'.repeat(32), b64 = b => Buffer.from(b).toString('base64url'), sha = b => crypto.createHash('sha256').update(b).digest();
async function boot(t, port, env = {}) {
  const box = await mailbox(); t.after(box.close); const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'homes-')), u = 'http://127.0.0.1:' + port;
  const p = spawn(process.execPath, [path.join(import.meta.dirname, '../server.js')], { env: { ...process.env, PORT: port, DATA_DIR: dir, SITE_HOST: HOST, NEIGHBOURS: 'on', ADDRESS_KEY: crypto.randomBytes(32).toString('base64'), FOUNDER_INVITE: FOUNDER, ...box.env, ...env } }); t.after(() => p.kill());
  for (let i = 0; i < 50; i++) { try { await fetch(u + '/health'); break; } catch { await new Promise(r => setTimeout(r, 100)); } }
  let n = 0; const phone = (ip = '10.0.0.' + ++n) => { let jar = ''; const c = async (m, q, body) => { const r = await fetch(u + '/api/home/' + q, { method: m, headers: { cookie: jar, 'x-real-ip': ip }, body: body && JSON.stringify(body) }), k = r.headers.get('set-cookie'); if (k) { c.set = k; jar = k.split(';')[0]; } return { s: r.status, j: await r.json() }; }; return c; };
  const sql = (q, ...v) => { const db = new DatabaseSync(path.join(dir, 'plans.db')); try { return /^select/i.test(q) ? db.prepare(q).all(...v) : db.prepare(q).run(...v); } finally { db.close(); } };
  return { dir, u, phone, box, sql };
}
// a passkey from before email codes, put straight into the database
function chip(a, resident) {
  const { publicKey, privateKey } = crypto.generateKeyPairSync('ec', { namedCurve: 'prime256v1' }), id = crypto.randomBytes(20); let n = 0;
  a.sql('INSERT INTO passkeys VALUES(?,?,?,?)', b64(id), resident, publicKey.export({ type: 'spki', format: 'der' }), 0);
  return (ch, o = {}) => { const h = Buffer.alloc(5); h[0] = o.flags ?? 5; h.writeUInt32BE(o.count ?? ++n, 1); const c = Buffer.from(JSON.stringify({ type: 'webauthn.get', challenge: ch, origin: o.origin || 'https://' + HOST })), au = Buffer.concat([sha(o.rp || HOST), h]); return { id: b64(id), client: b64(c), auth: b64(au), sig: b64(crypto.sign('sha256', Buffer.concat([au, sha(c)]), o.key || privateKey)) }; };
}
// asks for a code, reads the email and types it
async function pass(a, c, mail, body, more) { const n = a.box.count(mail), q = await c('POST', 'mail', { mail, ...body }); return q.s === 200 ? c('POST', 'code', { ticket: q.j.ticket, code: await a.box.code(mail, n + 1), ...more }) : q; }
const NEW = { terms: 3, name: 'Mei', address: { unit: 152, storey: 7 } };
const join = (a, c, mail, invite, more = {}) => pass(a, c, mail, { invite }, { ...NEW, ...more }), enter = (a, c, mail) => pass(a, c, mail);
const not = c => c === '000000' ? '111111' : '000000', wait = ms => new Promise(r => setTimeout(r, ms));

test('off unless switched on with a key', async t => {
  for (const [i, env] of [{ NEIGHBOURS: '' }, { ADDRESS_KEY: '' }].entries()) { const a = await boot(t, 4110 + i, env); assert.equal((await a.phone()('POST', 'ask', { to: 'enter' })).s, 404); assert.equal((await (await fetch(a.u + '/health')).json()).neighbours, false); }
});
test('joining needs the terms, a clean name and a real home', async t => {
  const a = await boot(t, 4112), c = a.phone();
  assert.equal((await join(a, c, 'mei@example.com', 'mei')).s, 403); for (const mail of ['', 'mei', 'a@b.com\nBcc: c@d.com', null, ['a@b.com']]) assert.equal((await c('POST', 'mail', { mail, invite: FOUNDER })).s, 400);
  // a mistake in the form does not cost the code
  const { ticket } = (await c('POST', 'mail', { mail: ' Mei@Example.com ', invite: FOUNDER })).j, code = await a.box.code('mei@example.com'), go = more => c('POST', 'code', { ticket, code, ...NEW, ...more });
  assert.equal((await go({ terms: 2 })).s, 403); assert.equal((await go({ name: 'Unit 152' })).s, 400); assert.equal((await go({ address: { unit: 152, storey: 29 } })).s, 400);
  const j = await go(); assert.equal(j.s, 200); assert.equal(j.j.founder, true); assert.equal(j.j.mail, 'M•••@Example.com'); assert.match(c.set, /^__Host-home=.{32}; Path=\/; Max-Age=31536000; Secure; HttpOnly; SameSite=Strict$/);
  assert.equal((await join(a, a.phone(), 'raj@example.com', FOUNDER)).s, 403);
  const invite = 'open';
  for (const [i, bad] of [{ name: 'x' }, { name: '<b>hi</b>' }, { name: 'a'.repeat(21) }, { name: 5 }, { address: { unit: 151, storey: 7 } }, { address: { unit: 146, storey: 1 } }, { look: { hair: 'red' } }].entries()) assert.equal((await join(a, a.phone(), `bad${i}@example.com`, invite, bad)).s, 400);
  assert.equal((await join(a, a.phone(), 'raj@example.com', invite, { look: { hair: 3 } })).j.state, 'in');
  const all = fs.readdirSync(a.dir).filter(f => f.startsWith('plans.db')).map(f => fs.readFileSync(path.join(a.dir, f), 'latin1')).join(''); assert.doesNotMatch(all, /example\.com|storey/i); assert.ok(!all.includes(code));
});
test('two people with the founder link: one becomes the founder', async t => {
  const a = await boot(t, 4116), P = ['mei', 'raj'].map(n => [a.phone(), n + '@example.com']), T = []; for (const [c, mail] of P) T.push((await c('POST', 'mail', { mail, invite: FOUNDER })).j.ticket);
  const r = await Promise.all(P.map(async ([c, mail], i) => c('POST', 'code', { ticket: T[i], code: await a.box.code(mail), ...NEW }))); assert.deepEqual(r.map(x => x.s).sort(), [200, 403]);
});
test('signing in on another phone with the emailed code', async t => {
  const a = await boot(t, 4113); await join(a, a.phone(), 'mei@example.com', FOUNDER);
  const c = a.phone(); assert.equal((await c('GET', 'me')).s, 401); assert.deepEqual((({ id, ...o }) => o)((await enter(a, c, 'MEI@example.com')).j), { name: 'Mei', look: {}, door: 'closed', state: 'in', founder: true, play: true, address: { unit: 152, storey: 7 }, mail: 'm•••@example.com', rev: 0 });
  // once, for one browser, in ten minutes, five tries
  const n = a.box.count('mei@example.com'), d = a.phone(), ask = async () => (await d('POST', 'mail', { mail: 'mei@example.com' })).j.ticket, t1 = await ask(), c1 = await a.box.code('mei@example.com', n + 1), t2 = await ask(), c2 = await a.box.code('mei@example.com', n + 2);
  assert.equal((await d('POST', 'code', { ticket: t1, code: c1 === c2 ? not(c2) : c2 })).s, 400); assert.equal((await d('POST', 'code', { ticket: t1, code: c1 })).s, 200); assert.equal((await d('POST', 'code', { ticket: t1, code: c1 })).s, 410);
  for (let i = 0; i < 4; i++) assert.equal((await d('POST', 'code', { ticket: t2, code: not(c2) })).s, 400); assert.equal((await d('POST', 'code', { ticket: t2, code: not(c2) })).s, 410); assert.equal((await d('POST', 'code', { ticket: t2, code: c2 })).s, 410);
  const t3 = await ask(), c3 = await a.box.code('mei@example.com', n + 3); a.sql('UPDATE mailcodes SET until=1 WHERE until>1'); assert.equal((await d('POST', 'code', { ticket: t3, code: c3 })).s, 410);
  for (const bad of [{}, { ticket: 5, code: 5 }, { ticket: 'x'.repeat(32), code: '123456' }]) assert.equal((await d('POST', 'code', bad)).s, 410);
  await c('POST', 'leave', {}); assert.equal((await c('GET', 'me')).s, 401);
});
test('nobody learns whether an address has a home here, and an address cannot be flooded', async t => {
  const a = await boot(t, 4117); await join(a, a.phone(), 'mei@example.com', FOUNDER); const c = a.phone(), before = a.box.got.length;
  const yes = await c('POST', 'mail', { mail: 'mei@example.com' }), no = await c('POST', 'mail', { mail: 'nobody@example.com' }); assert.deepEqual([yes.s, Object.keys(yes.j)], [no.s, Object.keys(no.j)]);
  await a.box.code('mei@example.com', 2); await wait(300); assert.equal(a.box.got.length, before + 1); assert.equal(a.box.count('nobody@example.com'), 0);
  // every guess for a stranger's address fails in the same words
  const w1 = await c('POST', 'code', { ticket: yes.j.ticket, code: not(await a.box.code('mei@example.com', 2)) }), w2 = await c('POST', 'code', { ticket: no.j.ticket, code: '000000' }); assert.deepEqual(w1, w2);
  const tries = async mail => { const s = []; for (let i = 0; i < 5; i++) s.push((await c('POST', 'mail', { mail })).s); return s; }; assert.deepEqual(await tries('mei@example.com'), await tries('nobody@example.com')); assert.equal((await c('POST', 'mail', { mail: 'nobody@example.com' })).s, 429);
  // ten a day for one address, wherever they are asked from
  a.sql("INSERT INTO mailcodes SELECT id||'x'||value, kind, who, invite, mark, code, NULL, at, until, 5, sent FROM mailcodes, (SELECT 1 value UNION SELECT 2 UNION SELECT 3) WHERE mark=(SELECT mark FROM mails)");
  const r = await fetch(a.u + '/api/home/mail', { method: 'POST', headers: { 'x-real-ip': '9.9.9.9' }, body: JSON.stringify({ mail: 'mei@example.com' }) }); assert.equal(r.status, 429);
});
test('newcomers leave emails over for people who live here', async t => {
  const a = await boot(t, 4118, { MAIL_DAY: 5 }), c = a.phone(); await join(a, c, 'mei@example.com', FOUNDER); const invite = 'open';
  for (const n of ['a', 'b', 'c']) assert.equal((await a.phone()('POST', 'mail', { mail: n + '@example.com', invite })).s, 200);
  assert.equal((await a.phone()('POST', 'mail', { mail: 'd@example.com', invite })).s, 429); assert.equal((await enter(a, a.phone(), 'mei@example.com')).s, 200);
});
test('when the email service is down everyone hears it, and health says so', async t => {
  const a = await boot(t, 4119, { MAIL_CHECK: 'on' }), c = a.phone(), health = async () => (await (await fetch(a.u + '/health')).json()).mail; await wait(300);
  assert.deepEqual(a.box.got.map(e => e.to[0]), ['delivered@resend.dev']); assert.equal(await health(), true); await join(a, c, 'mei@example.com', FOUNDER);
  a.box.answer = [403, { name: 'validation_error' }]; assert.equal((await a.phone()('POST', 'mail', { mail: 'mei@example.com' })).s, 200); await wait(300); assert.equal(await health(), false);
  for (const mail of ['mei@example.com', 'nobody@example.com']) assert.equal((await a.phone()('POST', 'mail', { mail })).s, 503);
  const b = await boot(t, 4120, { RESEND_API_KEY: '' }); assert.equal((await b.phone()('POST', 'mail', { mail: 'mei@example.com', invite: FOUNDER })).s, 503);
});
test('a busy second at the email service only delays a code', async t => {
  const a = await boot(t, 4121); a.box.answer = [429, { name: 'rate_limit_exceeded' }]; const c = a.phone(), { ticket } = (await c('POST', 'mail', { mail: 'mei@example.com', invite: FOUNDER })).j; await a.box.code('mei@example.com'); a.box.answer = [200, {}];
  await a.box.code('mei@example.com', 2); const [x, y] = a.box.got; assert.deepEqual([x.subject, x.h['idempotency-key']], [y.subject, y.h['idempotency-key']]); assert.equal((await c('POST', 'code', { ticket, code: x.subject.slice(0, 6), ...NEW })).s, 200);
});
test('changing the address, and signing out other phones', async t => {
  const a = await boot(t, 4122), c = a.phone(), d = a.phone(), raj = a.phone(); await join(a, c, 'mei@example.com', FOUNDER); await enter(a, d, 'mei@example.com'); const invite = 'open'; await join(a, raj, 'raj@example.com', invite, { name: 'Raj' });
  assert.equal((await a.phone()('POST', 'mail', { mail: 'x@example.com', add: true })).s, 401); assert.equal((await pass(a, c, 'raj@example.com', { add: true })).s, 409);
  // a code asked for by one account is no use to another
  const q = (await raj('POST', 'mail', { mail: 'mei2@example.com', add: true })).j; assert.equal((await c('POST', 'code', { ticket: q.ticket, code: await a.box.code('mei2@example.com') })).s, 403);
  assert.equal((await pass(a, c, 'mei.new@example.com', { add: true })).j.mail, 'me•••@example.com'); await wait(200); assert.match(a.box.got.at(-1).subject, /changed/); assert.deepEqual(a.box.got.at(-1).to, ['mei@example.com']);
  assert.equal((await enter(a, a.phone(), 'mei.new@example.com')).s, 200); const n = a.box.count('mei@example.com'); await a.phone()('POST', 'mail', { mail: 'mei@example.com' }); await wait(200); assert.equal(a.box.count('mei@example.com'), n);
  assert.equal((await c('POST', 'leave', { others: true })).j.n, 2); assert.equal((await c('GET', 'me')).s, 200); assert.equal((await d('GET', 'me')).s, 401);
});
test('a phone in use stays signed in', async t => {
  const a = await boot(t, 4123), c = a.phone(); await join(a, c, 'mei@example.com', FOUNDER); c.set = ''; await c('GET', 'me'); assert.equal(c.set, '');
  a.sql('UPDATE sessions SET until=?', Date.now() + 100 * 864e5); await c('GET', 'me'); assert.match(c.set, /Max-Age=31536000/); assert.ok(a.sql('SELECT until FROM sessions')[0].until > Date.now() + 364 * 864e5);
  a.sql('UPDATE sessions SET until=1'); assert.equal((await c('GET', 'me')).s, 401);
});
test('someone who joined with a passkey still gets in, then moves to email', async t => {
  const a = await boot(t, 4124), c = a.phone(), id = (await join(a, c, 'mei@example.com', FOUNDER)).j.id; a.sql('DELETE FROM mails'); a.sql('DELETE FROM sessions'); const code = 'r'.repeat(32); a.sql('UPDATE residents SET recovery=?, terms=1', crypto.createHash('sha256').update(code).digest('hex'));
  const key = chip(a, id), use = async (p, o) => p('POST', 'enter', key((await p('POST', 'ask', { to: 'enter' })).j.challenge, o)); assert.equal((await a.phone()('POST', 'mail', { mail: 'mei@example.com' })).j.old, true);
  assert.equal((await use(c)).j.mail, null); for (const o of [{ key: crypto.generateKeyPairSync('ec', { namedCurve: 'prime256v1' }).privateKey }, { count: 1 }]) assert.equal((await use(a.phone(), o)).s, 401); for (const o of [{ origin: 'https://evil.test' }, { rp: 'evil.test' }, { flags: 1 }]) assert.equal((await use(a.phone(), o)).s, 400);
  const d = a.phone(), once = key((await d('POST', 'ask', { to: 'enter' })).j.challenge); assert.equal((await d('POST', 'enter', once)).s, 200); assert.equal((await d('POST', 'enter', once)).s, 400);
  const e = a.phone(); assert.equal((await e('POST', 'recover', { code })).s, 200); assert.equal((await c('GET', 'me')).s, 401);
  assert.equal((await pass(a, e, 'mei@example.com', { add: true })).j.mail, 'm•••@example.com'); assert.equal((await use(a.phone())).s, 401); assert.equal((await a.phone()('POST', 'recover', { code })).s, 401); assert.equal((await enter(a, a.phone(), 'mei@example.com')).j.id, id);
});
test('home design and deletion', async t => {
  const a = await boot(t, 4114), c = a.phone(), d = a.phone(); await join(a, c, 'mei@example.com', FOUNDER); await enter(a, d, 'mei@example.com');
  assert.deepEqual((await c('GET', 'design')).j, { rev: 0 }); assert.equal((await c('POST', 'design', { rev: 0, design: { name: 'Calm', items: [{ t: 'sofa' }] } })).j.rev, 1);
  assert.equal((await d('GET', 'design')).j.design.items[0].t, 'sofa'); assert.equal((await d('POST', 'design', { rev: 0, design: { items: [] } })).s, 409);
  assert.equal((await d('POST', 'design', { rev: 1, design: { items: 'no' } })).s, 400); assert.equal((await d('POST', 'design', { rev: 1, design: { items: [], x: 'x'.repeat(300_000) } })).s, 413);
  { const m = (await c('POST', 'me', { name: 'Mei Ling', address: null })).j; assert.deepEqual([m.name, m.address, m.rev], ['Mei Ling', null, 1]); }
  assert.equal((await d('DELETE', 'me')).s, 200); assert.equal((await c('GET', 'me')).s, 401); for (const n of ['residents', 'mails', 'passkeys', 'sessions', 'homes', 'friends', 'notes']) assert.equal(a.sql('SELECT count(*) n FROM ' + n)[0].n, 0);
  assert.equal(a.sql('SELECT count(*) n FROM mailcodes WHERE box IS NOT NULL')[0].n, 0);
});
test('saves follow the account, never change, and stay with their owner', async t => {
  const a = await boot(t, 4139), c = a.phone(), d = a.phone(), save = { name: 'Cosy', items: [{ t: 'sofa', x: 1, z: 1 }], pic: 'data:image/jpeg;base64,AAAA' };
  assert.equal((await c('GET', 'saves?h=4')).s, 401); await join(a, c, 'mei@example.com', FOUNDER); const invite = 'open'; await join(a, d, 'raj@example.com', invite);
  assert.equal((await c('POST', 'saves', { id: 'i1abcdef', h: 4, save })).s, 200); await c('POST', 'saves', { id: 'i1abcdef', h: 4, save: { ...save, name: 'Other' } });
  assert.deepEqual((await c('GET', 'saves?h=4')).j.ids, ['i1abcdef']); assert.deepEqual((await c('GET', 'saves?h=3')).j.ids, []); assert.deepEqual((await c('GET', 'saves?id=i1abcdef')).j.save, save);
  assert.equal((await d('GET', 'saves?id=i1abcdef')).s, 404); await d('POST', 'saves', { drop: 'i1abcdef' }); assert.equal((await c('GET', 'saves?h=4')).j.ids.length, 1);
  for (const bad of [{ id: '../x', h: 4, save }, { id: 'i1abcdeg', h: 5, save }, { id: 'i1abcdeg', h: 4, save: {} }, { id: 'i1abcdeg', h: 4 }]) assert.equal((await c('POST', 'saves', bad)).s, 400);
  for (let i = 0; i < 39; i++) assert.equal((await c('POST', 'saves', { id: 'many' + i, h: 3, save })).s, 200); assert.equal((await c('POST', 'saves', { id: 'onemore', h: 4, save })).s, 409);
  await c('POST', 'saves', { drop: 'i1abcdef' }); assert.equal((await c('GET', 'saves?id=i1abcdef')).s, 404); await c('DELETE', 'me'); assert.equal(a.sql('SELECT count(*) n FROM saves')[0].n, 0);
});
test('homes stay private, messages come from the list, and abuse can be stopped', async t => {
  const a = await boot(t, 4115), mei = a.phone(), arif = a.phone(), tan = a.phone(); await join(a, mei, 'mei@example.com', FOUNDER); const invite = 'open';
  const A = (await join(a, arif, 'arif@example.com', invite, { name: 'Arif', address: { unit: 146, storey: 12 } })).j.id, T = (await join(a, tan, 'tan@example.com', invite, { name: 'Uncle Tan' })).j.id, M = (await mei('GET', 'me')).j.id;
  assert.equal((await arif('POST', 'design', { rev: 0, design: { name: 'typed text', items: [{ t: 'bed' }] } })).s, 200);
  assert.equal((await mei('GET', 'neighbours')).j.neighbours.length, 2); assert.equal((await arif('POST', 'visit', { id: M })).s, 404);
  for (const c of [arif, tan]) { assert.equal((await c('GET', 'desk')).s, 404); assert.equal((await c('POST', 'desk', { id: M, to: 'banned' })).s, 404); }
  const visit = async c => (await c('POST', 'visit', { id: A }));
  // closed to everyone, the founder included, and to a friend while the door is closed
  assert.equal((await visit(mei)).s, 404); await tan('POST', 'knock', { id: A }); assert.equal((await visit(tan)).s, 404); await arif('POST', 'friend', { id: T, yes: true }); assert.equal((await visit(tan)).s, 404);
  assert.equal((await tan('GET', 'neighbours')).j.neighbours.find(n => n.id === A).open, false);
  { const { v } = (await tan('GET', 'neighbours')).j; assert.deepEqual((await tan('GET', 'neighbours?v=' + v)).j, { v, same: true, awake: [] }); assert.ok((await mei('GET', 'neighbours?v=' + v)).j.neighbours); await tan('POST', 'me', { door: 'closed' }); assert.ok((await tan('GET', 'neighbours?v=' + v)).j.neighbours); }
  await arif('POST', 'me', { door: 'some' }); const v = (await visit(tan)).j; assert.deepEqual(v.design, { items: [{ t: 'bed' }] }); assert.deepEqual(v.address, { unit: 146, storey: 12 }); assert.equal((await visit(mei)).s, 404);
  // the corridor marks a door only for a friend, and only while it is open; asking needs the game
  const doors = async c => (await c('GET', 'doors')); await mei('POST', 'desk', { open: false }); assert.equal((await doors(tan)).s, 404); await mei('POST', 'desk', { open: true });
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
  await mei('POST', 'desk', { id: A, to: 'banned' }); assert.equal((await arif('GET', 'me')).s, 401); for (const mail of ['arif@example.com', 'Arif+2@example.com']) assert.equal((await join(a, a.phone(), mail, invite)).s, 403); assert.equal((await enter(a, a.phone(), 'arif@example.com')).s, 403); assert.equal((await visit(mei)).s, 404);
  const db = new DatabaseSync(path.join(a.dir, 'plans.db')); assert.doesNotMatch(Buffer.from(db.prepare('SELECT data FROM homes').get().data).toString('latin1'), /bed|typed/); db.close();
});
test('the founder link works however many have joined, once, also for somebody who lives here', async t => {
  const a = await boot(t, 4125), raj = a.phone(), mei = a.phone(); assert.deepEqual((({ founder, state, play, door }) => ({ founder, state, play, door }))((await join(a, raj, 'raj@example.com', 'open')).j), { founder: false, state: 'in', play: true, door: 'closed' });
  await join(a, mei, 'mei@example.com', 'x'.repeat(32)); assert.equal((await mei('GET', 'desk')).s, 404); assert.equal((await mei('POST', 'redeem', { code: 'x'.repeat(32) })).j.founder, false);
  assert.equal((await mei('POST', 'redeem', { code: FOUNDER })).j.founder, true); assert.equal((await mei('GET', 'desk')).s, 200); assert.equal((await raj('POST', 'redeem', { code: FOUNDER })).s, 403); assert.equal((await raj('GET', 'me')).j.founder, false);
  const b = await boot(t, 4126), siti = b.phone(); await join(b, siti, 'siti@example.com', 'open'); assert.equal((await join(b, b.phone(), 'siti@example.com', FOUNDER)).j.founder, true); assert.equal((await join(b, b.phone(), 'tan@example.com', FOUNDER)).s, 403);
  // it does not wait for the newcomers' share of the emails
  const c = await boot(t, 4127, { MAIL_DAY: 5 }); for (const n of ['a', 'b', 'c']) await c.phone()('POST', 'mail', { mail: n + '@example.com', invite: 'open' }); assert.equal((await join(c, c.phone(), 'mei@example.com', FOUNDER)).j.founder, true);
});
test('one mailbox has one home, and one connection cannot take everybody\'s emails', async t => {
  const a = await boot(t, 4128), c = a.phone(); await join(a, c, 'mei.tan@gmail.com', 'open'); for (const mail of ['meitan@gmail.com', 'mei.tan+2@googlemail.com']) assert.equal((await join(a, a.phone(), mail, 'open')).s, 409);
  const raj = a.phone(); await join(a, raj, 'raj.k@example.com', 'open'); assert.equal((await join(a, a.phone(), 'rajk@example.com', 'open')).s, 200); assert.equal((await pass(a, raj, 'm.eitan@gmail.com', { add: true })).s, 409); assert.equal((await pass(a, raj, 'raj.k+home@example.com', { add: true })).s, 200);
  assert.equal((await join(a, a.phone(), 'raj.k@example.com', 'open')).s, 409); assert.equal((await enter(a, a.phone(), 'mei.tan@gmail.com')).s, 200);
  // four emails a day for one address to join with, and some left to sign in
  for (let i = 0, s; i < 5; i++) { s = (await a.phone()('POST', 'mail', { mail: 'tan@example.com', invite: 'open' })).s; assert.equal(s, i < 4 ? 200 : 429); } assert.equal((await a.phone()('POST', 'mail', { mail: 'tan@example.com' })).s, 200);
  // a phone changes its last IPv6 digits as it likes
  const s = []; for (let i = 0; i < 12; i++) s.push((await a.phone('2001:db8:1:2:' + i + '::9')('POST', 'mail', { mail: 'p' + i + '@example.com', invite: 'open' })).s); assert.deepEqual([s.filter(x => x === 200).length, s.at(-1)], [10, 429]);
});
