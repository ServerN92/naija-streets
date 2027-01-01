// Who sees who inside a building, so a room never gets too crowded.
// Anybody may come in. Friends in the same room always see each other. The space that is left goes to people you do not know
// yet, up to the number the room is made for: past that number, new people get a "copy" of the room with others in it.
// Two people in one copy always see each other both ways. When people leave, half-empty copies are put together again.
// - public rooms (clubs, hotels, banks, shops): the game says how many the room is made for (m.pb)
// - the yard of a church or a mosque (m.yd: which one): the same rule, out in the open. People on the street still see everybody near them
// - houses: the number is set here, and only people the owner lets in take part (a friend, an invited one, or at an open party)
export const HOUSE = { est: 20, flat: 12, let: 10, face: 6, resto: 24, yacht: 7 };
export const YARD = 30, ydOf = v => (Number.isInteger(v) && v >= 1 && v <= 40 ? v : 0);
export const PUB_MIN = 4, PUB_MAX = 50;
export const pubOf = v => (Number.isInteger(v) && v >= PUB_MIN && v <= PUB_MAX ? v : 0);

export function createRooms({ mayBeIn }) {
  let turn = 0;
  // the room a player counts in: '' when nobody but friends may see them there
  function keyOf(P, uid) {
    if (P.h || !P.has) return null; if (!P.in) return P.yd ? { k: 'yard|' + P.yd, cap: YARD } : null;   // the yard of a church or a mosque, out in the open
    const h = mayBeIn(P.in, uid);   // null: not a house; false: may not be in there; else the kind of house
    if (h === false) return null;
    if (h) return { k: 'h|' + P.in, cap: HOUSE[h] || 10 };
    return P.pb ? { k: P.pb + '|' + P.in, cap: P.pb } : null;
  }
  // every beat: put each player in a copy of their room. Gives a map: player -> { cap, list }
  function sort(all, areFriends) {
    const R = new Map(), out = new Map();
    for (const C of all) {
      const P = C.p; if (!P || !C.user) continue; const q = keyOf(P, C.user.id);
      if (!q) { P.gk = ''; P.gn = 0; continue; }
      if (P.gk !== q.k) { P.gk = q.k; P.gn = 0; P.gt = ++turn; }
      let r = R.get(q.k); if (!r) R.set(q.k, r = { cap: q.cap, g: new Map(), wait: [] });
      if (P.gn) { const a = r.g.get(P.gn); if (a) a.push(C); else r.g.set(P.gn, [C]); } else r.wait.push(C);
    }
    for (const r of R.values()) {
      if (r.wait.length) {
        r.wait.sort((a, b) => a.p.gt - b.p.gt);
        for (const C of r.wait) {   // where most of their friends are, else the first copy with space
          let best = 0, bf = -1; for (const [n, a] of [...r.g].sort((x, y) => x[0] - y[0])) { if (a.length >= r.cap) continue; let f = 0; for (const D of a) if (areFriends(C.user.id, D.user.id)) f++; if (f > bf) { bf = f; best = n; } }
          if (!best) { best = 1; while (r.g.has(best)) best++; r.g.set(best, []); }
          C.p.gn = best; r.g.get(best).push(C);
        }
      }
      if (r.g.size > 1) {   // two half-empty copies become one (with some space left over, so people do not jump about)
        const s = [...r.g].sort((x, y) => x[1].length - y[1].length || y[0] - x[0]), [an, a] = s[0], [bn, b] = s[1];
        if (a.length + b.length <= Math.floor(r.cap * .75)) { for (const C of a) { C.p.gn = bn; b.push(C); } r.g.delete(an); }
      }
      for (const a of r.g.values()) { a.sort((x, y) => x.p.gt - y.p.gt); const v = { cap: r.cap, list: a }; for (const C of a) out.set(C.p, v); }
    }
    return out;
  }
  return { sort };
}
