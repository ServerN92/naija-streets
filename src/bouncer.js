/* ================= THE CLUB BOUNCER =================
   A security man at the gate of a night club, only at night (20:00 to 05:00 in the game, about eight real minutes every two
   hours). You stand at the gate until the shift is over; now and then somebody makes trouble and you send them away. The server
   (server/src/bouncer.js) keeps the posts, the nights and the pay. The numbers are its own (hoteljob.test.js compares them). */
export const POSTS = [['New Guard', 0, 3e5], ['Bouncer', 3, 4.5e5], ['Senior Bouncer', 8, 6.5e5], ['Head Bouncer', 15, 9.5e5], ['Chief of Security', 25, 1.4e6]];
export const CLUBS = ['Club Gbedu', 'Owambe Lounge'], GBEDU = 2, HOURS = 9, MOST = 3, PER_DAY = 4;
const DAY = 120 * 60e3, FROM = 108 * 60e3, TO = 116 * 60e3, inDay = t => ((t % DAY) + DAY) % DAY;
export const isNight = t => inDay(t) >= FROM && inDay(t) < TO, tillNight = t => { const m = inDay(t); return m < FROM ? FROM - m : m < TO ? 0 : DAY - m + FROM; }, tillDawn = t => isNight(t) ? TO - inDay(t) : 0;
const nightNo = t => Math.floor(t / DAY), pick = a => a[Math.floor(Math.random() * a.length)];
const COME = ['Guest: "Good evening, oga security. Is it full inside?"', 'Guest: "My guy! Another night. God dey."', 'Guest: "I like how you stand. Serious man!"', 'Guest: "Which DJ is playing tonight?"', 'Guest: "Well done, sir. Happy weekend!"'];
const BAD = [['A drunk man wants to fight at the gate!', 'Man: "Okay, okay! I dey go house."'], ['Somebody wants to jump the line!', 'Man: "Sorry, oga. I go wait my turn."'], ['A man has no money and wants to enter by force!', 'Man: "No vex. I go come back with money."'], ['Two people are shouting at the gate!', 'They stop and shake hands.']];

export function createBouncer(A) {
  const S = { me: null, go: -1, sure: 0 }, W = { on: false }, N = A.naira, now = A.now;
  const post = () => S.me ? S.me.p : 0, mine = () => S.me && S.me.on ? S.me.c : -1, title = () => POSTS[post()][0], label = r => POSTS[r] ? `🕶️ ${POSTS[r][0]}` : '';
  const spot = c => A.gate(c), place = () => { const q = spot(mine() >= 0 ? mine() : 1); return q ? { x: q.x, z: q.z, name: CLUBS[mine() >= 0 ? mine() : 1] } : null; };
  const dn = () => !!(S.me && S.me.done && S.nt === nightNo(now())),   // (done is said about one night only: the next night is new, also when the game was never closed)
    wait = () => { const m = Math.max(1, Math.ceil(tillNight(now()) / 60e3)); return `${m} minute${m > 1 ? 's' : ''}`; }, done = () => !!(S.me && (S.me.n >= PER_DAY || dn() && isNight(now())));
  const prog = () => { const p = post(), nx = POSTS[p + 1], sh = S.me ? S.me.sh : 0; return { next: nx ? nx[0] : '', from: POSTS[p][1], to: nx ? nx[1] : 0, n: sh - POSTS[p][1], of: nx ? nx[1] - POSTS[p][1] : 0 }; };
  const hourNow = () => { const h = Math.floor(A.hour()); return `${(h + 11) % 12 + 1} ${h < 12 ? 'am' : 'pm'}`; };
  // the gate of your club: what the button says there
  function gate(c) {
    if (c !== mine()) return ''; if (W.on) return W.bad ? 'Send them away' : 'On duty · walk away to stop'; if (S.me.n >= PER_DAY) return 'You worked four nights today. Come back tomorrow'; return !isNight(now()) ? `Your gate · work starts at 8 pm, in ${wait()}` : dn() ? 'This night is done. Come back next night' : 'Start work · stand at the gate till 5 am'; }
  function act(c) { if (c !== mine()) return; if (W.on) { if (!W.bad) return A.toast(`You are on duty till 5 am. It is ${hourNow()} now.`, 2.4); W.k++; A.beep(); A.toast(`${W.bad[1]}${W.k <= MOST ? ' +10% on your pay.' : ''}`, 3); W.bad = null; W.t = 45 + Math.random() * 35; A.calm(c, true); return; } if (!isNight(now()) || done()) return A.toast(gate(c) + '.', 3); A.send({ a: 'start' }); }
  function stop() { if (!W.on) return; W.on = false; W.bad = null; A.duty(W.c, false); A.changed(); }
  function tick(dt) {
    if (!W.on) return; if (W.sent) { if (!A.signed()) W.rt = 4; else if ((W.rt += dt) > 8) { W.rt = 0; A.send({ a: 'end', k: W.k }); } if ((W.sentT += dt) > 120) { stop(); A.toast('The line is bad. Your night was not saved.', 4); } return; } const q = spot(W.c), d = q && A.onFoot() ? Math.hypot(A.pos().x - q.x, A.pos().z - q.z) : 99; W.left = Math.min(W.left - dt, (W.end - now()) / 1000);   // (by the clock: a slow phone must not stand longer than the night)
   
    if (d > 5) { if (!W.far) A.toast('Go back to the gate! If you leave, your night ends.', 3); W.far = (W.far || 0) + dt; if (W.far > 9 || d > 10) { W.sent = true; W.sentT = W.rt = 0; A.send({ a: 'end', k: W.k }); return; } } else W.far = 0;
    if (W.left <= 0) { W.sent = true; W.sentT = W.rt = 0; W.bad = null; A.send({ a: 'end', k: W.k }); return; }
    if (W.bad) { if ((W.bt -= dt) < 0) { W.bad = null; W.t = 40 + Math.random() * 30; A.calm(W.c, false); A.toast('The other bouncer settled it. Be quicker next time.', 2.8); } }
    else if ((W.t -= dt) < 0 && W.left > 25) { W.bad = pick(BAD); W.bt = 14; A.trouble(W.c); A.beep(); A.toast(`⚠️ ${W.bad[0]}`, 4); }
    else if ((W.say -= dt) < 0) { W.say = 30 + Math.random() * 25; A.toast(pick(COME), 2.8); } }
  function goal() {
    if (!W.on) return null; const h = Math.min(HOURS, Math.floor((W.ms / 1000 - W.left) / (W.hour / 1000))), of = Math.max(1, Math.floor(W.ms / W.hour)); return { id: W.bad ? 'gate_bad' : 'gate', ic: 'shield', hot: !!W.bad || W.far > 0, tag: `${title()} · ${CLUBS[W.c]}`, t: W.sent ? 'Your night is over' : W.far > 0 ? 'Go back to the gate' : W.bad ? `${A.key()}: Send them away` : `Stand at the gate till 5 am · ${hourNow()} now`, n: h, of, m: `${h} of ${of} hours` }; }
  function on(m) {
    if (m.t === 'bncme') { S.me = m.m; S.nt = nightNo(now()); if (W.on && !W.sent && !(S.me.on && S.me.c === W.c)) { stop(); A.toast('You left this work. This night is not paid.', 4); } A.changed(); return; }
    if (m.t === 'bncshift') { Object.assign(W, { on: true, c: mine(), ms: m.ms, left: m.ms / 1000, end: now() + m.ms, hour: m.hour, k: 0, t: 25 + Math.random() * 20, say: 8, bad: null, far: 0, sent: false }); A.duty(W.c, true); A.toast(`You are on duty till 5 am, ${Math.max(1, Math.round(m.ms / 60e3))} minutes. Stay at the gate.`, 4.5); A.changed(); return; }
    if (m.t === 'bncpaid') { stop(); A.paid(m); A.toast(`🕶️ ${m.h} hour${m.h > 1 ? 's' : ''} at the gate. ${N(m.pay)} paid.${m.night ? '' : ' Stay 6 hours or more and the night counts for your next post.'}`, 5); if (m.up) A.promoted(m.up, POSTS[m.p][2]); return; }
    if (m.t === 'ok' && S.go >= 0) { S.go = -1; A.hired(m.m, place()); return; }
    if (m.t === 'err') { S.go = -1; stop(); A.toast(m.m, 3.8); A.changed(); } else if (m.t === 'ok') A.toast(m.m, 3.6); }
  // the Security Job app
  function view(T) {
    const { h, btn } = T, { CSS, IC } = A.ui, go = p => T.open(p), sv = k => { const d = h('span'); d.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true">${IC[k]}</svg>`; return d.firstChild; }, s = t => h('p', 's', t), card = (...k) => h('div', 'c', ...k), big = (t, f, k, c = '') => btn('go ' + c, [k ? sv(k) : null, t], f), list = L => h('div', 'l', ...L), nb = (x, c = '') => h('span', 'nb ' + c, x), row = (a, t, x, e, c = '') => h('div', 'r ' + c, a, h('div', null, h('b', null, t), x ? h('span', 's', x) : null), e);
    const clubs = () => list([1, 0].filter(c => spot(c)).map(c => { const me = mine() === c, no = c === 0 && post() < GBEDU; return row(nb(CLUBS[c][0], 'h'), CLUBS[c], me ? 'You work here' : no ? `From ${POSTS[GBEDU][0]}` : 'Open to you', btn('pb' + (no ? ' x' : ''), [me ? 'Go' : no ? 'Later' : mine() >= 0 ? 'Move' : 'Apply'], () => { if (me) return A.way(place()); if (W.on) return T.toast('You are on duty. Finish this night first'); if (no) return T.toast(`Become a ${POSTS[GBEDU][0]} first`); S.go = c; A.join(c); }, CLUBS[c])); }));
    const road = () => { const k = post(), on1 = S.me && (S.me.on || S.me.sh); return list(POSTS.map(([n, sh, p], i) => { const me = on1 && i === k, d = on1 && i < k; return row(nb(d ? sv('ok') : i + 1, d ? 'd' : me ? 'h' : ''), n, me ? 'You are here' : i ? `After ${sh} nights` : 'You start here', h('span', 'mn', N(p)), me ? 'h' : ''); })); };
    return (p, frame) => { if (!document.getElementById('bkCss')) { const e = document.createElement('style'); e.id = 'bkCss'; e.textContent = CSS; document.head.append(e); } const b = frame('Security Job', false), v = b.parentNode, in1 = A.signed(), m = S.me; v.classList.add('bk'); v.style.setProperty('--ac', '#2b2f45'); if (in1 && !m) return b.append(s('Loading…'));
      if (in1 && m.on) { const G = prog(), my = h('div', 'c bkm', h('div', 'pl', h('span', 'lg', CLUBS[m.c][0]), CLUBS[m.c]), h('h2', null, title()), h('div', 'pay', N(POSTS[m.p][2]), h('span', null, 'a night'))); if (G.next) { const i = h('i'); i.style.width = Math.max(3, Math.round(100 * G.n / G.of)) + '%'; my.append(h('div', 'br', i), h('div', 'nx', h('b', null, `Next: ${G.next}`), h('span', null, `${G.to - m.sh} more night${G.to - m.sh === 1 ? '' : 's'}`))); } b.append(my);
        b.append(card(h('h2', null, m.n >= PER_DAY ? 'Work is done for today' : isNight(now()) ? dn() ? 'This night is done' : 'It is night. Go to work!' : `Work starts in ${wait()}`), s('From 8 pm to 5 am in the game, about 8 minutes. Stand at the gate till the end.'), big('Take me to my club', () => A.way(place()), 'walk'))); }
      else { b.append(card(h('h2', null, 'Guard a night club'), s(`Stand at the gate at night, from 8 pm to 5 am. Start with ${N(POSTS[0][2])} a night.`))); if (!in1) b.append(big('Sign in to start', A.signIn)); }
      if (in1) b.append(h('h3', null, 'Clubs'), clubs()); b.append(h('h3', null, 'Posts and pay for a night'), road(), s('You are paid for every hour you stand. 6 hours or more count as a night. 4 nights a day.'));
      if (in1 && m.on) b.append(...(Date.now() - S.sure < 2e4 ? [big('No, I stay', () => { S.sure = 0; go(''); }, '', 'q'), big('Yes, leave this work', () => { S.sure = 0; A.quit(); }, '', 'r')] : [big('Leave this work', () => { if (W.on) return T.toast('You are on duty. Finish this night first'); S.sure = Date.now(); go(''); }, '', 'q')])); }; }
  return { S, W, view, on, gate, act, tick, goal, stop, label, title, place, prog, done, night: () => isNight(now()), wait, get me() { return S.me; } };
}
