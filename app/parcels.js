// Daily parcels: one a day at the front door of every resident, up to three wait. What is inside is drawn here when it is opened, so a page cannot ask for a piece.
// A piece's place in this list is what the database keeps, so add at the end. [kind, name, months it is in season; none means all year].
// 'gift', 'gifts' and 'giftw' are furniture on the floor, the table and the wall (src/js/12d-gifts.js); 'wear' is the place in WORN there
export const FINDS = [
  ['gift', 'tree', [11, 12]], ['gift', 'kumquat', [1, 2]], ['gift', 'arcade'], ['gift', 'gumball'],
  ['gifts', 'ginger', [11, 12]], ['gifts', 'globe', [11, 12]], ['gifts', 'lava'], ['gifts', 'diya', [10, 11]], ['gifts', 'tingkat'], ['gifts', 'kopi'],
  ['giftw', 'wreath', [11, 12]], ['giftw', 'lanterns', [1, 2, 9]], ['giftw', 'ketupat', [2, 3]], ['giftw', 'crackers', [1, 2]], ['giftw', 'neon'],
  ['wear', 1, [11, 12]], ['wear', 2], ['wear', 3], ['wear', 4], ['wear', 5], ['wear', 6], ['wear', 7, [11, 12]],
  ['petfind', 'saga'], ['petfind', 'feather'], ['petfind', 'shell'], ['petfind', 'marbles'], ['petfind', 'stones'], ['petfind', 'frangipani'], ['petfind', 'gasing'], ['petfind', 'bell'], // never in a parcel: a pet brings these (petfinds.js)
];
const WAIT = 3, WRAPS = 5, BASE = { gift: 'tree', gifts: 'ginger', giftw: 'wreath', petfind: 'saga' };
export const sgDay = (t = Date.now()) => Math.floor((t + 8 * 3_600_000) / 86_400_000);
const monthOf = t => new Date(t + 8 * 3_600_000).getUTCMonth() + 1;

// something new first, and half of the time something of the season; a second copy of furniture only once everything has been found
export function draw(owned, month, rand) {
  const open = FINDS.map((f, i) => i).filter(i => FINDS[i][0] !== 'petfind').filter(i => !FINDS[i][2] || FINDS[i][2].includes(month)), fresh = open.filter(i => !owned.has(i));
  const season = fresh.filter(i => FINDS[i][2]), pool = season.length && rand(2) ? season : fresh.length ? fresh : open.filter(i => FINDS[i][0] !== 'wear');
  return pool[rand(pool.length)];
}

export function parcels({ db, tx, Refuse, rand }) {
  db.exec(`CREATE TABLE IF NOT EXISTS parcels(n INTEGER PRIMARY KEY, resident TEXT NOT NULL REFERENCES residents(id) ON DELETE CASCADE, wrap INTEGER NOT NULL, at INTEGER NOT NULL);
    CREATE TABLE IF NOT EXISTS rounds(resident TEXT PRIMARY KEY REFERENCES residents(id) ON DELETE CASCADE, day INTEGER NOT NULL);
    CREATE TABLE IF NOT EXISTS finds(resident TEXT NOT NULL REFERENCES residents(id) ON DELETE CASCADE, item INTEGER NOT NULL, count INTEGER NOT NULL, PRIMARY KEY(resident, item));`);
  const mine = id => db.prepare('SELECT item, count FROM finds WHERE resident=? ORDER BY item').all(id).map(q => [q.item, q.count]);
  const waiting = id => db.prepare('SELECT n, wrap, at FROM parcels WHERE resident=? ORDER BY n').all(id);
  // the courier comes when somebody looks: a parcel for every day since the last round, as many as the doorstep holds
  function round(id, now = Date.now()) {
    return tx(() => {
      const day = sgDay(now), last = db.prepare('SELECT day FROM rounds WHERE resident=?').get(id)?.day ?? day - 1, there = db.prepare('SELECT count(*) n FROM parcels WHERE resident=?').get(id).n;
      if (day > last) {
        for (let i = Math.min(day - last, WAIT - there); i > 0; i--) db.prepare('INSERT INTO parcels(resident, wrap, at) VALUES(?,?,?)').run(id, rand(WRAPS), now);
        db.prepare('INSERT INTO rounds VALUES(?,?) ON CONFLICT(resident) DO UPDATE SET day=excluded.day').run(id, day);
      }
      return { waiting: waiting(id), finds: mine(id) };
    });
  }
  function open(id, n, now = Date.now()) {
    return tx(() => {
      if (!Number.isInteger(n) || !db.prepare('DELETE FROM parcels WHERE n=? AND resident=?').run(n, id).changes) throw new Refuse(404, 'That parcel is already open.');
      const item = draw(new Set(mine(id).map(q => q[0])), monthOf(now), rand);
      db.prepare('INSERT INTO finds VALUES(?,?,1) ON CONFLICT(resident, item) DO UPDATE SET count=count+1').run(id, item);
      return { item, waiting: waiting(id), finds: mine(id) };
    });
  }
  // a home holds no more parcel pieces than its owner has unwrapped, and an avatar wears only what came out of one
  function checkHome(id, items) {
    const n = {}; for (const o of items) if (o && Object.hasOwn(BASE, o.t)) { const k = o.t + '.' + (typeof o.st === 'string' ? o.st : BASE[o.t]); n[k] = (n[k] || 0) + 1; }
    if (!Object.keys(n).length) return; const has = Object.fromEntries(mine(id).map(([i, c]) => [FINDS[i][0] + '.' + FINDS[i][1], c]));
    for (const k in n) if (n[k] > (has[k] || 0)) throw new Refuse(400, 'This home has a parcel piece you have not unwrapped.');
  }
  function checkLook(id, look) { const w = look?.a25; if (w && !mine(id).some(([i]) => FINDS[i][0] === 'wear' && FINDS[i][1] === w)) throw new Refuse(400, 'You have not unwrapped that yet.'); }
  return { round, open, checkHome, checkLook };
}
