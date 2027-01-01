// The Central Bank of Nigeria online: the best-paid job in Lagos, and the hardest to get.
//
// Only bankers get in: first the fifteen posts of a normal bank (banker.js), then the letter. You apply on the CBN app on
// your phone with a letter (why you want to work with us). The Governor (a player: the
// highest-ranked worker in the bank) reads the letters and accepts or rejects them, and can write you a message.
// While nobody holds the Governor's seat, the Board reads the letters itself (slowly, and strictly), so the bank can
// grow until somebody climbs all the way up. Rejected: try again after a day.
// A hundred and twenty desks stand in five blocks of twenty-four, one block to a floor (8th to 12th). Every worker has a desk with
// their name on it and keeps it; the blocks fill one after the other, so nobody sits alone. The Governor works on the 20th floor.
// Staff work four shifts a day at their own desk (the game asks to start it, and the shift must really be
// worked: SHIFT_MS at least). Each shift pays by rank and counts toward the next rank. Director and Deputy Governor
// need the Governor's approval too (the Board's while the seat is empty). A Deputy Governor with enough shifts takes
// the Governor's seat when it is empty; a Governor who stays away too long loses it (back to Deputy Governor), and after
// two weeks it goes round to another Deputy Governor who has the shifts. The Governor may sack staff (they can apply again
// after a day, and come back one position lower).
import { WORK } from './work.js';
import { missed, cutFor } from './banker.js';
export const CBN = {
  //  name,               shifts to reach, pay for a full day (perDay shifts), needs approval
  // the Governor is paid five billion a day, always: no certificate makes it more, no missed day makes it less
  ranks: [['Clerk', 0, 30e6], ['Officer', 8, 50e6], ['Senior Officer', 20, 80e6], ['Manager', 36, 130e6],
    ['Assistant Director', 56, 220e6], ['Director', 80, 400e6, 1], ['Deputy Governor', 120, 900e6, 1], ['Governor', 180, 5e9, 1]],
  blocks: 5, per: 24,          // five blocks of twenty-four desks
  hold: 14 * 864e5,            // a desk is kept this long for somebody who does not come (the position is kept for good)
  perDay: 4,
  shiftMs: 2 * 60e3,           // a shift is at least this long at the desk
  shiftOpen: 30 * 60e3,        // and must be finished within this
  letter: [80, 1200],          // letter length (characters)
  msgMax: 400,                 // the Governor's message
  retry: 24 * 3600e3,          // after a rejection
  boardWait: 30 * 60e3,        // the Board decides letters and promotions this long after they come (no Governor)
  govAway: 7 * 864e5,          // a Governor not seen this long loses the seat
  listMax: 30,
  govTerm: 14 * 864e5,         // after two weeks the seat goes to another Deputy Governor with enough shifts, if there is one
  lazy: 48 * 3600e3,         // a letter the Governor has not answered for this long goes to the Board
  sackDay: 2, sackNew: 8, sackAgain: 7 * 864e5,   // the Governor sacks at most two a day, nobody new, nobody twice in a week
};
const GOV = CBN.ranks.length - 1;
const dayKey = t => new Date(t + 3600e3).toISOString().slice(0, 10);   // Lagos day
export const DESKS = CBN.blocks * CBN.per, blockOf = k => Math.floor((k - 1) / CBN.per);   // desk 1 to 120, block 0 to 4
export const rankOf = shifts => { let r = 0; CBN.ranks.forEach(([, k], i) => { if (shifts >= k && i < GOV) r = i; }); return r; };

// the ranks once took one shift a day: the shifts of that time count for as much of the road as they did
const OLD = [0, 5, 12, 22, 35, 50, 70, 100];
export const convert = n => { let i = GOV; while (i && n < OLD[i]) i--; const a = CBN.ranks[i][1]; return i === GOV ? a + (n - OLD[i]) : Math.round(a + (n - OLD[i]) / (OLD[i + 1] - OLD[i]) * (CBN.ranks[i + 1][1] - a)); };

export function createCbn({ db, now = () => Date.now(), log = () => {}, ctx }) {
  const raw = db.raw;
  raw.exec(`CREATE TABLE IF NOT EXISTS cbn(uid INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE, data TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS cbn_app(id INTEGER PRIMARY KEY, uid INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE, kind TEXT NOT NULL,
      t INTEGER NOT NULL, letter TEXT, st TEXT NOT NULL DEFAULT 'wait', msg TEXT, by TEXT, rt INTEGER, rank INTEGER NOT NULL DEFAULT 0);
    CREATE INDEX IF NOT EXISTS cbn_app_st ON cbn_app(st, t);
    CREATE INDEX IF NOT EXISTS cbn_app_uid ON cbn_app(uid, t);`);
  const q = s => raw.prepare(s);
  const S = {
    get: q('SELECT data FROM cbn WHERE uid=?'), put: q('INSERT INTO cbn(uid,data) VALUES(?,?) ON CONFLICT(uid) DO UPDATE SET data=excluded.data'),
    staff: q("SELECT c.uid, c.data, u.name, u.seen FROM cbn c JOIN users u ON u.id=c.uid WHERE json_extract(c.data,'$.on')=1"),
    addApp: q('INSERT INTO cbn_app(uid,kind,t,letter,rank) VALUES(?,?,?,?,?)'),
    waiting: q("SELECT a.*, u.name FROM cbn_app a JOIN users u ON u.id=a.uid WHERE a.st='wait' ORDER BY a.t LIMIT ?"),
    mine: q('SELECT * FROM cbn_app WHERE uid=? ORDER BY t DESC LIMIT 5'),
    app: q("SELECT a.*, u.name FROM cbn_app a JOIN users u ON u.id=a.uid WHERE a.id=?"),
    decide: q("UPDATE cbn_app SET st=?, msg=?, by=?, rt=? WHERE id=? AND st='wait'"),
    old: q("SELECT a.*, u.name FROM cbn_app a JOIN users u ON u.id=a.uid WHERE a.st='wait' AND a.t<?"),
  };
  for (const r of raw.prepare('SELECT uid, data FROM cbn').all()) try { const d = JSON.parse(r.data); if (!d.v) { d.shifts = convert(d.shifts || 0); d.v = 2; d.n = d.day ? CBN.perDay : 0; d.from = dayKey(now()); raw.prepare('UPDATE cbn SET data=? WHERE uid=?').run(JSON.stringify(d), r.uid); } } catch (e) { /* leave a broken row alone */ }
  const recOf = uid => { const r = S.get.get(uid); let d = null; try { d = r ? JSON.parse(r.data) : null; } catch (e) { d = null; } return { on: 0, shifts: 0, rank: 0, earned: 0, day: '', n: 0, cut: 0, v: 2, start: 0, joined: 0, ...(d || {}) }; };
  const save = (uid, d) => S.put.run(uid, JSON.stringify(d));
  const err = (C, m) => ctx.err(C, 'cbn', m), ok = (C, m) => ctx.ok(C, 'cbn', m);
  const title = r => CBN.ranks[r][0], full = (d, T) => d.day === T && d.n >= CBN.perDay;
  const cutNow = (d, T) => d.rank === GOV ? 0 : d.day === T ? d.cut || 0 : cutFor(missed(d.day > (d.from || '') ? d.day : d.from || '', T));   // (from: they joined, or the new rules began)
  const holdOf = (d, uid) => d.rank === GOV || !ctx.held ? 0 : ctx.held(uid);   // no school certificate in the file: part of the pay waits (banker.js)
  const payOf = (d, uid, T) => Math.round(CBN.ranks[d.rank][2] / CBN.perDay * (d.rank === GOV ? 1 : (ctx.edu ? ctx.edu(uid) : 1) * (1 - cutNow(d, T)) * (1 - holdOf(d, uid))));
  const clean = s => {   // the chat cleaner works on short lines: a letter goes through it in pieces
    if (typeof s !== 'string') return ''; const out = []; let cur = '';
    for (const w of s.replace(/\s+/g, ' ').trim().slice(0, 4000).split(' ')) { if ((cur + ' ' + w).length > 110 && cur) { out.push(ctx.clean(cur)); cur = w; } else cur = cur ? cur + ' ' + w : w; }
    if (cur) out.push(ctx.clean(cur)); return out.join(' ').trim(); };

  // ---- the desks
  const crew = () => { const t = now(), l = []; for (const r of S.staff.all()) { let d; try { d = JSON.parse(r.data); } catch (e) { continue; } if (d.rank !== GOV) l.push({ uid: r.uid, n: r.name, r: d.rank, s: d.shifts, k: d.k || 0, on: ctx.online.has(r.uid) ? 1 : 0, here: ctx.online.has(r.uid) || t - r.seen < CBN.hold }); } return l; };
  const held = L => L.filter(q => q.k && q.here);
  // your own desk; a new one when you have none, or when you were away so long that somebody else sits there. True when it changed
  function seat(uid, d) {
    if (!d.on || d.rank === GOV) return false; const L = held(crew()).filter(q => q.uid !== uid), got = new Map(); for (const q of L) got.set(q.k, (got.get(q.k) || 0) + 1);
    if (d.k && d.k <= DESKS && !got.has(d.k)) return false;
    let k = 0; for (let i = 1; i <= DESKS && !k; i++) if (!got.has(i)) k = i;
    if (!k) { if (d.k && d.k <= DESKS) return false; k = 1; for (let i = 2; i <= DESKS; i++) if (got.get(i) < got.get(k)) k = i; }   // (every desk in the house is taken: two people share one)
    d.k = k; save(uid, d); return true;
  }
  const inBlock = b => held(crew()).filter(q => blockOf(q.k) === b).sort((a, z) => z.r - a.r || z.s - a.s).map(q => ({ n: q.n, r: q.r, k: q.k, on: q.on }));

  function governor() {   // the seat, checked: a Governor away too long goes back to Deputy Governor
    const t = now(); let g = null;
    for (const r of S.staff.all()) { let d; try { d = JSON.parse(r.data); } catch (e) { continue; }
      if (d.rank !== GOV) continue;
      if (t - r.seen > CBN.govAway && !ctx.online.has(r.uid)) { d.rank = GOV - 1; save(r.uid, d); log('cbn governor away', r.name); continue; }
      if (!g) g = { uid: r.uid, name: r.name }; else { d.rank = GOV - 1; save(r.uid, d); } }
    return g;
  }
  function rotate() {   // two weeks are up and somebody else is ready: the seat goes round
    const g = governor(); if (!g) return; const t = now(), d = recOf(g.uid); if (!d.govT) { d.govT = t; save(g.uid, d); const C = ctx.online.get(g.uid); if (C) C.cbn = null; return; }
    if (t - d.govT < CBN.govTerm) return;
    const L = []; for (const r of S.staff.all()) { let e; try { e = JSON.parse(r.data); } catch (x) { continue; } if (e.rank === GOV - 1 && e.shifts >= CBN.ranks[GOV][1] && (t - r.seen < CBN.govAway || ctx.online.has(r.uid))) L.push({ uid: r.uid, name: r.name, was: e.wasGov || 0, s: e.shifts }); }
    const n = L.sort((a, b) => a.was - b.was || b.s - a.s)[0]; if (!n) return;
    d.rank = GOV - 1; d.wasGov = t; d.govT = 0; save(g.uid, d); const e = recOf(n.uid); e.rank = GOV; e.govT = t; save(n.uid, e); log('cbn governor', g.name, '->', n.name);
    notify(g.uid, `🏦 CBN: Your two weeks as Governor are complete. Governor ${n.name} takes the seat now. Thank you for serving.`); notify(n.uid, '🏦 CBN: The seat has come to you. You are now the GOVERNOR of the Central Bank!');
  }
  const canSack = (r, d, t) => d.rank < GOV && d.shifts >= CBN.sackNew && !(d.sackT && t - d.sackT < CBN.sackAgain);
  function staffList(gov) {
    const l = []; for (const r of S.staff.all()) { let d; try { d = JSON.parse(r.data); } catch (e) { continue; } l.push({ n: r.name, r: d.rank, s: d.shifts, on: ctx.online.has(r.uid) ? 1 : 0, ...(gov && canSack(r, d, now()) ? { can: 1 } : {}) }); }
    return l.sort((a, b) => b.r - a.r || b.s - a.s).slice(0, gov ? DESKS + 1 : CBN.listMax);
  }
  function me(C) {
    const uid = C.user.id, d = C.cbn || (C.cbn = recOf(uid)), t = now(), g = governor(); seat(uid, d);
    const T5 = new Array(CBN.blocks).fill(0); for (const k of new Set(held(crew()).map(q => q.k))) T5[blockOf(k)]++;
    const apps = S.mine.all(uid).map(a => ({ id: a.id, k: a.kind, t: a.t, st: a.st, msg: a.msg || '', by: a.by || '', rt: a.rt || 0, r: a.rank }));
    const o = { on: d.on, rank: d.rank, title: title(d.rank), shifts: d.shifts, earned: d.earned, today: full(d, dayKey(t)), n: d.day === dayKey(t) ? d.n : 0, per: CBN.perDay, cut: cutNow(d, dayKey(t)), hold: d.on ? holdOf(d, uid) : 0, paper: !ctx.paper || ctx.paper(uid) ? 1 : 0, pay: payOf(d, uid, dayKey(t)), may: d.shifts > 0 || !ctx.ready || ctx.ready(uid) ? 1 : 0, working: d.start && t - d.start < CBN.shiftOpen ? d.start : 0,
      gov: g ? g.name : '', isGov: !!(g && g.uid === uid), k: d.on && d.rank !== GOV ? d.k : 0, b: d.on && d.rank !== GOV ? blockOf(d.k) : -1, took: T5, crew: d.on && d.rank !== GOV ? inBlock(blockOf(d.k)) : [], ranks: CBN.ranks.map(([n, s, p, a]) => [n, s, Math.round(p / CBN.perDay), a ? 1 : 0]), apps, staff: staffList(!!(g && g.uid === uid)), shiftMs: CBN.shiftMs, letter: CBN.letter };
    if (o.isGov) o.queue = S.waiting.all(CBN.listMax).map(a => ({ id: a.id, n: a.name, k: a.kind, t: a.t, letter: a.letter || '', r: a.rank }));
    ctx.send(C, { t: 'cbnme', m: o });
  }
  function notify(uid, m) { const C = ctx.online.get(uid); if (C && C.user) { ctx.send(C, { t: 'note', m }); C.cbn = null; me(C); } }
  function govRefresh() { const g = governor(); if (g) { const G = ctx.online.get(g.uid); if (G && G.user) me(G); } }

  // the decision on a letter or a promotion (by the Governor, or the Board)
  function decide(a, yes, msg, by) {
    const t = now(); if (!S.decide.run(yes ? 'yes' : 'no', msg || '', by, t, a.id).changes) return false;
    const d = recOf(a.uid);
    if (a.kind === 'job') {
      if (yes) { Object.assign(d, { on: 1, shifts: d.shifts || 0, joined: t, from: dayKey(t) }); d.rank = Math.min(rankOf(d.shifts), 4); save(a.uid, d); seat(a.uid, d); if (ctx.hired) ctx.hired(a.uid); }   // (back after resigning: never above Assistant Director without approval)
      notify(a.uid, yes ? `🏦 CBN: Your application is ACCEPTED${by === 'The Board' ? '' : ` by Governor ${by}`}! Welcome to the Central Bank, ${title(d.rank)}. Your place: Block ${'ABCDE'[blockOf(d.k)]}, desk ${d.k}, ${8 + blockOf(d.k)}th floor.${msg ? ` Message: "${msg}"` : ''}`
        : `🏦 CBN: Your application was not accepted${by === 'The Board' ? ' by the Board' : ` by Governor ${by}`}.${msg ? ` Message: "${msg}"` : ''} You can apply again in 24 hours.`);
    } else if (a.kind === 'promo') {
      if (yes && d.on && d.rank === a.rank - 1) { d.rank = a.rank; if (a.rank === GOV) d.govT = t; save(a.uid, d); }
      notify(a.uid, yes ? `🏦 CBN: Promotion APPROVED! You are now ${title(a.rank)}.${msg ? ` Message: "${msg}"` : ''}` : `🏦 CBN: Your promotion to ${title(a.rank)} was not approved this time.${msg ? ` Message: "${msg}"` : ''} Keep working.`);
    }
    log('cbn', a.kind, a.name, yes ? 'yes' : 'no', 'by', by); return true;
  }
  // the Board, while the seat is empty: strict but fair, and slow
  function board() {
    const g = governor(), t = now();
    for (const a of S.old.all(t - (g ? CBN.lazy : CBN.boardWait))) {
      if (a.kind === 'job') {
        const L = (a.letter || '').trim(), words = L.split(/\s+/).filter(w => w.length > 2).length, wanted = ctx.stars ? ctx.stars(a.uid) : 0;
        const yes = !wanted && L.length >= 160 && words >= 25 && /\b(bank|nigeria|naira|work|serve|money|econom|honest|team)/i.test(L);
        decide(a, yes, yes ? 'The Board read your letter. Be honest, be on time.' : wanted ? 'The Board does not hire people the police are looking for.' : 'The Board wants a longer, more serious letter: tell us who you are and why the Central Bank.', 'The Board');
      } else decide(a, true, 'The Board approves. The bank needs leaders.', 'The Board');
    }
  }

  // ---- what players ask for: {t:'cbn', a, ...}
  function handle(C, m) {
    const t = now(), uid = C.user.id, d = C.cbn || (C.cbn = recOf(uid));
    switch (m.a) {
      case 'info': return me(C);
      case 'block': {   // who sits in a block: asked when you walk in
        const b = m.b; if (!Number.isInteger(b) || b < 0 || b >= CBN.blocks || !d.on) return;
        return ctx.send(C, { t: 'cbnblk', b, l: inBlock(b) }); }
      case 'apply': {
        if (d.on) return err(C, 'You work at the CBN already.');
        const L = clean(m.letter); if (L.length < CBN.letter[0]) return err(C, `Write a real letter: at least ${CBN.letter[0]} characters.`);
        if (L.length > CBN.letter[1]) return err(C, `Keep the letter under ${CBN.letter[1]} characters.`);
        if (!(d.shifts > 0) && ctx.ready && !ctx.ready(uid)) return err(C, 'The CBN takes bankers only. Climb to Branch Manager in a normal bank first: My Job on your phone.');
        if (ctx.paper && !ctx.paper(uid)) return err(C, 'The CBN needs your school certificate. Upload it in Bank Job on your phone first.');
        if (ctx.stars && ctx.stars(uid) > 0) return err(C, 'The CBN does not take applications from people the police are looking for.');
        if (d.sackT && t - d.sackT < CBN.retry) return err(C, `The Governor sacked you. You can apply again in ${Math.ceil((CBN.retry - (t - d.sackT)) / 36e5)} hours.`);
        const last = S.mine.all(uid).find(a => a.kind === 'job');
        if (last && last.st === 'wait') return err(C, 'Your letter is with the Governor already. Wait for the answer.');
        if (last && last.st === 'no' && t - (last.rt || last.t) < CBN.retry) return err(C, `You can apply again in ${Math.ceil((CBN.retry - (t - (last.rt || last.t))) / 36e5)} hours.`);
        S.addApp.run(uid, 'job', t, L, 0); log('cbn apply', C.user.name);
        ok(C, governor() ? 'Your letter is on the Governor\'s desk. You will get the answer on this app.' : 'There is no Governor now: the Board reads the letters. Expect the answer in about 30 minutes.');
        me(C); govRefresh(); return;
      }
      case 'start': {   // a shift starts at your desk
        if (!d.on) return err(C, 'Only CBN staff can work here. Apply on the CBN app.');
        if (full(d, dayKey(t))) return err(C, 'You have worked your four shifts today. Come back tomorrow.');
        if (seat(uid, d)) { err(C, `Your desk is number ${d.k} now, in Block ${'ABCDE'[blockOf(d.k)]}. Follow the arrows.`); return me(C); }
        if (ctx.at && !ctx.at(C, d.rank === GOV ? -1 : blockOf(d.k))) return err(C, d.rank === GOV ? 'The Governor works in the office on the 20th floor.' : 'Sit at your own desk in the Central Bank to work.');
        d.start = t; save(uid, d); ctx.send(C, { t: 'cbnshift', ms: CBN.shiftMs }); return;
      }
      case 'end': {     // the shift is done: paid, counted, maybe promoted
        if (!d.on || !d.start) return err(C, 'You have no shift running.');
        const w = t - d.start; d.start = 0;
        if (w < CBN.shiftMs - 2000) { save(uid, d); return err(C, 'You left your desk before the shift was done. That one is not paid.'); }
        if (w > CBN.shiftOpen) { save(uid, d); return err(C, 'That shift is too old. Start a new one.'); }
        if (ctx.at && !ctx.at(C, d.rank === GOV ? -1 : blockOf(d.k))) { save(uid, d); return err(C, 'You were not at your desk. That shift is not paid.'); }
        const T = dayKey(t); if (full(d, T)) { save(uid, d); return; } if (d.day !== T) { d.cut = cutNow(d, T); d.day = T; d.n = 0; }
        const hold = holdOf(d, uid), pay = payOf(d, uid, T); d.n++; d.shifts++; d.earned += pay;
        let up = '', nr = d.rank + 1;
        if (nr <= GOV && d.shifts >= CBN.ranks[nr][1]) {
          if (!CBN.ranks[nr][3]) { d.rank = nr; up = title(nr); }
          else if (!S.mine.all(uid).some(a => a.kind === 'promo' && a.st === 'wait')) {
            if (nr === GOV && governor()) { /* the seat is taken: stay Deputy Governor */ }
            else { S.addApp.run(uid, 'promo', t, `${C.user.name} has worked ${d.shifts} shifts and asks to be made ${title(nr)}.`, nr); govRefresh(); }
          }
        }
        save(uid, d); ctx.give(C, pay, 'CBN salary');
        ctx.send(C, { t: 'cbnpaid', pay, n: d.n, cut: d.rank === GOV ? 0 : d.cut, hold, shifts: d.shifts, title: title(d.rank), up });
        log('cbn shift', C.user.name, d.shifts, pay); return me(C);
      }
      case 'decide': {  // the Governor answers a letter or a promotion
        const g = governor(); if (!g || g.uid !== uid) return err(C, 'Only the Governor can do that.');
        const a = Number.isInteger(m.id) ? S.app.get(m.id) : null; if (!a || a.st !== 'wait') return err(C, 'That one is answered already.');
        if (a.uid === uid) return err(C, 'You cannot answer your own letter.');
        const msg = clean(m.msg).slice(0, CBN.msgMax);
        decide(a, !!m.yes, msg, C.user.name); ok(C, m.yes ? `You accepted ${a.name}.` : `You rejected ${a.name}.`); return me(C);
      }
      case 'sack': {    // the Governor sends somebody away: out for a day, one position lower when they come back
        const g = governor(); if (!g || g.uid !== uid) return err(C, 'Only the Governor can do that.');
        const why = Object.hasOwn(WORK.why, String(m.why)) ? WORK.why[m.why] : ''; if (!why) return err(C, 'Give a reason.');
        const D = dayKey(t); if (d.sd === D && d.sn >= CBN.sackDay) return err(C, `You can sack ${CBN.sackDay} people a day, no more.`);
        const r = S.staff.all().find(x => x.name === m.n); if (!r || r.uid === uid) return err(C, 'That person does not work here.');
        const e = recOf(r.uid); if (!canSack(r, e, t)) return err(C, e.shifts < CBN.sackNew ? `${r.name} is new. Give a new worker at least ${CBN.sackNew} shifts.` : `${r.name} was sacked this week already.`);
        if (d.sd !== D) { d.sd = D; d.sn = 0; } d.sn++; save(uid, d);
        Object.assign(e, { on: 0, start: 0, sackT: t, shifts: Math.min(e.shifts, CBN.ranks[Math.max(0, e.rank - 1)][1]) }); save(r.uid, e);
        notify(r.uid, `🏦 CBN: Governor ${C.user.name} sacked you. Reason: ${why}. You can apply again in 24 hours.`);
        log('cbn sack', C.user.name, '->', r.name, m.why); ok(C, `You sacked ${r.name}.`); return me(C);
      }
      case 'resign': {
        if (!d.on) return; d.on = 0; d.start = 0; save(uid, d); ok(C, 'You resigned from the Central Bank. Your record stays.'); return me(C);
      }
    }
  }
  function hello(C) { C.cbn = null; me(C); }
  function tick() { board(); rotate(); }
  const wasGov = uid => { const d = recOf(uid); return !!((d.on && d.rank === GOV) || d.govT || d.wasGov); };   // has been the Governor
  return { handle, hello, tick, governor, recOf, wasGov, staff: uid => { const d = recOf(uid); return d.on ? d.rank : -1; } };
}
