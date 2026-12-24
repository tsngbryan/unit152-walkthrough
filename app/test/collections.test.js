import test from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import fs from 'node:fs';
import { parcels, draw, FINDS } from '../parcels.js';
import { petfinds } from '../petfinds.js';
import { SETS } from '../collections.js';

class Refuse extends Error { constructor(s, m) { super(m); this.status = s; } }
const NOON = Date.UTC(2026, 11, 24, 4), named = (...k) => k.map(q => FINDS.findIndex(f => f[1] === q)), PRIZES = named('kstall', 'dragon', 'curio', 'cart');
function set() {
  const db = new DatabaseSync(':memory:'); db.exec("PRAGMA foreign_keys=ON; CREATE TABLE residents(id TEXT PRIMARY KEY, name TEXT); INSERT INTO residents(id) VALUES('a')");
  const tx = f => { db.exec('BEGIN'); try { const r = f(); db.exec('COMMIT'); return r; } catch (e) { db.exec('ROLLBACK'); throw e; } }, o = { db, tx, Refuse, rand: () => 0 };
  return { p: parcels(o), pet: petfinds(o), give: l => l.forEach(i => db.prepare('INSERT INTO finds VALUES(?,?,1)').run('a', i)) };
}
test('the sets hold the pieces they should', () => {
  assert.deepEqual(SETS.flatMap(s => s.prize || []), PRIZES); const all = SETS.flatMap(s => s.items); assert.equal(new Set(all).size, all.length); for (const i of all) assert.ok(FINDS[i] && !PRIZES.includes(i));
  assert.deepEqual(SETS[0].items, named('kopi', 'ktable', 'kchair', 'ktin', 'kflask', 'kclock')); assert.deepEqual(SETS[1].items, named('marbles', 'stones', 'gasing', 'capteh', 'tincar')); assert.deepEqual(SETS[2].items, named('saga', 'feather', 'shell', 'frangipani', 'bell'));
  for (const s of SETS.slice(3, 4)) for (const i of s.items) assert.equal(FINDS[i][0], 'grow');
  for (const s of SETS.slice(4)) for (const i of s.items) assert.ok(FINDS[i][2], FINDS[i][1]);
});
test('the last piece brings the prize, once, whether a parcel or a pet brought it', () => {
  const { p, pet, give } = set(); p.round('a', NOON); give(SETS[0].items.slice(1)); p.add('a', { item: SETS[0].items[0] }); const l = p.waiting('a').at(-1);
  const r = p.open('a', l.n, 1, NOON); assert.deepEqual(r.prizes, [41]); assert.ok(r.finds.some(f => f[0] === 41 && f[1] === 1)); assert.equal(p.round('a', NOON).prizes, undefined);
  give(SETS[2].items.slice(1)); assert.equal(pet.look('a', NOON).item, SETS[2].items[0]); assert.deepEqual(pet.take('a').prizes, [45]);
});
test('somebody who already had everything gets it on the next look', () => { const { p, give } = set(); give(SETS[1].items); assert.deepEqual(p.round('a', NOON).prizes, [44]); assert.equal(p.round('a', NOON).prizes, undefined); });
test('a parcel never holds a prize', () => { for (let m = 1; m < 13; m++) for (let i = 0; i < FINDS.length; i++) assert.ok(!PRIZES.includes(draw(new Set(), m, n => i % n, 9))); });
test('the page has the same sets', () => {
  const js = fs.readFileSync(new URL('../../src/js/29g-collections.js', import.meta.url), 'utf8'), l = [...js.matchAll(/items:\[([\d,]+)\](?:,prize:(\d+))?/g)].map(m => [m[1].split(',').map(Number), m[2] ? +m[2] : undefined]);
  assert.deepEqual(l, SETS.map(s => [s.items, s.prize]));
  const page = fs.readFileSync(new URL('../../src/js/29a-parcels.js', import.meta.url), 'utf8').match(/const FINDS=(\[\[.*?\]\]);/)[1]; assert.deepEqual(JSON.parse(page.replaceAll("'", '"')), FINDS.map(f => f.slice(0, 2)));
});
