// Block goals: the points everyone in a block earns in a calendar month (Singapore time) light up its festive garden together, in four steps.
// Nothing is spent: this adds up the points table, so homemaker levels stay as they are.
import { sgDay } from './parcels.js';

export const blockOf = unit => unit >= 130 && unit <= 142 ? '125A' : unit >= 144 && unit <= 156 ? '126A' : null;
// the look of each month, January first; the page draws these names (LOOKS in src/js/08d-festive.js)
export const LOOKS = ['cny', 'cny', 'raya', 'town', 'town', 'town', 'town', 'national', 'moon', 'deepavali', 'deepavali', 'christmas'];
// points for each neighbour who took part this month, and how many must take part before anything is shown: with fewer, the total would tell what one person did
export const EACH = 60, FEW = 3, STEPS = 4;

export function blockgoal({ db, unseal }) {
  db.exec('CREATE TABLE IF NOT EXISTS blocklights(block TEXT NOT NULL, month INTEGER NOT NULL, step INTEGER NOT NULL, PRIMARY KEY(block, month))');
  const known = new Map(); // homes are kept encrypted, so what was read stays here until it changes
  function home(id, address) {
    if (!address) return null; const seen = known.get(id), sealed = Buffer.from(address); if (seen?.sealed.equals(sealed)) return seen.block;
    if (known.size > 5000) known.clear();
    const block = blockOf(unseal(id, address)?.unit); known.set(id, { sealed, block }); return block;
  }
  // what a resident may see: the look and step of their block, and how far it is once enough neighbours take part
  return function look(id, now = Date.now()) {
    const me = db.prepare('SELECT address FROM residents WHERE id=?').get(id), block = me && home(id, me.address); if (!block) return null;
    const d = new Date(now + 8 * 3_600_000), y = d.getUTCFullYear(), m = d.getUTCMonth(), first = Date.UTC(y, m, 1) / 86_400_000, month = y * 12 + m;
    let sum = 0, people = 0;
    for (const r of db.prepare("SELECT r.id, r.address, sum(p.n) n FROM points p JOIN residents r ON r.id=p.resident WHERE p.day>=? AND p.day<=? AND r.state='in' GROUP BY r.id").all(first, sgDay(now))) if (home(r.id, r.address) === block) { sum += r.n; people++; }
    const kept = db.prepare('SELECT step FROM blocklights WHERE block=? AND month=?').get(block, month)?.step || 0, out = { name: block, look: LOOKS[m], step: kept };
    if (people < FEW) return { ...out, few: FEW };
    const part = Math.min(1, sum / (people * EACH)), step = Math.max(kept, Math.floor(part * STEPS));
    // a step that was reached stays, also when somebody new joins in and the goal grows
    if (step > kept) db.prepare('INSERT INTO blocklights VALUES(?,?,?) ON CONFLICT(block, month) DO UPDATE SET step=max(step, excluded.step)').run(block, month, step);
    return { ...out, step, part: Math.floor(Math.max(part, step / STEPS) * 100) };
  };
}
