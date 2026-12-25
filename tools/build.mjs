// Joins src/ into index.html, the one file that the site, GitHub Pages and the Claude page all serve.
//   node tools/build.mjs           write index.html
//   node tools/build.mjs --check   fail when index.html is not what src/ would give
// The scripts in src/js share one scope and run in the order of their names, so a file may use anything from an earlier one straight away
// and anything from a later one inside functions.
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { spawnSync } from 'node:child_process';
import { brotli, tight } from '../app/tight.js';

const root = path.join(import.meta.dirname, '..'), read = f => fs.readFileSync(path.join(root, f));
const js = fs.readdirSync(path.join(root, 'src/js')).filter(f => f.endsWith('.js')).sort().map(f => read('src/js/' + f)).join('');
// a mark of everything the page fetches with asset(): it changes when any of those files does
const hash = crypto.createHash('sha256');
for (const f of ['surroundings.json', 'surroundings-far.json', ...['furniture', 'people', 'shop', 'themes'].flatMap(d => fs.readdirSync(path.join(root, d)).filter(f => /\.(bin|webp)$/.test(f)).sort().map(f => d + '/' + f))]) hash.update(f).update(read(f));
const mark = hash.digest('hex').slice(0, 12);
// what the models weigh as the server sends them, in units of 10 KB. Worked out again only when a file changed, since it takes a few seconds
const sizesAt = path.join(root, 'src/sizes.json'), checking = process.argv.includes('--check');
let sizes = fs.existsSync(sizesAt) ? JSON.parse(fs.readFileSync(sizesAt, 'utf8')) : {};
if (sizes.mark !== mark && !checking) {
  const of = {};
  for (const d of ['furniture', 'people']) for (const f of fs.readdirSync(path.join(root, d)).sort()) {
    if (d === 'people' ? !f.endsWith('.bin') || f.startsWith('you-') : !/\.(bin|webp)$/.test(f)) continue;
    const b = read(d + '/' + f); of[d + '/' + f] = Math.max(1, Math.round((f.endsWith('.bin') ? brotli(tight(b) || b) : b).length / 1e4));
  }
  sizes = { mark, of }; fs.writeFileSync(sizesAt, JSON.stringify(sizes));
}
const html = read('src/page.html').toString()
  .replace('/*CSS*/\n', () => read('src/style.css').toString())
  .replace('/*JS*/\n', () => js.replace('?v=ASSETS', '?v=' + mark).replace('SIZES_HERE', () => JSON.stringify(sizes.of)).replace('LS_MARK', `'${mark}'`));
const out = path.join(root, 'index.html');
if (process.argv.includes('--check')) {
  if (fs.readFileSync(out, 'utf8') !== html) { console.error('index.html is out of date. Run: npm run build'); process.exit(1); }
} else {
  // two files that use the same name would leave visitors with a page that never opens
  const tmp = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'build-')), 'page.mjs');
  fs.writeFileSync(tmp, html.match(/<script type="module">([\s\S]*?)<\/script>/)[1]);
  const { status, stderr } = spawnSync(process.execPath, ['--check', tmp]); fs.rmSync(path.dirname(tmp), { recursive: true });
  if (status) { console.error(String(stderr).split('\n').slice(0, 5).map(l => l.slice(0, 300)).join('\n')); process.exit(1); }
  fs.writeFileSync(out, html);
}
