import test from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { experience } from '../experience.js';
import { parcels } from '../parcels.js';
import { callers } from '../callers.js';
import { weekly, weekOf, monday, THEMES } from '../week.js';

class Refuse extends Error { constructor(code, m) { super(m); this.code = code; } }
const DAY = 86_400_000, day = 20_819 - (20_819 + 3) % 7, T = (day) * DAY + 3_600_000; // a Monday morning in Singapore
function place(ids) {
  const db = new DatabaseSync(':memory:'); db.exec("PRAGMA foreign_keys=ON; CREATE TABLE residents(id TEXT PRIMARY KEY, name TEXT, look TEXT DEFAULT '{}', state TEXT DEFAULT 'in', founder INTEGER DEFAULT 0); CREATE TABLE blocks(by TEXT, who TEXT)");
  const add = id => db.prepare('INSERT INTO residents(id, name) VALUES(?,?)').run(id, id.toUpperCase()); ids.forEach(add);
  const tx = f => { db.exec('SAVEPOINT s'); try { const r = f(); db.exec('RELEASE s'); return r; } catch (e) { db.exec('ROLLBACK TO s; RELEASE s'); throw e; } }, seal = (id, a) => Buffer.from(id + JSON.stringify(a)), unseal = (id, b) => JSON.parse(Buffer.from(b).toString().slice(id.length));
  const g = experience({ db, tx, Refuse, seal, unseal }); callers({ db, tx, Refuse, earn: g.earn }); parcels({ db, tx, Refuse, rand: () => 0 }); return { db, g, add, w: weekly({ db, tx, Refuse, seal, unseal, earn: g.earn, rand: () => 1 }) };
}
const corner = (more = {}) => ({ pal: 'japandi', f: 'wood', a: 0, r: [[0, 0, 4, 3]], items: [{ t: 'sofa', x: 1, z: 1, st: 'sofa2', c: '#aabbcc', id: 'abc' }], ...more });

test('weeks start on Monday and themes go round', () => { assert.equal(weekOf(day), weekOf(day + 6)); assert.equal(weekOf(day + 7), weekOf(day) + 1); assert.equal(monday(weekOf(day)), day); assert.equal(new Date(day * DAY).getUTCDay(), 1); assert.ok(THEMES > 4); });
test('a corner holds only numbers and short names', () => {
  const { w } = place(['a']); const art = { t: 'artL', x: 1, z: 1, y: 1.55, s: 85582 }, plant = { t: 'grow', st: 'pandan', x: 1, z: 1, pl: 20811 }; w.enter('a', corner({ items: [art, plant] }), T); assert.deepEqual(w.view('a', T).mine.items, [art, plant]); w.withdraw('a'); assert.equal(w.enter('a', corner(), T), 0); assert.equal(w.enter('a', corner({ a: 2 }), T), 0); const m = w.view('a', T).mine; assert.equal(m.a, 2); assert.deepEqual(m.items, [{ t: 'sofa', x: 1, z: 1, st: 'sofa2', c: '#aabbcc' }]);
  for (const e of [null, {}, corner({ items: [] }), corner({ a: 9 }), corner({ r: [[0, 0, 'x', 3]] }), corner({ items: [{ t: 'sofa', note: 'call me' }] }), corner({ items: [{ t: '<b>' }] }), corner({ items: Array(61).fill({ t: 'sofa' }) }), corner({ pal: 'my number is' })]) assert.throws(() => w.enter('a', e, T), { code: 400 });
});
test('votes between two corners, a title for the winner the week after, worn or not', () => {
  const { w, db } = place(['a', 'b', 'c', 'd', 'e']); w.enter('a', corner(), T); w.enter('b', corner(), T); w.enter('c', corner(), T);
  assert.ok(!w.view('a', T).pair.some(q => q.n === 1)); assert.ok(!JSON.stringify(w.view('d', T).pair).match(/"(id|name|resident)"/));
  assert.equal(w.vote('d', 2, 1, T), 3); assert.equal(w.vote('d', 2, 3, T), 0); w.vote('e', 2, 1, T); w.vote('e', 3, 1, T);
  assert.throws(() => w.vote('d', 1, 2, T), { code: 409 }); assert.throws(() => w.vote('a', 1, 2, T), { code: 400 }); assert.throws(() => w.vote('d', 2, 2, T), { code: 400 }); assert.throws(() => w.vote('d', 2, 99, T), { code: 400 }); assert.throws(() => w.enter('b', corner(), T), { code: 409 });
  assert.equal(w.settle(T), true); assert.equal(w.titleOf('b', T), -1); const next = T + 7 * DAY; assert.throws(() => w.vote('d', 1, 3, next), { code: 400 }); assert.equal(w.settle(next), true); assert.equal(w.settle(next), false); assert.deepEqual(w.held('b', next), [0]); assert.equal(w.titleOf('b', next), 0); assert.ok(w.holders(next).has('b'));
  assert.equal(w.view('a', next).won.find(q => q.kind === 0).name, 'B'); db.prepare('INSERT INTO wears VALUES(?,?)').run('b', -1); assert.equal(w.titleOf('b', next), -1); assert.equal(w.titleOf('b', next + 7 * DAY), -1); assert.deepEqual(w.view('b', next + 7 * DAY).medals, [[0, 1]]); assert.throws(() => w.wear('a', 0), { code: 400 });
});
test('hearts need a visit; boards show the top and your own place', () => {
  const ids = ['a', 'b', 'c', 'd', 'e'], { w, g, db } = place(ids); assert.throws(() => w.heart('b', 'a', T), { code: 409 }); g.visited('b', 'a', T); g.visited('c', 'a', T); g.visited('b', 'c', T);
  assert.deepEqual(w.heart('b', 'a', T), { given: true }); assert.deepEqual(w.heart('b', 'a', T + DAY), { given: false }); w.heart('c', 'a', T); w.heart('b', 'c', T); const v = w.view('e', T);
  assert.deepEqual(v.week[0].top.map(q => [q.name, q.n]), [['A', 2], ['C', 1]]); assert.deepEqual(v.week[1].top.map(q => [q.name, q.n]), [['B', 2], ['C', 1]]);
  for (const id of ids) g.earn(id, id < 'd' ? 'smoke' : 'water', T); assert.equal(w.view('e', T).week[2].top.length, 3); assert.deepEqual(w.view('e', T).week[2].me, { at: 5, n: 3 });
  db.prepare('INSERT INTO blocks VALUES(?,?)').run('a', 'e'); assert.ok(!JSON.stringify(w.view('e', T)).includes('"A"')); w.settle(T + 7 * DAY); assert.ok(w.held('a', T + 7 * DAY).includes(1)); assert.ok(w.held('b', T + 7 * DAY).includes(2));
});
test('the founder can let a few people in early', () => { const { g } = place(['a']); const r = { id: 'a', state: 'in', founder: 0 }; g.openTo(false); assert.equal(g.plays(r), false); g.letTry('a', true); assert.equal(g.plays(r), true); assert.deepEqual(g.testers(), ['a']); g.letTry('a', false); assert.equal(g.plays(r), false); });
