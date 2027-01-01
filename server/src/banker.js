// The banker's career: twenty bank branches in Lagos, fifteen posts, and from the last one the way into the Central Bank.
//
// Anybody may join a branch, no letter needed. You get a desk with your name on it in that branch and it stays yours.
// A full day is four shifts at your desk; each shift pays a quarter of your post's day. Shifts count toward the next post,
// and promotion comes by itself, up to Assistant Manager. The first player to join a branch is its Branch Manager (one in
// each branch) and invites other players to work there. When the manager leaves, moves, goes to the Central Bank or stays
// away for a week, the worker with the most shifts takes the office. Whoever has worked OUT shifts is ready for the
// Central Bank (cbn.js reads the letter there): only bankers can apply, so the road is bank first, then Clerk, then on.
// Monday to Friday are work days. Every work day you miss takes 10% off your pay on the day you come back, half at most;
// one day only, so the next day you come is paid in full again. Saturday and Sunday are free (you may still work).
// Leaving keeps your post: come back later and go on from there.
// From CERT.at shifts on (Customer Service Officer) a banker needs a school certificate, any one of them. Without it 30% of every
// pay is held back, here and at the Central Bank, until they finish school and upload the certificate in the Bank Job app.
// Uploading it gives the full pay back and, once, the next post at once. The Central Bank reads no letter without it.
const DAY = 864e5, M = 1e6, K = 1e3;
export const BANKER = {
  // name, shifts to reach it, pay for a full day
  posts: [['Office Assistant', 0, 400 * K], ['Customer Greeter', 4, 500 * K], ['Trainee Teller', 8, 650 * K], ['Teller', 12, 850 * K], ['Senior Teller', 16, 1.1 * M],
    ['Head Teller', 20, 1.4 * M], ['Customer Service Officer', 26, 1.8 * M], ['Account Officer', 32, 2.3 * M], ['Loan Officer', 38, 3 * M], ['Marketing Officer', 44, 4 * M],
    ['Cash Officer', 50, 5.2 * M], ['Operations Officer', 58, 6.8 * M], ['Head of Operations', 66, 9 * M], ['Assistant Manager', 74, 12 * M], ['Branch Manager', 84, 16 * M]],
  out: 100,              // shifts before the Central Bank reads your letter
  perDay: 4, shiftMs: 2 * 60e3, shiftOpen: 30 * 60e3,
  desks: 50, big: 100, main: [6, 7, 10, 12],   // workers in a branch, in the four main branches
  hall: 15, up: 35,      // desks in the hall; the others are upstairs, this many to a floor
  bonus: 200 * K,        // the manager's, once a day for every worker who comes to work
  hold: 14 * DAY,        // a desk is kept this long for somebody who does not come
  cut: .1, cutMax: .5,
  away: 7 * DAY,         // a manager who does not work for this long gives the office to the next one
  inv: { keep: DAY, hour: 30 },   // an invitation is good for a day; this many an hour from one manager
};
export const BRANCHES = ['Gidi Bank · Mushin', 'Zobo Bank · Papa Ajao', 'Agege Trust Bank · Fadeyi', 'Lagoon Trust Bank · Onipanu', 'Gidi Bank · Idi Oro', 'Zobo Bank · Idi Araba', 'Agege Trust Bank · Isolo Road',
  'Lagoon Trust Bank · Ikeja', 'Agege Trust Bank · Agege Road', 'Gidi Bank · Oba Akran', 'Zobo Bank · Under Bridge', 'Lagoon Trust Bank · Computer Village', 'Gidi Bank · Toyin Street', 'Zobo Bank · Ilupeju',
  'Agege Trust Bank · Matori', 'Lagoon Trust Bank · Itire', 'Gidi Bank · Somolu', 'Zobo Bank · Ogba', 'Agege Trust Bank · Palm Avenue', 'Lagoon Trust Bank · Alausa'];
export const dayKey = t => new Date(t + 3600e3).toISOString().slice(0, 10);   // the day in Lagos
// the work days (Monday to Friday) missed between the last day somebody worked and today
export function missed(last, today) {
  if (!last || last >= today) return 0; let n = 0, t = Date.parse(last + 'T00:00:00Z') + DAY; const end = Date.parse(today + 'T00:00:00Z');
  for (let i = 0; t < end && i < 40; t += DAY, i++) { const w = new Date(t).getUTCDay(); if (w && w < 6) n++; } return n; }
export const cutFor = n => Math.min(BANKER.cutMax, Math.round(n * BANKER.cut * 100) / 100);
export const desksOf = b => BANKER.main.includes(b) ? BANKER.big : BANKER.desks, floorOf = d => d <= BANKER.hall ? 0 : 1 + Math.floor((d - BANKER.hall - 1) / BANKER.up);
export const CERT = { at: 26, cut: .3 };
const TOP = BANKER.posts.length - 1;
// the post: the manager's office is a seat, not a number of shifts; everybody else climbs up to Assistant Manager
export const postOf = d => { if (d.h) return TOP; let p = 0; BANKER.posts.forEach(([, k], i) => { if (d.sh >= k && i < TOP) p = i; }); return p; };

export function createBanker({ db, now = () => Date.now(), log = () => {}, ctx }) {
  const raw = db.raw; raw.exec('CREATE TABLE IF NOT EXISTS banker(uid INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE, data TEXT NOT NULL);');
  const S = { get: raw.prepare('SELECT data FROM banker WHERE uid=?'), put: raw.prepare('INSERT INTO banker(uid,data) VALUES(?,?) ON CONFLICT(uid) DO UPDATE SET data=excluded.data'),
    all: raw.prepare("SELECT b.uid, b.data, u.name FROM banker b JOIN users u ON u.id=b.uid WHERE json_extract(b.data,'$.on')=1 AND u.banned=0") };
  const recOf = uid => { const r = S.get.get(uid); let d = null; try { d = r ? JSON.parse(r.data) : null; } catch (e) { d = null; } return { on: 0, sh: 0, b: -1, d: 0, day: '', n: 0, cut: 0, last: '', start: 0, earned: 0, t: 0, h: 0, ct: '', ...(d || {}) }; };
  let SL = null, SLt = 0;   // everybody with a desk, read once and kept until something changes (ten seconds at most: names, bans)
  const save = (uid, d) => { SL = null; S.put.run(uid, JSON.stringify(d)); };
  const err = (C, m) => ctx.err(C, 'bkr', m), ok = (C, m) => ctx.ok(C, 'bkr', m), N = n => '₦' + Math.round(n).toLocaleString('en-NG');
  const staff = () => { if (SL && now() - SLt < 1e4 && now() >= SLt) return SL; const l = []; for (const r of S.all.all()) try { l.push({ uid: r.uid, name: r.name, d: recOfRow(r) }); } catch (e) { /* a broken row is nobody's desk */ } SLt = now(); return SL = l; };
  const recOfRow = r => ({ on: 1, sh: 0, b: -1, d: 0, last: '', t: 0, h: 0, ...JSON.parse(r.data) });
  const holds = q => now() - q.d.t < BANKER.hold;   // still their desk
  const crewOf = (L, b) => L.filter(q => q.d.b === b && holds(q));
  // the first free desk of a branch; 0 when it is full
  const freeDesk = (L, b, uid) => { const got = new Set(crewOf(L, b).filter(q => q.uid !== uid).map(q => q.d.d)); for (let i = 1; i <= desksOf(b); i++) if (!got.has(i)) return i; return 0; };
  // when all of Lagos is full nobody is refused: two people then share a desk
  const anyDesk = (L, b, uid) => { const c = new Array(desksOf(b) + 1).fill(0); for (const q of crewOf(L, b)) if (q.uid !== uid) c[q.d.d]++; let m = 1; for (let i = 2; i <= desksOf(b); i++) if (c[i] < c[m]) m = i; return m; };
  const chiefOf = crew => crew.find(q => q.d.h);
  // every branch with workers has one manager: the one there stays, else the worker with the most shifts gets the office
  function seat(b, me0) {
    if (b < 0) return; const L = staff().filter(q => q.d.b === b), crew = L.filter(holds), here = q => now() - q.d.t < BANKER.away, H = crew.filter(q => q.d.h); if (!crew.length) return;
    const best = l => [...l].sort((x, y) => y.d.sh - x.d.sh || x.uid - y.uid)[0], w = H.find(here) || best(crew.filter(here)) || H[0] || best(crew);
    for (const q of L) if (q.d.h && q.uid !== w.uid) { q.d.h = 0; save(q.uid, q.d); if (ctx.badge) ctx.badge(q.uid); }
    if (w.d.h) return; w.d.h = 1; save(w.uid, w.d); log('banker manager', w.name, b); if (ctx.badge) ctx.badge(w.uid); const C = ctx.online.get(w.uid); if (C && C.user && w.uid !== me0) ctx.send(C, { t: 'bkrboss', b });
  }
  // the manager's invitations, in memory only: who is asked -> [{ b, by, n, t, no }]
  const inv = new Map(), sentN = new Map(), asks = uid => { const l = (inv.get(uid) || []).filter(q => now() - q.t < BANKER.inv.keep); if (l.length) inv.set(uid, l); else inv.delete(uid); return l; };
  const open = uid => asks(uid).filter(q => !q.no && recOf(q.by).h && recOf(q.by).b === q.b);
  const works = uid => !!recOf(uid).on || !!(ctx.cbn && ctx.cbn(uid));
  const edu = uid => ctx.edu ? ctx.edu(uid) : 1;
  // the certificate: what they uploaded, what they could upload, and whether the pay is held back for it
  const papers = uid => ctx.certs ? ctx.certs(uid) : [], paper = uid => !ctx.certs || !!recOf(uid).ct;
  const held = (uid, d) => { if (!ctx.certs || d.ct) return 0; const r = ctx.rank ? ctx.rank(uid) : -1; return r >= 0 ? (r < 7 ? CERT.cut : 0) : d.on && d.sh >= CERT.at ? CERT.cut : 0; };   // (7: the Governor's pay is never cut)
  const cutNow = (d, today) => d.day === today ? d.cut : cutFor(missed(d.last, today));

  function me(C) {
    const uid = C.user.id; { const o = recOf(uid); if (o.on) seat(o.b); } const d = recOf(uid), L = staff(), T = dayKey(now()), crew = d.on ? crewOf(L, d.b) : [], ch = chiefOf(crew);
    ctx.send(C, { t: 'bkrme', m: { on: d.on, p: postOf(d), h: d.on && d.h ? 1 : 0, sh: d.sh, b: d.b, d: d.d, n: d.day === T ? d.n : 0, cut: cutNow(d, T), came: d.bd === T ? d.bn : 0, earned: d.earned, edu: edu(uid), ct: d.ct, hold: held(uid, d), papers: papers(uid), out: d.sh >= BANKER.out ? 1 : 0,
      free: BRANCHES.map((_, b) => desksOf(b) - new Set(crewOf(L, b).map(q => q.d.d)).size), chief: ch ? ch.name : '', mgr: BRANCHES.map((_, b) => (chiefOf(crewOf(L, b)) || { name: '' }).name), inv: d.on ? [] : open(uid).map(q => ({ n: q.n, b: q.b })),
      crew: crew.sort((a, b) => b.d.h - a.d.h || b.d.sh - a.d.sh).slice(0, 100).map(q => ({ n: q.name, p: postOf(q.d), d: q.d.d, on: ctx.online.has(q.uid) ? 1 : 0 })) } });
  }
  const mates = (b, not) => { if (b >= 0) for (const [uid, D] of ctx.online) if (uid !== not && D.user) { const e = recOf(uid); if (e.on && e.b === b) me(D); } };

  // a worker came to work: the manager gets the day's bonus for them (at home too)
  function bonus(b, uid, name) {
    const q = chiefOf(crewOf(staff(), b)); if (!q || q.uid === uid) return; const T = dayKey(now()), d = recOf(q.uid); if (d.bd !== T) { d.bd = T; d.bn = 0; } d.bn++; d.earned += BANKER.bonus; save(q.uid, d);
    const D = ctx.online.get(q.uid); if (D && D.user) { ctx.give(D, BANKER.bonus, 'manager bonus'); ctx.send(D, { t: 'bkrbonus', n: name, x: BANKER.bonus, k: d.bn }); me(D); } else if (ctx.credit) ctx.credit(q.uid, BANKER.bonus, 'manager bonus', `Your bank: ${name} came to work`); }

  function handle(C, m) {
    const t = now(), T = dayKey(t), uid = C.user.id, d = recOf(uid);
    switch (m.a) {
      case 'info': return me(C);
      case 'join': {   // start in a branch, or move to another one: the post stays
        const b = m.b; if (!Number.isInteger(b) || b < 0 || b >= BRANCHES.length) return;
        if (ctx.cbn && ctx.cbn(uid)) return err(C, 'You work at the Central Bank now. Your desk is there.');
        if (d.on && d.b === b) return me(C);
        if (d.start && t - d.start < BANKER.shiftMs) return err(C, 'Finish your shift first.');
        const L = staff(); let k = freeDesk(L, b, uid);
        if (!k) { if (BRANCHES.some((_, i) => freeDesk(L, i, uid))) return err(C, 'Every desk in this bank is taken. Pick another branch.'); k = anyDesk(L, b, uid); }
        const was = d.on ? d.b : -1, back = !d.on && d.sh > 0; Object.assign(d, { on: 1, b, d: k, start: 0, t, h: 0 }); if (was < 0) d.last = d.day === T ? T : '';   // (days away from the career are not missed days)
        save(uid, d); log('banker join', C.user.name, b, k); seat(b, uid); seat(was); d.h = recOf(uid).h; inv.delete(uid);
        ok(C, d.h ? `You are the first one here, so you are the Branch Manager of ${BRANCHES[b]}! Now invite players to work with you.` : `${back ? 'Welcome back' : was >= 0 ? 'You moved' : 'Welcome'}! ${BRANCHES[b]}, desk ${k}. ${was >= 0 ? 'Same post, new desk.' : `You are ${/^[AEIO]/.test(BANKER.posts[postOf(d)][0]) ? 'an' : 'a'} ${BANKER.posts[postOf(d)][0]}.`}`);
        if (ctx.badge) ctx.badge(uid); me(C); mates(b, uid); mates(was, uid); return; }
      case 'start': {
        if (!d.on) return err(C, 'Join a bank first: My Job on your phone.');
        if (ctx.at && !ctx.at(C, d.b, d.h ? 0 : floorOf(d.d))) return err(C, 'Sit at your desk in the bank to work.');
        if (d.day === T && d.n >= BANKER.perDay) return err(C, 'You have worked your four shifts today. Come back tomorrow.');
        if (!crewOf(staff(), d.b).some(q => q.uid === uid)) { const k = freeDesk(staff(), d.b, uid) || anyDesk(staff(), d.b, uid); if (k !== d.d) { d.d = k; ok(C, `You were away for long: your desk is number ${k} now.`); } }
        d.start = t; d.t = t; save(uid, d); seat(d.b); ctx.send(C, { t: 'bkrshift', ms: BANKER.shiftMs }); return; }
      case 'end': {
        if (!d.on || !d.start) return err(C, 'You have no shift running.');
        const w = t - d.start; d.start = 0;
        if (w < BANKER.shiftMs - 2000) { save(uid, d); return err(C, 'You left your desk before the shift was done. That one is not paid.'); }
        if (w > BANKER.shiftOpen) { save(uid, d); return err(C, 'That shift is too old. Start a new one.'); }
        if (ctx.at && !ctx.at(C, d.b, d.h ? 0 : floorOf(d.d))) { save(uid, d); return err(C, 'You were not at your desk. That shift is not paid.'); }
        const first = d.day !== T; if (first) { d.cut = cutFor(missed(d.last, T)); d.day = T; d.n = 0; } if (d.n >= BANKER.perDay) { save(uid, d); return; }
        let hold = 0; const p0 = postOf(d), pay = Math.round(BANKER.posts[p0][2] / BANKER.perDay * edu(uid) * (1 - d.cut) * (1 - (hold = held(uid, d)))); d.n++; d.sh++; d.last = T; d.t = t; d.earned += pay; save(uid, d);
        const p1 = postOf(d); ctx.give(C, pay, 'bank salary'); ctx.send(C, { t: 'bkrpaid', pay, n: d.n, cut: d.cut, hold, p: p1, up: p1 > p0 ? BANKER.posts[p1][0] : '', out: d.sh === BANKER.out ? 1 : 0 });
        log('banker shift', C.user.name, d.sh, pay); if (first && !d.h) bonus(d.b, uid, C.user.name); if (ctx.worked) ctx.worked(C); if (p1 > p0) { if (ctx.badge) ctx.badge(uid); mates(d.b, uid); } return me(C); }
      case 'cert': {   // the certificate, from school to the bank's file
        const q = papers(uid).find(x => x.id === m.k); if (!q) return err(C, 'You do not have that certificate. Finish school first.');
        const top = ctx.rank ? ctx.rank(uid) : -1; if (!d.on && top < 0) return err(C, 'Join a bank first, then upload your certificate.');
        if (d.ct) return err(C, 'Your certificate is in the bank\'s file already.');
        const p0 = postOf(d); d.ct = q.id; if (d.on && !d.h && p0 < TOP - 1) d.sh = Math.max(d.sh, BANKER.posts[p0 + 1][1]); save(uid, d); const p1 = postOf(d);
        log('banker certificate', C.user.name, q.id); ctx.send(C, { t: 'bkrcert', k: q.id, up: p1 > p0 ? BANKER.posts[p1][0] : '' });
        if (p1 > p0) { if (ctx.badge) ctx.badge(uid); mates(d.b, uid); } if (ctx.filed) ctx.filed(C); return me(C); }
      case 'quit': {
        if (!d.on) return; const b = d.b; Object.assign(d, { on: 0, start: 0, h: 0 }); save(uid, d); seat(b); log('banker quit', C.user.name); if (ctx.badge) ctx.badge(uid); me(C); mates(b, uid); return; }
      // the manager looks for workers: players in the game now who have no desk in any bank
      case 'find': { if (!d.on || !d.h) return err(C, 'Only the Branch Manager looks for workers.');
        const l = []; for (const [id, D] of ctx.online) if (id !== uid && D.user && !works(id) && !(ctx.refuses && ctx.refuses(id, uid))) { const q = asks(id).find(x => x.by === uid); l.push({ n: D.user.name, f: ctx.friend && ctx.friend(uid, id) ? 1 : 0, a: q ? 1 : 0 }); }
        return ctx.send(C, { t: 'bkrfind', l: l.sort((a, b) => b.f - a.f || a.a - b.a || a.n.localeCompare(b.n)).slice(0, 60) }); }
      case 'invite': { if (!d.on || !d.h) return err(C, 'Only the Branch Manager can invite workers.'); if (typeof m.n !== 'string' || m.n.length > 40) return;
        const k = m.n.toLowerCase(), D = [...ctx.online.values()].find(x => x.user && x.user.name.toLowerCase() === k); if (!D || D.user.id === uid) return err(C, `${D ? 'That is you.' : 'They are not in the game now.'}`); const n = D.user.name, to = D.user.id;
        if (works(to)) return err(C, `${n} works in a bank already.`); if (!freeDesk(staff(), d.b, 0)) return err(C, 'Every desk in your bank is taken.'); if (ctx.refuses && ctx.refuses(to, uid)) return err(C, `${n} is not taking requests now.`);
        const l = asks(to); if (l.some(q => q.by === uid)) return err(C, `You asked ${n} already today.`); const S1 = (sentN.get(uid) || []).filter(x => t - x < 36e5); if (S1.length >= BANKER.inv.hour) return err(C, 'You have asked many people. Wait a little.'); S1.push(t); sentN.set(uid, S1);
        l.push({ b: d.b, by: uid, n: C.user.name, t }); inv.set(to, l.slice(-5)); log('banker invite', C.user.name, n); ctx.send(D, { t: 'bkrinv', n: C.user.name, b: d.b }); me(D); ok(C, `${n} got your invitation.`); return handle(C, { a: 'find' }); }
      case 'no': { for (const q of asks(uid)) if (q.b === m.b) q.no = 1; return me(C); }
    }
  }
  // the Central Bank took them: the desk in the branch is free again
  function hired(uid) { const d = recOf(uid); if (!d.on) return; const b = d.b; Object.assign(d, { on: 0, start: 0, h: 0 }); save(uid, d); seat(b); const C = ctx.online.get(uid); if (C && C.user) me(C); mates(b, uid); }
  return { handle, hello: me, hired, recOf, paper, held: uid => held(uid, recOf(uid)), ready: uid => recOf(uid).sh >= BANKER.out, post: uid => { const d = recOf(uid); return d.on ? postOf(d) : -1; } };
}
