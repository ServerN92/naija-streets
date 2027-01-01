// The teacher's career: fourteen classes from Nursery to University. A teacher has a class of twenty pupils of their own and
// gives two lessons a real day; ten lessons are a season. Every pupil remembers how the teacher treated them, by themself. At
// the end of the season the pupils raise their hands: more than half say yes, and the teacher gets the next class; ten or
// less, and the same class must be taught for another season. The server makes the lessons, marks every answer and keeps what
// the children remember, so nobody can fake a vote. Every lesson leaves the class dirty, most of all with the small ones: in a
// dirty class the lesson is worth less and the children like it less. The teacher can clean it, or a nanny comes (nanny.js). Every week (Monday, Lagos time) the best one is the Teacher of the Week.
import { questions, BANK } from './lessons.js';
import { dayKey, missed } from './banker.js';
import { weekOf } from './work.js';
const M = 1e6;
export const TCH = {
  // name, pay for a full day
  classes: [['Nursery', .3 * M], ['Primary 1', .45 * M], ['Primary 2', .65 * M], ['Primary 3', .95 * M], ['Primary 4', 1.35 * M], ['Primary 5', 1.9 * M], ['Primary 6', 2.7 * M],
    ['JSS 1', 3.8 * M], ['JSS 2', 5.3 * M], ['JSS 3', 7.5 * M], ['SSS 1', 10.5 * M], ['SSS 2', 14.5 * M], ['SSS 3', 20 * M], ['University', 30 * M]],
  open: 7, uni: 13,           // the classes that are ready; the one that asks for a school certificate
  perDay: 2, season: 10, pupils: 20, yes: 11,
  roll: 5, ask: 5, needs: 6, books: 4,
  gap: 20e3, first: 7e3, every: 16e3, ttl: 20e3, ttlDown: 700, teach: 106e3, slack: 4e3, old: 12 * 60e3, hold: 90e3,   // hold: a lesson waits so long for a teacher whose line dropped
  // the clock of a lesson (ms)
  // what a pupil feels: helped well, helped a little, treated badly, not seen; the whole class for an answer taught right or wrong
  feel: { good: 3, ok: .5, bad: -4, ign: -3, right: .1, wrong: -.5, book: 1, badBook: -2, roll: -1, away: -1, awayMax: 3, left: -.5 }, start: -4, down: .2, min: -12, max: 15,
  minAsk: 3,                  // fewer answers than this and it was no lesson: nothing is paid and it does not count
  // how clean the class is (0 to 100): at the start, what a new morning brings it up to, what a lesson takes (Nursery, University),
  // from where the children are glad and under what they are not, what a dirty class leaves of a lesson's points
  clean: { start: 70, day: 60, drop: [35, 12], glad: 80, mid: 60, low: 40, up: .2, down: -.3, k: .85, kMid: .95, spot: 8, gap: 1800 },
  star: 2 * M, starMin: 4,    // Teacher of the Week: the bonus, and the fewest lessons in the week
};
const KIDS = [['Tobi', 'Emeka', 'Musa', 'Segun', 'Chidi', 'Ibrahim', 'Kunle', 'Obinna', 'Femi', 'Yusuf', 'Dayo', 'Uche', 'Sani', 'Wale', 'Kelechi', 'Bashir', 'Tunde', 'Ikenna', 'Gbenga', 'Nnamdi', 'Ahmed', 'Jide', 'Efe', 'Osaze'],
  ['Ife', 'Ada', 'Zainab', 'Bisi', 'Ngozi', 'Halima', 'Yetunde', 'Chioma', 'Simi', 'Aisha', 'Ronke', 'Amaka', 'Hauwa', 'Kemi', 'Nkechi', 'Fatima', 'Temi', 'Ifeoma', 'Dupe', 'Oge', 'Maryam', 'Lola', 'Ebere', 'Itohan']];
// what can happen to a child in the lesson: [what you see, [kind and right, not wrong but lazy, bad]]
export const CARE = {
  hand: ['has a hand up', 'Yes, ask me your question', 'Wait small, I am coming', 'Put that hand down!'],
  cry: ['is crying', 'Sorry, dear. Tell me what happened', 'Drink some water', 'Stop that noise!'],
  hungry: ['is hungry', 'Take this biscuit and water', 'Break time is soon', 'You should have eaten at home!'],
  sleep: ['is sleeping', 'Wake up gently and wash your face', 'Tap the desk', 'Shout in the ear'],
  fight: ['is quarrelling', 'Hear both of them and make peace', 'Change your seat', 'Two of you, get out!'],
  wc: ['needs the toilet', 'Go now and come back quickly', 'Can you wait small?', 'Nobody goes out!'],
  sick: ['feels sick', 'Call the school nurse', 'Put your head on the desk', 'Stop pretending!'],
  pen: ['has no pencil', 'Take mine. Write well', 'Share with your friend', 'Then do not write!'],
};
const WHY = { ign: 'Teacher did not answer me', bad: 'Teacher shouted at me', wrong: 'Teacher taught us wrong answers', book: 'Teacher marked my book wrong', roll: 'Teacher marked me absent', away: 'Teacher did not come to school', left: 'Teacher left the class', dirt: 'Our class is dirty', '': 'Teacher does not know me yet' };
const NK = Object.keys(CARE), TOP = TCH.classes.length - 1;

export function createTeacher({ db, now = () => Date.now(), rnd = Math.random, log = () => {}, open = TCH.open, ctx }) {
  const raw = db.raw; raw.exec(`CREATE TABLE IF NOT EXISTS teacher(uid INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE, data TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS teacher_week(id INTEGER PRIMARY KEY CHECK(id=1), data TEXT NOT NULL);`);
  const S = { get: raw.prepare('SELECT data FROM teacher WHERE uid=?'), put: raw.prepare('INSERT INTO teacher(uid,data) VALUES(?,?) ON CONFLICT(uid) DO UPDATE SET data=excluded.data'), wk: raw.prepare('SELECT data FROM teacher_week WHERE id=1'), wput: raw.prepare('INSERT INTO teacher_week(id,data) VALUES(1,?) ON CONFLICT(id) DO UPDATE SET data=excluded.data'),
    best: raw.prepare("SELECT t.uid, t.data, u.name FROM teacher t JOIN users u ON u.id=t.uid WHERE u.banned=0 AND json_extract(t.data,'$.wk')=? AND json_extract(t.data,'$.wl')>=? ORDER BY json_extract(t.data,'$.wp') DESC, json_extract(t.data,'$.wt') ASC, t.uid ASC LIMIT ?") };
  const recOf = uid => { let d = null; try { const r = S.get.get(uid); d = r ? JSON.parse(r.data) : null; } catch (e) { d = null; } return { on: 0, c: 0, s: 1, l: 0, m: null, w: null, sd: 0, turn: [], day: '', n: 0, last: '', earned: 0, all: 0, wk: 0, wp: 0, wl: 0, wt: 0, cl: TCH.clean.start, cd: '', fl: 0, pn: null, ...(d || {}) }; };
  const save = (uid, d) => S.put.run(uid, JSON.stringify(d));
  const err = (C, m) => ctx.err(C, 'tch', m), T = t => dayKey(t), clamp = v => Math.round(Math.max(TCH.min, Math.min(TCH.max, v)) * 10) / 10, each = f => Array.from({ length: TCH.pupils }, (_, i) => f(i));
  const shuffle = l => { const a = [...l]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  // a fresh class of twenty: boys and girls side by side; the names come from the seed, so they stay the same all season
  function newClass(d) { d.sd = 1 + Math.floor(rnd() * 1e9); d.m = each(() => clamp(startOf(d.c))); d.w = each(() => ''); d.turn = []; d.l = 0; }
  function kidsOf(d) { let x = d.sd || 1; const r = () => (x = (x * 48271) % 2147483647) / 2147483647, L = KIDS.map(l => { const a = [...l]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }); return each(i => [L[i % 2][i >> 1], i % 2]); }
  const startOf = c => TCH.start - TCH.down * c, moodOf = (v, c) => v >= 3 ? 2 : v >= startOf(c) - .01 ? 1 : 0;   // glad, not sure, sadder than the day you met: what the teacher can see

  // ---- how clean the class is: the children sweep small in the morning, so a new day never starts at the bottom
  const CL = TCH.clean, clOf = (d, t = T(now())) => Math.round(d.cd === t ? d.cl : Math.max(d.cl, CL.day)), setCl = (d, v) => { d.cl = Math.max(0, Math.min(100, Math.round(v))); d.cd = T(now()); }, dropOf = c => CL.drop[0] + (CL.drop[1] - CL.drop[0]) * c / TOP;
  const D0 = raw.prepare(`SELECT t.uid, t.data, u.name FROM teacher t JOIN users u ON u.id=t.uid WHERE u.banned=0 AND json_extract(t.data,'$.on')=1 AND json_extract(t.data,'$.last')>=? ORDER BY COALESCE(json_extract(t.data,'$.fl'),0) DESC, COALESCE(json_extract(t.data,'$.cl'),${CL.start}) LIMIT 60`);
  const look = (uid, n, d) => ({ uid, n, c: d.c, cl: clOf(d), fl: d.fl ? 1 : 0, kids: kidsOf(d), f: d.m.map(x => moodOf(x, d.c)) });
  // the classes that need a nanny, the Principal's first, then the dirtiest (nobody is giving a lesson there now)
  const classes = () => late() || D0.all(T(now() - 7 * 864e5)).map(r => [r.uid, r.name, recOf(r.uid)]).filter(([u, , d]) => d.m && !live.has(u)).map(q => look(...q));
  const dirty = () => classes().filter(q => q.cl < CL.glad).sort((a, b) => b.fl - a.fl || a.cl - b.cl);
  // a class of the school that no player teaches
  const spare = () => { const c = Math.floor(rnd() * 7), d = { c, sd: 1 + Math.floor(rnd() * 1e9), m: each(() => clamp(startOf(c) + rnd() * 9)), cl: rnd() < .35 ? 64 + Math.floor(rnd() * 30) : 12 + Math.floor(rnd() * 30), cd: T(now()), fl: 0 }; return look(0, '', d); };
  const tell = (uid, m) => { const C = ctx.online.get(uid); if (C && C.user) { ctx.send(C, { t: 'tchnote', m }); me(C); } };
  function cleaned(uid, part, by) { const d = recOf(uid), a = clOf(d); setCl(d, a + (100 - a) * part); if (d.cl >= CL.mid) d.fl = 0; save(uid, d); tell(uid, `🧹 ${by.replace(/_/g, ' ')} cleaned your class. It is ${d.cl}% clean now.`); return d.cl; }
  // the Principal was in the class: well done (the children are a bit happier, once a day), or send a nanny
  function seen(uid, good, by) { const d = recOf(uid), t = T(now()); if (!d.m) return; if (good && !(d.pn && d.pn.t === t && d.pn.k)) for (let k = 0; k < TCH.pupils; k++) d.m[k] = clamp(d.m[k] + .2); if (!good) d.fl = 1; d.pn = { n: by, k: good ? 1 : 0, t }; save(uid, d); tell(uid, good ? `🏫 Principal ${by.replace(/_/g, ' ')} visited your class: "Well done, teacher!"` : `🏫 Principal ${by.replace(/_/g, ' ')} visited your class: "It is dirty. Clean it up." A nanny will come.`); }

  // ---- the Teacher of the Week
  const W = { wk: 0, uid: 0, n: '', pts: 0 }; try { Object.assign(W, JSON.parse(S.wk.get()?.data || '{}')); } catch (e) { /* the first week */ }
  const rows = (wk, min, n) => S.best.all(wk, min, n).map(r => ({ uid: r.uid, n: r.name, p: Math.round(JSON.parse(r.data).wp) }));
  let LD = null, LDt = 0; const lead = w => { if (!LD || now() - LDt > 30e3 || now() < LDt || LD.w !== w) { LD = { w, l: rows(w, 1, 5).map(q => ({ n: q.n, p: q.p })) }; LDt = now(); } return LD.l; };   // (read twice a minute at most)
  function week() {
    const w = weekOf(now()); if (W.wk === w) return; const was = W.uid, b = W.wk ? rows(w - 1, TCH.starMin, 1)[0] : null;   // (a week in which nobody taught enough has no star)
    Object.assign(W, { wk: w, uid: b ? b.uid : 0, n: b ? b.n : '', pts: b ? b.p : 0 }); S.wput.run(JSON.stringify(W)); if (ctx.badge) for (const u of new Set([was, W.uid])) if (u) ctx.badge(u); if (!b) return;
    log('teacher of the week', b.n, b.p); const C = ctx.online.get(b.uid); if (C && C.user) { ctx.give(C, TCH.star, 'teacher of the week'); ctx.send(C, { t: 'tchstar', x: TCH.star }); } else if (ctx.credit) ctx.credit(b.uid, TCH.star, 'teacher of the week', 'You are the Teacher of the Week!');
  }

  function me(C) {
    week(); const uid = C.user.id, d = recOf(uid), t = T(now()), w = weekOf(now());
    ctx.send(C, { t: 'tchme', m: { on: d.on, ls: live.has(uid) ? 1 : 0, w: live.has(C.user.id) ? 1 : 0, c: d.c, s: d.s, l: d.l, v: d.on && d.l >= TCH.season ? 1 : 0, n: d.day === t ? d.n : 0, earned: d.earned, all: d.all, open, kids: d.m ? kidsOf(d) : [], f: d.m ? d.m.map(x => moodOf(x, d.c)) : [], cert: ctx.certs ? ctx.certs(uid).length : 0, cl: clOf(d), fl: d.fl ? 1 : 0, pn: d.pn && d.pn.t === t ? d.pn : null,
      wp: d.wk === w ? Math.round(d.wp) : 0, star: W.uid ? { n: W.n, p: W.pts, me: W.uid === uid ? 1 : 0 } : null, lead: lead(w) } });
  }

  // ---- a lesson lives in memory while it is given; `paid`: the last pay slip, sent again if it got lost on the way
  const live = new Map(), paid = new Map();
  // where the lesson is now: the page puts itself right with it (after a dropped line, or when an answer did not fit)
  const sync = (C, L) => ctx.send(C, { t: 'tchsync', T: L.t1 ? now() - L.t1 : -1, ro: L.ro.length, qa: L.qa.length, nr: L.need.map(n => n.r), ba: L.ba.length });
  // the line is back: the clock of the lesson stood still meanwhile. Too late, and it counts as walking out
  function back(uid) { const L = live.get(uid); if (!L || !L.off) return L; const g = now() - L.off; if (g > TCH.hold) { drop(uid); return undefined; } L.off = 0; L.at = now(); L.t0 += g; if (L.t1) L.t1 += g; return L; }
  function bye(C) { const L = C.user && live.get(C.user.id), D = L && ctx.online.get(C.user.id); if (L && !L.off && (!D || D === C)) L.off = now(); }
  function hello(C) { const L = back(C.user.id); me(C); if (L) sync(C, L); }
  // the lessons that waited too long for a teacher whose line dropped
  function late() { for (const [uid, L] of live) if (L.off && now() - L.off > TCH.hold) drop(uid); }
  function tick() { week(); late(); for (const [uid, p] of paid) if (now() - p.t > 10 * 60e3) paid.delete(uid); }
  function make(d) {
    const ab = shuffle(each(i => i)).slice(0, 2 + Math.floor(rnd() * 2)), here = each(i => i).filter(i => !ab.includes(i)), roll = shuffle([...ab.slice(0, 2), ...shuffle(here).slice(0, TCH.roll - 2)]);
    // everybody gets a turn to need the teacher, before anybody has a second one
    const who = []; while (who.length < TCH.needs) { if (!d.turn.length) d.turn = shuffle(each(i => i)); const i = d.turn.findIndex(k => here.includes(k) && !who.includes(k)); if (i < 0) { d.turn.push(...shuffle(here.filter(k => !who.includes(k)))); continue; } who.push(d.turn.splice(i, 1)[0]); }
    const kinds = shuffle(NK), ttl = TCH.ttl - TCH.ttlDown * d.c, Q = questions(Math.min(d.c, BANK.length - 1), TCH.ask + TCH.books, rnd);
    return { c: d.c, t0: now(), t1: 0, ab, roll, ro: [], qs: Q.slice(0, TCH.ask), qa: [], ttl, need: who.map((k, i) => { const K = kinds[i % kinds.length], o = shuffle([0, 1, 2]); return { k, K, o, at: TCH.first + i * TCH.every, r: -1 }; }),
      bk: Q.slice(TCH.ask).map((q, i) => { const good = rnd() < .5; return { k: here[(i * 5 + d.l) % here.length], q: q.q, a: good ? q.o[q.a] : q.o[(q.a + 1 + Math.floor(rnd() * 2)) % 3], good }; }), ba: [] };
  }
  const pub = (L, d) => ({ t: 'tchgo', c: L.c, no: d.l + 1, ab: L.ab, roll: L.roll, q: L.qs.map(q => ({ q: q.q, o: q.o })), need: L.need.map(n => ({ k: n.k, K: n.K, x: CARE[n.K][0], o: n.o.map(i => CARE[n.K][1 + i]), at: n.at })), ttl: L.ttl, gap: TCH.gap, teach: TCH.teach, bk: L.bk.map(b => ({ k: b.k, q: b.q, a: b.a })) });
  // what the children take home from this lesson; `cut`: the teacher walked out, so only the bad things stay
  function feelings(L, d, cut) {
    const F = TCH.feel, t = now(), add = (k, v, w) => { if (cut && v > 0) return; d.m[k] = clamp(d.m[k] + v); if (v < 0 && w) d.w[k] = w; }, all = (v, w) => { for (let k = 0; k < TCH.pupils; k++) if (!L.ab.includes(k)) add(k, v, w); };
    L.ro.forEach((ok, i) => { if (!ok && !L.ab.includes(L.roll[i])) add(L.roll[i], F.roll, 'roll'); });
    for (let i = 0; i < L.qs.length; i++) if (L.qa[i] === 1) all(F.right); else if (L.qa[i] === 0) all(F.wrong, 'wrong'); else if (!cut) all(F.wrong, 'wrong');
    for (const n of L.need) if (n.r >= 0) add(n.k, [F.good, F.ok, F.bad][n.r], n.r === 2 ? 'bad' : ''); else if (L.t1 && (!cut || t > L.t1 + n.at + L.ttl)) add(n.k, F.ign, 'ign');
    L.bk.forEach((b, i) => { if (L.ba[i] === 1) add(b.k, F.book); else if (L.ba[i] === 0 || !cut) add(b.k, F.badBook, 'book'); });
    if (!cut) { if (L.cl >= CL.glad) all(CL.up); else if (L.cl < CL.low) for (let k = 0; k < TCH.pupils; k++) if (!L.ab.includes(k)) add(k, CL.down, d.w[k] ? '' : 'dirt'); }   // (what the teacher did is the stronger reason)
    if (cut && L.t1) all(F.left, 'left');
  }
  function drop(uid) { const L = live.get(uid); if (!L) return; live.delete(uid); const d = recOf(uid); if (d.m && d.c === L.c) { feelings(L, d, true); save(uid, d); } }
  const scoreOf = L => { const k = (l, n) => l.filter(x => x === 1 || x === true).length / n; return Math.round(100 * (L.cl < CL.low ? CL.k : L.cl < CL.mid ? CL.kMid : 1) * (.1 * k(L.ro, L.roll.length) + .4 * k(L.qa, L.qs.length) + .4 * L.need.reduce((s, n) => s + (n.r === 0 ? 1 : n.r === 1 ? .4 : 0), 0) / L.need.length + .1 * k(L.ba, L.bk.length))); };

  function handle(C, m) {
    const uid = C.user.id, t = now(), L = back(uid), d = recOf(uid), i = Number.isInteger(m.i) ? m.i : -1, v = m.v, r = o => ctx.send(C, { t: 'tchr', ...o });
    switch (m.a) {
      case 'info': return me(C);
      case 'join': {
        if (d.on) return me(C); const b = ctx.busy && ctx.busy(uid); if (b) return err(C, b);
        const back = !!d.m; if (!back) newClass(d); Object.assign(d, { on: 1, last: d.day === T(t) ? d.day : '' }); save(uid, d); log('teacher join', C.user.name, d.c);   // (days away from the career are not missed days)
        ctx.ok(C, 'tch', back ? `Welcome back, teacher. Your class is ${TCH.classes[d.c][0]}.` : 'Welcome, teacher! Your first class is Nursery. Go to any school to meet your pupils.'); if (ctx.badge) ctx.badge(uid); return me(C); }
      case 'quit': { if (!d.on) return; drop(uid); const e = recOf(uid); e.on = 0; save(uid, e); log('teacher quit', C.user.name); if (ctx.badge) ctx.badge(uid); return me(C); }
      case 'start': {
        if (!d.on) return err(C, 'Become a teacher first: My Job on your phone.'); { const b = ctx.busy && ctx.busy(uid); if (b) return err(C, b); } if (ctx.at && !ctx.at(C)) return err(C, 'Go to your class to teach.');
        if (d.l >= TCH.season) return err(C, 'The season is finished. It is time for the vote.'); if (d.day === T(t) && d.n >= TCH.perDay) return err(C, 'You have taught your two lessons today. Come back tomorrow.');
        if (L && !L.ro.length && t - L.t0 < 8e3) return ctx.send(C, { ...pub(L, d), gone: 0 });   // (pressed twice: it is the same lesson)
        if (L) drop(uid); const e = recOf(uid), day = T(t); let gone = 0;
        if (e.day !== day) { gone = Math.min(TCH.feel.awayMax, missed(e.last, day)); if (gone) for (let k = 0; k < TCH.pupils; k++) { e.m[k] = clamp(e.m[k] + gone * TCH.feel.away); e.w[k] = e.w[k] || 'away'; } e.last = day; }   // (they ask for you once, not at every lesson you start)
        const N = make(e); N.cl = clOf(e); live.set(uid, N); paid.delete(uid); save(uid, e); return ctx.send(C, { ...pub(N, e), gone }); }
      case 'roll': {   // is the child here? true or false
        if (!L) return me(C); if (L.ro[i] !== undefined) return r({ w: 'roll', i, ok: L.ro[i] ? 1 : 0, go: L.t1 && i === L.roll.length - 1 ? 1 : 0 });   // (asked again: the same answer, nothing counts twice)
        if (L.t1 || i !== L.ro.length || i >= L.roll.length || typeof v !== 'boolean') return sync(C, L); const ok = v === !L.ab.includes(L.roll[i]); L.ro.push(ok); if (L.ro.length === L.roll.length) L.t1 = t; return r({ w: 'roll', i, ok: ok ? 1 : 0, go: L.t1 ? 1 : 0 }); }
      case 'q': {
        if (!L) return me(C); if (L.qa[i] !== undefined) return r({ w: 'q', i, ok: L.qa[i], a: L.qs[i].a });
        if (!L.t1 || i !== L.qa.length || i >= L.qs.length || ![0, 1, 2].includes(v) || t < L.t1 + i * TCH.gap - TCH.slack || t > L.t1 + TCH.teach + TCH.slack) return sync(C, L); const ok = v === L.qs[i].a ? 1 : 0; L.qa.push(ok); return r({ w: 'q', i, ok, a: L.qs[i].a }); }
      case 'need': {
        if (!L) return me(C); const n = L.need[i]; if (n && n.r >= 0) return r({ w: 'need', i, ok: n.r }); if (!n || !L.t1 || ![0, 1, 2].includes(v)) return sync(C, L); const u = t - L.t1 - n.at; if (u < -TCH.slack || u > L.ttl + TCH.slack) return r({ w: 'need', i, ok: -1 }); n.r = n.o[v]; return r({ w: 'need', i, ok: n.r }); }
      case 'book': {
        if (!L) return me(C); if (L.ba[i] !== undefined) return r({ w: 'book', i, ok: L.ba[i] });
        if (!L.t1 || t < L.t1 + TCH.teach - TCH.slack || i !== L.ba.length || i >= L.bk.length || typeof v !== 'boolean') return sync(C, L); const ok = v === L.bk[i].good ? 1 : 0; L.ba.push(ok); return r({ w: 'book', i, ok }); }
      case 'stop': { if (!L) return; drop(uid); return me(C); }
      case 'end': {
        if (!L) { const p = paid.get(uid); if (p && t - p.t < 10 * 60e3) { ctx.send(C, p.m); return me(C); } err(C, 'You have no lesson running.'); return me(C); }   // (paid already: the same slip again, no second pay)
        if (!L.t1 || t < L.t1 + TCH.teach - TCH.slack) return sync(C, L);
        if (ctx.at && !ctx.at(C) && t - (L.at || 0) < 8e3) return sync(C, L);   // (the line is just back: where you stand is not known yet)
        if (ctx.at && !ctx.at(C) || t - L.t0 > TCH.old) { drop(uid); err(C, 'You were not in the class. That lesson is not paid.'); return me(C); }
        live.delete(uid); const day = T(t); if (d.day !== day) { d.day = day; d.n = 0; } if (d.n >= TCH.perDay || d.l >= TCH.season) return me(C);
        if (L.qa.length < TCH.minAsk) { feelings(L, d, true); save(uid, d); err(C, 'You did not teach. Nothing is paid, and the children noticed.'); return me(C); }
        const was = [...d.m], score = scoreOf(L), pay = Math.round(TCH.classes[d.c][1] / TCH.perDay), w = weekOf(t); week(); feelings(L, d, false); d.n++; d.l++; d.all++; d.last = day; d.earned += pay; setCl(d, L.cl - dropOf(d.c));
        if (d.wk !== w) Object.assign(d, { wk: w, wp: 0, wl: 0 }); d.wp += score; d.wl++; d.wt = t; save(uid, d); ctx.give(C, pay, 'teacher salary'); log('teacher lesson', C.user.name, d.c, d.l, score, pay);
        const slip = { t: 'tchpaid', pay, n: d.n, l: d.l, score, up: d.m.filter((x, k) => x - was[k] >= 1).length, down: d.m.filter((x, k) => x - was[k] <= -1).length, q: L.qa.filter(x => x === 1).length, care: L.need.filter(n => n.r === 0).length, cl: d.cl, dirt: L.cl < CL.low ? 2 : L.cl < CL.mid ? 1 : 0, v: d.l >= TCH.season ? 1 : 0 }; paid.set(uid, { t, m: slip }); ctx.send(C, slip);
        if (ctx.worked) ctx.worked(C); return me(C); }
      case 'tidy': {   // the teacher cleaned one dirty place alone (nobody pays for it)
        if (!d.on || L || ctx.at && !ctx.at(C) || t - (C.tidyT || 0) < CL.gap) return; C.tidyT = t; const a = clOf(d); if (a >= 100) return; setCl(d, a + CL.spot); if (d.cl >= CL.mid) d.fl = 0; save(uid, d); return me(C); }
      case 'vote': {   // the season is over: the hands go up
        if (!d.on || d.l < TCH.season) return err(C, `The pupils vote after ${TCH.season} lessons.`); if (ctx.at && !ctx.at(C)) return err(C, 'Go to your class to see the vote.');
        const kids = kidsOf(d), y = d.m.map(x => x > 0 ? 1 : 0), yes = y.reduce((a, b) => a + b, 0), pass = yes >= TCH.yes, c0 = d.c, next = c0 + 1, cert = pass && next === TCH.uni && ctx.certs && !ctx.certs(uid).length, last = pass && (c0 === TOP || next >= open);
        const why = y.map((q, k) => q ? '' : WHY[d.w[k]] || WHY['']);
        if (pass && !cert && !last) { d.c = next; d.s = 1; newClass(d); } else if (pass) { d.s++; newClass(d); } else { d.s++; d.l = 0; d.turn = []; d.m = d.m.map(x => clamp(x / 2)); d.w = each(() => ''); }   // (the same children: half of what they felt stays)
        save(uid, d); log('teacher vote', C.user.name, c0, yes, pass ? 'up' : 'again'); ctx.send(C, { t: 'tchvote', c: c0, kids, y, why, yes, pass: pass ? 1 : 0, to: d.c, cert: cert ? 1 : 0, last: last ? 1 : 0 }); if (d.c !== c0 && ctx.badge) ctx.badge(uid); return me(C); }
    }
  }
  return { dirty, classes, spare, cleaned, seen, handle, hello, bye, tick, recOf, on: uid => !!recOf(uid).on, classOf: uid => { const d = recOf(uid); return d.on ? d.c : -1; }, star: uid => W.uid === uid && !!uid };
}
