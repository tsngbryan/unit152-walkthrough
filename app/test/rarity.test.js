import test from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { parcels } from '../parcels.js';
import { petfinds } from '../petfinds.js';
import { RATES, tierOf } from '../rarity.js';

class Refuse extends Error { constructor(s, m) { super(m); this.status = s; } }
const DAY = 86_400_000, NOON = Date.UTC(2026, 11, 24, 4), LAVA = 6, lava = ra => ({ t: 'gifts', st: 'lava', ...(ra === undefined ? {} : { ra }) });
function set(roll) {
  const db = new DatabaseSync(':memory:'); db.exec("PRAGMA foreign_keys=ON; CREATE TABLE residents(id TEXT PRIMARY KEY, name TEXT); INSERT INTO residents VALUES('a','Mei'),('b','Raj')");
  const tx = f => { db.exec('BEGIN'); try { const r = f(); db.exec('COMMIT'); return r; } catch (e) { db.exec('ROLLBACK'); throw e; } }, rand = n => crypto.randomInt(n);
  return { db, p: parcels({ db, tx, Refuse, rand, roll }), pets: petfinds({ db, tx, Refuse, rand }) };
}
test('every tier takes its share of a thousand rolls, each rarer than the one before', () => {
  const n = Array(6).fill(0); for (let i = 0; i < 1000; i++) n[tierOf(i)]++;
  assert.deepEqual(n, [736, 200, 50, 10, 3, 1]); assert.deepEqual(n.slice(1), RATES); for (let t = 1; t < 6; t++) assert.ok(n[t] < n[t - 1]);
});
test('a parcel says its tier, and the finds remember it', () => {
  const { p, pets } = set(() => 4), [q] = p.round('a', NOON).waiting; assert.equal(q.tier, undefined, 'the page is not told before it is opened');
  const r = p.open('a', q.n, 1, NOON); assert.equal(r.tier, 4); assert.deepEqual(r.finds, [[r.item, 1, [0, 0, 0, 1, 0]]]);
  pets.look('a', NOON); assert.deepEqual(pets.take('a').finds.find(f => f[0] === r.item), r.finds[0]);
  const c = set(() => 0); assert.deepEqual(c.p.open('a', c.p.round('a', NOON).waiting[0].n, 1, NOON).finds[0].length, 2);
});
test('a home shows no more of a tier than was unwrapped', () => {
  const { p, db } = set(); db.exec("INSERT INTO finds VALUES('a',6,3),('a',16,1); INSERT INTO rares VALUES('a',6,2,1),('a',16,3,1)");
  p.checkHome('a', [lava(2), lava(), lava(0)]); p.checkHome('a', [lava(), lava(), lava()]);
  for (const l of [[lava(2), lava(2)], [lava(5)], [lava('2')], [lava(-1)], [lava(1.5)], [lava(6)], [lava(null), lava(2), lava(), lava()]]) assert.throws(() => p.checkHome('a', l), /not unwrapped/);
  p.checkLook('a', { a25: 2, a26: 3 }); p.checkLook('a', { a25: 2 }); for (const l of [{ a25: 2, a26: 4 }, { a25: 2, a26: 9 }, { a26: 3 }, { a25: 2, a26: -1 }]) assert.throws(() => p.checkLook('a', l), /not unwrapped/);
});
test('the most common spare is given, a rare one only when the giver knows, and it stays rare', () => {
  const { p, db } = set(() => 0); db.exec("INSERT INTO finds VALUES('a',6,3); INSERT INTO rares VALUES('a',6,5,1)");
  assert.equal(p.give('a', 'b', LAVA, [], NOON).finds[0][1], 2); assert.throws(() => p.give('a', 'b', LAVA, [lava()], NOON + DAY), /has changed/); assert.throws(() => p.give('a', 'b', LAVA, [], NOON + DAY, 5), /has changed/);
  assert.deepEqual(p.give('a', 'b', LAVA, [lava()], NOON + DAY, 0, true), { tier: 5 }, 'asking gives nothing away');
  assert.deepEqual(p.give('a', 'b', LAVA, [lava()], NOON + DAY, 5).finds, [[LAVA, 1]]); const got = p.waiting('b').map(q => p.open('b', q.n, 1, NOON).tier); assert.deepEqual(got, [0, 5]);
});
test('the page names as many tiers', () => {
  const js = fs.readFileSync(new URL('../../src/js/12m-rarity.js', import.meta.url), 'utf8'); assert.equal(js.match(/TIER=\[([^\]]+)\]/)[1].split(',').length, RATES.length + 1);
});
