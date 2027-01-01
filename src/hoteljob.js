/* ================= WORK IN A HOTEL =================
   Ten posts from Cleaner to Hotel Manager in the four hotels. The server (server/src/hoteljob.js) keeps the posts, the shifts
   and the pay; here are the Hotel Job app, the work of every post and the words of the guests. The numbers are the server's own
   (hoteljob.test.js compares them). Every shift is real work: the lobby to mop, rooms to make ready, bags and food to bring up,
   guests at the desk, rooms to check, complaints to settle. */
export const POSTS = [['Cleaner', 0, 3e5, 'clean'], ['Room Cleaner', 4, 4e5, 'rooms'], ['Porter', 8, 5.5e5, 'bags'], ['Room Service Waiter', 13, 7.5e5, 'serve'], ['Front Desk Clerk', 19, 1.1e6, 'desk'],
  ['Receptionist', 27, 1.6e6, 'pay'], ['Senior Receptionist', 36, 2.4e6, 'pay'], ['Supervisor', 46, 3.6e6, 'check'], ['Assistant Manager', 58, 5.5e6, 'guests'], ['Hotel Manager', 72, 9e6, 'guests']];
export const NAMES = ['Mushin Grand Hotel', 'Oduduwa Royal Hotel', 'Idi-Araba Suites', 'Eko Grand Hotel'], PER_DAY = 4, GRAND = 5, GRAND_PAY = 1.5;
export const WORKS = { clean: 'Clean the lobby and 2 floors upstairs', rooms: 'Make 2 rooms ready', bags: 'Carry bags for 3 guests', serve: 'Bring food to 3 rooms', desk: 'Give 5 guests the right room', pay: 'Serve 5 guests and count their money', check: 'Check 4 rooms', guests: 'Help 4 guests with a problem' };
const COUNT = { clean: 3, rooms: 2, bags: 3, serve: 3, desk: 5, pay: 5, check: 4, guests: 4 };
const rnd = n => Math.floor(Math.random() * n), pick = a => a[rnd(a.length)], mix = a => { const b = [...a]; for (let i = b.length - 1; i > 0; i--) { const j = rnd(i + 1); [b[i], b[j]] = [b[j], b[i]]; } return b; };
// what a guest says for each kind of room of a Mushin hotel (the order of the game's own list)
const WISH = ['"Me and my wife. One big bed, TV and shower. Nothing fancy."', '"I want a bathtub and a minibar. One room is enough."', '"I have meetings. I need a parlour for my visitors, and a bar."', '"We are a family. Two bedrooms and a small kitchen, please."', '"Give me the biggest one you have! Top floor."', '"I am alone. One small bed is enough. Cheap one."', '"We are two friends. We want two beds in one room."'];
const TROUBLE = [
  ['"There is no water in my bathroom!"', 'Say sorry, send the plumber and offer another room', ['Tell them to wait till tomorrow', 'Say it is not your work']],
  ['"The people next door are making noise. I cannot sleep."', 'Call the next room and ask them to be quiet', ['Tell the guest to use cotton wool', 'Join the party']],
  ['"My food took one hour and it is cold."', 'Say sorry and send hot food free', ['Tell them to warm it', 'Charge them again']],
  ['"I forgot my key card inside my room."', 'Check their name, then give a new card', ['Give a new card to anybody who asks', 'Tell them to sleep in the lobby']],
  ['"Somebody called me and said they want my room number."', 'Never give a guest\'s room number to a caller', ['Give the number to the caller', 'Shout the number in the lobby']],
  ['"You charged me two times for one night."', 'Check the bill and give back the extra money', ['Say the computer is never wrong', 'Ask for more money']],
  ['"My AC is not cooling."', 'Send the technician now, or change the room', ['Tell them to open the window', 'Say Lagos is hot']],
  ['"I found a phone in my wardrobe. It is not mine."', 'Keep it in the lost and found and write it down', ['Keep it in your pocket', 'Sell it in Computer Village']],
  ['"My flight is at 5 am. Can I get a taxi?"', 'Book the taxi and call to wake them up', ['Tell them to walk', 'Say flights are always late']],
  ['"My child has a fever."', 'Call a doctor to the room at once', ['Tell them to drink cold water', 'Say children are strong']],
  ['"My bed sheet is not clean."', 'Say sorry and change the sheets now', ['Turn the sheet to the other side', 'Say it is the colour']],
  ['"I want to leave today, but I paid for two nights."', 'Follow the hotel rule and give back the second night', ['Lock the door', 'Keep the money and say nothing']]];
const FAULT = ['The bed is not made', 'The bin is full', 'There is no towel', 'The bathroom floor is wet and dirty', 'The TV remote is missing', 'There is an old plate under the bed'];
const FINE = ['The bed is made', 'The bin is empty', 'Clean towels are there', 'The bathroom is dry and clean', 'The TV works', 'The floor is clean'];   // (the same order as FAULT: a fault takes the place of its own line)
const FOOD = ['jollof rice and chicken', 'pounded yam and egusi', 'pepper soup', 'fried rice and fish', 'tea and bread with eggs', 'suya and a cold drink'];

// A: what the game gives (see game.js HTL)
export function createHotelJob(A) {
  const S = { me: null, go: -1, sure: 0 }, N = A.naira, W = { on: false };
  const mine = () => S.me && S.me.on ? S.me.h : -1, post = () => S.me ? S.me.p : 0, left = () => S.me && S.me.on ? PER_DAY - S.me.n : PER_DAY;
  const dayPay = (p, h = mine()) => POSTS[p][2] * (h === 3 ? GRAND_PAY : 1);
  const label = r => POSTS[r] ? `🏨 ${POSTS[r][0]}` : '', title = () => POSTS[post()][0];
  const hotel = i => A.hotels().find(h => h.name === NAMES[i]) || null, dist = i => { const h = hotel(i), p = A.pos(); return h ? Math.hypot(h.door.x - p.x, h.door.z - p.z) : 1e9; };
  const near = () => [0, 1, 2].filter(i => hotel(i)).sort((a, b) => dist(a) - dist(b))[0] || 0;
  const place = () => { const i = mine() >= 0 ? mine() : near(), h = hotel(i); return h ? { x: h.door.x, z: h.door.z, name: h.name } : null; };
  const prog = () => { const p = post(), nx = POSTS[p + 1], sh = S.me ? S.me.sh : 0; return { next: nx ? nx[0] : '', from: POSTS[p][1], to: nx ? nx[1] : 0, n: sh - POSTS[p][1], of: nx ? nx[1] - POSTS[p][1] : 0 }; };
  const atWork = () => { const h = A.cur(); return mine() >= 0 && h && h.name === NAMES[mine()]; };   // in the hotel you work in

  // ---------------------------------------------------------------- a shift
  const roomName = q => `Room ${q.f * 100 + q.n}`;
  function begin(m) {   // the server said yes
    const k = m.k, grand = mine() === 3, L = []; for (let i = 0; i < COUNT[k]; i++) { let q; do { const f = grand ? 1 + rnd(2) : 1 + rnd(4); q = { f, n: 1 + rnd(grand ? 5 : 8) }; } while (L.some(o => o.f === q.f && o.n === q.n)); if (L.length && (k === 'check' || k === 'rooms')) q.f = L[0].f; if (k === 'clean') { q.n = 0; if (!i) q.f = 0; }   // (the cleaner: the lobby, then two floors)
      if (L.some(o => o.f === q.f && o.n === q.n)) { i--; continue; } L.push(q); }
    Object.assign(W, { on: true, k, n: m.n, i: 0, of: COUNT[k], ok: 0, L, st: 0, bed: false, carry: '', food: pick(FOOD), sent: false, sentT: 0, rt: 0, q: null, dl: -1, guest: null, asked: new Set(), seen: 0 });
    A.toast(`Shift ${m.n} of ${PER_DAY}: ${WORKS[k]}.`, 4); if (k === 'bags') callGuest(); A.changed(); }
  function stop(say) { if (!W.on) return; W.on = false; W.carry = ''; if (W.guest) W.guest.away = 1; W.guest = null; if (say) A.toast(say, 4); A.changed(); }
  function next(good = true) { if (good) W.ok++; W.i++; W.q = null; W.dl = -1; W.st = 0; W.bed = false; W.carry = ''; W.food = pick(FOOD); if (W.i >= W.of) return finish(); if (W.k === 'bags') callGuest(); }
  function finish() { if (W.sent) return; W.sent = true; W.rt = 0; W.carry = ''; A.send({ a: 'end', ok: W.ok, of: W.of }); }
  const job = () => W.on && !W.sent ? W.L[W.i] : null;

  // what the places in the hotel say to a worker on shift: null = nothing special, the place works as for everybody
  function at(k, n) {
    const q = job(), me = atWork(); if (!me) return null;
    if (k === 'lift') return W.on && q && q.f && (!A.isCorridor(A.room()) || A.floor() !== q.f) && ['clean', 'rooms', 'bags', 'serve', 'check'].includes(W.k) && (!['bags', 'serve'].includes(W.k) || W.st === 1) ? { label: `Staff lift · floor ${q.f}`, act: () => A.lift(q.f) } : null;
    if (k === 'staff') return W.on ? null : { label: left() > 0 ? `Start work · shift ${PER_DAY - left() + 1} of ${PER_DAY}` : 'Your work is done for today', act: () => left() > 0 ? A.send({ a: 'start' }) : A.toast('You have worked your four shifts today. Come back tomorrow.', 3) };
    if (!q) return null;
    if (k === 'bar' && W.k === 'serve' && !W.st) return { label: `Take the food for ${roomName(q)}`, act: () => { W.st = 1; W.carry = 'tray'; A.beep(); A.toast(`${W.food[0].toUpperCase()}${W.food.slice(1)} for ${roomName(q)}. Take the lift to floor ${q.f}.`, 3.4); } };
    if (k === 'guest' && W.k === 'bags' && !W.st && W.guest && W.guest.here) return { label: 'Take the guest\'s bag', act: () => { W.st = 1; W.carry = 'bag'; A.beep(); A.toast(`Guest: "Thank you! Bring it to ${roomName(q)}." Take the lift to floor ${q.f}.`, 3.4); W.guest.away = 1; W.guest = null; } };
    if (k === 'desk' && ['desk', 'pay', 'guests'].includes(W.k)) return W.guest && W.guest.here ? { label: 'Talk to the guest', act: ask } : { label: 'A guest is coming…', act: () => A.toast('Stand behind the desk. A guest is coming.', 2) };
    if (k === 'door' && A.floor() === q.f && q.n === n) {
      if (W.k === 'rooms') return { label: `Clean ${roomName(q)}`, act: () => A.enterRoom(q.f, q.n) };
      if (W.k === 'bags' && W.st) return { label: `Give the bag · ${roomName(q)}`, act: () => { A.beep(); A.toast(pick(['Guest: "God bless you. Na you sabi work!"', 'Guest: "Thank you. Put it there."', 'Guest: "You are fast! Well done."']), 2.6); next(); } };
      if (W.k === 'serve' && W.st) return { label: `Give the food · ${roomName(q)}`, act: () => { A.beep(); A.toast(pick([`Guest: "The ${W.food} smells good!"`, 'Guest: "Just in time. I was hungry."', 'Guest: "Well done. Drop it on the table."']), 2.6); next(); } };
      if (W.k === 'check') return { label: `Check ${roomName(q)}`, act: check }; }
    return null; }
  const roomDone = () => W.bed && A.dirtLeft() === 0;
  const bed = () => W.bed ? null : { label: 'Make the bed', act: () => A.fade(() => { W.bed = true; A.beep(); A.toast(A.dirtLeft() ? 'The bed is ready. Now clean the floor.' : 'The bed is ready. The room shines!', 2.4); }) };
  const leave = () => ({ label: !job() ? 'Go out' : roomDone() ? 'The room is ready · go out' : 'Finish the room first', act: () => { const q = W.L[Math.min(W.i, W.L.length - 1)], t = Date.now(); if (job() && !roomDone() && t - (W.go || 0) > 5e3) { W.go = t; return A.toast(`${W.bed ? 'The floor is not clean yet.' : 'Make the bed first.'} Press again to go out.`, 3); } if (job() && roomDone()) next(); W.go = 0; A.corridor(q.f, q.n); } });   // (never locked in: the door opens the second time, the work waits)
  // the cleaner has finished a dirty place (n are left)
  function spot(n) { if (!W.on || W.sent) return; W.dl = n; if (n) return A.toast(`${n} dirty place${n > 1 ? 's' : ''} left`, 1.3); if (W.k === 'clean') { const q = job(), nx = W.L[W.i + 1]; A.toast(`${q.f ? `Floor ${q.f}` : 'The lobby'} shines!${nx ? ` Now clean floor ${nx.f}. Take the lift.` : ''}`, 3); next(); } else if (W.k === 'rooms') A.toast(W.bed ? 'The room is ready. Go out.' : 'The floor is clean. Now make the bed.', 2.4); }
  const dirt = where => { const q = job(); if (!q || where === 'room' !== (W.k === 'rooms') || where !== 'room' && (W.k !== 'clean' || where !== q.f)) return 0; return W.dl >= 0 ? W.dl : W.k === 'rooms' ? 3 : q.f ? 4 : 5; };   // where: 'room', or the floor (0 = the lobby)

  // the questions
  const card = (title, note, rows) => A.openMenu(title, note, rows, true);
  function answer(good, right) { A.closeMenu(); A.beep(); A.toast(good ? pick(['Guest: "Thank you very much!"', 'Guest: "Correct! You are good."', 'Guest: "Well done. I will come again."']) : `Not right. It was: ${right}.`, good ? 2.2 : 4); if (W.guest) { W.guest.away = 1; W.guest = null; } next(good); }
  const options = (right, wrong, sub = () => '') => mix([right, ...wrong]).map(o => ({ name: o, sub: sub(o), price: 0, btn: 'Choose', act: () => answer(o === right, right) }));
  const keep = f => { if (!W.q) W.q = f(); card(...W.q); };   // (closed without an answer: the same question again)
  const ask = () => keep(askNew), check = () => keep(checkNew);
  function askNew() {
    const T = A.tiers(), of = `Guest ${W.i + 1} of ${W.of}`;
    if (W.k === 'guests') { let i; do i = rnd(TROUBLE.length); while (W.asked.has(i)); W.asked.add(i); const [q, r, w] = TROUBLE[i]; return [of, q, options(r, w)]; }
    if (W.k === 'pay' && W.i % 2) { const t = pick(T), nights = 1 + rnd(3), sum = t.price * nights, unit = sum < 1e6 ? 1e5 : 1e6, give = Math.ceil((sum + 1) / unit) * unit, ch = give - sum, bad = [...new Set([ch + unit / 2, Math.abs(ch - unit / 4) || unit / 5, ch + unit])].filter(x => x !== ch && x > 0).slice(0, 2);
      return [of, `${t.name}: ${N(t.price)} a night, ${nights} night${nights > 1 ? 's' : ''}. The guest gives you ${N(give)}. How much do you give back?`, options(N(ch), bad.map(x => N(x)))]; }
    let i; do i = rnd(T.length); while (W.asked.has(i) && W.asked.size < T.length); W.asked.add(i); const t = T[i], other = mix(T.filter(x => x !== t)).slice(0, 2), by = o => { const x = T.find(y => y.name === o); return `${x.what} · ${N(x.price)}`; };
    return [of, T.length === WISH.length ? WISH[i] : `"I want this: ${t.what.toLowerCase()}."`, options(t.name, other.map(x => x.name), by)]; }
  function checkNew() { const q = job(), bad = Math.random() < .5, L = mix(FINE).slice(0, 3); if (bad) { const k = rnd(FAULT.length), i = L.indexOf(FINE[k]); L[i < 0 ? rnd(3) : i] = FAULT[k]; } const end = good => () => { A.closeMenu(); A.beep(); A.toast(good ? bad ? 'Right. The cleaner comes back now.' : 'Right. The room is ready for a guest.' : bad ? `Look well: ${L.find(x => FAULT.includes(x)).toLowerCase()}.` : 'That room was ready.', 2.8); next(good); };
    return [`${roomName(q)} · room ${W.i + 1} of ${W.of}`, L.join('. ') + '.', [{ name: 'The room is ready', sub: 'Give it to the next guest', price: 0, btn: 'Choose', act: end(!bad) }, { name: 'Send the cleaner back', sub: 'Something is not right', price: 0, btn: 'Choose', act: end(bad) }]]; }

  // the guest who comes to you: from the door to the desk, or to the middle of the lobby with bags
  function callGuest() { W.want = 1; }
  function tick(dt) {
    const R = A.room(); if (!W.on) return;
    if (!atWork()) { if ((W.out = (W.out || 0) + dt) > 2) { A.send({ a: 'stop' }); stop('You left the hotel. This shift is not paid.'); } return; } W.out = 0; if (W.sent) { if (!A.signed()) W.rt = W.rt < 0 ? W.rt + dt : 4; else if ((W.rt += dt) > 8) { W.rt = 0; A.send({ a: 'end', ok: W.ok, of: W.of }); } }   // (the line dropped: the pay is asked for again)
    if (W.sent && (W.sentT += dt) > 180) return stop('The line is bad. Your shift was not saved.'); const q = job(), lob = A.isLobby(R), desk = ['desk', 'pay', 'guests'].includes(W.k);
    if (lob && q && !W.guest && (desk || W.want)) { W.want = 0; W.guest = A.guest(R, desk ? 'desk' : 'hall', W.k === 'bags'); }
  }

  // the gold trail on the floor: where a worker goes next, and the words over it. undefined = the hotel's own trail for guests
  function guide() {
    if (!atWork()) return undefined; const R = A.room(), lob = A.isLobby(R), cor = A.isCorridor(R), q = job(); if (!W.on) return left() > 0 ? lob ? { to: 'board', txt: 'STAFF BOARD · START WORK' } : cor ? { to: 'lift', txt: 'LIFT TO THE LOBBY' } : null : null; if (!q) return null;
    const up = { to: 'lift', txt: q.f ? `LIFT TO FLOOR ${q.f}` : 'LIFT TO THE LOBBY' }, there = cor && A.floor() === q.f, door = t => there ? { to: 'door_' + q.n, txt: `${roomName(q).toUpperCase()} · ${t}` } : up;
    if (W.k === 'clean') return q.f ? there ? { to: 'dirt', txt: 'CLEAN HERE' } : up : lob ? { to: 'dirt', txt: 'CLEAN HERE' } : up;
    if (A.inRoom()) return !W.bed ? { to: 'bed', txt: 'MAKE THE BED' } : A.dirtLeft() ? { to: 'dirt', txt: 'CLEAN HERE' } : { to: 'exit', txt: 'GO OUT' };
    if (W.k === 'rooms') return door('CLEAN IT'); if (W.k === 'check') return door('CHECK IT'); if (W.st) return door(W.k === 'bags' ? 'GIVE THE BAG' : 'GIVE THE FOOD');
    if (!lob) return { to: 'lift', txt: 'LIFT TO THE LOBBY' }; return W.k === 'bags' ? W.guest && W.guest.here ? { to: 'guest', txt: 'TAKE THE BAG' } : null : W.k === 'serve' ? { to: 'bar_door', txt: 'TAKE THE FOOD' } : { to: 'desk', txt: 'STAND BEHIND THE DESK' }; }

  // the card at the top of the screen
  function goal() {
    const m = S.me; if (!m || !m.on || !A.cur()) return null; const G = prog(), b = { id: 'hotel', ic: 'cash', tag: G.next ? `Next: ${G.next}` : 'Hotel Manager', ...(G.of ? { n: G.n, of: G.of, m: `${G.n} of ${G.of}` } : {}) };
    if (!atWork()) return { ...b, id: 'hotel_x', t: `You work at ${NAMES[m.h]}`, quiet: true }; if (!W.on) return left() > 0 ? { ...b, t: A.isLobby(A.room()) ? `Go to the staff board · shift ${m.n + 1} of ${PER_DAY}` : 'Go down to the lobby to start work' } : { ...b, id: 'hotel_d', t: 'Today is done. Come back tomorrow', quiet: true };
    const q = job(), c = { ...b, id: `hotel_w${W.i}${W.st}${W.bed ? 1 : 0}`, n: W.i, of: W.of, m: `${W.i} of ${W.of}`, tag: `Shift ${W.n} of ${PER_DAY} · ${title()}` }; if (!q) return { ...c, t: 'Well done. Your pay is coming' };
    const up = `Take the lift to floor ${q.f}, ${roomName(q)}`, there = A.isCorridor(A.room()) && A.floor() === q.f, lob = A.isLobby(A.room());
    return { ...c, t: W.k === 'clean' ? (q.f ? there : lob) ? `Clean ${q.f ? `floor ${q.f}` : 'the lobby'} · ${A.dirtLeft()} left` : q.f ? `Take the lift to floor ${q.f} and clean it` : 'Go down and clean the lobby' : W.k === 'rooms' ? A.inRoom() ? W.bed ? 'Clean the floor, then go out' : 'Make the bed and clean the floor' : there ? `Clean ${roomName(q)}` : up : W.k === 'bags' ? W.st ? there ? `Bring the bag to ${roomName(q)}` : up : 'Take the bag from the guest' : W.k === 'serve' ? W.st ? there ? `Bring the food to ${roomName(q)}` : up : 'Take the food at the bar door' : W.k === 'check' ? there ? `Check ${roomName(q)}` : up : 'Stand behind the desk and help the guest' }; }

  function on(m) {
    if (m.t === 'htlme') { const h0 = S.me ? S.me.h : -1; S.me = m.m; if (W.on && !W.sent && !(S.me.on && S.me.h === h0)) stop(S.me.on ? 'You moved. This shift is not paid.' : 'You left this work. This shift is not paid.'); A.changed(); return; }   // (before, a worker who left in the middle went on cleaning for nothing)
    if (m.t === 'htlshift') return begin(m);
    if (m.t === 'htlwait') { W.rt = 8 - (m.ms + 400) / 1000; return; }   // (too quick: asked again when the time is up)
    if (m.t === 'htlshare') { A.toast(`🏨 ${m.n} booked a room in your hotel. ${N(m.x)} for the manager.`, 4); return; }
    if (m.t === 'htlpaid') { stop(); A.paid(m); A.toast(`🏨 Shift ${m.n} of ${PER_DAY} done. ${N(m.pay)} paid.${m.ok < m.of ? ` ${m.ok} of ${m.of} right.` : ''}${m.n >= PER_DAY ? ' Your day is finished. See you tomorrow.' : ''}`, 4.6); if (m.up) A.promoted(m.up, dayPay(m.p)); return; }
    if (m.t === 'ok' && S.go >= 0) { S.go = -1; A.hired(m.m, place()); return; }
    if (m.t === 'err') { S.go = -1; stop(); A.toast(m.m, 3.8); A.changed(); } else if (m.t === 'ok') A.toast(m.m, 3.6); }

  // ---------------------------------------------------------------- the Hotel Job app (the look of Bank Job: one thing to do on top)
  function view(T) {
    const { h, btn } = T, { CSS, IC } = A.ui, go = p => T.open(p), sv = k => { const d = h('span'); d.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true">${IC[k]}</svg>`; return d.firstChild; }, ic = k => { const i = h('i'); i.append(sv(k)); return i; };
    const s = t => h('p', 's', t), card = (...k) => h('div', 'c', ...k), big = (t, f, k, c = '') => btn('go ' + c, [k ? sv(k) : null, t], f), list = L => h('div', 'l', ...L), tile = (k, t, x, f) => btn('t', [ic(k), h('b', null, t), h('span', '', x)], f, `${t}: ${x}`), row = (a, t, x, e, c = '') => h('div', 'r ' + c, a, h('div', null, h('b', null, t), x ? h('span', 's', x) : null), e), nb = (x, c = '') => h('span', 'nb ' + c, x), nice = n => String(n || '').replace(/_/g, ' ');
    const km = d => d < 950 ? `${Math.round(d / 10) * 10} m` : `${(d / 1000).toFixed(1)} km`;
    const hotels = () => list([0, 1, 2, 3].filter(i => hotel(i)).sort((a, b) => dist(a) - dist(b)).map(i => { const me = mine() === i, no = i === 3 && post() < GRAND; return row(h('span', 'lg', NAMES[i][0]), NAMES[i], me ? 'You work here' : no ? `From ${POSTS[GRAND][0]} · pays 50% more` : `${km(dist(i))} away${i === 3 ? ' · pays 50% more' : ''}`, btn('pb' + (no ? ' x' : ''), [me ? 'Go' : no ? 'Later' : mine() >= 0 ? 'Move' : 'Apply'], () => { if (me) return A.way(place()); if (no) return T.toast(`Become a ${POSTS[GRAND][0]} first`); S.go = i; A.join(i); }, NAMES[i]), me ? 'h' : ''); }));
    const tiles = () => h('div', 'g', tile('stairs', 'Posts and pay', `${POSTS.length} posts to climb`, () => go('road')), ...(mine() >= 0 ? [tile('team', 'Workmates', `${S.me.crew.length} in your hotel`, () => go('team')), tile('bank', 'My hotel', 'Move or leave', () => go('move'))] : []), tile('help', 'Help', 'How it works', () => go('help')));
    function home(b) { const m = S.me, G = prog(), each = dayPay(m.p) / PER_DAY, done = m.n >= PER_DAY, my = h('div', 'c bkm', h('div', 'pl', h('span', 'lg', NAMES[m.h][0]), NAMES[m.h]), h('h2', null, title()), h('div', 'pay', N(dayPay(m.p)), h('span', null, 'a day')));
      if (G.next) { const i = h('i'); i.style.width = Math.max(3, Math.round(100 * G.n / G.of)) + '%'; my.append(h('div', 'br', i), h('div', 'nx', h('b', null, `Next: ${G.next}`), h('span', null, `${G.to - m.sh} more shift${G.to - m.sh === 1 ? '' : 's'}`))); } b.append(my);
      const sh = h('div', 'sh'); for (let i = 0; i < PER_DAY; i++) sh.append(h('i', i < m.n ? 'd' : i === m.n ? 'n' : '', i < m.n ? sv('ok') : i + 1)); const c = card(h('h2', null, done ? 'Work is done for today' : 'Work today'), sh, s(done ? 'Well done. Come back tomorrow.' : `Your work: ${WORKS[POSTS[m.p][3]].toLowerCase()}. ${N(each)} after every shift.`)); if (!done) c.append(big('Take me to my hotel', () => A.way(place()), 'walk')); b.append(c); if (m.p === POSTS.length - 1) b.append(s('You also get 5% when a player books a room in your hotel.')); b.append(tiles()); }
    function start(b, ok) { const back = ok && S.me.sh > 0; b.append(card(h('h2', null, back ? 'Welcome back' : 'Work in a hotel'), s(back ? `You are still ${title()}. Pick a hotel and go on.` : `Start as a Cleaner with ${N(POSTS[0][2])} a day. Climb up to Hotel Manager: ${N(POSTS[9][2])} a day.`))); if (!ok) b.append(big('Sign in to start', A.signIn)); else b.append(h('h3', null, 'Apply here'), hotels());
      if (!back) b.append(h('h3', null, 'How it goes'), list([row(nb(1, 'h'), 'Apply', 'Everybody can start. No letter.'), row(nb(2, 'h'), 'Work 4 shifts a day', 'You are paid after every shift.'), row(nb(3, 'h'), 'Move up', 'Cleaner, porter, waiter, clerk, receptionist, manager.')])); b.append(tiles()); }
    const road = b => { const k = post(), on = S.me && (S.me.on || S.me.sh); b.append(s('Pay for a full day of 4 shifts.'), list(POSTS.map(([n, sh, p, w], i) => { const me = on && i === k, d = on && i < k; return row(nb(d ? sv('ok') : i + 1, d ? 'd' : me ? 'h' : ''), n, me ? 'You are here' : i ? `After ${sh} shifts · ${WORKS[w].toLowerCase()}` : WORKS[w], h('span', 'mn', N(p)), me ? 'h' : ''); }))); };
    const team = b => b.append(s(`${NAMES[S.me.h]}`), list(S.me.crew.map(q => row(nb(nice(q.n)[0].toUpperCase(), q.on ? 'on' : ''), nice(q.n) + (q.n === A.name() ? ' (you)' : ''), POSTS[q.p][0], h('span', 's', q.on ? 'Online' : ''), q.n === A.name() ? 'h' : ''))));
    const move = b => { b.append(s('You can move any time. Your post stays the same.'), hotels()); if (mine() >= 0) b.append(S.sure ? card(h('h2', null, 'Leave the hotel?'), s('Your post is kept if you come back.'), big('No, I stay', () => { S.sure = 0; go('move'); }, '', 'q'), big('Yes, leave', () => { S.sure = 0; A.quit(); go(''); }, '', 'r')) : big('Leave the hotel', () => { S.sure = 1; go('move'); }, '', 'q')); };
    const help = b => { for (const [t, x] of [['How do I start?', 'Apply at a hotel, go there and press the button at the staff board in the lobby.'], ['How do I get paid?', 'After every shift. You can work 4 shifts a day.'], ['How do I move up?', 'Every shift counts. When you have enough, the next post comes by itself.'], ['What if I make a mistake?', 'You are still paid, but less. The lowest is 60%.'], ['What about Eko Grand?', `It takes a ${POSTS[GRAND][0]} and above, and pays 50% more.`]]) { const p = s(x); p.style.marginTop = '1.2cqw'; b.append(card(h('h2', null, t), p)); } };
    const PAGES = { road: ['Posts and pay', road], team: ['Workmates', team], move: ['Hotels', move], help: ['Help', help] };
    return (p, frame) => { if (!document.getElementById('bkCss')) { const e = document.createElement('style'); e.id = 'bkCss'; e.textContent = CSS; document.head.append(e); } const in1 = A.signed(), on1 = in1 && S.me && S.me.on; if (!on1 && p !== 'road' && p !== 'help') p = ''; if (p !== 'move') S.sure = 0;
      const P = PAGES[p], b = frame(P ? P[0] : 'Hotel Job', !!P), v = b.parentNode; v.classList.add('bk'); v.style.setProperty('--ac', '#7a2636'); if (in1 && !S.me) return b.append(s('Loading…')); if (P) P[1](b); else if (on1) home(b); else start(b, in1); for (const q of b.querySelectorAll('.lg')) if (!q.closest('.bkm')) q.style.background = '#7a2636'; }; }
  return { S, W, view, on, at, bed, leave, spot, dirt, guide, tick, goal, stop, label, title, place, left, prog, atWork, dayPay, get me() { return S.me; } };
}
