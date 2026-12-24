import test from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import fs from 'node:fs';
import { parcels, draw, sgDay, FINDS } from '../parcels.js';

class Refuse extends Error { constructor(s, m) { super(m); this.status = s; } }
const DAY = 86_400_000, NOON = Date.UTC(2026, 11, 24, 4);
function set() {
  const db = new DatabaseSync(':memory:'); db.exec("PRAGMA foreign_keys=ON; CREATE TABLE residents(id TEXT PRIMARY KEY); INSERT INTO residents VALUES('a'),('b')");
  const tx = f => { db.exec('BEGIN'); try { const r = f(); db.exec('COMMIT'); return r; } catch (e) { db.exec('ROLLBACK'); throw e; } };
  let k = 0; return { db, p: parcels({ db, tx, Refuse, rand: n => k++ % n }) };
}
test('one parcel a day, three at most, and the day turns at midnight in Singapore', () => {
  const { p } = set(); assert.equal(p.round('a', NOON).waiting.length, 1); assert.equal(p.round('a', NOON + 3_600_000).waiting.length, 1);
  assert.equal(p.round('a', NOON + DAY).waiting.length, 2); assert.equal(p.round('a', NOON + 9 * DAY).waiting.length, 3);
  assert.equal(p.round('a', NOON + 20 * DAY).waiting.length, 3); assert.equal(p.round('b', NOON).waiting.length, 1);
  assert.equal(sgDay(Date.UTC(2026, 11, 24, 15, 59)) + 1, sgDay(Date.UTC(2026, 11, 24, 16, 0)));
});
test('opening works once, for the owner only, and gives something in season that is not owned yet', () => {
  const { p } = set(), seen = new Set(); let t = NOON; const [q] = p.round('a', t).waiting;
  assert.throws(() => p.open('b', q.n, t), /already open/); assert.throws(() => p.open('a', '1', t), /already open/);
  const f = p.open('a', q.n, t); assert.deepEqual(f.finds, [[f.item, 1]]); assert.throws(() => p.open('a', q.n, t), /already open/); seen.add(f.item);
  const season = FINDS.filter(f => f[0] !== 'petfind').filter(f => !f[2] || f[2].includes(12)).length;
  for (let i = 1; i < season; i++) { t += 60_000; seen.add(p.open('a', p.round('a', NOON + i * DAY).waiting[0].n, NOON).item); }
  assert.equal(seen.size, season); const again = p.open('a', p.round('a', NOON + 40 * DAY).waiting[0].n, NOON); assert.notEqual(FINDS[again.item][0], 'wear'); assert.equal(again.finds.find(x => x[0] === again.item)[1], 2);
  for (let i = 0; i < 40; i++) assert.ok(!FINDS[draw(new Set(), 6, n => i % n)][2]);
});
test('a home and an avatar hold only what was unwrapped', () => {
  const { p, db } = set(); p.checkHome('a', [{ t: 'sofa' }, null]); assert.throws(() => p.checkHome('a', [{ t: 'gifts', st: 'lava' }]), /not unwrapped/); assert.throws(() => p.checkHome('a', [{ t: 'gift' }]), /not unwrapped/);
  db.exec("INSERT INTO finds VALUES('a',6,1),('a',16,1)"); p.checkHome('a', [{ t: 'gifts', st: 'lava' }]); assert.throws(() => p.checkHome('a', [{ t: 'gifts', st: 'lava' }, { t: 'gifts', st: 'lava' }]), /not unwrapped/); assert.throws(() => p.checkHome('b', [{ t: 'gifts', st: 'lava' }]), /not unwrapped/);
  p.checkLook('a', { a25: 2 }); p.checkLook('a', { a25: 0 }); p.checkLook('a', {}); assert.throws(() => p.checkLook('a', { a25: 1 }), /not unwrapped/);
  db.exec("DELETE FROM residents WHERE id='a'"); assert.equal(db.prepare('SELECT count(*) n FROM finds').get().n, 0);
});
test('the page knows every piece by the same name', () => {
  const js = fs.readFileSync(new URL('../../src/js/12d-gifts.js', import.meta.url), 'utf8'), worn = js.match(/WORN=\[([^\]]+)\]/)[1].split(',').length;
  for (const [k, n] of FINDS) if (k !== 'petfind') k === 'wear' ? assert.ok(n > 0 && n < worn) : assert.ok(js.includes(`['${n}',`), n);
});
