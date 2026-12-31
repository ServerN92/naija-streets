// Where new players start: the twenty places of src/starts.js (same order), so many players each at one time.
// The game asks before the first start (GET /start?g=f): it gets the place with the most room left, and a bed in it.
import { Limits } from './auth.js';
export const PLACES = ['bridge:8', ...Array(5).fill('zinc:4'), ...Array(4).fill('wood:4'), ...Array(6).fill('room:8'), ...Array(4).fill('camp:10')].map(s => { const [t, cap] = s.split(':'); return { t, cap: +cap }; });
export const BEDS = 10, HOLD = 4 * 60e3;   // a place handed out is kept this long, until the player is in the game
const roof = p => p.t !== 'bridge' && p.t !== 'camp';

// does this life still sleep at its first place? -> its number, or -1 (they rent, bought a house, or live in a flat)
export function startOf(d) {
  if (!d || d.estHome || d.flat) return -1; const i = d.sp | 0, p = PLACES[i]; if (!p) return -1;
  if (roof(p)) return !(d.rent > 0) && (d.let ? d.let === d.sl : true) ? i : -1;
  return d.home === 'tent' && !d.let ? i : -1;
}
export function createStarts({ online, now = Date.now, rand = Math.random }) {
  let held = []; const lim = new Limits(30, .2);
  function counts() { const t = now(), n = PLACES.map(() => 0), beds = PLACES.map(() => Array(BEDS).fill(0)); held = held.filter(h => h.t > t);
    const add = (i, b) => { if (i >= 0) { n[i]++; beds[i][(b | 0) % BEDS]++; } }; for (const C of online.values()) if (C.sp >= 0) add(C.sp, C.sb); for (const h of held) add(h.i, h.b); return { n, beds }; }
  function pick(g) { const { n, beds } = counts(), all = PLACES.map((p, i) => ({ p, i, free: (p.cap - n[i]) / p.cap }));
    const best = L => { L = L.filter(q => q.free > 0); if (!L.length) return null; const m = Math.max(...L.map(q => q.free)); L = L.filter(q => q.free > m - .13); return L[Math.floor(rand() * L.length)]; };   // the emptiest ones, one of them by chance
    let q = g === 'f' ? best(all.filter(q => roof(q.p))) || best(all) : best(all); if (!q) q = all.filter(q => q.p.t === 'camp').sort((a, b) => n[a.i] - n[b.i])[0];   // full everywhere: the camps make room
    const B = beds[q.i], lo = Math.min(...B), free = B.map((v, k) => [v, k]).filter(e => e[0] === lo), b = free[Math.floor(rand() * free.length)][1];
    held.push({ i: q.i, b, t: now() + HOLD }); if (held.length > 400) held.shift(); return { i: q.i, b }; }
  return { counts, pick, seat(C, d) { C.sp = startOf(d); C.sb = d ? d.sb | 0 : 0; },
    arrived(C) { const k = held.findIndex(h => h.i === C.sp && h.b === C.sb); if (k >= 0) held.splice(k, 1); },
    handle(req, res, url, ip, cors) { const ok = lim.take(ip); res.writeHead(ok ? 200 : 429, { ...cors, 'Content-Type': 'application/json' }); res.end(JSON.stringify(ok ? pick(url.searchParams.get('g') === 'f' ? 'f' : 'm') : {})); if (lim.m.size > 5000) lim.prune(); } };
}
