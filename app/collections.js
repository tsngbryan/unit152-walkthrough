// Collections: when somebody has every piece of a set, its prize joins their finds. The page holds the same list (SETS in src/js/29g-collections.js).
// Numbers are places in FINDS (parcels.js). The festivals have no prize.
export const SETS = [
  { name: 'kopi', items: [9, 36, 37, 38, 39, 40], prize: 41 },
  { name: 'games', items: [31, 32, 34, 42, 43], prize: 44 },
  { name: 'nature', items: [28, 29, 30, 33, 35], prize: 45 },
  { name: 'garden', items: [22, 23, 24, 25, 26, 27], prize: 46 },
  { name: 'cny', items: [1, 11, 13, 47, 48] },
  { name: 'raya', items: [12, 49, 50] },
  { name: 'deepavali', items: [7, 51, 52] },
  { name: 'christmas', items: [0, 4, 5, 10, 53, 54] },
];
// gives what is due, inside the caller's transaction, and says which prizes are new
export function finish(db, id) {
  const has = new Set(db.prepare('SELECT item FROM finds WHERE resident=?').all(id).map(f => f.item));
  const prizes = SETS.filter(s => s.prize && !has.has(s.prize) && s.items.every(i => has.has(i))).map(s => s.prize);
  for (const i of prizes) db.prepare('INSERT INTO finds VALUES(?,?,1)').run(id, i);
  return prizes.length ? { prizes } : {};
}
