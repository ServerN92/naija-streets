// Services: people who work for people.
// - cleaning jobs from the game's own employers: a small room pays thousands, a big man's mansion pays millions. The server pays,
//   counts the spots you clean and checks you are inside that house; the better jobs open as you finish more
// - real players say "I'm available" with a service and a price. Somebody hires them: the money leaves the employer at once and is
//   held here (in the database, so a restart loses nothing), and goes to the worker when the work is finished. If it is called off
//   or nobody finishes it, the money goes back.
export const SV = { spotMs: 1500, dayMax: 2, takeMs: 40 * 60e3, askMs: 90e3, dealMs: 30 * 60e3, okMs: 3 * 60e3, min: 100000, max: 50e6, p0: 500000, listMax: 40, spotsMax: 16 };
export const SV_KINDS = ['clean', 'cook', 'laundry', 'driver', 'mechanic', 'security', 'barber', 'photo', 'sell'];   // sell: one shift at the food joint of the player who hires (server/src/biz.js)
// n: spots to clean, need: jobs finished before, day: how many of this kind a day
export const SV_JOBS = {
  room: { pay: 50000, n: 4, need: 0, day: 8, h: /^let:(zinc|wood|single):/ },
  flat: { pay: 250000, n: 6, need: 2, day: 6, h: /^let:(double|self|mini|two):/ },
  dup: { pay: 1000000, n: 8, need: 5, day: 4, h: /^let:dup:/ },
  est: { pay: 5000000, n: 10, need: 10, day: 2, h: /^est:/ },
  oga: { pay: 20000000, n: 14, need: 20, day: 1, h: /^est:/ },
};
const KEY = /^(flat|face|est:[A-Z]\d{2}|let:[a-z0-9]{2,10}:-?\d{1,5}:-?\d{1,5})$/, base = r => String(r || '').replace(/:f\d(?=@|$)/, '');
const dayKey = t => new Date(t + 36e5).toISOString().slice(0, 10), own = (o, k) => typeof k === 'string' && Object.hasOwn(o, k), N = n => '₦' + n.toLocaleString('en-NG');

export function createServices({ db, now = () => Date.now(), log = () => {}, ctx }) {
  const raw = db.raw;
  raw.exec(`CREATE TABLE IF NOT EXISTS svc(uid INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE, data TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS svc_hold(id INTEGER PRIMARY KEY, src INTEGER NOT NULL, n INTEGER NOT NULL, t INTEGER NOT NULL);`);
  const S = { get: raw.prepare('SELECT data FROM svc WHERE uid=?'), put: raw.prepare('INSERT INTO svc(uid,data) VALUES(?,?) ON CONFLICT(uid) DO UPDATE SET data=excluded.data'),
    hold: raw.prepare('INSERT INTO svc_hold(src,n,t) VALUES(?,?,?)'), free: raw.prepare('DELETE FROM svc_hold WHERE id=?'), held: raw.prepare('SELECT id,src,n FROM svc_hold') };
  for (const r of S.held.all()) { S.free.run(r.id); ctx.credit(r.src, r.n, 'service refund'); }   // the server started again: money still held goes back
  const get = uid => { let d = null; try { const r = S.get.get(uid); d = r ? JSON.parse(r.data) : null; } catch (e) { d = null; } d = { n: 0, w: 0, day: '', c: {}, on: 0, k: 'clean', p: SV.p0, ...(d || {}) }; d.p = Math.max(SV.min, d.p); const D = dayKey(now()); if (d.day !== D) { d.day = D; d.c = {}; } return d; };
  const edu = uid => ctx.edu ? ctx.edu(uid) : 1, payFor = (uid, k) => Math.round(SV_JOBS[k].pay * edu(uid));   // graduates earn more
  const put = (uid, d) => S.put.run(uid, JSON.stringify(d));
  const J = new Map();   // worker -> the job from the game they are on
  const D = new Map(); let nid = 1;   // deals between players: id -> {id, e, w (user ids), en, wn, k, p, st: ask|on|fin, t, hold, h, spots, left}
  const on = uid => { const C = ctx.online.get(uid); return C && C.user ? C : null; };
  const dealOf = (uid, side) => { for (const d of D.values()) if (d[side] === uid) return d; return null; };
  const lookOf = id => { const Q = ctx.online.get(id); return (Q && Q.p && Q.p.look && Q.p.look.c) || ''; };   // the character a player wears, for the picture
  const view = (d, uid) => d && { id: d.id, u: d.e === uid ? d.wn : d.en, k: d.k, p: d.p, st: d.st, h: d.h, left: d.left, b: d.b || '', jn: d.jn || '', c: lookOf(uid === d.e ? d.w : d.e) };
  // cleaning is a side hustle: at most SV.dayMax times a day, for the game's employers and for players together (d.c.p); one you are busy with counts
  const open = d => SV.dayMax - Object.values(d.c).reduce((a, b) => a + b, 0), openOf = uid => { const q = dealOf(uid, 'w'); return open(get(uid)) - (J.has(uid) ? 1 : 0) - (q && q.k === 'clean' && q.st === 'on' ? 1 : 0); };
  function me(C) {
    const uid = C.user.id, d = get(uid), all = open(d), L = [];
    for (const [id, Q] of ctx.online) { if (id === uid || !Q.user || L.length >= SV.listMax) continue; const q = Q.svc || (Q.svc = get(id)); if (q.on && !dealOf(id, 'w') && !(q.k === 'clean' && openOf(id) < 1)) L.push({ n: Q.user.name, k: q.k, p: q.p, w: q.w, g: edu(id) > 1 ? 1 : 0, c: lookOf(id) }); }
    const j = J.get(uid);
    ctx.send(C, { t: 'svme', on: d.on, k: d.k, p: d.p, n: d.n, w: d.w, all, edu: edu(uid), list: L, job: j ? { k: j.k, h: j.h, left: j.left, em: j.em } : null, boss: view(dealOf(uid, 'e'), uid), work: view(dealOf(uid, 'w'), uid),
      jobs: Object.entries(SV_JOBS).map(([k, q]) => ({ k, pay: payFor(uid, k), n: q.n, need: q.need, day: Math.max(0, Math.min(all, q.day - (d.c[k] || 0))) })) });
  }
  const both = d => { for (const u of [d.e, d.w]) { const C = on(u); if (C) me(C); } };
  const tell = (uid, m) => { const C = on(uid); if (C) ctx.send(C, { t: 'note', m }); };
  function end(d, pay, msgE, msgW) {   // the deal is over: the money goes to the worker (pay) or back to the employer
    if (!D.delete(d.id)) return; if (d.hold) { S.free.run(d.hold); d.hold = 0; ctx.credit(pay ? d.w : d.e, d.p, pay ? 'service ' + d.k : 'service refund'); }
    if (d.h && ctx.ungrant) ctx.ungrant(d.e, d.w);
    if (pay) { const q = get(d.w); q.w++; if (d.k === 'clean') q.c.p = (q.c.p || 0) + 1; put(d.w, q); const C = on(d.w); if (C) C.svc = q; log('service paid', d.en, d.wn, d.k, d.p); }
    if (msgE) tell(d.e, msgE); if (msgW) tell(d.w, msgW); const E = on(d.e), W = on(d.w); if (E) ctx.send(E, { t: 'svend', pay: pay ? 1 : 0, k: d.k, side: 'e', h: d.h }); if (W) ctx.send(W, { t: 'svend', pay: pay ? 1 : 0, k: d.k, side: 'w', p: d.p }); both(d);
  }
  const inHouse = (C, h, nm) => !!C.p && base(C.p.in) === `${h}@${nm}`;
  function handle(C, m) {
    const uid = C.user.id, t = now(), err = s => ctx.err(C, 'sv', s), d = get(uid);
    switch (m.a) {
      case 'me': return me(C);
      case 'on': {
        if (!SV_KINDS.includes(m.k) || !Number.isInteger(m.p) || m.p < SV.min || m.p > SV.max) return err(`Pick a price from ${N(SV.min)} to ${N(SV.max)}.`);
        Object.assign(d, { on: 1, k: m.k, p: m.p }); put(uid, d); C.svc = d; ctx.ok(C, 'sv', 'You are on the list. People fit hire you now.'); return me(C);
      }
      case 'off': d.on = 0; put(uid, d); C.svc = d; return me(C);
      // ---- work for the game's employers
      case 'take': {
        if (!own(SV_JOBS, m.k)) return; const q = SV_JOBS[m.k]; if (typeof m.h !== 'string' || !KEY.test(m.h) || !q.h.test(m.h)) return;
        if (J.has(uid)) return err('Finish the job you have first.'); if (ctx.sacked && ctx.sacked(uid)) return err('The boss sacked you from cleaning work. Come back tomorrow.'); if (d.n < q.need) return err(`Finish ${q.need - d.n} more job${q.need - d.n > 1 ? 's' : ''} first. Then rich people go trust you.`);
        if (openOf(uid) < 1 || (d.c[m.k] || 0) >= q.day) return err('No more of this work today. Come back tomorrow.');
        const em = String(m.em || '').replace(/[^\w .'-]/g, '').slice(0, 24) || 'Employer'; J.set(uid, { k: m.k, h: m.h, em, left: q.n, t, last: 0 }); ctx.send(C, { t: 'svjob', k: m.k, h: m.h, em, n: q.n, pay: payFor(uid, m.k) }); return me(C);
      }
      case 'drop': if (J.delete(uid)) me(C); return;
      case 'sp': {   // one spot is clean
        const j = J.get(uid); if (!j || t - j.last < SV.spotMs || !inHouse(C, j.h, j.em)) return; j.last = t; if (--j.left > 0) return ctx.send(C, { t: 'svleft', left: j.left });
        J.delete(uid); const pay = payFor(uid, j.k); d.n++; d.c[j.k] = (d.c[j.k] || 0) + 1; put(uid, d); C.svc = d; ctx.give(C, pay, 'cleaning ' + j.k); if (ctx.worked) ctx.worked(C); log('cleaning', C.user.name, j.k, pay);
        const up = Object.entries(SV_JOBS).find(([, x]) => x.need && x.need === d.n); ctx.send(C, { t: 'svpaid', k: j.k, pay, n: d.n, up: up ? up[0] : '' }); return me(C);
      }
      // ---- one player hires another
      case 'hire': {
        const u = typeof m.u === 'string' ? ctx.user(m.u.trim().slice(0, 32)) : null, W = u && on(u.id); if (!W || u.id === uid) return err('That person is offline now.');
        const q = get(u.id); if (!q.on || dealOf(u.id, 'w')) return err(`${u.name} is busy now.`); if (q.k === 'clean' && openOf(u.id) < 1) return err(`${u.name} has cleaned ${SV.dayMax} times today. Pick another person.`); if (dealOf(uid, 'e')) return err('You have somebody working for you already.');
        if (!Number.isInteger(m.p) || m.p !== q.p || m.k !== q.k) { me(C); return err('The price has changed. Look again.'); } if (C.cash < q.p) return err(`You need ${N(q.p)}.`);
        let h = null; if (q.k === 'clean') { h = ctx.house ? ctx.house(C, m.h) : null; if (!h || !inHouse(C, h.k, C.user.name)) return err('Enter the house you want cleaned first, then hire.'); }
        let j = null; if (q.k === 'sell') { j = ctx.joint ? ctx.joint(uid, m.b) : null; if (!j) return err('A food seller works in your own food joint. Buy a Mama Put, a buka or the canteen first.'); }
        const id = nid++; D.set(id, { b: j ? j.id : '', jn: j ? j.n : '', id, e: uid, w: u.id, en: C.user.name, wn: u.name, k: q.k, p: q.p, st: 'ask', t, hold: 0, h, spots: null, left: 0 });
        ctx.send(W, { t: 'svask', id, u: C.user.name, k: q.k, p: q.p, l: h ? h.l : j ? `One shift at ${j.n}` : '' }); ctx.ok(C, 'sv', `We dey call ${u.name}…`); return me(C);
      }
      case 'yes': case 'no': {
        const q = dealOf(uid, 'w'); if (!q || q.st !== 'ask' || q.id !== m.id) return; if (m.a === 'no' || q.k === 'clean' && openOf(uid) < 1) return end(q, false, `${q.wn} no fit come now.`);
        const E = on(q.e); if (!E || !ctx.spend(E, q.p, 'service ' + q.k)) return end(q, false, `You no get ${N(q.p)} again.`, 'The person no get the money again.');
        q.hold = Number(S.hold.run(q.e, q.p, t).lastInsertRowid); q.st = 'on'; q.t = t; if (q.h && ctx.grant) ctx.grant(q.e, q.w, q.h);
        ctx.send(E, { t: 'svgo', side: 'e', u: q.wn, k: q.k, p: q.p }); ctx.send(C, { t: 'svgo', side: 'w', u: q.en, k: q.k, p: q.p, h: q.h, b: q.b, jn: q.jn, x: E.p ? Math.round(E.p.x) : 0, z: E.p ? Math.round(E.p.z) : 0 }); return both(q);
      }
      case 'spots': {   // the employer's phone says where the dirt is on this floor
        const q = dealOf(uid, 'e'); if (!q || q.st !== 'on' || q.k !== 'clean' || q.spots || !Array.isArray(m.l) || !m.l.length) return;
        const L = m.l.slice(0, SV.spotsMax).filter(s => Array.isArray(s) && [s[0], s[1]].every(v => typeof v === 'number' && Number.isFinite(v) && Math.abs(v) < 200) && [0, 1, 2].includes(s[2])).map(s => [Math.round(s[0] * 100) / 100, Math.round(s[1] * 100) / 100, s[2]]); if (!L.length) return;
        q.spots = L; q.done = new Set(); q.left = L.length; q.room = C.p ? C.p.in : ''; const W = on(q.w); if (W) ctx.send(W, { t: 'svspots', l: L, r: q.room }); return both(q);
      }
      case 'askspots': { const q = dealOf(uid, 'w'); if (q && q.st === 'on' && q.spots) ctx.send(C, { t: 'svspots', l: q.spots, r: q.room, done: [...q.done] }); return; }
      case 'did': {   // the worker cleaned spot number i
        const q = dealOf(uid, 'w'); if (!q || q.st !== 'on' || !q.spots || !Number.isInteger(m.i) || m.i < 0 || m.i >= q.spots.length || q.done.has(m.i) || t - (q.last || 0) < SV.spotMs || !C.p || C.p.in !== q.room) return;
        q.last = t; q.done.add(m.i); q.left--; const E = on(q.e); if (E) ctx.send(E, { t: 'svdid', i: m.i, left: q.left, u: q.wn });
        if (q.left < 1) return end(q, true, `${q.wn} don clean everywhere. ${N(q.p)} paid.`, `Work done! ${q.en} pay you ${N(q.p)}.`); return ctx.send(C, { t: 'svleft', left: q.left });
      }
      case 'fin': { const q = dealOf(uid, 'w'); if (!q || q.st !== 'on' || q.k === 'clean' || q.b) return; q.st = 'fin'; q.t = t; tell(q.e, `${q.wn} say the work don finish. Open Services to pay.`); return both(q); }
      case 'pay': { const q = dealOf(uid, 'e'); if (q && q.hold) end(q, true, `You pay ${q.wn} ${N(q.p)}.`, `${q.en} pay you ${N(q.p)}. Well done!`); return; }
      case 'stop': {   // called off: by the worker any time; by the employer until the worker says it is finished
        const q = dealOf(uid, 'w') || dealOf(uid, 'e'); if (!q) return; if (q.e === uid && q.st === 'fin') return err('The work is finished. Pay, or it is paid by itself in 3 minutes.');
        if (q.e === uid && q.spots && q.left < q.spots.length) return err('The cleaning has started. Let them finish.');
        if (q.e === uid && q.busy) return err('They are serving your customers now. Let them finish.');
        return end(q, false, q.hold ? `The work with ${q.wn} is called off. Your money don come back.` : '', `The work with ${q.en} is called off.`);
      }
    }
  }
  function tick() {   // every 5 s
    const t = now(); for (const [u, j] of J) if (t - j.t > SV.takeMs) { J.delete(u); const C = on(u); if (C) { tell(u, 'You take too long: the cleaning job don go to another person.'); me(C); } }
    for (const d of [...D.values()]) {
      if (d.st === 'ask' && t - d.t > SV.askMs) end(d, false, `${d.wn} no pick call.`);
      else if (d.st === 'fin' && t - d.t > SV.okMs) end(d, true, `${d.wn} is paid ${N(d.p)}.`, `You are paid ${N(d.p)}.`);
      else if (d.st === 'on' && t - d.t > SV.dealMs) end(d, false, `Time don pass for the work with ${d.wn}. Your money don come back.`, 'Time don pass. The work is called off.');
    }
  }
  // one shift at a food joint: who the worker works for, the shift has begun, the shift is over (good: paid at once; not good: try again before the time is up)
  const job = uid => { const q = dealOf(uid, 'w'); return q && q.st === 'on' && q.b ? { b: q.b, e: q.e } : null; };
  function jobOn(uid) { const q = dealOf(uid, 'w'); if (q) q.busy = 1; }
  function jobDone(uid, b, good) { const q = dealOf(uid, 'w'); if (!q || q.st !== 'on' || q.b !== b) return; q.busy = 0; if (good) end(q, true, `${q.wn} finished the shift at ${q.jn}. ${N(q.p)} paid, and the sales are in your till.`, `Good shift! ${q.en} pay you ${N(q.p)}.`); }
  function hello(C) { C.svc = get(C.user.id); me(C); }
  // the ranks of the cleaners: the same steps that open the richer houses
  const STEPS = Object.values(SV_JOBS).map(q => q.need || 0), rank = uid => { const n = get(uid).n; return STEPS.filter(k => n >= k).length - 1; };
  function demote(uid, to) { const d = get(uid); d.n = Math.min(d.n, STEPS[to] || 0); put(uid, d); J.delete(uid); const C = on(uid); if (C) { C.svc = d; me(C); } }
  return { job, jobOn, jobDone, rank, demote, handle, hello, tick, me, deals: () => D.size };
}
