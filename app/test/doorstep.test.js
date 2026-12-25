import test from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import { DatabaseSync } from 'node:sqlite';
import { parcels, FINDS } from '../parcels.js';
import { doorstep } from '../doorstep.js';

class Refuse extends Error { constructor(s, m) { super(m); this.status = s; } }
const DAY = 86_400_000, NOON = Date.UTC(2026, 11, 25, 4);
function set(key = crypto.randomBytes(32)) {
  const db = new DatabaseSync(':memory:'); db.exec("PRAGMA foreign_keys=ON; CREATE TABLE residents(id TEXT PRIMARY KEY, name TEXT); INSERT INTO residents VALUES('a','Mei'),('b','Raj')");
  const tx = f => { db.exec('BEGIN'); try { const r = f(); db.exec('COMMIT'); return r; } catch (e) { db.exec('ROLLBACK'); throw e; } }, rand = n => crypto.randomInt(n);
  const seal = (id, a) => { const iv = crypto.randomBytes(12), c = crypto.createCipheriv('aes-256-gcm', key, iv).setAAD(Buffer.from(id)); return Buffer.concat([iv, c.update(JSON.stringify(a)), c.final(), c.getAuthTag()]); };
  const unseal = (id, b) => { const d = crypto.createDecipheriv('aes-256-gcm', key, b.subarray(0, 12)).setAAD(Buffer.from(id)); d.setAuthTag(b.subarray(-16)); return JSON.parse(d.update(b.subarray(12, -16), undefined, 'utf8') + d.final('utf8')); };
  const post = parcels({ db, tx, Refuse, rand }); return { db, seal, post, door: doorstep({ db, tx, Refuse, rand, seal, unseal }) };
}
test('a visitor always gets furniture in season, of one tier, and nothing is stored', () => {
  const { door, db } = set();
  for (let i = 0; i < 300; i++) { const q = door.open(NOON), f = FINDS[q.item]; assert.ok(['gift', 'coll'].includes(f[0]) && (!f[2] || f[2].includes(12)) && !f[3] && !['kstall', 'dragon', 'curio', 'cart'].includes(f[1]), f[1]); assert.equal(q.tier, 1); assert.ok(q.ticket.length < 300); }
  assert.equal(db.prepare('SELECT count(*) n FROM finds').get().n, 0);
});
test('there is something for every month', () => { const { door } = set(); for (let m = 0; m < 12; m++) for (let i = 0; i < 20; i++) assert.ok(['gift', 'coll'].includes(FINDS[door.open(Date.UTC(2027, m, 9)).item]?.[0])); });
test('the piece is theirs once per account, and asking again is safe', () => {
  const { door, post } = set(), q = door.open(NOON), r = door.keep('a', q.ticket, NOON); assert.deepEqual(r, { kept: true, finds: [[q.item, 1, [1, 0, 0, 0, 0]]] });
  assert.deepEqual(door.keep('a', q.ticket, NOON), r); const more = door.keep('a', door.open(NOON).ticket, NOON); assert.equal(more.kept, false); assert.deepEqual(more.finds, r.finds);
  const [t, st] = FINDS[q.item]; post.checkHome('a', [{ t, st, ra: 1 }]); assert.throws(() => post.checkHome('a', [{ t, st, ra: 5 }]), /not unwrapped/); assert.throws(() => post.checkHome('b', [{ t, st, ra: 1 }]), /not unwrapped/);
});
test('a ticket cannot be made up, changed, moved from elsewhere or used late', () => {
  const { door, seal } = set(), q = door.open(NOON), bad = t => { assert.equal(door.read(t, NOON), null); assert.throws(() => door.keep('a', t, NOON), /gone back/); };
  for (let i = 5; i < q.ticket.length - 1; i += 9) bad(q.ticket.slice(0, i) + (q.ticket[i] === 'A' ? 'B' : 'A') + q.ticket.slice(i + 1));
  bad(set().door.open(NOON).ticket); bad('t.' + seal('a', { item: 0, until: NOON + DAY, n: 1 }).toString('base64url')); for (const t of [null, 1, '', 't.', 't.' + 'A'.repeat(100), {}]) bad(t);
  assert.ok(door.read(q.ticket, NOON + 6 * DAY)); assert.throws(() => door.keep('a', q.ticket, NOON + 7 * DAY), /gone back/);
});
