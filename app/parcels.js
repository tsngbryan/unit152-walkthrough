// Daily parcels: one a day at the front door of every resident, up to three wait. What is inside is drawn here when it is opened, so a page cannot ask for a piece.
// A piece's place in this list is what the database keeps, so add at the end. [kind, name, months it is in season; none means all year].
// A fourth entry is the homemaker level that opens it. 'grow' is a seedling (src/js/12e-seedlings.js).
// 'gift', 'gifts' and 'giftw' are furniture on the floor, the table and the wall (src/js/12d-gifts.js); 'wear' is the place in WORN there
import { finish } from './collections.js';

export const FINDS = [
  ['gift', 'tree', [11, 12]], ['gift', 'kumquat', [1, 2]], ['gift', 'arcade', , 5], ['gift', 'gumball', , 3],
  ['gifts', 'ginger', [11, 12]], ['gifts', 'globe', [11, 12]], ['gifts', 'lava'], ['gifts', 'diya', [10, 11]], ['gifts', 'tingkat'], ['gifts', 'kopi'],
  ['giftw', 'wreath', [11, 12]], ['giftw', 'lanterns', [1, 2, 9]], ['giftw', 'ketupat', [2, 3]], ['giftw', 'crackers', [1, 2]], ['giftw', 'neon', , 4],
  ['wear', 1, [11, 12]], ['wear', 2], ['wear', 3, , 4], ['wear', 4], ['wear', 5, , 2], ['wear', 6], ['wear', 7, [11, 12]],
  ['grow', 'marigold'], ['grow', 'pandan'], ['grow', 'sunflower', , 2], ['grow', 'chilli', , 3], ['grow', 'limau', , 4], ['grow', 'bougain', , 5],
  ['petfind', 'saga'], ['petfind', 'feather'], ['petfind', 'shell'], ['petfind', 'marbles'], ['petfind', 'stones'], ['petfind', 'frangipani'], ['petfind', 'gasing'], ['petfind', 'bell'], // never in a parcel: a pet brings these (petfinds.js)
  // the collections (src/js/12h-collections.js). kstall, dragon, curio and cart are the prizes that end one, and are never drawn: see collections.js
  ['coll', 'ktable'], ['coll', 'kchair'], ['colls', 'ktin'], ['colls', 'kflask'], ['collw', 'kclock'], ['coll', 'kstall'],
  ['colls', 'capteh'], ['colls', 'tincar'], ['coll', 'dragon'], ['collw', 'curio'], ['coll', 'cart'],
  ['coll', 'willow', [1, 2]], ['colls', 'tray', [1, 2]], ['coll', 'pelita', [2, 3]], ['colls', 'kuih', [2, 3]], ['collf', 'kolam', [10, 11]], ['coll', 'vilakku', [10, 11]], ['colls', 'nutc', [11, 12]], ['collw', 'stocking', [11, 12]],
];
const PRIZES = new Set(['kstall', 'dragon', 'curio', 'cart'].map(k => FINDS.findIndex(f => f[1] === k)));
const WAIT = 3, WRAPS = 5, BASE = { gift: 'tree', gifts: 'ginger', giftw: 'wreath', grow: 'marigold', petfind: 'saga', coll: 'ktable', colls: 'ktin', collw: 'kclock', collf: 'kolam' }, WELCOME = FINDS.findIndex(f => f[1] === 'marigold');
export const sgDay = (t = Date.now()) => Math.floor((t + 8 * 3_600_000) / 86_400_000);
const monthOf = t => new Date(t + 8 * 3_600_000).getUTCMonth() + 1;

// something new first, and half of the time something of the season; a second copy of furniture only once everything has been found
export function draw(owned, month, rand, level = 1) {
  const open = FINDS.map((f, i) => i).filter(i => FINDS[i][0] !== 'petfind' && !PRIZES.has(i) && (!FINDS[i][2] || FINDS[i][2].includes(month)) && (FINDS[i][3] || 1) <= level), fresh = open.filter(i => !owned.has(i));
  const season = fresh.filter(i => FINDS[i][2]), pool = season.length && rand(2) ? season : fresh.length ? fresh : open.filter(i => FINDS[i][0] !== 'wear');
  return pool[rand(pool.length)];
}

export function parcels({ db, tx, Refuse, rand, spare = () => rand(5) === 0 }) {
  db.exec(`CREATE TABLE IF NOT EXISTS parcels(n INTEGER PRIMARY KEY, resident TEXT NOT NULL REFERENCES residents(id) ON DELETE CASCADE, wrap INTEGER NOT NULL, at INTEGER NOT NULL);
    CREATE TABLE IF NOT EXISTS rounds(resident TEXT PRIMARY KEY REFERENCES residents(id) ON DELETE CASCADE, day INTEGER NOT NULL);
    CREATE TABLE IF NOT EXISTS finds(resident TEXT NOT NULL REFERENCES residents(id) ON DELETE CASCADE, item INTEGER NOT NULL, count INTEGER NOT NULL, PRIMARY KEY(resident, item));`);
  // a parcel may already know its contents, and who sent it
  for (const c of ['item INTEGER', 'sender TEXT']) if (!db.prepare('SELECT 1 FROM pragma_table_info(\'parcels\') WHERE name=?').get(c.split(' ')[0])) db.exec('ALTER TABLE parcels ADD COLUMN ' + c);
  db.exec('CREATE TABLE IF NOT EXISTS gifts(sender TEXT NOT NULL REFERENCES residents(id) ON DELETE CASCADE, receiver TEXT NOT NULL REFERENCES residents(id) ON DELETE CASCADE, day INTEGER NOT NULL, item INTEGER NOT NULL, PRIMARY KEY(sender, receiver, day)) WITHOUT ROWID; CREATE INDEX IF NOT EXISTS gifts_day ON gifts(day)');
  const mine = id => db.prepare('SELECT item, count FROM finds WHERE resident=? ORDER BY item').all(id).map(q => [q.item, q.count]);
  const waiting = id => db.prepare('SELECT n, wrap, p.at, sender, r.name "from" FROM parcels p LEFT JOIN residents r ON r.id=sender WHERE resident=? ORDER BY n').all(id).map(({ from, ...q }) => from ? { ...q, sender: 'neighbour', from } : q);
  const reward = id => finish(db, id);
  // the courier comes when somebody looks: a parcel for every day since the last round, as many as the doorstep holds
  function round(id, now = Date.now()) {
    return tx(() => {
      const day = sgDay(now), seen = db.prepare('SELECT day FROM rounds WHERE resident=?').get(id), last = seen?.day ?? day - 1, there = db.prepare('SELECT count(*) n FROM parcels WHERE resident=?').get(id).n;
      if (day > last) {
        if (!seen) add(id, { item: WELCOME, wrap: 0, now });
        for (let i = Math.min(day - last, WAIT - there); i > 0; i--) db.prepare('INSERT INTO parcels(resident, wrap, at) VALUES(?,?,?)').run(id, rand(WRAPS), now);
        db.prepare('INSERT INTO rounds VALUES(?,?) ON CONFLICT(resident) DO UPDATE SET day=excluded.day').run(id, day);
      }
      const prize = reward(id); return { ...prize, waiting: waiting(id), finds: mine(id) };
    });
  }
  // one more at the door, whatever is waiting there: a welcome, or a neighbour's thanks
  function add(id, { item = null, sender = null, wrap = rand(WRAPS), now = Date.now() } = {}) { db.prepare('INSERT INTO parcels(resident, wrap, at, item, sender) VALUES(?,?,?,?,?)').run(id, wrap, now, item, sender); }
  function open(id, n, level = 1, now = Date.now()) {
    return tx(() => {
      const p = Number.isInteger(n) && db.prepare('DELETE FROM parcels WHERE n=? AND resident=? RETURNING item').get(n, id); if (!p) throw new Refuse(404, 'That parcel is already open.');
      const has = mine(id), twins = has.length > 3 && p.item === null && spare() ? has.map(q => q[0]).filter(i => !PRIZES.has(i) && !['wear', 'petfind'].includes(FINDS[i][0])) : [];
      // now and then a second copy of something, to put up twice or give to a neighbour
      const item = p.item ?? (twins.length ? twins[rand(twins.length)] : draw(new Set(has.map(q => q[0])), monthOf(now), rand, level));
      db.prepare('INSERT INTO finds VALUES(?,?,1) ON CONFLICT(resident, item) DO UPDATE SET count=count+1').run(id, item);
      const prize = reward(id); return { item, ...prize, waiting: waiting(id), finds: mine(id) };
    });
  }
  // a spare goes to a neighbour's door, one a day for each neighbour. items is the giver's saved home: a copy that stands there is not spare
  function give(id, to, item, items, now = Date.now()) {
    return tx(() => {
      const has = db.prepare('SELECT count FROM finds WHERE resident=? AND item=?').get(id, Number.isInteger(item) ? item : -1)?.count || 0; if (has < 2 || PRIZES.has(item) || FINDS[item][0] === 'wear') throw new Refuse(400, 'You have no spare one of those.');
      const [t, st] = FINDS[item]; if (items.filter(o => o?.t === t && (o.st || BASE[t]) === st).length >= has) throw new Refuse(409, 'Both are in your home. Take one out first.');
      if (db.prepare('SELECT count(*) n FROM parcels WHERE resident=?').get(to).n >= WAIT * 2) throw new Refuse(409, 'Their doorstep is full. Try again later.');
      if (!db.prepare('INSERT OR IGNORE INTO gifts VALUES(?,?,?,?)').run(id, to, sgDay(now), item).changes) throw new Refuse(409, 'One gift a day for each neighbour. Try again tomorrow.');
      db.prepare('UPDATE finds SET count=count-1 WHERE resident=? AND item=?').run(id, item); add(to, { item, sender: id, now }); return { waiting: waiting(id), finds: mine(id) };
    });
  }
  // a home holds no more parcel pieces than its owner has unwrapped, and an avatar wears only what came out of one
  function checkHome(id, items) {
    const n = {}; for (const o of items) if (o && Object.hasOwn(BASE, o.t)) { const k = o.t + '.' + (typeof o.st === 'string' ? o.st : BASE[o.t]); n[k] = (n[k] || 0) + 1; }
    if (!Object.keys(n).length) return; const has = Object.fromEntries(mine(id).map(([i, c]) => [FINDS[i][0] + '.' + FINDS[i][1], c]));
    for (const k in n) if (n[k] > (has[k] || 0)) throw new Refuse(400, 'This home has a parcel piece you have not unwrapped.');
  }
  function checkLook(id, look) { const w = look?.a25; if (w && !mine(id).some(([i]) => FINDS[i][0] === 'wear' && FINDS[i][1] === w)) throw new Refuse(400, 'You have not unwrapped that yet.'); }
  return { give, round, add, waiting, open, checkHome, checkLook };
}
