/* ================= THE SCHOOL NANNY AND THE PRINCIPAL'S VISITS =================
   The children do not keep their class clean. A nanny cleans three classes a real day (real teachers' classes first): dust,
   spilled drinks and rubbish on the floor, crayon on the desks, scribbles on the board, and new mess falls while you work;
   children who need something small get a kind hand. The bell ends it, and what is done is what is paid. The Principal walks
   into two classes a day, looks at the board, a book and the floor, and says what comes next.
   The server (server/src/nanny.js, school.js) makes the work and marks it; the numbers here are its own (nanny.test.js). */
export const POSTS = [['Nanny Helper', 0, 3e5], ['Nanny', 6, 7e5], ['Senior Nanny', 18, 1.6e6], ['Head Nanny', 39, 3.6e6], ['School Matron', 72, 8e6]];
export const PER_DAY = 3, GOOD = 80, LOW = .5, BELL = 210e3;
export const SIGNS = { mud: ['🧼', 'pen'], nose: ['🤧', 'cry'], shoe: ['👟', 'wc'], water: ['🥤', 'hand'], knee: ['🩹', 'tummy'], button: ['👕', 'pen'] };   // what is over the child, and how the child sits
const SAY = { mud: 'has muddy hands', nose: 'has a runny nose', shoe: 'lost a shoe', water: 'is thirsty', knee: 'has a small cut', button: 'has an open button' };
const CARE_AT = [14e3, 52e3, 90e3], DROP_AT = [26e3, 64e3, 102e3];   // when a child needs you, and when new rubbish falls
const mmss = ms => { const s = Math.max(0, Math.ceil(ms / 1000)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; }, nice = n => String(n || '').replace(/_/g, ' ');

// A: what the game gives (see game.js NNY)
export function createNanny(A) {
  const S = { me: null, sure: 0 }, W = { on: false }, V = { on: false }, N = A.naira, now = () => Date.now(), P = () => A.kids(), cls = c => A.classes()[c][0];
  const post = () => S.me ? S.me.p : 0, left = () => S.me ? PER_DAY - S.me.n : PER_DAY, title = () => POSTS[post()][0], label = r => POSTS[r] ? `🧹 ${POSTS[r][0]}` : '', isOn = () => !!(S.me && S.me.on);
  const prog = () => { const p = post(), nx = POSTS[p + 1], sh = S.me ? S.me.sh : 0; return { next: nx ? nx[0] : '', from: POSTS[p][1], to: nx ? nx[1] : 0, n: sh - POSTS[p][1], of: nx ? nx[1] - POSTS[p][1] : 0 }; };
  const whose = m => m.who ? `${nice(m.who)}'s class` : `${cls(m.c)} class`, name = (m, k) => m.kids[k] ? m.kids[k][0] : 'A child', her = k => k % 2 ? 'her' : 'him';
  const calm = () => { const K = P(); if (K) for (let i = 0; i < 20; i++) { K.sign(i, null); K.rest(i); } };

  // ---------------------------------------------------------------- cleaning a class
  const todo = () => W.work - W.skip - W.did, here = () => todo() - W.drops + W.fell, needs = () => W.need.filter(n => n.st !== 'done').length;
  function begin(m) { V.on = false; Object.assign(W, { ...m, on: true, t0: now(), id: now(), did: 0, work: m.s + m.drops + m.dk.length + 1, fell: 0, skip: 0, sent: 0, paid: null, msg: '', mc: '', mt: 0, need: m.need.map(n => ({ ...n, st: '' })) }); A.card.free(); A.enter(m, () => { W.t0 = now(); P().set(m.c, m.kids, m.f, []); calm(); A.board([cls(m.c), 'Break time']); A.mess({ id: 'n' + W.id, mode: 'nanny', n: m.s, desks: m.dk, board: true }); A.toast(m.fl ? 'The Principal sent you here. This class needs you most.' : `${whose(m)}. It is ${m.cl}% clean. Work before the bell!`, 4); W.in = true; }); }
  const say = (t, c = '') => { W.msg = t; W.mc = c; W.mt = now() + 3600; };
  function spot(n) { if (!W.on || W.sent) return; W.did++; if (!n && todo() > 0 && W.fell < W.drops) W.hurry = 1; A.changed(); }
  function fall() { const k = Math.floor(Math.random() * 20); W.fell++; W.hurry = 0; if (A.drop(k)) say(`${name(W, k)} dropped rubbish on the floor again!`, 'r'); else W.did++; }
  const near = () => { const p = A.pos(); let b = null, bd = 1.5; for (const n of W.need) if (n.st === 'on') { const s = A.seat(n.k), d = Math.hypot(s.x - p.x, s.z - p.z); if (d < bd) { bd = d; b = n; } } return b; };
  function working() {
    const T = now() - W.t0, K = P(), rest = W.bell - T; if (!W.in) return; if (W.paid) return paidCard(); if (W.sent) return A.card.show({ k: 'nw', tag: 'The bell', q: 'The bell rings. Your pay is coming.' });
    W.need.forEach((n, i) => { if (!n.st && (T > CARE_AT[i] || todo() <= 0)) { n.st = 'on'; K.pose(n.k, SIGNS[n.K][1]); A.beep(2); } if (n.st === 'on') K.sign(n.k, n.K, 1); });
    if (W.fell < W.drops && (T > DROP_AT[W.fell] || W.hurry)) fall(); if (W.msg && now() > W.mt) W.msg = '';
    if (rest <= 0 || todo() <= 0 && !needs()) { W.sent = now(); A.card.free(); A.beep(3); A.send({ a: 'end', ok: W.did + W.skip }); return; }
    const n = near(), call = W.need.find(q => q.st === 'on'), head = { tag: `Class ${W.no} of ${PER_DAY}`, right: mmss(rest), bar: () => (W.did + W.skip) / W.work };
    if (n && !A.busy()) { const i = W.need.indexOf(n); return A.card.show({ k: 'nn' + i, care: 1, ...head, tag: `${name(W, n.k)} needs you`, q: `${name(W, n.k)} ${SAY[n.K]}. What do you do?`, o: n.o, pick: v => A.send({ a: 'need', i, v }) }); }
    A.card.show({ k: 'nf', ...head, q: todo() > 0 ? `Clean the class · ${Math.max(1, here())} left` : 'The class is clean. A child needs you', note: call ? `${name(W, call.k)} ${SAY[call.K]}. Go to ${her(call.k)}!` : W.msg, nc: call ? '' : W.mc }); }
  function helped(m) { const n = W.need[m.i]; if (!n) return; n.st = 'done'; const K = P(); K.sign(n.k, null); K.rest(n.k); K.feel(n.k, m.ok === 0 ? 2 : m.ok === 1 ? 1 : 0); A.beep(m.ok ? 0 : 1); A.card.free(); say(m.ok === 0 ? `${name(W, n.k)}: "Thank you, Aunty!"`.replace('Aunty', A.woman() ? 'Aunty' : 'Uncle') : m.ok === 1 ? `${name(W, n.k)}: "Okay."` : `${name(W, n.k)} is sad now.`, m.ok === 0 ? 'g' : m.ok === 1 ? '' : 'r'); }
  function paidCard() { const m = W.paid, more = m.n < PER_DAY; A.card.show({ k: 'nd', main: 1, tag: `Class ${m.n} of ${PER_DAY} done`, right: `${m.pc}%`, q: `${N(m.pay)} paid`, sub: [`${m.did} of ${m.of} places cleaned. ${m.kind} of ${W.need.length} children helped well.`, m.good ? 'Good work! It counts for your next post.' : `From ${GOOD}% it counts for your next post.`], o: more ? ['Clean the next class', 'Finish'] : ['Finish'], pick: i => { stop(); if (more && i === 0) A.send({ a: 'start' }); else { A.out(); if (!more) A.toast('Your three classes are done. Come back tomorrow.', 3); } } }); }
  function stop() { const was = W.on; W.on = W.in = false; W.paid = null; V.on = V.in = false; A.card.free(); A.card.hide(); if (was) { calm(); A.mess(null); } }

  // ---------------------------------------------------------------- the Principal looks at a class
  const LOOKS = [['board', 'Look at the blackboard'], ['book', 'Look at a pupil\'s book'], ['floor', 'Look at the floor']];
  function visit(m) { W.on = W.in = false; Object.assign(V, { ...m, on: true, r: [null, null, null], done: null }); A.card.free(); A.enter(m, () => { P().set(m.c, m.kids, m.f, []); calm(); A.board([cls(m.c), `${m.bd.q.replace(/ = \?$/, '')}${/\?$/.test(m.bd.q) && !/= \?$/.test(m.bd.q) ? ' ' : ' = '}${m.bd.a}`]); A.mess({ id: 'v' + now(), mode: 'class', n: Math.max(0, Math.ceil((100 - m.cl) / 8)), still: true }); A.toast(`"Good day, Principal!" This is ${m.who ? whose(m) : `a ${cls(m.c)} class`}.`, 3.6); V.in = true; }); }
  const spotOf = i => i === 0 ? A.mark('teach') : i === 1 ? A.seat(V.k) : { x: 0, z: -2.6 };
  function visiting() { if (!V.in) return; if (V.done) return doneCard(); if (V.msg && now() - V.mt > 3200) V.msg = ''; const i = V.r.findIndex(x => x === null); if (i < 0) return A.card.show({ k: 'vw', tag: 'Class visit', q: 'You write your report…' });
    const s = spotOf(i), p = A.pos(), far = Math.hypot(s.x - p.x, s.z - p.z) > (i === 1 ? 1.5 : 1.9), head = { tag: `Class visit ${V.no} of 2 · ${i + 1} of 3` }; A.point(far ? s : null); if (V.wait) return;
    if (far) return A.card.show({ k: 'vf' + i, ...head, q: LOOKS[i][1] + (i === 1 ? `: go to ${name(V, V.k)}` : ''), note: V.msg, nc: V.mc });
    const give = v => { V.wait = 1; A.send({ a: 'inspa', i, v: v === 0 }, 1); };
    if (i < 2) { const q = i ? V.bk : V.bd; return A.card.show({ k: 'vq' + i, ...head, q: `${i ? `${name(V, V.k)} wrote` : 'On the board'}: ${q.q.replace(/ = \?$/, ' =')} ${q.a}`, o: ['Right ✓', 'Wrong ✗'], pick: give, note: V.msg, nc: V.mc }); }
    A.card.show({ k: 'vq2', ...head, q: 'Count the dirty places. Is this class clean?', sub: ['6 or more is too dirty for children.'], o: ['Clean. Well done!', 'Dirty. Send a nanny'], pick: give, note: V.msg, nc: V.mc }); }
  function looked(m) { V.wait = 0; V.r[m.i] = m.ok; A.card.free(); A.beep(m.ok ? 1 : 0); V.msg = m.ok ? 'You saw it well.' : 'That was not correct. Look well.'; V.mc = m.ok ? 'g' : 'r'; V.mt = now(); }
  function doneCard() { const m = V.done, more = m.n < m.of; A.point(null); A.card.show({ k: 'vd', main: 1, tag: `Visit ${m.n} of ${m.of} done`, right: `${m.right} of 3`, q: `${N(m.pay)} paid`, sub: [!m.sure ? 'You did not see the floor well, so nothing changes in this class.' : m.good ? 'The teacher and the children are happy with your word.' : 'A nanny will come to this class first.'], o: more ? ['Visit the next class', 'Finish'] : ['Finish'], pick: i => { stop(); calm(); A.mess(null); if (more && i === 0) A.send({ a: 'insp' }, 1); else A.out(); } }); }

  function on(m) {
    if (m.t === 'nnyme') { S.me = m.m; if (!m.m.on && W.on) { stop(); A.out(); }
      else if (W.on && W.in && !W.paid) { if (m.m.w === 0) { stop(); A.out(); A.toast('The line was lost for too long. Start the class again.', 4); } else if (W.sent) A.send({ a: 'end', ok: W.did + W.skip }); }   // (back on the line: the class is still yours, and the bell is not forgotten)
      A.changed(); return; }
    if (m.t === 'nnygo') return begin(m); if (m.t === 'nnyr') return helped(m);
    if (m.t === 'nnypaid') { W.paid = m; A.card.free(); A.mess(null); calm(); A.paid(m); if (m.up) A.promoted(m.up, POSTS[m.p][2]); return; }
    if (m.t === 'schinsp') return visit(m); if (m.t === 'schinspr') return looked(m); if (m.t === 'schinspd') { V.done = m; A.card.free(); A.paid(m); return; }
    if (m.t === 'ok') { if (S.go) { S.go = 0; A.hired(m.m, A.place()); } else A.toast(m.m, 3.6); return; }
    if (m.t === 'err') { S.go = 0; A.toast(m.m, 3.8); if (W.on && (W.sent || !W.in) || V.on && /too fast|left the class/.test(m.m)) { stop(); A.out(); } A.changed(); } }
  const tick = () => { if (W.on) working(); else if (V.on) visiting(); };
  // you went out of the class
  function leave() { const w = W.on && !W.paid, v = V.on && !V.done; stop(); A.point(null); if (w) { A.send({ a: 'stop' }); A.toast('You left the class. It is not paid.', 3); } if (v) A.send({ a: 'up' }, 1); }
  const goal = () => { const m = S.me; if (!m || !m.on || !A.inSchool() || W.on || V.on) return null; const G = prog(), b = { id: 'nny', ic: 'flag', n: G.n, of: G.of || 1, m: G.of ? `${G.n} of ${G.of}` : '', tag: G.next ? `Next: ${G.next}` : title() }; return left() > 0 ? { ...b, t: A.inSchool() === 2 ? `Take the broom by the blue door · class ${m.n + 1} of ${PER_DAY}` : 'Go to the staff room' } : { ...b, id: 'nny_d', t: 'Today is done. Come back tomorrow', quiet: true }; };

  // ---------------------------------------------------------------- the School Nanny app (the look of Hotel Job)
  function view(T) {
    const { h, btn } = T, { CSS, IC } = A.ui, go = p => T.open(p), sv = k => { const d = h('span'); d.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true">${IC[k]}</svg>`; return d.firstChild; }, ic = k => { const i = h('i'); i.append(sv(k)); return i; };
    const s = t => h('p', 's', t), card = (...k) => h('div', 'c', ...k), big = (t, f, k, c = '') => btn('go ' + c, [k ? sv(k) : null, t], f), list = L => h('div', 'l', ...L), tile = (k, t, x, f) => btn('t', [ic(k), h('b', null, t), h('span', '', x)], f, `${t}: ${x}`), row = (a, t, x, e, c = '') => h('div', 'r ' + c, a, h('div', null, h('b', null, t), x ? h('span', 's', x) : null), e), nb = (x, c = '') => h('span', 'nb ' + c, x);
    const pc = (cl, fl) => { const e = h('span', 'nb', `${cl}%`); e.style.cssText = `background:${cl < 40 ? '#f6d6cd' : cl < 60 ? '#f8ecc9' : '#d5ecdc'};color:#2a2118;font-size:max(11.5px,3.3cqw)`; void fl; return e; };
    const tiles = () => h('div', 'g', tile('stairs', 'Posts and pay', `${POSTS.length} posts to climb`, () => go('road')), tile('help', 'Help', 'How it works', () => go('help')));
    function home(b) { const m = S.me, G = prog(), done = m.n >= PER_DAY, my = h('div', 'c bkm', h('div', 'pl', h('span', 'lg', 'N'), 'School nanny'), h('h2', null, title()), h('div', 'pay', N(POSTS[m.p][2]), h('span', null, 'a day')));
      if (G.next) { const i = h('i'); i.style.width = Math.max(3, Math.round(100 * G.n / G.of)) + '%'; my.append(h('div', 'br', i), h('div', 'nx', h('b', null, `Next: ${G.next}`), h('span', null, `${G.to - m.sh} more good class${G.to - m.sh === 1 ? '' : 'es'}`))); } b.append(my);
      const sh = h('div', 'sh'); sh.style.gridTemplateColumns = '1fr 1fr 1fr'; for (let i = 0; i < PER_DAY; i++) sh.append(h('i', i < m.n ? 'd' : i === m.n ? 'n' : '', i < m.n ? sv('ok') : `Class ${i + 1}`)); const c = card(h('h2', null, done ? 'Work is done for today' : 'Work today'), sh, s(done ? 'Well done. Come back tomorrow.' : `About 3 minutes each. Up to ${N(Math.round(POSTS[m.p][2] / PER_DAY / 1000) * 1000)} for every class.`)); if (!done) c.append(big('Take me to a school', A.go, 'walk')); b.append(c);
      if (m.wait.length) b.append(h('h3', null, 'Classes that need you'), list(m.wait.map(q => row(pc(q.cl), `${nice(q.n)} · ${cls(q.c)}`, q.fl ? 'The Principal sends you here' : q.cl < 40 ? 'Very dirty' : 'Needs cleaning', null, q.fl ? 'h' : ''))));
      b.append(tiles(), S.sure ? card(h('h2', null, 'Leave this work?'), s('Your post is kept if you come back.'), big('No, I stay', () => { S.sure = 0; go(''); }, '', 'q'), big('Yes, leave', () => { S.sure = 0; A.quit(); go(''); }, '', 'r')) : big('Leave this work', () => { S.sure = 1; go(''); }, '', 'q')); }
    function start(b, ok) { const back = ok && S.me.all > 0; b.append(card(h('h2', null, back ? 'Welcome back' : 'Become a school nanny'), s(back ? `You are still ${title()}.` : `The children do not keep their class clean. Start with ${N(POSTS[0][2])} a day and climb up to School Matron: ${N(POSTS[4][2])} a day.`)), ok ? big(back ? 'Go back to work' : 'Start this work', () => { S.go = 1; A.join(); }) : big('Sign in to start', A.signIn));
      if (!back) b.append(h('h3', null, 'How it goes'), list([row(nb(1, 'h'), 'Go to any school', 'Your uniform is free.'), row(nb(2, 'h'), 'Clean 3 classes a day', 'Sweep, mop, pick up rubbish, wipe desks and the board.'), row(nb(3, 'h'), 'Help the children', 'Muddy hands, a lost shoe, a cup of water.')])); b.append(tiles()); }
    const road = b => { const k = post(), on = S.me && (S.me.on || S.me.all); b.append(s(`Pay for a full day of ${PER_DAY} classes. A class counts when you do ${GOOD}% or more.`), list(POSTS.map(([n, sh, p], i) => { const me = on && i === k, d = on && i < k; return row(nb(d ? sv('ok') : i + 1, d ? 'd' : me ? 'h' : ''), n, me ? 'You are here' : i ? `After ${sh} good classes` : 'Everybody starts here', h('span', 'mn', N(p)), me ? 'h' : ''); }))); };
    const help = b => { for (const [t, x] of [['How do I start?', 'Take the work, go to any school, and press the button at the blue door in the staff room.'], ['Whose class do I clean?', 'The class of a real teacher who plays the game. The dirtiest first, or the one the Principal sends you to.'], ['Why is it dirty again?', 'Every lesson leaves dirt. Nursery children make the most. They also drop rubbish while you work.'], ['How do I get paid?', 'After every class. You have 3 and a half minutes until the bell. The more you finish, the more you get, never under half.'], ['Why does it matter?', 'In a dirty class the teacher gets fewer points and the children are sad. Your work helps them.']]) { const p = s(x); p.style.marginTop = '1.2cqw'; b.append(card(h('h2', null, t), p)); } };
    const PAGES = { road: ['Posts and pay', road], help: ['Help', help] };
    return (p, frame) => { if (!document.getElementById('bkCss')) { const e = document.createElement('style'); e.id = 'bkCss'; e.textContent = CSS; document.head.append(e); } const in1 = A.signed(), on1 = in1 && isOn(), P1 = PAGES[p], b = frame(P1 ? P1[0] : 'School Nanny', !!P1), v = b.parentNode; v.classList.add('bk'); v.style.setProperty('--ac', '#2b6c8a'); if (in1 && !S.me) return b.append(s('Loading…')); if (P1) P1[1](b); else if (on1) home(b); else start(b, in1); for (const q of b.querySelectorAll('.lg')) if (!q.closest('.bkm')) q.style.background = '#2b6c8a'; }; }
  return { S, W, V, view, on, spot, tick, leave, goal, label, title, left, prog, isOn, busy: () => W.on || V.on, dayPay: p => POSTS[p][2], place: () => A.place(), get me() { return S.me; } };
}
