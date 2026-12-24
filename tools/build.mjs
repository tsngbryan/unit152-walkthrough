// Joins src/ into index.html, the one file that the site, GitHub Pages and the Claude page all serve.
//   node tools/build.mjs           write index.html
//   node tools/build.mjs --check   fail when index.html is not what src/ would give
// The scripts in src/js share one scope and run in the order of their names, so a file may use anything from an earlier one straight away
// and anything from a later one inside functions.
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

const root = path.join(import.meta.dirname, '..'), read = f => fs.readFileSync(path.join(root, f));
const js = fs.readdirSync(path.join(root, 'src/js')).filter(f => f.endsWith('.js')).sort().map(f => read('src/js/' + f)).join('');
// a mark of everything the page fetches with asset(): it changes when any of those files does
const hash = crypto.createHash('sha256');
for (const f of ['surroundings.json', 'surroundings-far.json', ...['furniture', 'people', 'shop'].flatMap(d => fs.readdirSync(path.join(root, d)).filter(f => /\.(bin|webp)$/.test(f)).sort().map(f => d + '/' + f))]) hash.update(f).update(read(f));
const html = read('src/page.html').toString()
  .replace('/*CSS*/\n', () => read('src/style.css').toString())
  .replace('/*JS*/\n', () => js.replace('?v=ASSETS', '?v=' + hash.digest('hex').slice(0, 12)));
const out = path.join(root, 'index.html');
if (process.argv.includes('--check')) {
  if (fs.readFileSync(out, 'utf8') !== html) { console.error('index.html is out of date. Run: npm run build'); process.exit(1); }
} else fs.writeFileSync(out, html);
