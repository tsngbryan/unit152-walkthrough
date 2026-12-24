import test from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import http from 'node:http';
import { spawn } from 'node:child_process';
import { DatabaseSync } from 'node:sqlite';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { backUp, bucket } from '../backup.js';

const DAY = 86_400_000, tmp = () => fs.mkdtempSync(path.join(os.tmpdir(), 'bk-')), JPG = Buffer.from([0xff, 0xd8, 0xff, 1, 2, 3]);
// a stand-in for the bucket, two names to a page so that paging is tried too
async function shelf(t) {
  const m = new Map(), s = http.createServer(async (q, r) => {
    const u = new URL(q.url, 'http://x'), k = u.pathname.slice(3), b = []; for await (const c of q) b.push(c);
    if (!/^AWS4-HMAC-SHA256 Credential=id\/\d{8}\/auto\/s3\/aws4_request/.test(q.headers.authorization)) { r.statusCode = 403; return r.end(); }
    if (q.method === 'PUT') m.set(k, Buffer.concat(b)); else if (q.method === 'DELETE') m.delete(k);
    else if (!k) { const all = [...m.keys()].filter(x => x.startsWith(u.searchParams.get('prefix'))).sort(), i = +(u.searchParams.get('continuation-token') || 0); return r.end(all.slice(i, i + 2).map(x => `<Key>${x}</Key>`).join('') + (all.length > i + 2 ? `<NextContinuationToken>${i + 2}</NextContinuationToken>` : '')); }
    else { if (!m.has(k)) r.statusCode = 404; return r.end(m.get(k)); }
    r.end();
  }).listen(0); await new Promise(r => s.on('listening', r)); t.after(() => { s.close(); s.closeAllConnections(); });
  return { m, env: { BACKUP_ENDPOINT: 'http://127.0.0.1:' + s.address().port, BACKUP_BUCKET: 'b', BACKUP_ID: 'id', BACKUP_SECRET: 's', BACKUP_STYLE: 'path', ADDRESS_KEY: crypto.randomBytes(32).toString('base64') } };
}
async function boot(t, port, env) {
  const p = spawn(process.execPath, [path.join(import.meta.dirname, '../server.js')], { env: { ...process.env, PORT: port, NEIGHBOURS: 'on', ...env } }), u = 'http://127.0.0.1:' + port; t.after(() => p.kill());
  let log = ''; p.stdout.on('data', d => log += d); p.stderr.on('data', d => log += d); let code; p.on('exit', c => code = c ?? 0);
  for (let i = 0; i < 80 && code === undefined; i++) { try { await fetch(u + '/health'); break; } catch { await new Promise(r => setTimeout(r, 50)); } }
  return { p, u, log: () => log, code: () => code, api: async (m, q, body, key) => (await fetch(u + q, { method: m, headers: key ? { 'x-plan': key } : {}, body: body && (Buffer.isBuffer(body) ? body : JSON.stringify(body)) })).json(), health: async () => (await (await fetch(u + '/health')).json()).backup };
}
test('without a store there is nothing to call', () => assert.equal(bucket({}), null));
test('a lost disk comes back from the last copy, once, and nothing readable is stored', async t => {
  const { m, env } = await shelf(t), dir = tmp(), a = await boot(t, 4130, { ...env, DATA_DIR: dir, BACKUP: 'on', BACKUP_WAIT: 1500 });
  const { key } = await a.api('POST', '/api/plans', { docs: { 'design/main': { name: 'Secret nook' } } }), { id } = await a.api('POST', '/api/photo', JPG, key);
  assert.equal(await a.health(), false); for (let i = 0; i < 80 && !await a.health(); i++) await new Promise(r => setTimeout(r, 100)); assert.equal(await a.health(), true, a.log());
  assert.match(a.log(), /"designs":1,"photos":1/); assert.equal(m.size, 2); for (const [k, b] of m) { assert.ok(!k.includes(id)); assert.ok(!b.includes('Secret') && !b.includes(JPG) && !b.includes('SQLite')); }
  a.p.kill(); const today = [...m.keys()].find(k => k.startsWith('days/')).slice(5), fresh = tmp();
  const b = await boot(t, 4131, { ...env, DATA_DIR: fresh, RESTORE: today });
  assert.equal((await b.api('GET', '/api/plan', null, key)).docs['design/main'].name, 'Secret nook'); assert.deepEqual(Buffer.from(await (await fetch(b.u + '/photo/' + id)).arrayBuffer()), JPG); assert.equal(await b.health(), undefined);
  // the same setting left in place must not undo later work
  await b.api('POST', '/api/edit', { set: { 'design/main': { name: 'Later' } } }, key); b.p.kill(); await new Promise(r => b.p.on('exit', r));
  const c = await boot(t, 4132, { ...env, DATA_DIR: fresh, RESTORE: today }); assert.equal((await c.api('GET', '/api/plan', null, key)).docs['design/main'].name, 'Later'); c.p.kill(); await new Promise(r => c.p.on('exit', r));
  // the wrong key or a day without a copy stops the start and leaves what is there alone
  for (const [i, more] of [{ RESTORE: today + 'b', ADDRESS_KEY: crypto.randomBytes(32).toString('base64') }, { RESTORE: '2020-01-01' }].entries()) assert.equal((await boot(t, 4133 + i, { ...env, DATA_DIR: fresh, ...more })).code(), 1);
  const d = await boot(t, 4135, { ...env, DATA_DIR: fresh }); assert.equal((await d.api('GET', '/api/plan', null, key)).docs['design/main'].name, 'Later');
});
test('thirty days are kept, and a home the key cannot open fails the check', async t => {
  const { m, env } = await shelf(t), dir = tmp(), db = new DatabaseSync(path.join(dir, 'plans.db')), now = Date.UTC(2027, 2, 20); fs.mkdirSync(path.join(dir, 'photos')); t.after(() => db.close());
  db.exec("CREATE TABLE photos(id TEXT); INSERT INTO photos VALUES('p'); CREATE TABLE residents(id TEXT, address BLOB); CREATE TABLE homes(resident TEXT, data BLOB)"); fs.writeFileSync(path.join(dir, 'photos/p.jpg'), JPG);
  for (const n of [80, 31, 30, 1, 0]) await backUp({ db, dir, env, now: now - n * DAY });
  assert.deepEqual([...m.keys()].filter(k => k.startsWith('days/')).sort(), ['days/2027-02-18', 'days/2027-03-19', 'days/2027-03-20']);
  assert.deepEqual([...new Set([...m.keys()].filter(k => k.startsWith('photos/')).map(k => k.slice(7, 14)))].sort(), ['2027-02', '2027-03']);
  db.prepare('INSERT INTO homes VALUES(?,?)').run('x', crypto.randomBytes(60)); await assert.rejects(backUp({ db, dir, env, now: now + 40 * DAY })); assert.ok(m.has('days/2027-02-18'));
});
