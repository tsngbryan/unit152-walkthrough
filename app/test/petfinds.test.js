import test from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import fs from 'node:fs';
import { parcels, draw, FINDS } from '../parcels.js';
import { petfinds } from '../petfinds.js';

class Refuse extends Error { constructor(s, m) { super(m); this.status = s; } }
const DAY = 86_400_000, NOON = Date.UTC(2026, 11, 24, 4);
function set(rand) {
  const db = new DatabaseSync(':memory:'); db.exec("PRAGMA foreign_keys=ON; CREATE TABLE residents(id TEXT PRIMARY KEY, name TEXT); INSERT INTO residents(id) VALUES('a'),('b')");
  const tx = f => { db.exec('BEGIN'); try { const r = f(); db.exec('COMMIT'); return r; } catch (e) { db.exec('ROLLBACK'); throw e; } };
  let k = 0; rand ||= n => k++ % n; return { db, home: parcels({ db, tx, Refuse, rand, roll: () => 0 }), p: petfinds({ db, tx, Refuse, rand }) };
}
const isPet = i => FINDS[i][0] === 'petfind';

test('a pet brings something the first time, and it waits until it is picked up', () => {
  const { p } = set(), { item } = p.look('a', NOON); assert.ok(isPet(item));
  assert.equal(p.look('a', NOON + 3_600_000).item, item); assert.equal(p.look('a', NOON + 9 * DAY).item, item);
  assert.deepEqual(p.take('a'), { item, finds: [[item, 1]] }); assert.throws(() => p.take('a'), /already/); assert.throws(() => p.take('b'), /already/);
  assert.equal(p.look('a', NOON).item, -1);
});
test('at most one a day, not every day, and something new before a second copy', () => {
  let k = 7; const { p } = set(n => (k = (k * 48271) % 2147483647) % n), got = []; let none = 0;
  for (let d = 0; d < 60; d++) { const { item } = p.look('a', NOON + d * DAY); if (item < 0) { none++; continue; } got.push(item); p.take('a'); assert.equal(p.look('a', NOON + d * DAY).item, -1); }
  const all = FINDS.filter(f => f[0] === 'petfind').length; assert.equal(new Set(got.slice(0, all)).size, all); assert.ok(none > 5 && got.length > all);
});
test('parcels never hold a pet find, and a home holds no more of them than were picked up', () => {
  for (let i = 0; i < 200; i++) assert.ok(!isPet(draw(new Set(), 12, n => i % n)));
  const everything = new Set(FINDS.map((f, i) => i)); for (let i = 0; i < 200; i++) assert.ok(!isPet(draw(everything, 12, n => i % n)));
  const { p, home, db } = set(), { item } = p.look('a', NOON), piece = { t: 'petfind', st: FINDS[item][1] };
  assert.throws(() => home.checkHome('a', [piece]), /not unwrapped/); p.take('a'); home.checkHome('a', [piece]); assert.throws(() => home.checkHome('a', [piece, piece]), /not unwrapped/);
  db.exec("DELETE FROM residents WHERE id='a'"); assert.equal(db.prepare('SELECT count(*) n FROM petfinds').get().n, 0);
});
test('the page draws every one of them', () => { const js = fs.readFileSync(new URL('../../src/js/12g-petfinds.js', import.meta.url), 'utf8'); for (const [k, n] of FINDS) if (k === 'petfind') assert.ok(js.includes(`['${n}',`), n); });
