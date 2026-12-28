// Reasons to come back every day: a gift for each day in a row (day 7 is the big one, then it starts again), and three small tasks
// a day with a bonus when all three are done. The server counts everything itself. The gift opens after five minutes of real
// play that day, so nobody makes empty accounts to collect it.
export const DY = { gifts: [20000, 40000, 70000, 100000, 150000, 250000, 1000000], openMin: 5, task: 50000, all: 150000 };
export const TASKS = {
  order: { n: 2, e: '🧾', t: 'Finish 2 customer orders' }, star: { n: 1, e: '⭐', t: 'Get 5 stars from a customer' }, play: { n: 20, e: '🚶', t: 'Play for 20 minutes' },
  jobs: { n: 5, e: '💼', t: 'Get paid for work 5 times' }, earn: { n: 200000, e: '💰', t: 'Earn ₦200,000 from work', money: 1 },
  fashion: { n: 1, e: '👗', t: 'Sew for 1 customer' }, food: { n: 1, e: '🍲', t: 'Cook for 1 customer' }, paint: { n: 1, e: '🎨', t: 'Paint for 1 customer' }, mech: { n: 1, e: '🔧', t: 'Repair for 1 customer' }, photo: { n: 1, e: '📸', t: 'Snap 1 customer' },
};
const DAY = 864e5, dayNo = t => Math.floor((t + 36e5) / DAY);   // the day in Lagos
const EASY = ['play', 'jobs', 'earn'], ORD = ['order', 'star'], KIND = ['fashion', 'food', 'paint', 'mech', 'photo'];
export function tasksFor(uid, day) { let h = (uid * 2654435761 + day * 40503) >>> 0; const p = L => { h = (Math.imul(h ^ (h >>> 15), 2246822519) + 1) >>> 0; return L[h % L.length]; }; return [p(EASY), p(ORD), p(KIND)]; }

export function createDaily({ db, now = () => Date.now(), log = () => {}, ctx }) {
  const raw = db.raw; raw.exec('CREATE TABLE IF NOT EXISTS daily(uid INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE, data TEXT NOT NULL);');
  const S = { get: raw.prepare('SELECT data FROM daily WHERE uid=?'), put: raw.prepare('INSERT INTO daily(uid,data) VALUES(?,?) ON CONFLICT(uid) DO UPDATE SET data=excluded.data') };
  const load = uid => { try { const r = S.get.get(uid); return r ? JSON.parse(r.data) : null; } catch (e) { return null; } };
  // st: gifts taken in a row, last: the day of the last one, d: the day being counted, min: minutes played, c: the counts, got: tasks paid, all: the bonus paid
  function get(C) { const D = dayNo(now()); let d = C.dly; if (!d) d = C.dly = { st: 0, last: 0, d: D, min: 0, c: {}, got: [], all: 0, ...(load(C.user.id) || {}) }; if (d.d !== D) Object.assign(d, { d: D, min: 0, c: {}, got: [], all: 0 }); return d; }
  const save = C => { if (C.user && C.dly) { S.put.run(C.user.id, JSON.stringify(C.dly)); C.dlyD = 0; } };
  const run = d => d.last >= d.d - 1 ? d.st : 0, taken = d => d.last === d.d;   // a missed day starts again from day 1
  const have = (d, k) => Math.min(TASKS[k].n, k === 'play' ? d.min : d.c[k] || 0);
  function me(C) {
    const d = get(C), T = tasksFor(C.user.id, d.d), r = run(d);
    ctx.send(C, { t: 'dyme', run: r, i: taken(d) ? (r - 1) % 7 : r % 7, took: taken(d) ? 1 : 0, gifts: DY.gifts, wait: Math.max(0, DY.openMin - d.min), end: (d.d + 1) * DAY - 36e5, task: DY.task, bonus: DY.all, all: d.all, tasks: T.map(k => ({ k, e: TASKS[k].e, t: TASKS[k].t, n: TASKS[k].n, h: have(d, k), m: TASKS[k].money || 0, got: d.got.includes(k) ? 1 : 0 })) });
  }
  function add(C, k, n = 1) { const d = get(C); if (!TASKS[k]) return; const b = have(d, k); d.c[k] = Math.min(1e12, (d.c[k] || 0) + n); C.dlyD = 1; if (tasksFor(C.user.id, d.d).includes(k) && have(d, k) > b) { me(C); ready(C, k, b); } }
  const ready = (C, k, was) => { const d = get(C); if (was < TASKS[k].n && have(d, k) >= TASKS[k].n && tasksFor(C.user.id, d.d).includes(k)) { save(C); ctx.send(C, { t: 'dyok', k, e: TASKS[k].e, m: TASKS[k].t }); } };
  const paid = (C, n = 0) => { add(C, 'jobs'); if (n > 0) add(C, 'earn', n); };
  function order(C, c, st, n) { add(C, 'order'); if (st >= 5) add(C, 'star'); add(C, c); paid(C, n); }
  function handle(C, m) {
    const d = get(C), err = x => ctx.err(C, 'dy', x);
    if (m.a === 'me') return me(C);
    if (m.a === 'gift') {
      if (taken(d)) return err('You don collect today own. Come back tomorrow.'); if (d.min < DY.openMin) return err(`Play ${DY.openMin - d.min} more minute${DY.openMin - d.min > 1 ? 's' : ''}, then the gift opens.`);
      const r = run(d), n = DY.gifts[r % 7]; d.st = r + 1; d.last = d.d; save(C); ctx.give(C, n, 'daily gift ' + (r + 1)); log('daily', C.user.name, r + 1, n); ctx.send(C, { t: 'dygot', k: 'gift', n, day: r % 7 + 1, run: r + 1 }); return me(C);
    }
    if (m.a === 'task') {
      const T = tasksFor(C.user.id, d.d); if (!T.includes(m.k) || d.got.includes(m.k)) return; if (have(d, m.k) < TASKS[m.k].n) return err('Finish the task first.');
      d.got.push(m.k); save(C); ctx.give(C, DY.task, 'daily task ' + m.k); ctx.send(C, { t: 'dygot', k: 'task', n: DY.task }); return me(C);
    }
    if (m.a === 'all') { if (d.all) return; if (d.got.length < 3) return err('Collect all three tasks first.'); d.all = 1; save(C); ctx.give(C, DY.all, 'daily bonus'); ctx.send(C, { t: 'dygot', k: 'all', n: DY.all }); return me(C); }
  }
  // once a minute: a minute played, if you moved or did something since the last one
  function tick() { for (const C of ctx.online.values()) { if (!C.user || !C.p) continue; const d = get(C), v = `${Math.round(C.p.x)},${Math.round(C.p.z)},${Math.round((C.p.r || 0) * 5)}`; if (C.dlyV !== undefined && v !== C.dlyV) { const w = d.min; d.min++; C.dlyD = 1; if (d.min === DY.openMin && !taken(d)) ctx.send(C, { t: 'dyopen', n: DY.gifts[run(d) % 7], day: run(d) % 7 + 1 }); ready(C, 'play', Math.min(TASKS.play.n, w)); if (d.min <= TASKS.play.n) me(C); } C.dlyV = v; if (C.dlyD) save(C); } }
  return { handle, hello: C => { C.dly = null; me(C); }, bye: save, paid, order, tick };
}
