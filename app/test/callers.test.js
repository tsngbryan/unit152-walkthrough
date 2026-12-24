import test from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import fs from 'node:fs';
import { callers, CALLS } from '../callers.js';
import { WORTH } from '../experience.js';

class Refuse extends Error { constructor(s, m) { super(m); this.status = s; } }
const DAY = 86_400_000, NOON = Date.UTC(2026, 11, 24, 4);
function set() {
  const db = new DatabaseSync(':memory:'); db.exec("PRAGMA foreign_keys=ON; CREATE TABLE residents(id TEXT PRIMARY KEY, name TEXT, look TEXT, state TEXT); CREATE TABLE blocks(by TEXT, who TEXT)");
  for (const id of 'abcde') db.prepare("INSERT INTO residents VALUES(?,?,'{}','in')").run(id, id.toUpperCase());
  const tx = f => { db.exec('BEGIN'); try { const r = f(); db.exec('COMMIT'); return r; } catch (e) { db.exec('ROLLBACK'); throw e; } }, won = [];
  return { db, won, c: callers({ db, tx, Refuse, earn: (id, what) => { won.push(id + what); return 5; } }) };
}
test('one caller a day from each neighbour, three at most in the queue', () => {
  const { c } = set(); c.send('b', 'a', 0, NOON); assert.throws(() => c.send('b', 'a', 1, NOON + 1000), /One a day/); c.send('b', 'a', 1, NOON + DAY); c.send('c', 'a', 2, NOON);
  assert.throws(() => c.send('d', 'a', 0, NOON), /queue/); for (const k of [-1, 1.5, '0', CALLS.length, undefined]) assert.throws(() => c.send('d', 'b', k, NOON), /Pick one/);
  const l = c.list('a').callers; assert.deepEqual(l.map(q => [q.name, q.kind]), [['B', 0], ['B', 1], ['C', 2]]); assert.deepEqual(Object.keys(l[0]).sort(), ['at', 'id', 'kind', 'look', 'n', 'name']);
});
test('a caller plays once, for the owner only, and only a finished one earns', () => {
  const { c, won } = set(); c.send('b', 'a', 0, NOON); c.send('c', 'a', 2, NOON); const [p, q] = c.list('a').callers;
  assert.throws(() => c.greet('b', p.n, true), /left already/); assert.equal(c.greet('a', p.n, true).won, 5); assert.throws(() => c.greet('a', p.n, true), /left already/); assert.equal(c.greet('a', q.n).won, 0); assert.deepEqual(won, ['abless']); assert.equal(c.list('a').callers.length, 0);
});
test('no agents: those waiting go, new ones are refused, dances still come', () => {
  const { c } = set(); c.send('b', 'a', 2, NOON); c.send('c', 'a', 0, NOON); c.allow('a', false); assert.deepEqual(c.list('a').callers.map(q => q.kind), [0]); assert.equal(c.list('a').agents, false);
  assert.throws(() => c.send('d', 'a', 3, NOON), /no agents/); c.send('d', 'a', 1, NOON); c.allow('a', true); c.send('e', 'a', 3, NOON); assert.equal(c.list('a').callers.length, 3);
});
test('blocked people disappear, and old callers are cleared', () => {
  const { c, db } = set(); c.send('b', 'a', 0, NOON); db.exec("INSERT INTO blocks VALUES('a','b')"); assert.equal(c.list('a').callers.length, 0); c.sweep(NOON + 15 * DAY); assert.equal(db.prepare('SELECT count(*) n FROM callers').get().n, 0);
});
test('the page has the same list', () => {
  const js = fs.readFileSync(new URL('../../src/js/29f-callers.js', import.meta.url), 'utf8'), names = [...js.match(/const CALLS=\[(.*?)\];/s)[1].matchAll(/k:'(\w+)'/g)].map(m => m[1]);
  assert.deepEqual(names, CALLS.map(q => q[0])); for (const [, w] of CALLS) assert.ok(WORTH[w] > 0);
});
