// Walking together: who is inside which home at this moment, and where they stand. Kept in memory only, so nothing about it is stored.
// Each guest holds one open connection (server-sent events) and sends small moves with the ticket it was given, so a move costs no database work.
// Nobody sends words: a message and an emote are both places in a list.
import crypto from 'node:crypto';

export const FULL = 8, EMOTES = 6;
const BEAT = 250, ALIVE = 25_000, STAYED = 20_000, BACK = 8_000;

// may(guest, home): may this resident be in there right now. stayed(guest, home) returns what each of them earned
export function together({ Refuse, may, stayed = () => ({}), phrases, now = Date.now }) {
  const rooms = new Map(), tickets = new Map(); let clock = null, alive = now();
  const push = (g, o) => { if (!g.lost) try { g.res.write(`data: ${typeof o === 'string' ? o : JSON.stringify(o)}\n\n`); } catch { /* it has gone, and close follows */ } };
  const tell = (room, o, not) => { const s = JSON.stringify(o); for (const g of room.values()) if (g !== not) push(g, s); };
  const seen = g => ({ k: g.k, name: g.name, look: g.look, at: g.at, ...(g.id === g.home && { host: true }), ...(g.title >= 0 && { title: g.title }) });

  function drop(g, why) {
    if (tickets.get(g.ticket) !== g) return; tickets.delete(g.ticket); const room = rooms.get(g.home); room.delete(g.k);
    clearTimeout(g.lost); if (why) push(g, { bye: why }); g.res.end(); if (room.size) tell(room, { out: g.k }); else rooms.delete(g.home);
    if (!rooms.size) { clearInterval(clock); clock = null; }
  }
  // a line that breaks may only be the host ending a long answer, or a tunnel on the train: the others hear nothing unless it stays away
  function lose(g, res) { if (g.res === res && !g.lost && tickets.get(g.ticket) === g) g.lost = setTimeout(drop, BACK, g).unref(); }
  function beat() {
    const t = now(), wake = t - alive > ALIVE; if (wake) alive = t;
    for (const [home, room] of rooms) {
      const m = []; for (const g of room.values()) if (g.moved) { g.moved = false; m.push([g.k, ...g.at]); }
      if (m.length && room.size > 1) tell(room, { m });
      for (const g of [...room.values()]) {
        if (wake && !g.lost) try { g.res.write(':\n\n'); } catch { /* close follows */ }
        // a real visit is one that lasts a little
        if (g.id !== home && !g.stayed && t - g.since > STAYED) { g.stayed = true; const won = stayed(g.id, home); for (const o of room.values()) if (won[o.id]) push(o, { won: won[o.id], from: o === g ? 'visit' : 'host' }); }
      }
    }
  }

  function enter(me, home, res) {
    const headers = { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-store', 'X-Accel-Buffering': 'no', 'X-Content-Type-Options': 'nosniff' }, back = [...tickets.values()].find(g => g.id === me.id && g.home === home && g.lost);
    const listen = g => { res.writeHead(200, headers); res.on('close', () => lose(g, res)); res.on('error', () => lose(g, res)); push(g, { you: g.k, ticket: g.ticket, all: [...rooms.get(home).values()].filter(o => o !== g).map(seen), ...(g.back && { back: true }) }); };
    if (back) { clearTimeout(back.lost); tickets.delete(back.ticket); Object.assign(back, { lost: null, res, back: true, ticket: crypto.randomBytes(18).toString('base64url') }); tickets.set(back.ticket, back); return listen(back); }
    // one place at a time: a second phone, or the next home, takes over from the last
    for (const g of [...tickets.values()]) if (g.id === me.id) drop(g, 'moved');
    const room = rooms.get(home) || new Map(); if (room.size >= FULL && me.id !== home) throw new Refuse(409, 'This home is full right now. Try again in a little while.');
    let k = 1; while (room.has(k)) k++;
    const g = { k, id: me.id, home, name: me.name, look: me.look, title: me.title, at: [0, 0, 0, 1], res, ticket: crypto.randomBytes(18).toString('base64url'), since: now(), left: 12, filled: now() };
    tell(room, { in: seen(g) }); room.set(k, g); rooms.set(home, room); tickets.set(g.ticket, g);
    listen(g);
    clock ||= setInterval(beat, BEAT).unref();
  }
  // moves are never refused for coming too fast, they are only passed on four times a second
  function move(b, cleanLook) {
    const g = typeof b?.t === 'string' && tickets.get(b.t); if (!g) throw new Refuse(404, 'Not here any more.');
    if (Array.isArray(b.at)) { const [x, z, f, a] = b.at; if (![x, z, f].every(v => Number.isFinite(v) && Math.abs(v) < 400) || a !== 0 && a !== 1) throw new Refuse(400, 'The request could not be read.'); g.at = [x, z, f].map(v => Math.round(v * 100) / 100).concat(a); g.moved = true; }
    if (b.say === undefined && b.do === undefined && b.as === undefined) return { ok: true };
    const t = now(); g.left = Math.min(12, g.left + (t - g.filled) / 1500); g.filled = t; if (g.left < 1) throw new Refuse(429, 'One moment, please.'); g.left--;
    const room = rooms.get(g.home);
    if (b.say !== undefined) { if (!Number.isInteger(b.say) || !phrases[b.say]) throw new Refuse(400, 'Pick a message from the list.'); tell(room, { say: [g.k, b.say] }, g); }
    if (b.do !== undefined) { if (!Number.isInteger(b.do) || b.do < 0 || b.do >= EMOTES) throw new Refuse(400, 'The request could not be read.'); tell(room, { do: [g.k, b.do] }, g); }
    if (b.as !== undefined) { g.look = cleanLook(g.id, b.as); tell(room, { as: [g.k, g.look] }, g); }
    return { ok: true };
  }
  return {
    enter, move,
    // a door that closed, a friend removed, a block or a ban takes effect at once
    check() { for (const g of [...tickets.values()]) if (!may(g.id, g.home)) drop(g, 'closed'); },
    // the owner changed something: guests fetch the home again
    fresh(home) { const room = rooms.get(home); if (room?.size > 1) tell(room, { home: 1 }, [...room.values()].find(g => g.id === home)); },
    // homes with their owner inside
    awake: () => [...tickets.values()].filter(g => g.id === g.home).map(g => g.home),
    size: () => tickets.size,
  };
}
