// The careers, for the owner's page: who started each one first, who reached the top first, who is at the top now, and who is next.
// A date is written down when it happens. What happened before this file existed is read once from what the game kept (payments,
// joining days, seats); where nothing was kept the date stays empty, and the page says so instead of guessing.
import { PLACES } from './work.js';
import { BANKER, BRANCHES, postOf } from './banker.js';
import { CBN } from './cbn.js';
import { PARK } from './park.js';
import { JOB_PTS, jobRankOf } from './life.js';
import { TCH } from './teacher.js';
import { HOTELJOB, hotelPost } from './hoteljob.js';
import { BOUNCER, bouncerPost } from './bouncer.js';
import { STOREJOB, storePost } from './storejob.js';
import { GUARD, guardPost } from './guardjob.js';
import { HOSPJOB, hospPost } from './hospjob.js';
import { NANNY, nannyPost } from './nanny.js';
import { CIVIL, govPost } from './civil.js';
import { COURSES } from './courses.js';
import { FOOTBALL } from './football.js';

const R4 = { boss: ['Petty trader', 'Business owner', 'Big oga', 'Chairman', 'Odogwu'], seller: ['New face', 'Street plug', 'The connect', 'Big connect', 'The ghost'] };   // (the game's own words: src/game.js JOB_RANK)
export const CAREERS = [
  ...['okada', 'resto', 'farmer'].map(c => [c, PLACES[c].title]), ['banker', 'Branch Manager'], ['cbn', 'Governor'], ['teacher', TCH.classes[TCH.classes.length - 1][0] + ' teacher'], ['nanny', 'School Matron'], ['hotel', 'Hotel Manager'], ['hospital', 'Head Doctor'], ['store', 'Store Manager'], ['guard', 'Chief Security Officer'], ['civil', 'Director General'], ['bouncer', 'Chief of Security'], ['police', PLACES.police.title], ['cleaning', PLACES.cleaning.title],
  ['football', FOOTBALL.teams[FOOTBALL.teams.length - 1].name + ' player'],
  ['agbero', 'Park Chairman'], ['boss', R4.boss[4]], ['seller', R4.seller[4]], ...Object.keys(COURSES).map(c => [c, PLACES[c].title])];
const GOV = CBN.ranks.length - 1, parse = s => { try { return JSON.parse(s) || {}; } catch (e) { return {}; } };
// the payments that prove a start or the top, from before dates were written down
const SHIFTS = [['civil', 'civil', govPost, CIVIL.posts.length - 1, CIVIL.posts, 'shift'], ['hotel', 'hoteljob', hotelPost, HOTELJOB.posts.length - 1, HOTELJOB.posts, 'shift'], ['bouncer', 'bouncer', bouncerPost, BOUNCER.posts.length - 1, BOUNCER.posts, 'night'],
  ['hospital', 'hospjob', hospPost, HOSPJOB.posts.length - 1, HOSPJOB.posts, 'shift'], ['store', 'storejob', storePost, STOREJOB.posts.length - 1, STOREJOB.posts, 'shift'], ['guard', 'guardjob', guardPost, GUARD.posts.length - 1, GUARD.posts, 'shift'], ['nanny', 'nanny', nannyPost, NANNY.posts.length - 1, NANNY.posts, 'class']];
const STARTS = [[/^bank salary/, 'banker'], [/^CBN salary/, 'cbn'], [/^teacher salary/, 'teacher'], [/^hotel wage/, 'hotel'], [/^government salary/, 'civil'], [/^nanny wage/, 'nanny'], [/^bouncer wage/, 'bouncer'], [/^cleaning /, 'cleaning'], [/^football match/, 'football'], [/^(ticket|street ticket|park union) /, 'agbero'], [/^buy /, 'boss'], [/^gold delivered/, 'seller'], [/^restaurant$/, 'resto'], [/^work (\w+)$/, 0]];
const TOPS = [[/^boss (\w+)$/, 0], [/^manager bonus/, 'banker']];

export function createCareers({ db, work, park, law, now = () => Date.now() }) {
  const raw = db.raw, made = new Map(), q = s => { let p = made.get(s); if (!p) made.set(s, p = raw.prepare(s)); return p; };
  raw.exec(`CREATE TABLE IF NOT EXISTS career(uid INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE, c TEXT NOT NULL, t0 INTEGER, t1 INTEGER, top INTEGER NOT NULL DEFAULT 0, PRIMARY KEY(uid, c)) WITHOUT ROWID;
    CREATE INDEX IF NOT EXISTS career_c ON career(c, t0); CREATE TABLE IF NOT EXISTS career_from(id INTEGER PRIMARY KEY CHECK(id=1), t INTEGER NOT NULL);`);
  const row = (t, uid) => { const r = q(`SELECT data FROM ${t} WHERE uid=?`).get(uid); return r ? parse(r.data) : null; };

  // what one player has started and where they reached the top: career -> [top, day it started, day of the top] (0: not known)
  function stateOf(uid) {
    const o = {}, life = db.lifeGet(uid), jp = (life && life.jp) || {}, W = {}; for (const r of q('SELECT p, data FROM work WHERE uid=?').all(uid)) W[r.p] = parse(r.data);
    const seat = c => { const s = work.seat(c), h = (W[c] && W[c].held) | 0, on = s.uid === uid; return h || on ? [1, on && h <= 1 ? s.since : 0] : [0, 0]; };
    for (const c of ['okada', 'resto', 'farmer']) if (jp[c] > 0 || W[c]) { const [t, d] = seat(c); o[c] = [t, 0, d]; }
    for (const c of ['boss', 'seller']) if (jp[c] > 0) o[c] = [jobRankOf(jp, c) >= JOB_PTS.length - 1 ? 1 : 0, 0, 0];
    if (W.cleaning) { const [t, d] = seat('cleaning'); o.cleaning = [t, 0, d]; }
    const l = row('law', uid); if (l && (l.cop || l.joined)) { const [t, d] = seat('police'); o.police = [t, l.joined || 0, d]; }
    const b = row('banker', uid); if (b && (b.on || b.sh > 0)) o.banker = [b.on && b.h ? 1 : 0, 0, 0];
    for (const [k, tb, post, top] of SHIFTS) { const s = row(tb, uid); if (s && (s.on || s.sh > 0)) o[k] = [post(s.sh | 0) >= top ? 1 : 0, 0, 0]; }
    const h = row('teacher', uid); if (h && (h.on || h.all > 0)) o.teacher = [(h.c | 0) >= TCH.classes.length - 1 ? 1 : 0, 0, 0];
    const fb = row('football', uid); if (fb && (fb.on || fb.all && fb.all.m > 0)) o.football = [(fb.tm | 0) >= FOOTBALL.teams.length - 1 ? 1 : 0, 0, 0];
    const g = row('cbn', uid); if (g && (g.joined || g.shifts > 0)) o.cbn = [g.rank === GOV || g.wasGov ? 1 : 0, g.joined || 0, g.rank === GOV && !g.wasGov ? g.govT || 0 : 0];
    const m = q('SELECT data FROM park_m WHERE uid=?').get(uid), P = park.state; if (m) { const d = parse(m.data), on = P.chair === uid; o.agbero = [on ? 1 : 0, d.joined || 0, on ? P.since || 0 : 0]; }
    const s = row('school', uid); if (s && s.work) for (const c in s.work) if (Object.hasOwn(COURSES, c) && s.work[c] > 0) { const [t, d] = seat(c); o[c] = [t, 0, d]; }
    return o;
  }
  const put = q('INSERT INTO career(uid,c,t0,t1,top) VALUES(?,?,?,?,?) ON CONFLICT(uid,c) DO UPDATE SET t1=CASE WHEN career.top=0 AND excluded.top=1 THEN excluded.t1 ELSE career.t1 END, top=MAX(career.top,excluded.top)');
  // writes down what is new for this player; from today on the moment itself is the date
  function see(uid) { const t = now(), o = stateOf(uid); for (const c in o) put.run(uid, c, t, o[c][0] ? t : null, o[c][0]); }

  function begin() {   // once: everything from before
    if (q('SELECT t FROM career_from').get()) return; const E = new Map(), at = (uid, c, i, t) => { const k = uid + ' ' + c, e = E.get(k) || [0, 0]; if (!e[i] || t < e[i]) e[i] = t; E.set(k, e); };
    for (const r of q("SELECT uid, k, MIN(t) t FROM ledger WHERE k<>'play' GROUP BY uid, k").all()) [STARTS, TOPS].forEach((L, i) => { for (const [x, c] of L) { const m = x.exec(r.k); if (m) at(r.uid, c || m[1], i, r.t); } });
    const min = (a, b) => a && b ? Math.min(a, b) : a || b || null, ok = new Set(CAREERS.map(x => x[0]));
    raw.exec('BEGIN'); try {
      for (const { id } of q('SELECT id FROM users').all()) {
        const o = stateOf(id); for (const c of ok) { const e = E.get(id + ' ' + c); if (e && !o[c]) o[c] = [0, 0, 0]; if (!o[c]) continue; const top = o[c][0] || (e && e[1]) ? 1 : 0; let t0 = min(o[c][1], e && e[0]); const t1 = top ? min(o[c][2], e && e[1]) : null; if (t0 && t1 && t1 < t0) t0 = t1; put.run(id, c, t0, t1, top); } }
      q('INSERT INTO career_from(id,t) VALUES(1,?)').run(now()); raw.exec('COMMIT'); } catch (e) { raw.exec('ROLLBACK'); throw e; }
  }

  // who sits at the top now, and who is next: [{ id, name, x (in words) }]
  const nameOf = uid => { const u = q('SELECT name FROM users WHERE id=?').get(uid); return u ? u.name : ''; }, S = (n, w) => `${n} ${w}${n === 1 ? '' : w.endsWith('s') ? 'es' : 's'}`;
  const ranks = c => c === 'police' ? null : PLACES[c] && PLACES[c].r;
  function bench(c) {
    if (PLACES[c]) { const b = work.board(c); return { now: b.seat ? [{ id: b.seat.uid, name: b.seat.n, t: b.seat.since }] : [], next: b.next.map(x => ({ id: x.uid, name: x.n, x: x.ok ? `Ready. ${S(x.pts, 'point')} this week` : x.rank < b.need ? `${S(x.pts, 'point')} this week, rank still too low` : `${x.pts} of ${b.min} points this week`, ok: x.ok })) }; }
    if (c === 'banker') { const L = q("SELECT b.uid, b.data, u.name FROM banker b JOIN users u ON u.id=b.uid WHERE json_extract(b.data,'$.on')=1 AND u.banned=0").all().map(r => ({ ...r, d: parse(r.data) })).sort((a, b) => b.d.sh - a.d.sh || a.uid - b.uid);
      return { now: L.filter(r => r.d.h).map(r => ({ id: r.uid, name: r.name, x: BRANCHES[r.d.b] || '' })), next: L.filter(r => !r.d.h).slice(0, 3).map(r => ({ id: r.uid, name: r.name, x: `${BANKER.posts[postOf(r.d)][0]}, ${S(r.d.sh, 'shift')}. ${BRANCHES[r.d.b] || ''}` })) }; }
    if (c === 'cbn') { const L = q("SELECT b.uid, b.data, u.name FROM cbn b JOIN users u ON u.id=b.uid WHERE json_extract(b.data,'$.on')=1 AND u.banned=0").all().map(r => ({ ...r, d: parse(r.data) })).sort((a, b) => b.d.rank - a.d.rank || b.d.shifts - a.d.shifts);
      return { now: L.filter(r => r.d.rank === GOV).map(r => ({ id: r.uid, name: r.name, t: r.d.govT || 0 })), next: L.filter(r => r.d.rank !== GOV).slice(0, 3).map(r => ({ id: r.uid, name: r.name, x: `${CBN.ranks[r.d.rank | 0][0]}, ${r.d.shifts} of ${S(CBN.ranks[GOV][1], 'shift')}`, ok: r.d.rank === GOV - 1 && r.d.shifts >= CBN.ranks[GOV][1] })) }; }
    const SH = SHIFTS.find(s => s[0] === c);   // hotel work and the club door: shifts bring the next post
    if (SH) { const [, tb, post, top, posts, unit] = SH, L = q(`SELECT t.uid, t.data, u.name FROM ${tb} t JOIN users u ON u.id=t.uid WHERE json_extract(t.data,'$.on')=1 AND u.banned=0`).all().map(r => ({ ...r, sh: parse(r.data).sh | 0 })).sort((a, b) => b.sh - a.sh || a.uid - b.uid);
      return { now: L.filter(r => post(r.sh) >= top).map(r => ({ id: r.uid, name: r.name })), next: L.filter(r => post(r.sh) < top).slice(0, 3).map(r => ({ id: r.uid, name: r.name, x: `${posts[post(r.sh)][0]}, ${S(r.sh, unit)}` })) }; }
    if (c === 'teacher') { const L = q("SELECT t.uid, t.data, u.name FROM teacher t JOIN users u ON u.id=t.uid WHERE json_extract(t.data,'$.on')=1 AND u.banned=0").all().map(r => ({ ...r, d: parse(r.data) })).sort((a, b) => (b.d.c | 0) - (a.d.c | 0) || (b.d.all | 0) - (a.d.all | 0)), top = TCH.classes.length - 1;
      return { now: L.filter(r => r.d.c >= top).map(r => ({ id: r.uid, name: r.name })), next: L.filter(r => !(r.d.c >= top)).slice(0, 3).map(r => ({ id: r.uid, name: r.name, x: `${TCH.classes[r.d.c | 0][0]}, ${S(r.d.all | 0, 'lesson')}` })) }; }
    if (c === 'football') { const top = FOOTBALL.teams.length - 1, L = q("SELECT t.uid, t.data, u.name FROM football t JOIN users u ON u.id=t.uid WHERE json_extract(t.data,'$.on')=1 AND u.banned=0").all().map(r => ({ ...r, d: parse(r.data) })).map(r => ({ ...r, tm: r.d.tm | 0, m: (r.d.cur && r.d.cur.m) | 0 })).sort((a, b) => b.tm - a.tm || b.m - a.m || a.uid - b.uid);
      return { now: L.filter(r => r.tm >= top).map(r => ({ id: r.uid, name: r.name })), next: L.filter(r => r.tm < top).slice(0, 3).map(r => ({ id: r.uid, name: r.name, x: `${FOOTBALL.teams[r.tm].name}, ${r.m} ${r.m === 1 ? 'match' : 'matches'}` })) }; }
    if (c === 'agbero') { const P = park.state, L = q('SELECT m.uid, m.data, u.name FROM park_m m JOIN users u ON u.id=m.uid WHERE u.banned=0').all().map(r => ({ ...r, d: parse(r.data) })).filter(r => r.d.on && r.uid !== P.chair).sort((a, b) => (b.d.rp | 0) - (a.d.rp | 0)).slice(0, 3);
      return { now: P.chair ? [{ id: P.chair, name: nameOf(P.chair), t: P.since || 0 }] : [], next: L.map(r => ({ id: r.uid, name: r.name, x: `${PARK.ranks[[...PARK.ranks].filter(k => (r.d.rp | 0) >= k[0]).length - 1][1]}, ${S(r.d.rp | 0, 'point')}` })) }; }
    const L = q(`SELECT l.uid, u.name, json_extract(l.data,'$.jp.${c}') p FROM life l JOIN users u ON u.id=l.uid WHERE u.banned=0 AND p>0 ORDER BY p DESC, l.uid LIMIT 40`).all(), top = JOB_PTS[JOB_PTS.length - 1];
    return { now: L.filter(r => r.p >= top).map(r => ({ id: r.uid, name: r.name })), next: L.filter(r => r.p < top).slice(0, 3).map(r => ({ id: r.uid, name: r.name, x: `${R4[c][jobRankOf({ [c]: r.p }, c)]}, ${Math.floor(r.p)} of ${top} points` })) };
  }
  let M = null, Mt = 0;
  function list() {
    if (M && now() - Mt < 15e3 && now() >= Mt) return M;
    const B = Object.fromEntries(CAREERS.map(([c]) => [c, bench(c)])); for (const c in B) for (const x of B[c].now) if (!(q('SELECT top FROM career WHERE uid=? AND c=?').get(x.id, c) || {}).top) see(x.id);   // (a seat can come to somebody who is away)
    const first = (c, f, w = '1') => q(`SELECT r.uid id, u.name, r.${f} t FROM career r JOIN users u ON u.id=r.uid WHERE r.c=? AND ${w} ORDER BY r.${f} IS NULL, r.${f}, r.uid LIMIT 3`).all(c);
    const none = (c, f, w = '1') => q(`SELECT COUNT(*) n FROM career r WHERE r.c=? AND ${w} AND r.${f} IS NULL`).get(c).n;
    M = { from: q('SELECT t FROM career_from').get().t, rows: CAREERS.map(([c, title]) => ({ c, title, people: q('SELECT COUNT(*) n FROM career WHERE c=?').get(c).n, tops: q('SELECT COUNT(*) n FROM career WHERE c=? AND top=1').get(c).n,
      start: first(c, 't0'), start0: none(c, 't0'), top: first(c, 't1', 'r.top=1'), top0: none(c, 't1', 'r.top=1'), ...B[c], now: B[c].now.slice(0, 3), nowN: B[c].now.length })) }; Mt = now(); return M;
  }
  begin();
  return { see, list, stateOf };
}
