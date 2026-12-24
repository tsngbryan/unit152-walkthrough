import test from 'node:test';
import assert from 'node:assert/strict';
import { EventEmitter } from 'node:events';
import { together, FULL } from '../together.js';

class Refuse extends Error { constructor(code, m) { super(m); this.code = code; } }
const line = () => Object.assign(new EventEmitter(), { got: [], writeHead() {}, end() { this.ended = true; }, write(s) { if (s.startsWith('data: ')) this.got.push(JSON.parse(s.slice(6))); } });
const nap = ms => new Promise(r => setTimeout(r, ms));
function place(more = {}) { let t = 1e6; const open = new Set(['mei', 'raj', 'siti']), paid = [], w = together({ Refuse, may: id => open.has(id), stayed: (g, h) => { paid.push(g + '>' + h); return { [g]: 10, [h]: 0 }; }, phrases: ['Hello!', 'Bye!'], now: () => t, ...more }); return { w, open, paid, later: ms => { t += ms; } }; }
const come = (w, id, home = 'mei') => { const l = line(); w.enter({ id, name: id, look: { w: 1 } }, home, l); return Object.assign(l, l.got[0]); };

test('guests see who is there, moves, words from the list, and leaving', async () => {
  const { w } = place(), a = come(w, 'mei'), b = come(w, 'raj'); assert.deepEqual(a.all, []); assert.equal(b.all[0].name, 'mei'); assert.equal(b.all[0].host, true); assert.equal(a.got[1].in.name, 'raj');
  assert.ok(!JSON.stringify([a.got, b.all]).includes(b.ticket)); assert.ok(!('id' in b.all[0]));
  w.move({ t: b.ticket, at: [1.234, -2, .5, 0] }); await nap(320); assert.deepEqual(a.got.at(-1), { m: [[b.you, 1.23, -2, .5, 0]] });
  w.move({ t: b.ticket, say: 1 }); assert.deepEqual(a.got.at(-1), { say: [b.you, 1] }); w.move({ t: b.ticket, do: 0 }); assert.deepEqual(a.got.at(-1), { do: [b.you, 0] });
  for (const o of [{ say: 2 }, { say: 'hi' }, { do: 99 }, { at: [1, 2, NaN, 0] }, { at: [1e9, 0, 0, 0] }, { at: ['x', 0, 0, 0] }]) assert.throws(() => w.move({ t: b.ticket, ...o }), { code: 400 });
  assert.throws(() => w.move({ t: 'made up', say: 1 }), { code: 404 }); 
  // a broken line that comes back is not a goodbye
  const n = a.got.length; b.emit('close'); const b2 = come(w, 'raj'); assert.equal(b2.you, b.you); assert.equal(b2.back, true); assert.notEqual(b2.ticket, b.ticket); assert.equal(b2.all[0].name, 'mei'); assert.throws(() => w.move({ t: b.ticket, say: 1 }), { code: 404 }); w.move({ t: b2.ticket, say: 0 }); assert.deepEqual(a.got.slice(n), [{ say: [b.you, 0] }]);
  b2.emit('close'); await nap(8100); assert.deepEqual(a.got.at(-1), { out: b.you }); assert.equal(w.size(), 1); a.emit('close'); await nap(8100); assert.equal(w.size(), 0);
});
test('a closed door, a second phone and a full home', () => {
  const { w, open } = place(), a = come(w, 'mei'), b = come(w, 'raj'), b2 = come(w, 'raj'); assert.deepEqual(b.got.at(-1), { bye: 'moved' }); assert.equal(w.size(), 2);
  w.fresh('mei'); assert.deepEqual(b2.got.at(-1), { home: 1 }); assert.deepEqual(w.awake(), ['mei']);
  open.delete('raj'); w.check(); assert.deepEqual(b2.got.at(-1), { bye: 'closed' }); assert.ok(b2.ended); assert.equal(w.size(), 1);
  for (let i = 0; i < FULL; i++) open.add('g' + i); for (let i = 1; i < FULL; i++) come(w, 'g' + i); assert.throws(() => come(w, 'late'), { code: 409 }); assert.equal(w.size(), FULL); a.emit('close'); assert.equal(come(w, 'mei').back, true); assert.equal(w.size(), FULL);
});
test('a visit counts once it has lasted, and talk is slowed down', async () => {
  const { w, paid, later } = place(); come(w, 'mei'); const b = come(w, 'raj'); await nap(300); assert.deepEqual(paid, []); later(21_000); await nap(600); assert.deepEqual(paid, ['raj>mei']); assert.deepEqual(b.got.at(-1), { won: 10, from: 'visit' });
  assert.throws(() => { for (let i = 0; i < 20; i++) w.move({ t: b.ticket, do: 1 }); }, { code: 429 }); later(5000); w.move({ t: b.ticket, do: 1 });
});
