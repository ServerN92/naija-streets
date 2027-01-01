/* ================= THE SECURITY OFFICER =================
   A private guard with a uniform and a gun. You are deployed to a place in Lagos and keep it safe for six minutes: walk about
   there, stop trouble, check people. Higher ranks are paid more. Extra credit comes only from saving somebody from kidnappers or
   from robbers on the road. Kill an innocent person and you are arrested and paid less for a while. The server
   (server/src/guardjob.js) keeps the ranks, the shifts and the pay; the numbers are its own (guardjob.test.js compares them). */
export const POSTS = [['Security Guard', 0, 3.6e5], ['Senior Guard', 4, 5e5], ['Patrol Officer', 10, 7.6e5], ['Shift Leader', 18, 1.1e6], ['Security Supervisor', 28, 1.7e6], ['Operations Officer', 40, 2.6e6], ['Security Commander', 55, 4e6], ['Chief Security Officer', 72, 6.5e6]];
export const PER_DAY = 4, MINS = 6, CUT = .3, CUT_SHIFTS = 8, SAVE = { kid: .25, rob: .15 };
// the places, in the order of the server: key, name, what goes wrong there [what you see, what they say when you step in, 1: somebody to check]
const ALL = [['Two people are fighting here!', 'They stop and shake hands. "No vex, oga security."'], ['Somebody is acting strange. Check him!', 'You check his bag. It is fine. "Thank you, officer."', 1], ['Somebody wants to enter by force!', '"Okay, okay! I dey go."']];
export const PLACES = [
  ['school', 'School gate', [['A man nobody knows is asking for a pupil. Check him!', 'He has no paper from the parents. You send him away.', 1], ['Big boys are fighting at the school gate!', 'They run back to class.']]],
  ['road', 'Coker Street roadside', [['A man wants to snatch a phone here!', 'He sees your uniform and runs.'], ['Two drivers are fighting on the road!', 'They go back to their motors.']]],
  ['cbn', 'Central Bank gate', [['A man has no pass for the Central Bank. Check him!', 'You send him to the visitors gate. "Thank you, sir."', 1], ['People are shouting at the gate!', 'They calm down and go.']]],
  ['shop', 'Naija Home furniture plaza', [['Somebody is carrying a chair with no receipt. Check him!', 'He goes back to pay.', 1], ['Two customers are fighting over one sofa!', 'They laugh and choose another one.']]],
  ['cars', 'Oluwaseun Motors car stand', [['A man is trying the doors of the cars!', 'He runs when he sees you.'], ['Somebody wants to test a car with no licence. Check him!', 'You send him home to bring it.', 1]]],
  ['check', 'Road checkpoint', [['A driver refuses to open his bag. Check him!', 'The bag is fine. "Well done, officer."', 1], ['Two drivers are fighting at the checkpoint!', 'They go back to their motors.']]],
  ['air', 'Airport terminal', [['A bag has no owner. Ask this man!', 'It is his bag. "Sorry, officer."', 1], ['People are fighting over a taxi!', 'They share the taxi and go.']]]];
export const postOf = n => { let p = 0; POSTS.forEach(([, k], i) => { if (n >= k) p = i; }); return p; };
const pick = a => a[Math.floor(Math.random() * a.length)], AREA = 18, AWAY = 12, HELP = 180;
const PASS = ['"Well done, oga security!"', '"Good work. This place is safe now."', '"Officer, how far? God bless you."', '"I feel safe when you are here."'];

export function createGuardJob(A) {
  const S = { me: null, go: -1, sure: 0 }, W = { on: false }, N = A.naira;
  const post = () => S.me ? S.me.p : 0, mine = () => S.me && S.me.on ? S.me.c : -1, title = () => POSTS[post()][0], label = r => POSTS[r] ? `🛡️ ${POSTS[r][0]}` : '', left = () => S.me ? Math.max(0, PER_DAY - S.me.n) : PER_DAY, done = () => left() <= 0;
  const spot = c => PLACES[c] ? A.spot(c) : null, place = (c = mine() >= 0 ? mine() : A.near()) => { const q = spot(c); return q ? { x: q.x, z: q.z, name: PLACES[c][1] } : null; };
  const cutPay = n => S.me && S.me.cut > 0 ? Math.round(n * (1 - CUT)) : n, far = () => { const q = spot(W.c); return q && A.onFoot() ? Math.hypot(A.pos().x - q.x, A.pos().z - q.z) : 999; };
  const prog = () => { const p = post(), nx = POSTS[p + 1], sh = S.me ? S.me.sh : 0; return { next: nx ? nx[0] : '', from: POSTS[p][1], to: nx ? nx[1] : 0, n: sh - POSTS[p][1], of: nx ? nx[1] - POSTS[p][1] : 0 }; };
  const rank = () => { const g = prog(), m = S.me; return { n: `${title()} · ${N(cutPay(POSTS[post()][2]))} a day`, pay: 0, next: g.next, pts: m ? m.sh : 0, of: g.to, from: g.from, by: 'credits', u: 'credits', pol: false, set: '' }; };
  const clock = () => { const s = Math.max(0, Math.ceil(W.left)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
  const report = () => { W.re = 0; if (S.up >= 3) A.send({ a: 'end', ok: W.of ? W.ok : 1, of: W.of || 1 }); };   // (just back on the line: the server does not know yet where you stand)
  const end = () => { W.sent = true; W.sentT = 0; W.bad = null; A.calm(); report(); };
  // your post: what the button says there
  const say = () => W.on ? W.sent ? '' : W.bad ? W.bad[2] ? 'Check him' : 'Stop them' : `On duty · ${clock()} left` : done() ? 'You worked four shifts today. Come back tomorrow' : `Start work · guard this place for ${MINS} minutes`;
  function act() {
    if (!W.on) return done() ? A.toast(say() + '.', 3) : A.signed() ? A.send({ a: 'start' }) : A.toast('The line is bad. Wait small and try again.', 3); if (W.sent) return; if (!W.bad) return A.toast(`You are on duty. ${clock()} left. Stay close to this place.`, 2.4);
    W.ok++; W.of++; A.beep(); A.toast(W.bad[1], 3); W.bad = null; W.t = 45 + Math.random() * 30; A.calm(); }
  function begin(c, ms) { S.run = 0; S.up = 9; Object.assign(W, { on: true, c, ms: MINS * 60e3, left: ms / 1000, ok: 0, of: 0, t: 25 + Math.random() * 20, say: 12, bad: null, far: 0, help: 0, slack: 0, sent: false, re: 0 }); A.duty(true); }
  function stop() { if (!W.on) return; W.on = W.sent = false; W.bad = null; A.calm(); A.duty(false); A.changed(); }
  function tick(dt) {
    S.up = A.signed() ? Math.min(9, (S.up || 0) + dt) : 0; if (S.run && A.onFoot()) { const l = S.run - Date.now(); S.run = 0; if (!W.on && l > 15e3) { begin(S.me.c, l); A.toast(`You are still on duty. ${clock()} left. Stay close to your post.`, 4); } }
    // sent: when the line dropped, ask for the pay again
    if (!W.on) return; if (W.sent) { if (W.sentT > 4 && S.up >= 3 && (W.re += dt) > 5) report(); if ((W.sentT += dt) > 240) { stop(); A.toast('The line is bad. Your shift was not saved.', 4); } return; } W.left -= dt; const help = A.danger(), out = far() > AREA;
    if (out) {   // somebody in danger near you: you may go and help, and come back
      if (!W.far) A.toast(help ? 'Go and help them! Then come back to your post.' : 'Go back to your post! If you leave, your shift ends.', 3.4); W.far = (W.far || 0) + dt; if (help) W.help = HELP; else W.help = Math.max(0, (W.help || 0) - dt);
      if (!W.help && (W.slack = (W.slack || 0) + dt) > AWAY || W.far > HELP + 60) return end(); return; }
    W.far = W.help = W.slack = 0; if (W.left <= 0) return end();
    if (W.bad) { if ((W.bt -= dt) < 0) { W.bad = null; W.of++; W.t = 40 + Math.random() * 30; A.calm(); A.toast('You were too slow. That makes your pay smaller.', 2.8); } }
    else if ((W.t -= dt) < 0 && W.left > 22) { W.bad = pick([...PLACES[W.c][2], ...PLACES[W.c][2], ...ALL]); W.bt = 18; A.trouble(W.c, !!W.bad[2]); A.beep(); A.toast(`⚠️ ${W.bad[0]}`, 4); }
    else if ((W.say -= dt) < 0) { W.say = 40 + Math.random() * 30; A.toast(`A passer-by: ${pick(PASS)}`, 2.6); } }
  function goal() {
    if (!W.on) return null; const n = Math.max(0, Math.min(MINS, Math.floor((W.ms / 1000 - W.left) / 60))), out = W.far > 0;
    return { id: W.bad ? 'guard_bad' : 'guard', ic: 'shield', hot: !!W.bad || out, tag: `${title()} · ${PLACES[W.c][1]}`, t: W.sent ? W.sentT > 6 ? 'The line is slow. Wait here for your pay' : 'Your shift is over' : out ? W.help ? 'Save them, then come back to your post' : 'Go back to your post' : W.bad ? `${A.key()}: ${W.bad[2] ? 'Check him' : 'Stop them'}` : `Guard this place · ${clock()} left`, n, of: MINS, m: `${n} of ${MINS} minutes` }; }
  // the game tells: somebody was saved ('kid' from kidnappers, 'rob' from robbers), or an innocent person was killed
  const saved = k => { if (S.me && S.me.on && SAVE[k]) A.send({ a: 'save', k }); }, killed = () => { if (!S.me || !S.me.on) return false; A.send({ a: 'kill' }); return true; };
  function on(m) {
    if (m.t === 'grdme') { const was = S.me; S.me = m.m; if (W.on && !m.m.on) stop(); if (!was && m.m.on && m.m.run > 0) S.run = Date.now() + m.m.run; A.changed(); return; }
    if (m.t === 'grdshift') { begin(m.c, m.ms); A.toast(`Shift ${m.n} of ${PER_DAY}. Guard this place for ${Math.round(m.ms / 60e3)} minutes. You can walk about, but stay close.`, 4.5); A.changed(); return; }
    if (m.t === 'grdpaid') { stop(); A.paid(m); A.toast(`🛡️ ${N(m.pay)} paid for ${m.mi} minute${m.mi > 1 ? 's' : ''}.${m.cut ? ` Your pay is cut by 30%${m.left ? `, for ${m.left} more shift${m.left > 1 ? 's' : ''}` : '. The next shift is full pay again'}.` : ''}${m.full ? '' : ' Stay 5 minutes or more and the shift counts for your next rank.'}`, 5); if (m.up) A.promoted(m.up, POSTS[m.p][2]); return; }
    if (m.t === 'grdsaved') { A.saved(m); A.toast(`🛡️ You saved somebody from ${m.k === 'kid' ? 'kidnappers' : 'robbers'}! ${N(m.pay)} and one credit for your next rank.`, 5); if (m.up) A.promoted(m.up, POSTS[m.p][2]); return; }
    if (m.t === 'grdcut') { stop(); A.toast(`You killed an innocent person. Your pay is cut by 30% for ${m.n} shifts.`, 6); A.cut(m.n); return; }
    if (m.t === 'grdok' && S.go >= 0) { const c = S.go; S.go = -1; A.hired(m.m, place(c)); return; }
    if (m.t === 'grderr') { S.go = -1; stop(); A.toast(m.m, 3.8); A.changed(); } else if (m.t === 'grdok') A.toast(m.m, 3.6); }
  // the Guard Job app
  function view(T) {
    const { h, btn } = T, { CSS, IC } = A.ui, sv = k => { const d = h('span'); d.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true">${IC[k]}</svg>`; return d.firstChild; }, s = t => h('p', 's', t), card = (...k) => h('div', 'c', ...k), big = (t, f, k, c = '') => btn('go ' + c, [k ? sv(k) : null, t], f), list = L => h('div', 'l', ...L), nb = (x, c = '') => h('span', 'nb ' + c, x), row = (a, t, x, e, c = '') => h('div', 'r ' + c, a, h('div', null, h('b', null, t), x ? h('span', 's', x) : null), e);
    const places = () => list(PLACES.map((q, c) => [q, c]).filter(([, c]) => spot(c)).map(([q, c]) => { const me = mine() === c; return row(nb(q[1][0], 'h'), q[1], me ? 'You work here' : 'Open to you', btn('pb', [me ? 'Go' : mine() >= 0 ? 'Move' : 'Join'], () => { if (me) return A.way(place()); if (W.on) return T.toast('Finish your shift first'); S.go = c; A.join(c); }, q[1])); }));
    const road = () => { const k = post(), on1 = S.me && (S.me.on || S.me.sh); return list(POSTS.map(([n, sh, p], i) => { const me = on1 && i === k, d = on1 && i < k; return row(nb(d ? sv('ok') : i + 1, d ? 'd' : me ? 'h' : ''), n, me ? 'You are here' : i ? `After ${sh} credits` : 'You start here', h('span', 'mn', N(p)), me ? 'h' : ''); })); };
    return (p, frame) => { if (!document.getElementById('bkCss')) { const e = document.createElement('style'); e.id = 'bkCss'; e.textContent = CSS; document.head.append(e); } const b = frame('Guard Job', false), v = b.parentNode, in1 = A.signed(), m = S.me; v.classList.add('bk'); v.style.setProperty('--ac', '#3c4a2a'); if (in1 && !m) return b.append(s('Loading…'));
      if (in1 && m.on) { const G = prog(), my = h('div', 'c bkm', h('div', 'pl', h('span', 'lg', PLACES[m.c][1][0]), PLACES[m.c][1]), h('h2', null, title()), h('div', 'pay', N(cutPay(POSTS[m.p][2])), h('span', null, 'a day'))); if (G.next) { const i = h('i'); i.style.width = Math.max(3, Math.round(100 * G.n / G.of)) + '%'; my.append(h('div', 'br', i), h('div', 'nx', h('b', null, `Next: ${G.next}`), h('span', null, `${G.to - m.sh} more credit${G.to - m.sh === 1 ? '' : 's'}`))); } b.append(my);
        if (m.cut) b.append(card(h('h2', null, 'Your pay is cut by 30%'), s(`You killed an innocent person. Full pay comes back after ${m.cut} more shift${m.cut > 1 ? 's' : ''}.`)));
        b.append(card(h('h2', null, W.on ? `On duty · ${clock()} left` : done() ? 'Work is done for today' : `${left()} of ${PER_DAY} shifts left today`), s(`One shift is ${MINS} minutes, day or night. Stay close to your post, stop trouble and check people.`), big('Take me to my post', () => A.way(place()), 'walk')));
        if (m.sv) b.append(s(`People you saved: ${m.sv}`)); }
      else { b.append(card(h('h2', null, 'Be a security officer'), s(`Guard a school, the Central Bank gate, the airport and more. You get a uniform and a gun. Start with ${N(POSTS[0][2])} a day.`))); if (!in1) b.append(big('Sign in to start', A.signIn)); }
      if (in1) b.append(h('h3', null, 'Where you can work'), places());
      b.append(h('h3', null, 'Ranks and pay for a full day'), road(), s('One full shift gives one credit. 4 shifts are a full day.'));
      b.append(h('h3', null, 'Extra credit'), list([row(nb('1'), 'Save somebody from kidnappers', 'One credit', h('span', 'mn', N(Math.round(POSTS[post()][2] * SAVE.kid / 1000) * 1000))), row(nb('2'), 'Save somebody from robbers', 'One credit', h('span', 'mn', N(Math.round(POSTS[post()][2] * SAVE.rob / 1000) * 1000)))]), s('It also counts when you are not on duty.'));
      b.append(h('h3', null, 'Your gun'), s(`Use it for bandits and robbers only, on duty or off duty. Kill an innocent person and the police arrest you, and your pay is cut by 30% for ${CUT_SHIFTS} shifts.`));
      if (in1 && m.on) b.append(S.sure ? big('Yes, leave this work', () => { S.sure = 0; A.quit(); }, '', 'r') : big('Leave this work', () => { S.sure = 1; T.open(''); }, '', 'q')); }; }
  return { S, W, view, on, act, say, tick, goal, stop, label, title, place, prog, rank, done, left, saved, killed, get me() { return S.me; } };
}
