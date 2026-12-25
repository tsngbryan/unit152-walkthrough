// Experience, the game side: who may see it, homemaker points, and feedback for the founder.
// It is open to every resident; the founder's desk can close it again, and then the founder and the testers keep it.
import { sgDay } from './parcels.js';
import { blockgoal } from './blockgoal.js';

// points for each thing, once a day. The page plays the scene, so the server only decides what it is worth and how often
export const WORTH = { parcel: 5, water: 3, smoke: 20, rain: 15, visit: 10, host: 10, bless: 5, agent: 5, enter: 10, vote: 3, gift: 5 };
// points needed for each level, the first being level 1; the page has the same list
export const LEVELS = [0, 20, 50, 100, 170, 260, 380, 550];
export const levelOf = n => LEVELS.filter(v => v <= n).length;
// the small event of the day: smoke one day, rain the next, and not the same for everybody
export const eventOf = (id, day) => ['smoke', 'rain'][([...id].reduce((s, c) => s + c.charCodeAt(0), 0) + day) % 2];
// the same lists, in the same order, as src/js/29c-feedback.js; the database keeps the place in the list, so add at the end
const KINDS = 3, REPLIES = 4, STATES = 3;
const KEEP = 90 * 86_400_000, HELD = 40;

export function experience({ db, tx, Refuse, seal, unseal }) {
  db.exec(`CREATE TABLE IF NOT EXISTS settings(k TEXT PRIMARY KEY, v TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS points(resident TEXT NOT NULL REFERENCES residents(id) ON DELETE CASCADE, day INTEGER NOT NULL, what TEXT NOT NULL, n INTEGER NOT NULL, PRIMARY KEY(resident, day, what));
    CREATE TABLE IF NOT EXISTS visits(home TEXT NOT NULL REFERENCES residents(id) ON DELETE CASCADE, guest TEXT NOT NULL REFERENCES residents(id) ON DELETE CASCADE, day INTEGER NOT NULL, PRIMARY KEY(home, guest, day)) WITHOUT ROWID;
    CREATE TABLE IF NOT EXISTS testers(resident TEXT PRIMARY KEY REFERENCES residents(id) ON DELETE CASCADE);
    CREATE TABLE IF NOT EXISTS feedback(n INTEGER PRIMARY KEY, resident TEXT NOT NULL REFERENCES residents(id) ON DELETE CASCADE, kind INTEGER NOT NULL, data BLOB NOT NULL, shot BLOB, at INTEGER NOT NULL, state INTEGER NOT NULL DEFAULT 0, reply INTEGER, done INTEGER);`);
  const block = blockgoal({ db, unseal });
  const open = () => db.prepare("SELECT v FROM settings WHERE k='play'").get()?.v !== 'founder';
  // people the founder let in early, to try it together
  const tries = id => !!db.prepare('SELECT 1 FROM testers WHERE resident=?').get(id), testers = () => db.prepare('SELECT resident FROM testers').all().map(q => q.resident);
  const letTry = (id, on) => db.prepare(on ? 'INSERT OR IGNORE INTO testers VALUES(?)' : 'DELETE FROM testers WHERE resident=?').run(id);
  const plays = r => !!r.founder || r.state === 'in' && (open() || tries(r.id || ''));
  const need = r => { if (!plays(r)) throw new Refuse(404, 'Not found.'); return r; };
  const openTo = all => db.prepare("INSERT INTO settings VALUES('play', ?) ON CONFLICT(k) DO UPDATE SET v=excluded.v").run(all ? 'all' : 'founder');

  // returns what was added: nothing the second time on the same day
  function earn(id, what, now = Date.now()) { return db.prepare('INSERT OR IGNORE INTO points VALUES(?,?,?,?)').run(id, sgDay(now), what, WORTH[what]).changes ? WORTH[what] : 0; }
  // someone stayed a while in a neighbour's home: both gain, each once a day
  const visited = (guest, home, now = Date.now()) => tx(() => { db.prepare('INSERT OR IGNORE INTO visits VALUES(?,?,?)').run(home, guest, sgDay(now)); return { [guest]: earn(guest, 'visit', now), [home]: earn(home, 'host', now) }; });
  const total = id => db.prepare('SELECT coalesce(sum(n), 0) n FROM points WHERE resident=?').get(id).n;

  const state = (id, now = Date.now()) => { const day = sgDay(now); return { points: total(id), today: db.prepare('SELECT what FROM points WHERE resident=? AND day=?').all(id, day).map(q => q.what), event: eventOf(id, day), block: block(id, now) }; };
  // the founder may play every event on any day, to try it; points still come once a day
  function did(r, what, now = Date.now()) {
    if (what !== 'water' && what !== 'smoke' && what !== 'rain') throw new Refuse(400, 'The request could not be read.');
    if (what !== 'water' && !r.founder && eventOf(r.id, sgDay(now)) !== what) throw new Refuse(400, 'Not today.');
    return earn(r.id, what, now);
  }

  function send(id, b, now = Date.now()) {
    const text = typeof b?.text === 'string' ? b.text.replace(/[\p{Cc}\p{Cf}]/gu, c => c === '\n' ? c : '').trim() : '', about = typeof b?.about === 'string' ? b.about.replace(/[\p{Cc}\p{Cf}]/gu, ' ').slice(0, 300) : '';
    if (!Number.isInteger(b?.kind) || b.kind < 0 || b.kind >= KINDS || !text || text.length > 500) throw new Refuse(400, 'Write a few words first, 500 letters at most.');
    if (b.shot !== undefined && (typeof b.shot !== 'string' || b.shot.length > 400_000 || !/^\/9j\/[A-Za-z0-9+/]+={0,2}$/.test(b.shot))) throw new Refuse(400, 'That picture could not be sent.');
    if (db.prepare('SELECT count(*) n FROM feedback WHERE resident=? AND state<2').get(id).n >= HELD) throw new Refuse(429, 'Thank you! Your earlier notes are still being read.');
    db.prepare('INSERT INTO feedback(resident, kind, data, shot, at) VALUES(?,?,?,?,?)').run(id, b.kind, seal(id, { text, about }), b.shot ? seal(id, b.shot) : null, now); return { ok: true };
  }
  const sent = id => ({ sent: db.prepare('SELECT n, kind, data, at, state, reply FROM feedback WHERE resident=? ORDER BY n DESC LIMIT 20').all(id).map(({ data, ...q }) => ({ ...q, text: unseal(id, data).text })) });
  const inbox = () => ({ inbox: db.prepare('SELECT f.n, f.resident, r.name, f.kind, f.data, f.shot IS NOT NULL shot, f.at, f.state, f.reply FROM feedback f JOIN residents r ON r.id=f.resident ORDER BY f.n DESC LIMIT 300').all().map(({ data, resident, ...q }) => ({ ...q, shot: !!q.shot, ...unseal(resident, data) })) });
  function shot(n) { const q = db.prepare('SELECT resident, shot FROM feedback WHERE n=?').get(Number(n) || 0); if (!q?.shot) throw new Refuse(404, 'Not found.'); return { shot: unseal(q.resident, q.shot) }; }
  function sort(b, now = Date.now()) {
    const { n, state, reply, drop } = b || {}; if (!Number.isInteger(n)) throw new Refuse(400, 'The request could not be read.');
    if (drop === true) { db.prepare('DELETE FROM feedback WHERE n=?').run(n); return { ok: true }; }
    if (state !== undefined && !(Number.isInteger(state) && state >= 0 && state < STATES) || reply !== undefined && !(Number.isInteger(reply) && reply >= 0 && reply < REPLIES)) throw new Refuse(400, 'The request could not be read.');
    tx(() => { if (state !== undefined) db.prepare('UPDATE feedback SET state=?, done=? WHERE n=?').run(state, state === 2 ? now : null, n); if (reply !== undefined) db.prepare('UPDATE feedback SET reply=? WHERE n=?').run(reply, n); }); return { ok: true };
  }
  const news = () => db.prepare('SELECT count(*) n FROM feedback WHERE state=0').get().n;
  const sweep = (now = Date.now()) => db.prepare('DELETE FROM feedback WHERE state=2 AND done<?').run(now - KEEP);
  return { testers, letTry, state, did, visited, open, plays, need, openTo, earn, total, send, sent, inbox, shot, sort, news, sweep };
}
