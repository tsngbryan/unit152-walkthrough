// A daily encrypted copy of everything residents saved, kept in a private bucket away from the server's own disk.
// Each copy is fetched back, opened and checked before it counts. How to restore: BACKUPS.md.
// The bucket is reached through BACKUP_ENDPOINT, BACKUP_BUCKET, BACKUP_REGION, BACKUP_ID and BACKUP_SECRET. BACKUP=on turns the daily copies on.
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import zlib from 'node:zlib';
import { DatabaseSync, backup as copyDb } from 'node:sqlite';

const KEEP = 30, DAY = 86_400_000, DAYS = /^days\/(\d{4}-\d{2}-\d{2})$/;
const sha = b => crypto.createHash('sha256').update(b).digest('hex'), hmac = (k, s) => crypto.createHmac('sha256', k).update(s).digest();
const day = t => new Date(t).toISOString().slice(0, 10);

// the few S3 calls needed, signed by hand (AWS Signature Version 4) so there is no library to keep up to date
export function bucket(env) {
  const { BACKUP_ENDPOINT: end, BACKUP_BUCKET: name, BACKUP_REGION: region = 'auto', BACKUP_ID: id, BACKUP_SECRET: secret } = env;
  if (!end || !name || !id || !secret) return null;
  const base = new URL(end), inPath = env.BACKUP_STYLE === 'path', host = inPath ? base.host : name + '.' + base.host;
  async function call(method, key, query = {}, body) {
    const now = new Date().toISOString().replace(/[-:]|\.\d+/g, ''), scope = `${now.slice(0, 8)}/${region}/s3/aws4_request`;
    const p = (inPath ? '/' + name : '') + '/' + key, q = Object.entries(query).map(([k, v]) => [k, encodeURIComponent(v)].join('=')).sort().join('&'), sum = sha(body || '');
    const signed = 'host;x-amz-content-sha256;x-amz-date', head = { 'x-amz-content-sha256': sum, 'x-amz-date': now };
    const canon = [method, p, q, `host:${host}`, `x-amz-content-sha256:${sum}`, `x-amz-date:${now}`, '', signed, sum].join('\n');
    const k = [now.slice(0, 8), region, 's3', 'aws4_request'].reduce(hmac, 'AWS4' + secret);
    const sig = hmac(k, ['AWS4-HMAC-SHA256', now, scope, sha(canon)].join('\n')).toString('hex');
    const r = await fetch(`${base.protocol}//${host}${p}${q && '?' + q}`, { method, body, signal: AbortSignal.timeout(120_000), headers: { ...head, Authorization: `AWS4-HMAC-SHA256 Credential=${id}/${scope}, SignedHeaders=${signed}, Signature=${sig}` } });
    if (!r.ok) throw new Error(`The backup store answered ${r.status} to ${method}`);
    return Buffer.from(await r.arrayBuffer());
  }
  return {
    put: (key, b) => call('PUT', key, {}, b), get: key => call('GET', key), del: key => call('DELETE', key),
    async list(prefix) {
      const keys = []; let next;
      do {
        const x = (await call('GET', '', { 'list-type': 2, prefix, ...(next && { 'continuation-token': next }) })).toString();
        keys.push(...[...x.matchAll(/<Key>([^<]+)<\/Key>/g)].map(m => m[1])); next = x.match(/<NextContinuationToken>([^<]+)</)?.[1];
      } while (next);
      return keys;
    },
  };
}

// one key to keep safe: the backup key is worked out from ADDRESS_KEY, which a restore needs anyway
function vault(env) {
  const main = Buffer.from(env.ADDRESS_KEY || '', 'base64'); if (main.length !== 32) return null;
  const key = Buffer.from(crypto.hkdfSync('sha256', main, '', 'backup', 32));
  return {
    // the name is bound in, so one copy cannot be passed off as another
    lock(name, b) { const iv = crypto.randomBytes(12), c = crypto.createCipheriv('aes-256-gcm', key, iv).setAAD(Buffer.from(name)); return Buffer.concat([iv, c.update(b), c.final(), c.getAuthTag()]); },
    open(name, b) { const d = crypto.createDecipheriv('aes-256-gcm', key, b.subarray(0, 12)).setAAD(Buffer.from(name)); d.setAuthTag(b.subarray(-16)); return Buffer.concat([d.update(b.subarray(12, -16)), d.final()]); },
    // photo ids open photos, so the bucket only sees a keyed hash of them
    alias: id => hmac(key, id).toString('hex'),
  };
}

// opens a database file, makes sure it is whole and that ADDRESS_KEY still opens every home in it
function inspect(file, env) {
  const db = new DatabaseSync(file), key = Buffer.from(env.ADDRESS_KEY, 'base64');
  try {
    if (db.prepare('PRAGMA integrity_check').get().integrity_check !== 'ok') throw new Error('The copy is damaged');
    const has = t => !!db.prepare("SELECT 1 FROM sqlite_master WHERE type='table' AND name=?").get(t), n = t => has(t) ? db.prepare(`SELECT count(*) n FROM ${t}`).get().n : 0;
    const sealed = has('residents') ? db.prepare('SELECT id, address b FROM residents WHERE address IS NOT NULL UNION ALL SELECT resident, data FROM homes' + (has('mails') ? ' UNION ALL SELECT resident, box FROM mails' : '')).iterate() : [];
    for (const { id, b } of sealed) { const x = Buffer.from(b), d = crypto.createDecipheriv('aes-256-gcm', key, x.subarray(0, 12)).setAAD(Buffer.from(id)); d.setAuthTag(x.subarray(-16)); d.update(x.subarray(12, -16)); d.final(); }
    return { residents: n('residents'), homes: n('homes'), designs: n('plans'), photos: n('photos') };
  } finally { db.close(); }
}
const scratch = async f => { const d = fs.mkdtempSync(path.join(os.tmpdir(), 'backup-')); try { return await f(path.join(d, 'plans.db')); } finally { fs.rmSync(d, { recursive: true, force: true }); } };

export async function backUp({ db, dir, env, now = Date.now() }) {
  const store = bucket(env), safe = vault(env), name = 'days/' + day(now), month = `photos/${day(now).slice(0, 7)}/`;
  const file = await scratch(async f => { await copyDb(db, f); return fs.readFileSync(f); });
  // photos never change, so each goes up once a month; whole months are dropped with the last day that needs them
  const there = new Set(await store.list(month));
  for (const { id } of db.prepare('SELECT id FROM photos').all()) {
    const key = month + safe.alias(id), p = path.join(dir, 'photos', id + '.jpg');
    if (!there.has(key) && fs.existsSync(p)) await store.put(key, safe.lock(key, fs.readFileSync(p)));
  }
  await store.put(name, safe.lock(name, zlib.gzipSync(file)));
  const found = await scratch(async f => { fs.writeFileSync(f, zlib.gunzipSync(safe.open(name, await store.get(name)))); return inspect(f, env); });
  // old copies go only after a new one has been checked
  const oldest = day(now - KEEP * DAY);
  for (const k of await store.list('days/')) if (DAYS.test(k) && k.slice(5) < oldest) await store.del(k);
  for (const k of await store.list('photos/')) if (k.slice(7, 14) < oldest.slice(0, 7)) await store.del(k);
  return found;
}

// RESTORE=2026-12-24 swaps that day's copy in at the next start, once. What was there before stays beside it.
export async function restore({ dir, env }) {
  const want = env.RESTORE || '', done = path.join(dir, 'restored'); if (!want || fs.existsSync(done) && fs.readFileSync(done, 'utf8') === want) return;
  const store = bucket(env), safe = vault(env), name = 'days/' + want.slice(0, 10);
  if (!store || !safe || !DAYS.test(name)) throw new Error('RESTORE needs a date, the backup store and ADDRESS_KEY');
  const live = path.join(dir, 'plans.db'), next = live + '.next'; fs.mkdirSync(path.join(dir, 'photos'), { recursive: true });
  for (const x of ['', '-wal', '-shm']) fs.rmSync(next + x, { force: true });
  fs.writeFileSync(next, zlib.gunzipSync(safe.open(name, await store.get(name)))); const found = inspect(next, env);
  const db = new DatabaseSync(next), ids = db.prepare('SELECT id FROM photos').all().map(r => r.id); db.close();
  for (const id of ids) {
    const p = path.join(dir, 'photos', id + '.jpg'), key = `photos/${want.slice(0, 7)}/${safe.alias(id)}`; if (fs.existsSync(p)) continue;
    try { fs.writeFileSync(p, safe.open(key, await store.get(key))); } catch (e) { console.error('A photo could not be restored: ' + e.message); }
  }
  const aside = path.join(dir, 'before-restore-' + Date.now()); fs.mkdirSync(aside);
  for (const x of ['', '-wal', '-shm']) if (fs.existsSync(live + x)) fs.renameSync(live + x, path.join(aside, 'plans.db' + x));
  fs.renameSync(next, live); fs.writeFileSync(done, want);
  console.log(`Restored the copy of ${want}: ${JSON.stringify(found)}`);
}

// returns a function that says whether a checked copy exists from the last day and a half
export function daily({ db, dir, env }) {
  const store = bucket(env); if (!db || env.BACKUP !== 'on') return () => undefined;
  if (!store || !vault(env)) { console.error('Backups are off: the store or ADDRESS_KEY is missing'); return () => false; }
  let last = 0, busy = false;
  const run = async () => {
    if (busy || day(last) === day(Date.now())) return; busy = true;
    try { const found = await backUp({ db, dir, env }); last = Date.now(); console.log('Backed up and checked: ' + JSON.stringify(found)); }
    catch (e) { console.error('Backup failed, trying again within the hour: ' + e.message); }
    busy = false;
  };
  setTimeout(run, +env.BACKUP_WAIT || 20_000).unref(); setInterval(run, 3_600_000).unref();
  return () => Date.now() - last < 1.5 * DAY;
}
