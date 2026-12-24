// Callers at the door: a neighbour sends a lion dance, a dragon dance or an agent with questions, and it plays the next time the owner is home.
// A kind is a place in this list, the same list as in src/js/29f-callers.js, so add at the end. The second word is what it is worth in app/experience.js
import { sgDay } from './parcels.js';
export const CALLS = [['lion', 'bless'], ['dragon', 'bless'], ['finance', 'agent'], ['housing', 'agent']];
const WAIT = 3, KEEP = 14 * 86_400_000;

export function callers({ db, tx, Refuse, earn }) {
  db.exec(`CREATE TABLE IF NOT EXISTS callers(n INTEGER PRIMARY KEY, owner TEXT NOT NULL REFERENCES residents(id) ON DELETE CASCADE, sender TEXT NOT NULL REFERENCES residents(id) ON DELETE CASCADE, kind INTEGER NOT NULL, day INTEGER NOT NULL, at INTEGER NOT NULL, seen INTEGER NOT NULL DEFAULT 0, UNIQUE(owner, sender, day));
    CREATE TABLE IF NOT EXISTS noagents(resident TEXT PRIMARY KEY REFERENCES residents(id) ON DELETE CASCADE);`);
  const agent = k => CALLS[k][1] === 'agent', shut = id => !!db.prepare('SELECT 1 FROM noagents WHERE resident=?').get(id);
  // who may deal with whom is settled before this is asked: never between people who blocked each other
  function send(from, to, kind, now = Date.now()) {
    if (!Number.isInteger(kind) || !CALLS[kind]) throw new Refuse(400, 'Pick one from the list.');
    return tx(() => {
      // the sender is told, so an agent is never sent for nothing
      if (agent(kind) && shut(to)) throw new Refuse(409, 'A sign on their door says: no agents, please.');
      if (db.prepare('SELECT 1 FROM callers WHERE owner=? AND sender=? AND day=?').get(to, from, sgDay(now))) throw new Refuse(409, 'One a day for each neighbour. Try again tomorrow.');
      if (db.prepare('SELECT count(*) n FROM callers WHERE owner=? AND seen=0').get(to).n >= WAIT) throw new Refuse(409, 'There is a queue at their door already. Try again later.');
      db.prepare('INSERT INTO callers(owner, sender, kind, day, at) VALUES(?,?,?,?,?)').run(to, from, kind, sgDay(now), now); return { ok: true };
    });
  }
  // the oldest first, with the name and look of the sender, never the address
  const list = id => ({ agents: !shut(id), callers: db.prepare("SELECT n, sender id, r.name, r.look, kind, callers.at FROM callers JOIN residents r ON r.id=sender AND r.state='in' WHERE owner=?1 AND seen=0 AND NOT EXISTS(SELECT 1 FROM blocks WHERE (by=?1 AND who=sender) OR (by=sender AND who=?1)) ORDER BY n").all(id).map(q => ({ ...q, look: JSON.parse(q.look) })) });
  // done: it was watched or answered to the end. Skipping it is free, and worth nothing
  function greet(id, n, done, now = Date.now()) {
    const q = Number.isInteger(n) && db.prepare('SELECT kind FROM callers WHERE n=? AND owner=? AND seen=0').get(n, id); if (!q) throw new Refuse(404, 'They have left already.');
    db.prepare('UPDATE callers SET seen=1 WHERE n=?').run(n); return { won: done === true ? earn(id, CALLS[q.kind][1], now) : 0 };
  }
  // turning agents away also sends off those who wait
  const allow = (id, on) => tx(() => { if (on) db.prepare('DELETE FROM noagents WHERE resident=?').run(id); else { db.prepare('INSERT OR IGNORE INTO noagents VALUES(?)').run(id); for (const q of db.prepare('SELECT n, kind FROM callers WHERE owner=? AND seen=0').all(id)) if (agent(q.kind)) db.prepare('UPDATE callers SET seen=1 WHERE n=?').run(q.n); } });
  const sweep = (now = Date.now()) => db.prepare('DELETE FROM callers WHERE at<?').run(now - KEEP);
  return { send, list, greet, allow, sweep };
}
