// How many people have the site open at this moment. A page makes up a random mark when it opens and repeats it every half minute while it is on the screen.
// The mark and its time stay in memory, no address or account goes with them, and both are gone a little over a minute after the last sign.
export const GONE = 75_000, MOST = 50_000;
export function online(now = Date.now) {
  const seen = new Map(); let swept = 0;
  // the oldest come first, since every sign puts its mark at the end
  const sweep = () => { const t = now(); if (t - swept < 1000) return; swept = t; for (const [k, at] of seen) { if (t - at <= GONE) break; seen.delete(k); } };
  return {
    here(k) { seen.delete(k); if (seen.size < MOST) seen.set(k, now()); sweep(); return seen.size; },
    left(k) { seen.delete(k); sweep(); return seen.size; },
  };
}
