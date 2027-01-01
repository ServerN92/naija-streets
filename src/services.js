/* Services: hire people, or work for people (the Services app on the phone).
   The people of Lagos are always ready: cleaner, cook, laundry, nurse, mechanic. Real players can put themselves on the list with
   their own price; the server holds the money until the work is done (server/src/services.js). Cleaning work for the game's own
   employers pays by the house: thousands for one room, millions for a big man's mansion. */
export const KINDS = { clean: ['🧹', 'Cleaner'], cook: ['🍲', 'Cook'], laundry: ['🧺', 'Laundry'], nurse: ['🩺', 'Nurse'], mechanic: ['🔧', 'Mechanic'], driver: ['🚘', 'Driver'], security: ['🛡️', 'Security'], barber: ['💈', 'Barber'], photo: ['📸', 'Photographer'], sell: ['🍽️', 'Food seller'] };
const NPC = ['clean', 'cook', 'laundry', 'nurse', 'mechanic', 'driver'], PLAY = ['clean', 'cook', 'laundry', 'driver', 'mechanic', 'security', 'barber', 'photo', 'sell'];
// the workers: name, face, woman?, stars, what they are like, price (times the house price for cleaners), speed
const PEOPLE = {
  clean: [['Bisi', 'bisi', 1, 4.2, 'Careful, the cheapest', .4, 1], ['Kola', 'kola', 0, 4.5, 'Strong man, no dey tire', .7, 1.15], ['Nkechi', 'nkechi', 1, 4.9, 'Hotel training, very fast', 1, 1.6]],
  cook: [['Halima', 'halima', 1, 4.6, 'Tuwo, suya and masa', 500000], ['Iya Basira', 'basira', 1, 4.9, 'Jollof, egusi, pounded yam', 1500000], ['Chef Femi', 'femi', 0, 5, 'Hotel chef. Food and full health', 10000000]],
  laundry: [['Okon', 'okon', 0, 4.4, 'Wash, starch and iron', 300000], ['Funmi', 'funmi', 1, 4.8, 'Same day, smells like flowers', 1500000]],
  nurse: [['Nurse Amaka', 'amaka', 1, 4.9, 'Comes with drip and medicine', 1000000], ['Doctor Simi', 'simi', 1, 5, 'Health, food and rest, all full', 10000000]],
  mechanic: [['Sule', 'sule', 0, 4.7, 'Fixes your car where it stands', 1000000], ['Engineer Musa', 'musa', 0, 5, 'Fixes all your cars, anywhere', 10000000]],
};
const EMP = { room: ['Mama Ngozi', 'Baba Kunle', 'Iya Risi', 'Mr Okoro'], flat: ['Mrs Adeyemi', 'Mr Bassey', 'Aunty Joy', 'Mr Danladi'], dup: ['Dr Eze', 'Barrister Bello', 'Mrs Coker'], est: ['Chief Okafor', 'Madam Folake', 'Alhaji Garba'], oga: ['Otunba Williams', 'Chief Mrs Dike', 'Alhaji Sani'] };
const JN = { room: 'One room', flat: 'Flat', dup: 'Duplex', est: 'Estate house', oga: "Billionaire's mansion" };
export const JOB_NAMES = JN;

export function createServicesApp(A) {
  const S = { me: null, job: null, deal: null, spots: null, kind: 'clean', away: [], ask: null, off: { k: 'clean', p: 500000 } }, N = A.naira, W = k => KINDS[k] || ['🙂', 'Worker'];
  const send = o => A.send({ t: 'sv', ...o }), round = n => Math.max(1000, Math.round(n / 1000) * 1000);
  const hash = s => { let h = 7; for (const c of s) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h; };
  const floors = k => k.startsWith('est:') ? [k, k + ':f1', k + ':f2', k + ':f3'] : [k];
  const housePct = k => { const L = floors(k).filter((q, i) => !i || A.known(q)); return Math.round(L.reduce((a, q) => a + A.pct(q), 0) / L.length); };

  // ---------------------------------------------------------------- hiring the people of Lagos
  function hireClean(w) {
    const L = A.houses(); if (!L.length) return A.toast('You need your own house or a rented room first.', 3); A.closePhone(); const here = A.here();   // (the phone would cover the list)
    const team = n => [w, ...PEOPLE.clean.filter(q => q !== w)].slice(0, n), cost = (h, n) => Math.min(5e8 * n, team(n).reduce((a, q) => a + round(A.base(h.k) * q[5]), 0));
    const go = (h, n) => { const price = cost(h, n), T = team(n), names = T.map(q => q[0]).join(n > 2 ? ', ' : ' and '); if (S.away.some(q => q.k === h.k) || (here && here.k === h.k && A.tidy.npcBusy())) return A.toast('Somebody dey clean that house already.', 2.6); if (!A.pay(price)) return A.toast(`You need ${N(price)}.`, 2.6); A.closeMenu(); A.closePhone();
      const W = T.map(q => ({ n: q[0], img: q[1], f: q[2], k: q[6] })), who = W[0], all = () => A.tidy.cleanAll(floors(h.k)), later = s => S.away.push({ k: h.k, t: s, all, who });
      if (here && here.k === h.k && A.tidy.mode() === 'mine' && A.tidy.left() && A.tidy.npcOn(W, cut => { if (cut) return later(20); all(); })) { A.toast(`${names} don enter: "Good day! Make we start."`, 3); return; }
      later(45 / n); A.toast(`${names} dey go ${h.l}. You go get message when e finish.`, 3.4); };
    const many = h => A.openMenu('HOW MANY CLEANERS?', `${h.l} · more hands, faster work`, () => [1, 2, 3].map(n => { const p = cost(h, n); return { face: team(n).map(q => A.face(q[1])), name: n === 1 ? w[0] : `${n} cleaners`, stars: n === 1 ? w[3] : 0, sub: n === 1 ? w[4] : team(n).map(q => q[0]).join(', '), tag: N(p), btns: [{ t: n === 1 ? 'Hire' : `Hire all ${n}`, off: A.cash() < p, act: () => go(h, n) }] }; }));
    A.openMenu(`HIRE ${w[0].toUpperCase()}`, 'Which house make I clean? Every floor inside', () => A.houses().map(h => { const p = housePct(h.k), price = cost(h, 1); return { name: h.l, sub: `${p}% clean${here && here.k === h.k ? ' · you are here, watch the work' : ''}`, btn: p > 97 ? 'Clean' : N(price), off: p > 97 || A.cash() < price, act: () => many(h) }; }));
  }
  function hireOther(k, w) {
    const no = k === 'cook' ? (!A.here() ? 'Be inside your house first. The cook needs your kitchen.' : A.hungry() < .1 ? 'You no hungry now.' : '') : k === 'laundry' ? (A.dirty() < .1 ? 'Your clothes and body clean already.' : '') : k === 'nurse' ? (A.hp() > 97 && !(w[5] > 5e6 && A.hungry() > .1) ? 'You dey fine. No sickness.' : A.wanted() ? 'The nurse dey fear. Lose the police first.' : '') : k === 'mechanic' ? A.fixCar(true, w[5] > 5e6) : '';
    if (no) return A.toast(no, 3); if (!A.pay(w[5])) return A.toast(`You need ${N(w[5])}.`, 2.6);
    if (k === 'cook') { A.feed(); if (w[5] > 5e6) A.heal(); A.toast(`${w[0]} cook for you. You chop belle full!`, 3.2); } else if (k === 'laundry') { A.washed(); A.toast(`${w[0]} wash and iron everything. You dey smell nice!`, 3.2); } else if (k === 'nurse') { A.heal(); if (w[5] > 5e6) A.fresh(); A.toast(`${w[0]} treat you well. Strong again!`, 3.2); } else { A.fixCar(false, w[5] > 5e6); A.toast(`${w[0]} don fix ${w[5] > 5e6 ? 'all your cars' : 'the car'}. E dey run like new!`, 3.2); }
  }

  // ---------------------------------------------------------------- cleaning work: the house nearest to you for each kind of employer
  let PL = null, plT = 0;
  function places() { if (PL && Date.now() - plT < 20000) return PL; PL = A.places(); plT = Date.now(); for (const k in PL) if (PL[k]) PL[k].em = EMP[k][hash(PL[k].h) % EMP[k].length]; return PL; }
  const jobName = j => `${JN[j.k]} · ${j.em}`;
  function way(b) { if (b) { const q = A.jointAt(b); if (q) A.dest(q.x, q.z, 'The food joint'); return; } const j = S.job; if (j) { const p = A.placeOf(j.h); if (p) A.dest(p.x, p.z, `Clean for ${j.em}`); return; } if (S.deal && S.deal.h) A.dest(S.deal.h.x, S.deal.h.z, `${S.deal.u}'s house`); }

  // ---------------------------------------------------------------- what the phone shows
  const dealRow = d => ({ img: A.faceOf(d.c), lg: 1, e: W(d.k)[0], name: `${d.u} · ${W(d.k)[1]}`, live: 1 });
  function app(tab, kind) {
    const m = S.me, on = A.signed(), top = [], secs = []; if (kind) S.kind = kind; kind = S.kind;
    if (S.job) top.push({ h: 'Your cleaning job', rows: [{ e: '🧹', name: jobName(S.job), sub: `${S.job.left} dirty places left · pays ${N(S.job.pay)}`, btn: 'WAY', act: () => { way(); A.closePhone(); } }, { e: '✖️', name: 'Leave this job', sub: 'No pay if you leave', btn: 'LEAVE', gray: 1, act: () => { send({ a: 'drop' }); S.job = null; } }] });
    if (m && m.boss) { const d = m.boss, r = dealRow(d); r.sub = d.st === 'ask' ? 'Calling them…' : d.st === 'fin' ? `Finished! Pay ${N(d.p)}` : d.k === 'clean' ? `Cleaning your house${d.left ? ` · ${d.left} left` : ''}` : d.b ? `One shift at ${d.jn} · ${N(d.p)} is held` : `Working for you · ${N(d.p)} is held`; const rows = [r]; if (d.st !== 'ask' && d.k !== 'clean') { r.btn = 'PAY'; r.act = () => send({ a: 'pay' }); } if (d.st !== 'fin') rows.push({ e: '✖️', name: 'Call it off', sub: d.st === 'ask' ? '' : 'Your money comes back', btn: 'STOP', gray: 1, act: () => send({ a: 'stop' }) }); top.push({ h: 'Working for you', rows }); }
    if (m && m.work && m.work.st !== 'ask') { const d = m.work, r = dealRow(d); r.sub = d.k === 'clean' ? `Clean their house · ${N(d.p)}` : d.st === 'fin' ? 'Waiting for them to pay (3 minutes at most)' : `Do the work, then press Finished · ${N(d.p)}`; if (d.b) r.sub = `One shift at ${d.jn} · ${N(d.p)}`; if (d.k === 'clean' || d.b) { r.btn = 'WAY'; r.act = () => { way(d.b); A.closePhone(); }; } else if (d.st === 'on') { r.btn = 'FINISHED'; r.act = () => send({ a: 'fin' }); } top.push({ h: 'You work for', rows: [r, { e: '✖️', name: 'Leave this work', sub: 'Their money goes back', btn: 'LEAVE', gray: 1, act: () => send({ a: 'stop' }) }] }); }
    if (tab !== 'work') {
      const L = A.houses(), here = A.here(), JT = A.joints();
      const R = m ? m.list.filter(q => q.k === kind) : []; if (R.length) secs.push({ h: 'Players available now', rows: R.map(q => ({ img: A.faceOf(q.c), lg: 1, e: W(q.k)[0], name: q.n, sub: `${q.g ? '🎓 Graduate' : 'Real player'}${q.w ? ` · ${q.w} job${q.w > 1 ? 's' : ''} done` : ''} · ${kind === 'clean' ? 'cleans the floor you are on' : kind === 'sell' ? 'one shift at your joint' : 'you two agree on the work'}`, live: 1, btn: N(q.p), act: () => hirePlayer(q) })) });
      if (kind === 'driver') secs.push({ h: 'Drivers', rows: [{ e: '🚘', name: 'Your car driver', sub: 'Brings any of your cars to you, or takes it home', btn: 'MY CARS', act: () => A.openApp('cars') }] });
      else if (PEOPLE[kind]) secs.push({ h: `${W(kind)[1]}${kind === 'laundry' ? '' : 's'} in Lagos`, rows: PEOPLE[kind].map(w => ({ img: A.face(w[1]), lg: 1, name: w[0], sub: `⭐ ${w[3]} · ${w[4]}`, btn: kind === 'clean' ? (here ? N(round(A.base(here.k) * w[5])) : `from ${N(round(Math.min(...(L.length ? L.map(h => A.base(h.k)) : [1e5])) * w[5]))}`) : N(w[5]), act: () => kind === 'clean' ? hireClean(w) : hireOther(kind, w) })) });
      else if (!R.length) secs.push({ h: '', note: `No ${W(kind)[1].toLowerCase()} on the list now. Players add themselves under Find work.` });
      if (kind === 'clean' && L.length) secs.push({ h: 'Your houses', rows: L.map(h => [housePct(h.k) - (here && here.k === h.k ? 200 : 0), h]).sort((a, b) => a[0] - b[0]).slice(0, 5).map(([, h]) => { const p = housePct(h.k), aw = S.away.some(q => q.k === h.k); return { e: '🏠', name: h.l, sub: aw ? 'A cleaner is there now…' : `${p}% clean${here && here.k === h.k ? ' · you are here' : ''}`, bar: p }; }) });
      return { tab: 'hire', kinds: [...new Set([...NPC, ...(JT.length ? ['sell'] : []), ...(m ? m.list.map(q => q.k) : [])])].map(k => [k, ...W(k)]), kind, top, secs };
    }
    if (!on) return { tab, top, secs: [{ h: 'Work and earn', rows: [{ e: '🔑', name: 'Sign in to work', sub: 'Your pay is kept safe in your account', btn: 'SIGN IN', act: () => A.signIn() }] }] };
    if (!m) return { tab, top, secs: [{ h: '', note: 'Loading…' }] };
    const P = places(); if (!S.job) secs.push({ h: `Cleaning work · ${m.all} left today`, rows: m.jobs.map(j => { const p = P[j.k], lock = m.n < j.need; return { e: { room: '🚪', flat: '🏢', dup: '🏡', est: '🏘️', oga: '🏰' }[j.k], name: `${JN[j.k]}${p ? ' · ' + p.em : ''}`, sub: lock ? `🔒 Finish ${j.need - m.n} more job${j.need - m.n > 1 ? 's' : ''} to open` : !j.day ? 'Done for today. Come back tomorrow' : p ? `${p.l} · ${j.n} dirty places` : 'No house near you now', btn: N(j.pay), off: lock || !j.day || !p, act: () => { if (!lock && j.day && p) send({ a: 'take', k: j.k, h: p.h, em: p.em }); } }; }), note: m.edu > 1 ? `🎓 You are a graduate: this pay is ${Math.round((m.edu - 1) * 100)}% higher.` : '🎓 Go to School: every certificate adds 50% to this pay.' });
    secs.push({ h: 'Work for other players', form: { me: { img: A.faceOf(A.myFace()), n: A.myName(), k: W(m.on ? m.k : S.off.k)[1], p: N(m.on ? m.p : S.off.p) }, on: m.on, k: S.off.k, p: S.off.p, kinds: PLAY.map(k => [k, ...W(k)]), pick: k => { S.off.k = k; }, price: p => { S.off.p = p; }, go: () => { send(m.on ? { a: 'off' } : { a: 'on', k: S.off.k, p: S.off.p }); } }, note: m.on ? `You are on the list as ${W(m.k)[1].toLowerCase()} for ${N(m.p)}. People can hire you while you play.` : 'Choose your work and price. The money is held safe until you finish.' });
    if (m.n || m.w) secs.push({ h: '', note: `You have finished ${m.n} cleaning job${m.n === 1 ? '' : 's'}${m.w ? ` and ${m.w} for players` : ''}.` });
    return { tab, top, secs };
  }
  function hirePlayer(q, b) { if (q.k === 'sell') { const J = A.joints(), go = id => { A.closeMenu(); send({ a: 'hire', u: q.n, k: q.k, p: q.p, b: id }); }; if (b) return go(b); if (!J.length) return A.toast('A food seller works in your own food joint. Buy a Mama Put, a buka or the canteen first.', 3.6); if (J.length === 1) return go(J[0].id); A.closePhone(); return A.openMenu(`HIRE ${q.n.toUpperCase()}`, 'For which of your joints?', J.map(j => ({ name: `🍲 ${j.n}`, sub: 'One shift, ten customers', btn: N(q.p), off: A.cash() < q.p, act: () => go(j.id) }))); } if (q.k === 'clean') { const h = A.here(); if (!h) return A.toast('Enter the house you want cleaned first, then hire.', 3); if (!A.tidy.left()) return A.toast('This floor clean already.', 2.4); if (A.tidy.npcBusy()) return A.toast('Somebody dey clean here already.', 2.4); send({ a: 'hire', u: q.n, k: q.k, p: q.p, h }); } else send({ a: 'hire', u: q.n, k: q.k, p: q.p }); }

  // ---------------------------------------------------------------- what the server says
  function onMsg(m) {
    if (m.t === 'err' || m.t === 'ok') { A.toast(m.m, 3.4); A.up(); return; }
    if (m.t === 'svme') { const f = !S.me; S.me = m; if (f) S.off = { k: m.k, p: m.p }; if (!m.job) S.job = null; else if (!S.job) S.job = { ...m.job, pay: (m.jobs.find(j => j.k === m.job.k) || { pay: 0 }).pay }; if (!m.work || m.work.st === 'ask') { S.deal = null; S.spots = null; } else if (!S.deal) { S.deal = { ...m.work, side: 'w' }; send({ a: 'askspots' }); } A.up(); }
    else if (m.t === 'svjob') { S.job = { k: m.k, h: m.h, em: m.em, left: m.n, n: m.n, pay: m.pay }; way(); A.closePhone(); A.toast(`${m.em}: "Come clean my house. ${N(m.pay)} dey wait for you." Follow the red arrows.`, 5); }
    else if (m.t === 'svleft') { if (S.job) S.job.left = m.left; }
    else if (m.t === 'svpaid') { const em = S.job ? S.job.em : 'Your oga'; S.job = null; A.big(m.pay); A.toast(`${em}: "Fine work!" You collect ${N(m.pay)}.${m.up ? ` New work open: ${JN[m.up]}!` : ''}`, 5); }
    else if (m.t === 'svask') ask(m);
    else if (m.t === 'svgo') { if (m.side === 'e') { if (m.k === 'clean') { A.tidy.renumber(); send({ a: 'spots', l: A.tidy.spots() }); } A.toast(`${m.u} dey come. ${N(m.p)} is held until the work is done.`, 4); } else { S.deal = { u: m.u, k: m.k, p: m.p, h: m.h, b: m.b, st: 'on' }; if (m.h) way(); else if (m.b) way(m.b); else if (m.x || m.z) A.dest(m.x, m.z, m.u); A.toast(m.b ? `Go to ${m.jn} and press WORK. Serve at least 6 of the 10 customers well and ${N(m.p)} is yours.` : m.h ? `Go and clean for ${m.u}. Security knows your name.` : `Go and meet ${m.u}. Do the work, then press Finished for the Services app.`, 5); } }
    else if (m.t === 'svspots') S.spots = { r: m.r, l: m.l.map((q, i) => (m.done && m.done.includes(i) ? null : q)) };
    else if (m.t === 'svdid') A.tidy.byIndex(m.i);
    else if (m.t === 'svend') { if (m.side === 'w') { S.deal = null; S.spots = null; if (m.pay) A.big(m.p); } }
  }
  function ask(m) { A.card(`${W(m.k)[0]} ${m.u} want hire you: ${W(m.k)[1].toLowerCase()}, ${N(m.p)}.${m.l ? ` ${m.l}.` : ''}`, 'Take the work', () => send({ a: 'yes', id: m.id }), 'No', () => send({ a: 'no', id: m.id })); }
  // you cleaned a spot in somebody's house
  function spot(mode, s, left) { if (mode === 'job') { send({ a: 'sp' }); if (left) A.toast(`${left} remain`, 1.3); } else if (mode === 'deal') { if (S.spots) S.spots.l[s.i] = null; send({ a: 'did', i: s.i }); if (left) A.toast(`${left} remain`, 1.3); } }
  function tick(dt) { for (const q of [...S.away]) if ((q.t -= dt) <= 0) { S.away.splice(S.away.indexOf(q), 1); q.all(); A.sms(q.who, `Work don finish! Your house dey shine from top to bottom. Call me again o. ${q.who.n}`); A.up(); } }
  const jobAt = h => S.job && S.job.h === h ? S.job : null;
  return { app, onMsg, spot, tick, jobAt, housePct, hireClean, open: () => { if (A.signed()) send({ a: 'me' }); }, hold: () => !!(S.me && S.me.boss && S.me.boss.k === 'clean' && S.me.boss.st === 'on'), estate: h => { for (const q of [S.job, S.deal && S.deal.h && { h: S.deal.h.k, em: S.deal.u }]) if (q && h(q.h)) return q; return null; }, get S() { return S; }, faceOf: A.faceOf, hirePlayer, out: () => { S.me = null; S.job = null; S.deal = null; S.spots = null; } };
}
