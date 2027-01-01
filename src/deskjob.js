/* ================= THE WORK OF A SCHOOL CERTIFICATE =================
   Tailor, cook, decorator, developer, business officer, lawyer, doctor at the clinic's desk. You go to the place of work, take the
   post with your name on it, and work until the time is over: at a computer, or standing at a table. Nothing to answer. The server
   (server/src/deskjob.js) keeps the clock, the four shifts of a day and the pay; the names and numbers here are its own
   (deskjob.test.js compares them). The room: src/deskrooms.js. */
export const PLACES = { fashion: 'Ankara Design House', catering: 'Naija Kitchen Hall', interior: 'Homely Interiors Studio', computer: 'Naija Tech Hub', business: 'Lagos Business Centre', law: 'Justice Chambers', medicine: 'Crown Clinic Office' };
export const IDS = Object.keys(PLACES), PER_DAY = 4, MINS = 2;
export const TITLES = { fashion: ['Tailor', 'Fashion Designer', 'Senior Designer', 'Creative Director'], catering: ['Cook', 'Caterer', 'Head Chef', 'Executive Chef'], interior: ['Decorator', 'Interior Designer', 'Senior Designer', 'Lead Designer'], computer: ['Junior Developer', 'Developer', 'Senior Developer', 'Tech Lead'], business: ['Officer', 'Manager', 'Senior Manager', 'Director'], law: ['Junior Counsel', 'Barrister', 'Senior Partner', 'Senior Advocate'], medicine: ['House Officer', 'Doctor', 'Senior Doctor', 'Consultant'] };
// the course, what the work is called in the panel, the clothes, the move of the body (see deskrooms.js: a post is a desk or a table)
export const WORK = {
  fashion: { c: 'Fashion Design', doing: 'Sewing and cutting', wear: 'tailor', cloth: 'tailor shirt', pose: 'sew', post: 'sewing table' },
  catering: { c: 'Catering and Hotel', doing: 'Cooking', wear: 'chef', cloth: 'white chef shirt', pose: 'cook', post: 'kitchen table' },
  interior: { c: 'Interior Design', doing: 'Drawing a room', wear: 'decorator', cloth: 'designer shirt', pose: 'draw', post: 'drawing table' },
  computer: { c: 'Computer Science', doing: 'Writing the program', wear: 'developer', cloth: 'tech shirt', pose: 'type', post: 'computer desk' },
  business: { c: 'Business Administration', doing: 'Working on the accounts', wear: 'business', cloth: 'business suit', pose: 'type', post: 'office desk' },
  law: { c: 'Law', doing: 'Writing the case', wear: 'lawyer', cloth: 'lawyer suit', pose: 'type', post: 'office desk' },
  medicine: { c: 'Medicine', doing: 'Writing the patient files', wear: 'doctor', cloth: 'white coat', pose: 'type', post: 'office desk' } };
const PANEL = `#dskP{position:fixed;left:50%;transform:translateX(-50%);z-index:30;display:flex;align-items:center;gap:14px;width:max-content;max-width:min(560px,calc(100vw - 24px));box-sizing:border-box;padding:9px 10px 9px 16px;border-radius:14px;background:rgba(18,24,27,.88);color:#f3f1ea;font:600 14px/1.3 Outfit,system-ui,sans-serif;box-shadow:0 6px 20px rgba(0,0,0,.3)}
#dskP[hidden]{display:none}body.dskon #task,body.dskon #lookhint{display:none!important}body.dskon:not(.touchui) .toast{top:calc(84px + var(--st))}body.dskend:not(.touchui) .toast{top:calc(150px + var(--st))}@media (max-width:1250px){body.dskon:not(.touchui) #clock{display:none}}#dskP .w{min-width:0;flex:1}#dskP b{display:block;font-weight:700;font-size:15px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}#dskP span{display:block;color:#b9c2c0;font-size:13px}#dskP .t{font-size:24px;font-weight:700;color:#fff;font-variant-numeric:tabular-nums;min-width:58px;text-align:right}
#dskP i{display:block;height:3px;border-radius:2px;background:rgba(255,255,255,.16);margin-top:6px;overflow:hidden}#dskP i u{display:block;height:100%;background:#7fb69a;border-radius:2px}
#dskP button{flex:none;min-height:44px;padding:0 15px;border:0;border-radius:10px;font:700 14px Outfit,system-ui,sans-serif;color:#f3f1ea;background:#3a464b;cursor:pointer}#dskP button.g{background:#2f7a57}#dskP button:focus-visible{outline:2px solid #fff;outline-offset:2px}
#dskP.end{flex-wrap:wrap;padding:14px 16px;gap:10px 12px;width:min(400px,calc(100vw - 24px))}#dskP.end .w{flex-basis:100%}#dskP.end b{font-size:19px;white-space:normal}#dskP.end span{font-size:15px;color:#dfe5e2}#dskP.end button{flex:1}
@media (max-width:520px){#dskP{gap:10px;padding-left:13px}#dskP .t{font-size:21px;min-width:50px}#dskP button{padding:0 12px}}`;

export function createDeskJob(A) {
  const S = { me: null, sure: 0, over: null }, W = { on: false, k: '', ms: 0, len: MINS * 60e3, t0: 0, n: 0, re: 0 }, N = A.naira, now = () => performance.now();
  const on1 = () => !!(S.me && S.me.on), k = () => on1() ? S.me.k : '', own = () => S.me ? S.me.own : [], mine = (q = k()) => own().find(o => o.k === q) || null, title = () => mine() ? mine().title : 'Graduate worker', label = () => '';   // (the graduate sign by the name says the title already)
  const left = () => S.me ? Math.max(0, PER_DAY - S.me.n) : PER_DAY, done = () => left() <= 0, shiftPay = o => o ? Math.round(o.pay / PER_DAY) : 0;
  const place = (q = k()) => { const s = q ? A.site(q) : null; return s ? { x: s.x, z: s.z, name: PLACES[q] } : own().length ? (o => o && { x: o.x, z: o.z, name: PLACES[own()[0].k] })(A.site(own()[0].k)) : A.school(); };
  const leftMs = () => Math.max(0, W.len - W.ms - (W.lost ? 0 : now() - W.t0)), mmss = ms => { const s = Math.ceil(ms / 1000); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; }, clock = () => mmss(leftMs());
  const rank = () => { const o = mine(); return { n: `${title()} · ${N(o ? o.pay : 0)} a day`, pay: 0, next: o && o.next ? TITLES[o.k][o.p + 1] : '', pts: o ? o.days : 0, of: o ? o.next || o.days : 0, from: o ? [0, 5, 15, 30][o.p] : 0, by: 'days', u: 'days', pol: false, set: '' }; };
  const prog = () => { const r = rank(); return { next: r.next, from: r.from, to: r.of, n: r.pts - r.from, of: Math.max(1, r.of - r.from) }; };
  const here = () => A.cur() === k() && !!k();

  // ---- the post: what the button says there
  const say = () => { if (W.on || !here()) return ''; if (done()) return 'Work is over for today'; const o = mine(); if (o && o.out) return 'The boss sacked you · come back tomorrow'; return S.me.ms > 1500 ? `Go on with your work · ${mmss(S.me.len - S.me.ms)} left` : `Start work · shift ${S.me.n + 1} of ${PER_DAY}`; };
  function act() { if (W.on) return; if (!A.signed()) return A.toast('You are not online now. Wait small.', 2.6); if (done()) return A.toast('Work is over for today. Come back tomorrow.', 3); S.over = null; draw(); A.send({ a: 'start' }); }
  const stop = () => { if (!W.on) return; A.send({ a: 'stop' }); halt(); };   // you stand up: the time you worked today stays
  function halt() { if (!W.on) return; W.on = false; W.lost = 0; A.stand(); draw(); A.changed(); }

  // ---- the panel: the time left and the pay; when the time is over, a clear word
  let P = null, sig = '';
  function draw() {
    const o = mine(), show = W.on ? 'w' : S.over ? 'e' : ''; { const c = document.body.classList, v = !!show && !A.hide(); c.toggle('dskon', v); c.toggle('dskend', v && show === 'e'); } if (S.clk) { if (!S.clk.isConnected) S.clk = null; else if (W.on) S.clk.textContent = `Working · ${clock()} left`; }   // (the panel says it: no second line about the work at the top)
    if (!show) { if (P) P.hidden = true; sig = ''; return; }
    if (!P) { const c = document.createElement('style'); c.textContent = PANEL; document.head.append(c); P = document.createElement('div'); P.id = 'dskP'; P.setAttribute('role', 'status'); for (const e of ['pointerdown', 'touchstart']) P.addEventListener(e, q => q.stopPropagation(), { passive: true }); document.body.append(P);
      for (const ev of ['pointerdown', 'mousedown']) document.addEventListener(ev, e => { if (S.over && !P.hidden && e.target && e.target.tagName === 'CANVAS') e.stopImmediatePropagation(); }, true); }   // (on a PC a click on the world takes the mouse for looking round: not while this card waits for an answer)
    const el = (t, x, c) => { const e = document.createElement(t); if (c) e.className = c; if (x) e.textContent = x; return e; }, btn = (t, f, c) => { const b = el('button', t, c); b.type = 'button'; b.addEventListener('click', e => { e.stopPropagation(); f(); }); return b; }, free = () => { try { if (document.pointerLockElement) document.exitPointerLock(); } catch (e) { /* no mouse */ } };
    const s = show + (show === 'w' ? W.n + W.k + !!W.lost : S.over.id); if (s !== sig) { sig = s; P.textContent = ''; P.className = show === 'e' ? 'end' : ''; const w = el('div', '', 'w');
      if (show === 'w') { const bar = el('i'); bar.append(P.bar = el('u')); w.append(el('b', W.lost ? 'Waiting for the line…' : WORK[W.k].doing), el('span', `Shift ${W.n} of ${PER_DAY} · pay ${N(shiftPay(o))}`), bar); P.append(w, P.tm = el('div', '', 't'), btn(document.body.classList.contains('touchui') ? 'Stand up' : 'Stand up (E)', stop)); free(); }   // (with the mouse taken for looking round, the key does it)
      else { const v = S.over, day = v.left <= 0; free(); w.append(el('b', day ? 'Work is over for today' : 'Work is over'), el('span', `${N(v.pay)} is paid to you.${v.up ? ` You are now ${v.up}!` : ''} ${day ? 'Well done. Come back tomorrow.' : `${v.left} more shift${v.left > 1 ? 's' : ''} today.`}`)); P.append(w); if (!day) P.append(btn('Work again', () => { A.again(); act(); }, 'g')); P.append(btn('Go out', () => { S.over = null; draw(); A.out(); }), btn('Close', () => { S.over = null; draw(); })); } }
    P.hidden = A.hide(); P.style.top = (document.body.classList.contains('touchui') ? innerWidth < innerHeight ? 204 : 62 : A.top()) + 'px';   // (on a phone: under the row with the money, the menu, the bag and the phone)
     if (show === 'w') { const q = clock(); if (P.tm.textContent !== q) P.tm.textContent = q; P.bar.style.width = Math.min(100, 100 * (1 - leftMs() / W.len)).toFixed(1) + '%'; } }
  function tick(dt) {
    if (W.on) { const sg = A.signed(); if (!sg && !W.lost) { W.ms += now() - W.t0; W.lost = 1; W.re = 0; } if (W.lost && sg && (W.re -= dt) < 0) { W.re = 2; A.send({ a: 'start' }); }   // the line is back: go on from the time the server kept
      if (!here()) return halt(); if (!W.lost && leftMs() <= 0 && (W.ask = (W.ask || 0) - dt) < 0) { W.ask = 1.5; A.send({ a: 'info' }); } }
    else if (S.over && !here()) S.over = null; draw(); }
  function goal() {
    if (!on1()) return null; if (W.on) return { id: 'desk_on', ic: 'bag', tag: `${title()} · ${PLACES[W.k]}`, t: `Work until the time is over · ${clock()}`, quiet: true, calm: true };
    if (here()) return done() ? { id: 'desk_out', ic: 'door', tag: 'Work is over for today', t: 'You can go out', quiet: true, calm: true } : { id: 'desk_post', ic: 'bag', tag: `${title()} · ${left()} shift${left() > 1 ? 's' : ''} left today`, t: `Go to your ${WORK[k()].post}: your name is on it`, quiet: true };
    return null; }
  function on(m) {
    if (m.t === 'dskme') { S.me = m.m; S.me.p = mine() ? mine().p : 0; if (S.up && mine(S.upk)) { const t = S.up; S.up = ''; A.promoted(t, mine(S.upk).pay); } if (S.me.len) W.len = S.me.len; A.changed(); return; }
    if (m.t === 'dskrun') { const was = W.on; Object.assign(W, { on: true, k: m.k, ms: m.ms, n: m.n, t0: now(), lost: 0, ask: 0 }); S.over = null; if (!was) { A.sit(WORK[m.k].pose); A.toast(`Your work has started. Wait until the time is over: ${mmss(W.len - m.ms)}.`, 3.2); } draw(); A.changed(); return; }
    if (m.t === 'dskstop') { if (S.me) S.me.ms = m.ms; const w = W.on; halt(); if (w || m.why === 'up') A.toast(`You stopped. The ${mmss(m.ms)} you worked stays for today. The pay comes when the shift is full.`, 4.2); return; }
    if (m.t === 'dskpaid') { W.on = false; W.lost = 0; A.stand(); A.beep(); A.paid(m); S.over = { ...m, id: now() }; draw(); if (m.up) { S.up = m.up; S.upk = m.k; } return; }   // (the word about the new post comes with the new pay, in the next dskme)
    if (m.t === 'dskok') return A.hired(m.m, place()); if (m.t === 'dskerr') { if (W.lost) return; A.toast(m.m, 3.8); A.changed(); } }

  // ---- the Office Job app
  function view(T) {
    const { h, btn } = T, { CSS, IC } = A.ui, sv = q => { const d = h('span'); d.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true">${IC[q]}</svg>`; return d.firstChild; }, s = t => h('p', 's', t), card = (...q) => h('div', 'c', ...q), big = (t, f, q, c = '') => btn('go ' + c, [q ? sv(q) : null, t], f), list = L => h('div', 'l', ...L), nb = (x, c = '') => h('span', 'nb ' + c, x), row = (a, t, x, e, c = '') => h('div', 'r ' + c, a, h('div', null, h('b', null, t), x ? h('span', 's', x) : null), e);
    const jobs = () => list(IDS.map(q => { const o = mine(q), me = k() === q; return row(nb(PLACES[q][0], o ? 'h' : ''), o ? o.title : WORK[q].c, me ? `You work here: ${PLACES[q]}` : o ? `${PLACES[q]} · ${N(o.pay)} a day` : 'You need the certificate', o ? btn('pb', [me ? 'Go' : on1() ? 'Change' : 'Start'], () => { if (me) return A.way(place()); if (o.out) return T.toast('The boss sacked you. Come back tomorrow.'); if (W.on) return T.toast('Finish your shift first'); A.join(q); }, `${me ? 'Go to' : 'Work at'} ${PLACES[q]}`) : btn('pb', ['School'], () => A.way(A.school()), `Learn ${WORK[q].c}`), me ? 'h' : ''); }));
    const road = q => { const o = mine(q), D = [0, 5, 15, 30], M = [1, 1.3, 1.7, 2.2], base = o.pay / M[o.p]; return list(TITLES[q].map((n, i) => row(nb(i < o.p ? sv('ok') : i + 1, i < o.p ? 'd' : i === o.p ? 'h' : ''), n, i === o.p ? 'You are here' : i ? `After ${D[i]} full days` : 'You start here', h('span', 'mn', N(Math.round(base * M[i] / 1000) * 1000)), i === o.p ? 'h' : ''))); };
    return (p, frame) => { if (!document.getElementById('bkCss')) { const e = document.createElement('style'); e.id = 'bkCss'; e.textContent = CSS; document.head.append(e); } const b = frame('Office Job', false), v = b.parentNode, in1 = A.signed(), m = S.me; v.classList.add('bk'); v.style.setProperty('--ac', '#3f5f6b'); if (in1 && !m) return b.append(s('Loading…'));
      if (in1 && on1()) { const o = mine(), G = prog(), my = h('div', 'c bkm', h('div', 'pl', h('span', 'lg', PLACES[o.k][0]), PLACES[o.k]), h('h2', null, o.title), h('div', 'pay', N(o.pay), h('span', null, 'a day'))); if (o.next) { const i = h('i'); i.style.width = Math.max(3, Math.round(100 * G.n / G.of)) + '%'; my.append(h('div', 'br', i), h('div', 'nx', h('b', null, `Next: ${G.next}`), h('span', null, `${o.next - o.days} more full day${o.next - o.days === 1 ? '' : 's'}`))); } b.append(my);
        b.append(card(S.clk = h('h2', null, W.on ? `Working · ${clock()} left` : done() ? 'Work is over for today' : `${left()} of ${PER_DAY} shifts left today`), s(W.on ? 'You only have to wait. You can use your phone and look round while you work.' : done() ? 'Well done. Come back tomorrow.' : `Go to ${PLACES[o.k]}, find the ${WORK[o.k].post} with your name and start. One shift is ${MINS} minutes and pays ${N(shiftPay(o))}. You only wait until the time is over.`), m.ms > 1500 && !W.on && !done() ? s(`You have worked ${mmss(m.ms)} of this shift. Go on from there.`) : null, W.on ? null : big('Take me to my work', () => A.way(place()), 'walk'))); }
      else { b.append(card(h('h2', null, 'Work with your certificate'), s(own().length ? 'You have a certificate. Choose your work below, go there and take your post.' : 'Finish a course at any school and get the certificate. Then you have a place of work, your own post and a good pay every day.'))); if (!in1) b.append(big('Sign in to start', A.signIn)); else if (!own().length) b.append(big('Take me to the school', () => A.way(A.school()), 'walk')); }
      if (in1) b.append(h('h3', null, 'The places of work'), jobs());
      if (in1 && on1()) { b.append(h('h3', null, 'Your posts and the pay for a full day'), road(k()), s('4 shifts are one full day, over all your certificates together.')); const cr = m.crew.filter(q => q.n !== A.name()); if (cr.length) b.append(h('h3', null, 'They work here too'), list(cr.map(q => row(nb(q.n[0].toUpperCase()), q.n, q.title, q.on ? h('span', 'mn', 'Online') : null))));
        b.append(S.sure ? big('Yes, leave this work', () => { S.sure = 0; A.quit(); }, '', 'r') : big('Leave this work', () => { S.sure = 1; T.open(''); }, '', 'q')); } }; }
  return { S, W, view, on, act, say, tick, goal, stop, label, title, place, prog, rank, done, left, clock, here, career: k, get me() { return S.me; } };
}
