import test from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import fs from 'node:fs';
import { blockgoal, blockOf, LOOKS, EACH } from '../blockgoal.js';
import { sgDay } from '../parcels.js';

const NOON = Date.UTC(2026, 11, 24, 4), seal = (id, a) => Buffer.from(id + JSON.stringify(a)), unseal = (id, b) => JSON.parse(Buffer.from(b).toString().slice(id.length));
function set(units) {
  const db = new DatabaseSync(':memory:');
  db.exec('CREATE TABLE residents(id TEXT PRIMARY KEY, address BLOB, state TEXT); CREATE TABLE points(resident TEXT, day INTEGER, what TEXT, n INTEGER, PRIMARY KEY(resident, day, what))');
  const join = (id, unit, state = 'in') => db.prepare('INSERT INTO residents VALUES(?,?,?)').run(id, unit ? seal(id, { unit, storey: 7 }) : null, state);
  Object.entries(units).forEach(([id, u]) => join(id, u)); let k = 0;
  return { db, join, look: blockgoal({ db, unseal }), earn: (id, n, t = NOON) => db.prepare('INSERT INTO points VALUES(?,?,?,?)').run(id, sgDay(t), 'w' + k++, n) };
}
test('homes belong to their block', () => { assert.equal(blockOf(136), '125A'); assert.equal(blockOf(152), '126A'); assert.equal(blockOf(143), null); });
test('three neighbours have to take part before a total is shown', () => {
  const { look, earn } = set({ a: 152, b: 148, c: 144, d: 138, e: null }); earn('a', 100); earn('b', 100); earn('d', 100);
  assert.deepEqual(look('a', NOON), { name: '126A', look: 'christmas', step: 0, few: 3 }); assert.equal(look('e', NOON), null);
  earn('c', 1); const r = look('a', NOON); assert.equal(r.part, 100); assert.equal(r.step, 4); assert.equal(look('d', NOON).step, 0);
});
test('a step stays when others join, leave or earn little, and the next month starts again', () => {
  const { db, join, look, earn } = set({ a: 152, b: 148, c: 144 }); earn('a', EACH); earn('b', 20); earn('c', 10);
  assert.deepEqual(look('a', NOON), { name: '126A', look: 'christmas', step: 2, part: 50 }); join('f', 146); earn('f', 1); assert.equal(look('f', NOON).step, 2); assert.equal(look('f', NOON).part, 50);
  db.exec("DELETE FROM points WHERE resident='a'"); assert.equal(look('b', NOON).step, 2); assert.deepEqual(look('b', NOON + 10 * 864e5), { name: '126A', look: 'cny', step: 0, few: 3 });
});
test('only approved residents and this month count, in Singapore time', () => {
  const { join, look, earn } = set({ a: 152, b: 148 }); join('x', 150, 'waiting'); join('y', 150); earn('a', 30); earn('b', 30); earn('x', 500);
  earn('y', 500, Date.UTC(2026, 10, 30, 15)); assert.equal(look('a', NOON).few, 3); earn('y', 30, Date.UTC(2026, 10, 30, 17)); assert.equal(look('a', NOON).part, 50);
});
test('somebody who moves to the other block counts there', () => {
  const { db, look, earn } = set({ a: 152, b: 148, c: 144 }); for (const k of 'abc') earn(k, 30); assert.equal(look('a', NOON).step, 2);
  db.prepare('UPDATE residents SET address=? WHERE id=?').run(seal('c', { unit: 138, storey: 7 }), 'c'); assert.equal(look('c', NOON).name, '125A'); assert.equal(look('a', NOON).few, 3); assert.equal(look('a', NOON).step, 2);
});
test('the page draws every look', () => { const js = fs.readFileSync(new URL('../../src/js/08d-festive.js', import.meta.url), 'utf8'), l = js.match(/const LOOKS=\{([\s\S]*?)\n\};/)[1]; for (const k of new Set(LOOKS)) assert.ok(new RegExp('^ ' + k + ':', 'm').test(l), k); });
