// A small find that a pet brings its owner, on about every second day. It is chosen here and waits until it is picked up, so a missed day costs nothing.
import { FINDS, sgDay } from './parcels.js';
import { finish } from './collections.js';

const SMALL = FINDS.flatMap((f, i) => f[0] === 'petfind' ? [i] : []);

export function petfinds({ db, tx, Refuse, rand }) {
  // item is the find that waits, or -1
  db.exec('CREATE TABLE IF NOT EXISTS petfinds(resident TEXT PRIMARY KEY REFERENCES residents(id) ON DELETE CASCADE, day INTEGER NOT NULL, item INTEGER NOT NULL)');
  const row = id => db.prepare('SELECT day, item FROM petfinds WHERE resident=?').get(id);
  const put = (id, day, item) => db.prepare('INSERT INTO petfinds VALUES(?,?,?) ON CONFLICT(resident) DO UPDATE SET day=excluded.day, item=excluded.item').run(id, day, item);
  // the first time there is always something; after that, one day in two. New finds come before second copies
  function look(id, now = Date.now()) {
    return tx(() => {
      const q = row(id), day = sgDay(now); if (q && (q.item >= 0 || q.day >= day)) return { item: q.item };
      const has = new Set(db.prepare('SELECT item FROM finds WHERE resident=?').all(id).map(f => f.item)), fresh = SMALL.filter(i => !has.has(i)), pool = fresh.length ? fresh : SMALL;
      const item = q && rand(2) ? -1 : pool[rand(pool.length)]; put(id, day, item); return { item };
    });
  }
  function take(id) {
    return tx(() => {
      const q = row(id); if (!q || q.item < 0) throw new Refuse(404, 'That was picked up already.');
      put(id, q.day, -1); db.prepare('INSERT INTO finds VALUES(?,?,1) ON CONFLICT(resident, item) DO UPDATE SET count=count+1').run(id, q.item);
      const prize = finish(db, id); return { item: q.item, ...prize, finds: db.prepare('SELECT item, count FROM finds WHERE resident=? ORDER BY item').all(id).map(f => [f.item, f.count]) };
    });
  }
  return { look, take };
}
