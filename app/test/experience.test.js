import test from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { sgDay } from '../parcels.js';
import { experience, eventOf, levelOf, WORTH } from '../experience.js';

class Refuse extends Error { constructor(s, m) { super(m); this.code = s; } }
const DAY = 86_400_000, NOON = Date.UTC(2026, 11, 24, 4), code = c => e => e.code === c;
function set() {
  const db = new DatabaseSync(':memory:'); db.exec("PRAGMA foreign_keys=ON; CREATE TABLE residents(id TEXT PRIMARY KEY, name TEXT, address BLOB, state TEXT DEFAULT 'in'); INSERT INTO residents(id, name) VALUES('a','Mei'),('b','Arif')");
  const tx = f => { db.exec('BEGIN'); try { const r = f(); db.exec('COMMIT'); return r; } catch (e) { db.exec('ROLLBACK'); throw e; } };
  const seal = (id, v) => Buffer.from(id + JSON.stringify(v)), unseal = (id, b) => { const s = Buffer.from(b).toString(); assert.ok(s.startsWith(id)); return JSON.parse(s.slice(id.length)); };
  return { db, g: experience({ db, tx, Refuse, seal, unseal }) };
}
test('Experience is the founder\'s until it is opened, and never for somebody waiting', () => {
  const { g } = set(), f = { founder: 1, state: 'in' }, r = { founder: 0, state: 'in' }, w = { founder: 0, state: 'waiting' };
  assert.deepEqual([f, r, w].map(g.plays), [true, true, false]); g.openTo(false); assert.deepEqual([f, r, w].map(g.plays), [true, false, false]); assert.throws(() => g.need(r), code(404));
  g.openTo(true); assert.deepEqual([f, r, w].map(g.plays), [true, true, false]); g.openTo(false); assert.equal(g.plays(r), false);
});
test('points count once a day', () => {
  const { g } = set(); assert.equal(g.earn('a', 'parcel', NOON), 5); assert.equal(g.earn('a', 'parcel', NOON + 1), 0); assert.equal(g.earn('a', 'parcel', NOON + DAY), 5); assert.equal(g.total('a'), 10); assert.equal(g.total('b'), 0);
});
test('small jobs: the event of the day turns with the day, and only the founder may try another', () => {
  const { g } = set(), r = { id: 'a', founder: 0 }, day = t => eventOf('a', sgDay(t)); assert.notEqual(day(NOON), day(NOON + DAY)); const [yes, no] = day(NOON) === 'rain' ? ['rain', 'smoke'] : ['smoke', 'rain'];
  assert.equal(g.did(r, yes, NOON), WORTH[yes]); assert.equal(g.did(r, yes, NOON), 0); assert.throws(() => g.did(r, no, NOON), code(400)); assert.equal(g.did({ id: 'a', founder: 1 }, no, NOON), WORTH[no]);
  for (const w of ['parcel', 'x', undefined, '__proto__']) assert.throws(() => g.did(r, w, NOON), code(400)); assert.equal(g.did(r, 'water', NOON), 3); assert.deepEqual(g.state('a', NOON).today.sort(), ['rain', 'smoke', 'water']); assert.deepEqual([0, 19, 20, 549, 550, 9999].map(levelOf), [1, 1, 2, 7, 8, 8]);
});
test('feedback: checked, read by the founder, answered from a list, and forgotten 90 days after it is done', () => {
  const { g, db } = set(), jpg = '/9j/' + 'A'.repeat(40);
  for (const b of [null, { kind: 0, text: ' ' }, { kind: 9, text: 'x' }, { kind: 0, text: 'x'.repeat(501) }, { kind: 0, text: 'x', shot: '"><script>' }, { kind: 0, text: 'x', shot: '/9j/' + 'A'.repeat(400_001) }]) assert.throws(() => g.send('a', b, NOON), code(400));
  g.send('a', { kind: 1, text: 'Hi\u202e there\nsecond', shot: jpg, about: 'phone' }, NOON); g.send('b', { kind: 0, text: 'No picture' }, NOON);
  const all = g.inbox().inbox; assert.deepEqual(all.map(q => [q.name, q.text, q.shot]), [['Arif', 'No picture', false], ['Mei', 'Hi there\nsecond', true]]); assert.equal(g.shot(all[1].n).shot, jpg); assert.throws(() => g.shot(all[0].n), code(404)); assert.equal(g.news(), 2);
  g.sort({ n: all[1].n, state: 2, reply: 1 }, NOON); assert.throws(() => g.sort({ n: all[1].n, reply: 7 }), code(400)); assert.deepEqual(g.sent('a').sent.map(q => [q.state, q.reply]), [[2, 1]]); assert.equal(g.news(), 1);
  g.sweep(NOON + 89 * DAY); assert.equal(g.inbox().inbox.length, 2); g.sweep(NOON + 91 * DAY); assert.equal(g.inbox().inbox.length, 1);
  g.sort({ n: all[0].n, drop: true }); assert.equal(g.inbox().inbox.length, 0);
  for (let i = 0; i < 40; i++) g.send('b', { kind: 0, text: 'again' }); assert.throws(() => g.send('b', { kind: 0, text: 'again' }), code(429)); db.exec("DELETE FROM residents WHERE id='b'"); assert.equal(g.news(), 0);
});
