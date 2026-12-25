import test from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import { execFileSync, spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const server = path.join(import.meta.dirname, '../server.js');
async function boot(port, env) {
  const p = spawn(process.execPath, [server], { env: { ...process.env, PORT: port, ...env } }), u = 'http://127.0.0.1:' + port;
  for (let i = 0; i < 50; i++) { try { await fetch(u + '/health'); break; } catch { await new Promise(r => setTimeout(r, 100)); } }
  return { p, u, call: async (m, q, body, key, raw) => { const r = await fetch(u + q, { method: m, headers: { 'x-plan': key || '' }, body: raw ? body : body && JSON.stringify(body) }); return { s: r.status, j: await r.json().catch(() => null) }; } };
}
test('plans, isolation, photos, deletion and restart', async t => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'plan-'));
  let a = await boot(4101, { DATA_DIR: dir }); t.after(() => a.p.kill());
  const one = (await a.call('POST', '/api/plans', { docs: { 'tasks/a1': { done: true } } })).j.key, two = (await a.call('POST', '/api/plans', { docs: {} })).j.key;
  assert.equal((await a.call('POST', '/api/doc', { path: 'points/x1', data: { kind: 'Socket' } }, one)).j.rev, 2);
  let g = (await a.call('GET', '/api/plan?rev=1', null, one)).j; assert.deepEqual(Object.keys(g.docs).sort(), ['points/x1', 'tasks/a1']);
  assert.equal((await a.call('GET', '/api/plan?rev=2', null, one)).j.docs, undefined);
  assert.deepEqual((await a.call('GET', '/api/plan?rev=0', null, two)).j.docs, {});
  assert.equal((await a.call('GET', '/api/plan', null, 'x'.repeat(32))).s, 404);
  assert.equal((await a.call('POST', '/api/doc', { path: 'other/x', data: {} }, one)).s, 400);
  assert.equal((await a.call('POST', '/api/doc', { path: 'points/x', data: { a: 'x'.repeat(9000) } }, one)).s, 413);
  assert.equal((await a.call('POST', '/api/photo', Buffer.from('<svg>'), one, true)).s, 415);
  const ph = (await a.call('POST', '/api/photo', Buffer.from([255, 216, 255, 1]), one, true)).j.id;
  assert.equal((await fetch(a.u + '/photo/' + ph)).headers.get('content-type'), 'image/jpeg');
  for (const q of ['/../package.json', '/photo/..%2fplans.db', '/app/server.js']) assert.equal((await fetch(a.u + q)).status, 404);
  assert.equal((await a.call('POST', '/api/replace', { docs: { 'points/n1': { kind: 'New' } } }, one)).s, 200);
  assert.deepEqual(Object.keys((await a.call('GET', '/api/plan', null, one)).j.docs).sort(), ['points/n1', 'tasks/a1']);
  assert.equal((await a.call('POST', '/api/replace', { docs: { 'tasks/a1': {} } }, one)).s, 400);
  assert.equal((await fetch(a.u + '/api/plans', { method: 'POST', headers: { 'sec-fetch-site': 'cross-site' }, body: '{}' })).status, 403);
  for (const q of ['/', '/planner/']) { const c = (await fetch(a.u + q)).headers.get('content-security-policy'); assert.match(c, /sha256-/); assert.doesNotMatch(c.split(';')[1], /unsafe|https:/); }
  assert.equal((await fetch(a.u + '/vendor/three/three.module.min.js')).status, 200);
  a.p.kill(); await new Promise(r => a.p.on('exit', r)); a = await boot(4101, { DATA_DIR: dir });
  assert.equal(Object.keys((await a.call('GET', '/api/plan', null, one)).j.docs).length, 2);
  await a.call('DELETE', '/api/plan', null, one);
  assert.equal((await a.call('GET', '/api/plan', null, one)).s, 404); assert.equal((await fetch(a.u + '/photo/' + ph)).status, 404);
  assert.equal(fs.readdirSync(path.join(dir, 'photos')).length, 0);
});
test('sharing stays off on Railway without a volume', async t => {
  const a = await boot(4102, { RAILWAY_ENVIRONMENT_ID: 'x', DATA_DIR: '', RAILWAY_VOLUME_MOUNT_PATH: '' }); t.after(() => a.p.kill());
  assert.equal((await a.call('POST', '/api/plans', { docs: {} })).s, 503); assert.equal((await fetch(a.u + '/')).status, 200);
});

test('designing together: batches, presence and limits', async t => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'plan-')), a = await boot(4102, { DATA_DIR: dir }); t.after(() => a.p.kill());
  const key = (await a.call('POST', '/api/plans', { docs: { 'design/main': { name: 'Us' }, 'item/a1': { t: 'sofa' } } })).j.key;
  assert.equal((await a.call('POST', '/api/edit', { set: { 'item/b2': { t: 'bed' } }, del: ['item/a1'] }, key)).j.rev, 2);
  const g = (await a.call('POST', '/api/sync', { rev: 1, me: { s: 'aaaaaaaa', x: 1, z: 2, f: 0, w: 'woman' } }, key)).j;
  assert.deepEqual(Object.keys(g.docs).sort(), ['design/main', 'item/b2']); assert.deepEqual(g.others, []);
  const h = (await a.call('POST', '/api/sync', { rev: 2, me: { s: 'bbbbbbbb', x: 0, z: 0, f: 0 } }, key)).j;
  assert.equal(h.docs, undefined); assert.deepEqual(h.others, [{ x: 1, z: 2, f: 0, w: 'woman' }]);
  for (const b of [{ set: { 'tasks/a': {} } }, { del: ['points/x'] }, { set: { 'item/a': 'text' } }, { del: 'item/a' }]) assert.equal((await a.call('POST', '/api/edit', b, key)).s, 400);
  assert.equal((await a.call('POST', '/api/edit', { set: {} }, 'x'.repeat(32))).s, 404);
  assert.deepEqual((await a.call('POST', '/api/sync', { rev: 1 })).j, { gone: true });
  const seen = async (w, l) => { await a.call('POST', '/api/sync', { rev: 2, me: { s: 'aaaaaaaa', x: 1, z: 2, f: 0, w, l } }, key); const o = (await a.call('POST', '/api/sync', { rev: 2, me: { s: 'bbbbbbbb', x: 0, z: 0, f: 0 } }, key)).j.others[0]; return [o.w, o.l]; };
  assert.deepEqual(await seen('chair', [150, 40, 2, -1, 3, -1]), ['chair', [150, 40, 2, -1, 3, -1]]);
  assert.deepEqual(await seen('../x', [150, 40, 2, -1, 3, '<b>']), ['man', undefined]);
  for (const f of ['chair.bin', 'cat.webp']) assert.equal((await fetch(a.u + '/people/' + f)).status, 200);
});
test('the page matches its source, and files marked with its contents are kept', async t => {
  execFileSync(process.execPath, [path.join(import.meta.dirname, '../../tools/build.mjs'), '--check']);
  const a = await boot(4104, {}); t.after(() => a.p.kill());
  const v = (await (await fetch(a.u + '/')).text()).match(/\?v=([0-9a-f]{12})/)[1], keep = async q => (await fetch(a.u + q)).headers.get('cache-control');
  assert.match(await keep('/furniture/sofa.bin?v=' + v), /immutable/); assert.equal(await keep('/furniture/sofa.bin?v=000000000000'), 'no-cache'); assert.equal(await keep('/furniture/sofa.bin'), 'no-cache'); assert.equal(await keep('/?v=' + v), 'no-cache');
});
test('the introduction page marks its films, and only a film with today\'s mark is kept', async t => {
  const a = await boot(4106, {}); t.after(() => a.p.kill());
  const page = await fetch(a.u + '/welcome/'), html = await page.text(), v = html.match(/FILMS='\?v=([0-9a-f]{12})'/)?.[1]; assert.ok(v);
  const main = (await (await fetch(a.u + '/')).text()).match(/\?v=([0-9a-f]{12})/)[1], keep = async q => (await fetch(a.u + q)).headers.get('cache-control'), film = '/welcome/img/f/near.v.ivf';
  assert.match(await keep(film + '?v=' + v), /public.*immutable/); for (const q of ['', '?v=000000000000', '?v=' + main]) assert.equal(await keep(film + q), 'no-cache');
  assert.equal(page.headers.get('cache-control'), 'no-cache'); assert.equal(await keep('/welcome/?v=' + v), 'no-cache'); assert.equal(await keep('/health?v=' + v), 'no-store');
  assert.equal((await fetch(a.u + film)).headers.get('content-length'), String(fs.statSync(path.join(import.meta.dirname, '../../welcome/img/f/near.v.ivf')).size));
  // the script changed by the mark must still be one that the page's own rules allow
  const own = [...html.matchAll(/<script(?:\s[^>]*)?>([\s\S]*?)<\/script>/g)].map(m => crypto.createHash('sha256').update(m[1]).digest('base64')); assert.ok(own.length && own.every(h => page.headers.get('content-security-policy').includes(h)));
});
test('many phones behind one address, and models packed beside the server', async t => {
  const a = await boot(4105, { DATA_DIR: fs.mkdtempSync(path.join(os.tmpdir(), 'plan-')) }); t.after(() => a.p.kill());
  const docs = Object.fromEntries(Array.from({ length: 60 }, (_, i) => ['item/a' + i, { t: 'sofa', x: i, z: i, r: 90 }])), keys = [];
  for (let i = 0; i < 15; i++) keys.push((await a.call('POST', '/api/plans', { docs })).j.key);
  assert.ok(keys.every(Boolean));
  const tally = {}; for (let i = 0; i < 1300; i += 50) for (const r of await Promise.all(Array.from({ length: 50 }, () => a.call('POST', '/api/edit', { set: {} }, keys[0])))) tally[r.s] = (tally[r.s] || 0) + 1;
  assert.deepEqual(tally, { 200: 1200, 429: 100 }); assert.equal((await a.call('POST', '/api/edit', { set: {} }, keys[1])).s, 200);
  const r = await fetch(a.u + '/api/sync', { method: 'POST', headers: { 'x-plan': keys[1] }, body: '{"rev":0}' }); assert.equal(r.headers.get('content-encoding'), 'gzip'); assert.equal(Object.keys((await r.json()).docs).length, 60);
  const get = () => fetch(a.u + '/people/man.bin?tight=1', { headers: { 'accept-encoding': 'br' } }), one = async () => Buffer.from(await (await get()).arrayBuffer()).subarray(0, 4).toString();
  assert.equal((await get()).status, 200); let kind; for (let i = 0; i < 150 && (kind = await one()) !== 'TIGH'; i++) await new Promise(r => setTimeout(r, 200)); assert.equal(kind, 'TIGH');
});
