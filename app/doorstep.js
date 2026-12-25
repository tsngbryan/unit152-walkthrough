// A parcel for somebody without an account. What is inside is drawn here when it is opened, and goes to the page as a sealed
// ticket that only this server can read or make. Nothing is stored until the person has an account and hands the ticket in.
// The tier is always the same: a visitor can ask for another parcel by clearing the browser, and must gain nothing by it.
import { draw, FINDS } from './parcels.js';
import { count, findsOf } from './rarity.js';

const DAY = 86_400_000, DAYS = 7, TIER = 1, AAD = 'doorstep', TICKET = /^t\.[A-Za-z0-9_-]{60,280}$/;
// only pieces that stand on the floor: they are seen at once in a home, and there is always a place for one
const NOT = new Set(FINDS.map((f, i) => ['gift', 'coll'].includes(f[0]) ? -1 : i));

export function doorstep({ db, tx, Refuse, rand, seal, unseal }) {
  db.exec('CREATE TABLE IF NOT EXISTS welcomed(resident TEXT PRIMARY KEY REFERENCES residents(id) ON DELETE CASCADE, ticket TEXT NOT NULL)');
  function open(now = Date.now()) {
    const item = draw(NOT, new Date(now + 8 * 3_600_000).getUTCMonth() + 1, rand), until = now + DAYS * DAY;
    return { item, tier: TIER, until, ticket: 't.' + seal(AAD, { item, until, n: rand(2 ** 40) }).toString('base64url') };
  }
  // what a ticket holds, or null when it is not one of ours or has run out
  function read(t, now = Date.now()) {
    if (typeof t !== 'string' || !TICKET.test(t)) return null;
    try { const q = unseal(AAD, Buffer.from(t.slice(2), 'base64url')); return q.until > now && FINDS[q.item] ? q : null; } catch { return null; }
  }
  // the piece becomes theirs, once per account. The same ticket again gives the same answer, in case the first one got lost
  function keep(id, t, now = Date.now()) {
    const q = read(t, now); if (!q) throw new Refuse(410, 'That parcel has gone back.');
    return tx(() => {
      const mark = String(q.n), first = db.prepare('INSERT OR IGNORE INTO welcomed VALUES(?,?)').run(id, mark).changes > 0; if (first) count(db, id, q.item, TIER);
      return { kept: first || db.prepare('SELECT ticket FROM welcomed WHERE resident=?').get(id).ticket === mark, finds: findsOf(db, id) };
    });
  }
  return { open, read, keep };
}
