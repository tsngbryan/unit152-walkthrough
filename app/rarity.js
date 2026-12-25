// How rare a piece from a parcel is. The page shows it as an effect around the piece (src/js/12m-rarity.js, which names the tiers in the same order).
// Tiers are kept as numbers: 0 common, 1 uncommon, 2 rare, 3 epic, 4 divine, 5 legendary.
// Chances in 1000 for tiers 1 to 5; every other parcel is common. This line is the only place to change them.
export const RATES = [200, 50, 10, 3, 1];
export const tierOf = n => { for (let t = RATES.length; t > 0; t--) { if (n < RATES[t - 1]) return t; n -= RATES[t - 1]; } return 0; };

export const rareTable = db => db.exec('CREATE TABLE IF NOT EXISTS rares(resident TEXT NOT NULL REFERENCES residents(id) ON DELETE CASCADE, item INTEGER NOT NULL, tier INTEGER NOT NULL, count INTEGER NOT NULL, PRIMARY KEY(resident, item, tier)) WITHOUT ROWID');
// what somebody owns: [place in FINDS, how many], and when some of them are not common a third entry, how many of tiers 1 to 5
export function findsOf(db, id) {
  const r = {}; for (const q of db.prepare('SELECT item, tier, count FROM rares WHERE resident=? AND count>0').all(id)) (r[q.item] ||= RATES.map(() => 0))[q.tier - 1] = q.count;
  return db.prepare('SELECT item, count FROM finds WHERE resident=? ORDER BY item').all(id).map(q => r[q.item] ? [q.item, q.count, r[q.item]] : [q.item, q.count]);
}
// adds a piece of a tier to somebody's finds, or takes one away (by = -1)
export function count(db, id, item, tier, by = 1) {
  db.prepare('INSERT INTO finds VALUES(?,?,?) ON CONFLICT(resident, item) DO UPDATE SET count=count+excluded.count').run(id, item, by);
  if (tier) db.prepare('INSERT INTO rares VALUES(?,?,?,?) ON CONFLICT(resident, item, tier) DO UPDATE SET count=count+excluded.count').run(id, item, tier, by);
}
// how many of each tier there are in an entry of findsOf, common first
export const tiersOf = ([, n, r = RATES.map(() => 0)]) => [n - r.reduce((a, b) => a + b, 0), ...r];
