import test from 'node:test';
import assert from 'node:assert/strict';
import { online, GONE } from '../online.js';

test('counts each open page once, and only while it is there', () => {
  let t = 1e6; const o = online(() => t);
  assert.equal(o.here('a'), 1); assert.equal(o.here('a'), 1); assert.equal(o.here('b'), 2);
  t += GONE - 1000; assert.equal(o.here('b'), 2);
  t += 2000; assert.equal(o.here('b'), 1, 'a went quiet');
  assert.equal(o.here('c'), 2); assert.equal(o.left('c'), 1); assert.equal(o.left('nobody'), 1);
});
