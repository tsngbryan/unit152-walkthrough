// The week: a theme to furnish a corner for, votes between two corners at a time, hearts for homes that were really visited, and the titles they bring.
// Weeks run from Monday to Sunday in Singapore. A title is worn for the week (or month) after it was won. Boards never hold a unit, and nobody is shown to be last.
import { sgDay } from './parcels.js';

// the same lists, in the same order, as src/js/29i-week.js: a theme and a title are places in them, so add at the end
export const THEMES = 12;
// kinds: 0 Top Decorator, 1 Most Popular Design, 2 Good Neighbour, 3 Top Homemaker for a week; 4 Home of the Month, 5 Homemaker of the Month
const KINDS = 6, PAIRS = 5, LEAST = [0, 1, 1, 20, 2, 60];
export const weekOf = day => Math.floor((day + 3) / 7), monday = week => week * 7 - 3;
const monthOf = day => { const d = new Date(day * 86_400_000); return d.getUTCFullYear() * 12 + d.getUTCMonth(); }, firstOf = m => Date.UTC(Math.floor(m / 12), m % 12, 1) / 86_400_000;

// a corner is numbers and short names only: the floor of one room, a palette, a side to look from and the pieces in it
export function cleanEntry(e, Refuse) {
  const bad = () => { throw new Refuse(400, 'That corner could not be sent.'); }, num = v => typeof v === 'number' && Number.isFinite(v) && Math.abs(v) < 400, word = v => typeof v === 'string' && /^[a-z0-9_]{1,16}$/i.test(v);
  if (!e || !word(e.pal) || !word(e.f) || ![0, 1, 2, 3].includes(e.a) || !Array.isArray(e.r) || !e.r.length || e.r.length > 8 || !e.r.every(q => Array.isArray(q) && q.length === 4 && q.every(num)) || !Array.isArray(e.items) || !e.items.length || e.items.length > 60) bad();
  const items = e.items.map(o => { if (!o || !word(o.t)) bad(); const v = { t: o.t }; for (const [k, x] of Object.entries(o)) { if (k === 't' || k === 'id') continue; if (!/^[a-z]{1,4}$/.test(k)) bad(); if (['s', 'pl'].includes(k) && Number.isInteger(x) && x >= 0 && x < 1e6) v[k] = x; /* which picture, and the day a seedling was planted */ else if (num(x)) v[k] = Math.round(x * 1000) / 1000; else if (typeof x === 'string' && /^(#[0-9a-f]{3,8}|[a-z0-9]{1,12})$/i.test(x)) v[k] = x; else bad(); } return v; });
  return { pal: e.pal, f: e.f, a: e.a, r: e.r.map(q => q.map(v => Math.round(v * 1000) / 1000)), items };
}

export function weekly({ db, tx, Refuse, seal, unseal, earn, rand }) {
  db.exec(`CREATE TABLE IF NOT EXISTS entries(n INTEGER PRIMARY KEY, week INTEGER NOT NULL, resident TEXT NOT NULL REFERENCES residents(id) ON DELETE CASCADE, data BLOB NOT NULL, UNIQUE(week, resident));
    CREATE TABLE IF NOT EXISTS votes(voter TEXT NOT NULL REFERENCES residents(id) ON DELETE CASCADE, day INTEGER NOT NULL, yes INTEGER NOT NULL REFERENCES entries(n) ON DELETE CASCADE, no INTEGER NOT NULL REFERENCES entries(n) ON DELETE CASCADE, PRIMARY KEY(voter, yes, no)) WITHOUT ROWID;
    CREATE INDEX IF NOT EXISTS votes_yes ON votes(yes); CREATE INDEX IF NOT EXISTS votes_no ON votes(no);
    CREATE TABLE IF NOT EXISTS hearts(home TEXT NOT NULL REFERENCES residents(id) ON DELETE CASCADE, guest TEXT NOT NULL REFERENCES residents(id) ON DELETE CASCADE, week INTEGER NOT NULL, day INTEGER NOT NULL, PRIMARY KEY(home, guest, week)) WITHOUT ROWID;
    CREATE INDEX IF NOT EXISTS hearts_day ON hearts(day); CREATE INDEX IF NOT EXISTS visits_day ON visits(day); CREATE INDEX IF NOT EXISTS points_day ON points(day);
    CREATE TABLE IF NOT EXISTS titles(period TEXT NOT NULL, kind INTEGER NOT NULL, resident TEXT NOT NULL REFERENCES residents(id) ON DELETE CASCADE, PRIMARY KEY(period, kind, resident)) WITHOUT ROWID;
    CREATE TABLE IF NOT EXISTS wears(resident TEXT PRIMARY KEY REFERENCES residents(id) ON DELETE CASCADE, kind INTEGER NOT NULL);`);
  const IN = "AND EXISTS(SELECT 1 FROM residents r WHERE r.id=q.id AND r.state='in')";

  // everybody's score from one day up to another, best first
  function board(kind, from, to) {
    if (kind === 1 || kind === 4) return db.prepare(`SELECT id, n FROM (SELECT home id, count(DISTINCT guest) n FROM hearts WHERE day>=? AND day<? GROUP BY home) q WHERE 1 ${IN} ORDER BY n DESC, id`).all(from, to);
    if (kind === 2) return db.prepare(`SELECT id, n FROM (SELECT a id, count(*) n FROM (SELECT guest a, home b FROM visits WHERE day>=?1 AND day<?2 UNION SELECT sender, owner FROM callers WHERE kind<2 AND day>=?1 AND day<?2 UNION SELECT sender, receiver FROM gifts WHERE day>=?1 AND day<?2) GROUP BY a) q WHERE 1 ${IN} ORDER BY n DESC, id`).all(from, to);
    return db.prepare(`SELECT id, n FROM (SELECT resident id, sum(n) n FROM points WHERE day>=? AND day<? GROUP BY resident) q WHERE 1 ${IN} ORDER BY n DESC, id`).all(from, to);
  }
  // the share of votes won, pulled to the middle while there are few of them
  const corners = week => db.prepare("SELECT e.n, e.resident id, (SELECT count(*) FROM votes WHERE yes=e.n) y, (SELECT count(*) FROM votes WHERE no=e.n) x FROM entries e JOIN residents r ON r.id=e.resident AND r.state='in' WHERE week=?").all(week).map(q => ({ ...q, votes: q.y + q.x, score: (q.y + 1) / (q.y + q.x + 2) })).sort((a, b) => b.score - a.score || a.n - b.n);
  const best = (l, least, by) => { const top = l.length && l[0][by] >= least ? l.filter(q => q[by] === l[0][by]) : []; return top.length <= 3 ? top.map(q => q.id) : []; };

  // once a week and once a month, the titles of the one that ended. Says whether anything was given
  function settle(now = Date.now()) {
    const day = sgDay(now), w = weekOf(day) - 1, m = monthOf(day) - 1, done = k => db.prepare('SELECT v FROM settings WHERE k=?').get(k)?.v; if (done('week') === String(w) && done('month') === String(m)) return false;
    return tx(() => {
      const give = (period, kind, ids) => { for (const id of ids) db.prepare('INSERT OR IGNORE INTO titles VALUES(?,?,?)').run(period, kind, id); }, mark = (k, v) => db.prepare('INSERT INTO settings VALUES(?,?) ON CONFLICT(k) DO UPDATE SET v=excluded.v').run(k, String(v));
      if (done('week') !== String(w)) { const c = corners(w).filter(q => q.votes > 1); if (c.length > 1) give('w' + w, 0, best(c, 0, 'score')); for (const k of [1, 2, 3]) give('w' + w, k, best(board(k, monday(w), monday(w + 1)), LEAST[k], 'n')); mark('week', w); }
      if (done('month') !== String(m)) { for (const k of [4, 5]) give('m' + m, k, best(board(k, firstOf(m), firstOf(m + 1)), LEAST[k], 'n')); mark('month', m); }
      return true;
    });
  }
  const periods = now => { const day = sgDay(now); return ['w' + (weekOf(day) - 1), 'm' + (monthOf(day) - 1)]; };
  const held = (id, now = Date.now()) => db.prepare('SELECT DISTINCT kind FROM titles WHERE resident=? AND period IN (?,?) ORDER BY kind').all(id, ...periods(now)).map(q => q.kind);
  const holders = (now = Date.now()) => new Set(db.prepare('SELECT resident FROM titles WHERE period IN (?,?)').all(...periods(now)).map(q => q.resident));
  // the title over somebody's head: the one they chose, or their first; -1 for none
  function titleOf(id, now = Date.now()) { const l = held(id, now); if (!l.length) return -1; const c = db.prepare('SELECT kind FROM wears WHERE resident=?').get(id)?.kind; return c === undefined ? l[0] : l.includes(c) ? c : c === -1 ? -1 : l[0]; }
  function wear(id, kind) { if (kind !== -1 && !held(id).includes(kind)) throw new Refuse(400, 'That title is not yours right now.'); db.prepare('INSERT INTO wears VALUES(?,?) ON CONFLICT(resident) DO UPDATE SET kind=excluded.kind').run(id, kind); return { ok: true }; }

  // two corners to choose between, the ones with the fewest votes first. Whose they are is not said
  const hidden = id => new Set(db.prepare('SELECT who id FROM blocks WHERE by=?1 UNION SELECT by FROM blocks WHERE who=?1').all(id).map(q => q.id));
  const left = (id, day) => PAIRS - db.prepare('SELECT count(*) n FROM votes WHERE voter=? AND day=?').get(id, day).n;
  function pair(id, week, day) {
    if (left(id, day) <= 0) return null; const no = hidden(id), l = corners(week).filter(q => q.id !== id && !no.has(q.id)).sort((a, b) => a.votes - b.votes || rand(3) - 1), seen = new Set(db.prepare('SELECT yes, no FROM votes WHERE voter=?').all(id).flatMap(v => [v.yes + '-' + v.no, v.no + '-' + v.yes]));
    for (let i = 0; i < Math.min(l.length, 40); i++) for (let j = i + 1; j < Math.min(l.length, 40); j++) if (!seen.has(l[i].n + '-' + l[j].n)) return (rand(2) ? [l[i], l[j]] : [l[j], l[i]]).map(q => ({ n: q.n, ...unseal(q.id, db.prepare('SELECT data FROM entries WHERE n=?').get(q.n).data) }));
    return null;
  }
  const face = id => { const r = db.prepare('SELECT name, look FROM residents WHERE id=?').get(id); return { name: r.name, look: JSON.parse(r.look) }; };
  function view(id, now = Date.now()) {
    const day = sgDay(now), w = weekOf(day), m = monthOf(day), no = hidden(id), mine = db.prepare('SELECT n, data FROM entries WHERE week=? AND resident=?').get(w, id), [pw, pm] = periods(now);
    const show = (k, a, b) => { const l = board(k, a, b).filter(q => !no.has(q.id)), i = l.findIndex(q => q.id === id); return { top: l.slice(0, 3).map(q => ({ ...face(q.id), n: q.n, ...(q.id === id && { me: true }) })), ...(i > 2 && { me: { at: i + 1, n: l[i].n } }) }; };
    return {
      theme: w % THEMES, days: monday(w + 1) - day, corners: db.prepare('SELECT count(*) n FROM entries WHERE week=?').get(w).n, ...(mine && { mine: { n: mine.n, ...unseal(id, mine.data) } }), pair: pair(id, w, day), left: Math.max(0, left(id, day)),
      week: [1, 2, 3].map(k => show(k, monday(w), day + 1)), month: [1, 2, 3].map(k => show(k, firstOf(m), day + 1)),
      won: db.prepare('SELECT DISTINCT kind, resident FROM titles WHERE period IN (?,?) ORDER BY kind').all(pw, pm).filter(q => !no.has(q.resident)).map(q => ({ kind: q.kind, ...face(q.resident) })), titles: held(id, now), wear: titleOf(id, now),
      medals: db.prepare('SELECT kind, count(*) n FROM titles WHERE resident=? GROUP BY kind').all(id).map(q => [q.kind, q.n]),
    };
  }
  function enter(id, e, now = Date.now()) {
    const w = weekOf(sgDay(now)), data = seal(id, cleanEntry(e, Refuse));
    return tx(() => {
      const was = db.prepare('SELECT n FROM entries WHERE week=? AND resident=?').get(w, id);
      // once people have voted on it a corner stays as it is, so votes are for what was seen
      if (was) { if (db.prepare('SELECT 1 FROM votes WHERE yes=?1 OR no=?1').get(was.n)) throw new Refuse(409, 'Neighbours are voting on your corner already. A new one can go in next Monday.'); db.prepare('UPDATE entries SET data=? WHERE n=?').run(data, was.n); return 0; }
      db.prepare('INSERT INTO entries(week, resident, data) VALUES(?,?,?)').run(w, id, data); return earn(id, 'enter', now);
    });
  }
  function vote(id, yes, no, now = Date.now()) {
    const day = sgDay(now), w = weekOf(day), e = n => Number.isInteger(n) && db.prepare('SELECT resident FROM entries WHERE n=? AND week=?').get(n, w), a = e(yes), b = e(no);
    if (!a || !b || yes === no || a.resident === id || b.resident === id) throw new Refuse(400, 'Those two are not up for a vote.'); if (left(id, day) <= 0) throw new Refuse(409, 'That was all for today. More tomorrow.');
    if (db.prepare('SELECT 1 FROM votes WHERE voter=?1 AND (yes=?2 AND no=?3 OR yes=?3 AND no=?2)').get(id, yes, no)) throw new Refuse(409, 'You have chosen between these two already.');
    return tx(() => { db.prepare('INSERT INTO votes VALUES(?,?,?,?)').run(id, day, yes, no); return earn(id, 'vote', now); });
  }
  // a heart needs a visit in the same week, and each guest has one for each home a week
  function heart(guest, home, now = Date.now()) {
    const day = sgDay(now), w = weekOf(day); if (!db.prepare('SELECT 1 FROM visits WHERE home=? AND guest=? AND day>=?').get(home, guest, monday(w))) throw new Refuse(409, 'Look around a little first.');
    return { given: db.prepare('INSERT OR IGNORE INTO hearts VALUES(?,?,?,?)').run(home, guest, w, day).changes > 0 };
  }
  // a corner that breaks the rules: who made it and what it looked like, for the founder's desk
  function flagged(n) { const q = Number.isInteger(n) && db.prepare('SELECT resident, data FROM entries WHERE n=?').get(n); if (!q) throw new Refuse(404, 'Not found.'); const { pal, items } = unseal(q.resident, q.data); return { about: q.resident, design: { m: 2, pal, items } }; }
  const withdraw = id => db.prepare('DELETE FROM entries WHERE resident=? AND week=?').run(id, weekOf(sgDay())).changes;
  // old corners go after a month; hearts and titles stay
  const sweep = (now = Date.now()) => db.prepare('DELETE FROM entries WHERE week<?').run(weekOf(sgDay(now)) - 5);
  return { settle, holders, titleOf, held, wear, view, enter, vote, heart, flagged, withdraw, sweep, board, corners };
}
