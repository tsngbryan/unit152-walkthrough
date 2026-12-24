import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { tight } from '../tight.js';
const root = new URL('../../', import.meta.url), src = fs.readFileSync(new URL('src/js/00-setup.js', root), 'utf8');
const untight = new Function(src.slice(src.indexOf('function untight'), src.indexOf('\n', src.indexOf('return out.buffer}'))) + ';return untight')();
test('every model comes out of its small form exactly as it was', () => {
  for (const d of ['people/', 'furniture/']) for (const f of fs.readdirSync(new URL(d, root)).filter(f => f.endsWith('.bin'))) {
    const b = fs.readFileSync(new URL(d + f, root)), t = tight(b); assert.ok(t, f);
    assert.ok(b.equals(Buffer.from(untight(t.buffer.slice(t.byteOffset, t.byteOffset + t.length)))), f);
  }
});
test('a file as it is passes through, and anything else is left alone', () => {
  const b = fs.readFileSync(new URL('people/man.bin', root)), a = b.buffer.slice(b.byteOffset, b.byteOffset + b.length);
  assert.equal(untight(a), a); assert.equal(tight(Buffer.from('nothing to see')), null);
});
