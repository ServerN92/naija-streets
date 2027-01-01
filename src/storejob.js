/* ================= WORK IN A FURNITURE STORE =================
   Eight posts from Cleaner to Store Manager. The server (server/src/storejob.js) keeps the posts, the shifts, the pay and the
   commission; here are the Store Job app, the work of every post, the words of the customers (createStoreJob) and the people and
   things in the store itself (createStoreFloor). The numbers are the server's own (storejob.test.js compares them). */
export const POSTS = [['Cleaner', 0, 3e5, 'clean', 0], ['Stock Assistant', 4, 4.5e5, 'stock', 0], ['Receptionist', 10, 7e5, 'greet', 0], ['Cashier', 17, 1.1e6, 'till', 0],
  ['Salesperson', 26, 1.8e6, 'sell', .01], ['Senior Salesperson', 37, 2.8e6, 'sell', .015], ['Assistant Manager', 50, 4.5e6, 'check', 0], ['Store Manager', 65, 8e6, 'solve', 0]];
export const NAMES = ['NAIJA HOME'], PER_DAY = 4, CAP = 2e5, SUIT = 2;   // SUIT: from this post on you wear the sales suit
export const WORKS = { clean: 'Clean the floor, then wipe 3 pieces', stock: 'Put 4 new pieces in their place', greet: 'Help 5 customers at the front desk', till: 'Take the money of 5 customers', sell: 'Sell furniture to 4 customers', check: 'Check 5 price tags', solve: 'Settle 4 problems' };
const COUNT = { clean: 4, stock: 4, greet: 5, till: 5, sell: 4, check: 5, solve: 4 }, DESK = ['greet', 'till', 'solve'];
const rnd = n => Math.floor(Math.random() * n), pick = a => a[rnd(a.length)], mix = a => { const b = [...a]; for (let i = b.length - 1; i > 0; i--) { const j = rnd(i + 1); [b[i], b[j]] = [b[j], b[i]]; } return b; }, some = (a, n) => mix(a).slice(0, n);
// what a customer says when they want this piece
export const WANT = {
  sofa_grey: 'I want a simple grey sofa for three people.', sofa_cream: 'I want a cream sofa for three people. Everything in my parlour is light.', sofa_emerald: 'I want a green velvet sofa. Something people will talk about.', sofa_navy: 'I want a velvet sofa in dark blue.', sofa_leather: 'I want a real leather sofa, a brown one.', sofa_L: 'My parlour is big. I want one sofa that goes round the corner.', loveseat: 'I want a small pink seat for two, for me and my wife.',
  armchair_royal: 'I want one royal velvet chair, like a king.', armchair_leather: 'I want one black leather chair for my office.', armchair_ankara: 'I want a chair with our own Ankara print.', bean_bag: 'My son wants a soft bag to sit on and play games.',
  coffee_marble: 'I want a low marble table to stand in front of my sofa.', coffee_round: 'I want a round black table for the middle of my parlour.', coffee_wood: 'I want a low table in wood, for my parlour.', side_table: 'I want a very small table, just for my cup beside the chair.',
  tv_55: 'I want a TV, not too big. My parlour is small.', tv_75: 'I want the biggest TV you have, for football!', rug_persian: 'I want a fine Persian rug with patterns.', rug_beige: 'I want a light brown rug for my floor.', rug_grey: 'I want a plain grey rug for my floor.',
  floor_lamp: 'My corner is dark. I want a tall light that stands on the floor.', bookshelf: 'My books are on the floor. I need a place for them.', plant_big: 'I want something green and alive in my house.', standing_ac: 'I want cold air, the strong one that stands in the corner.', standing_fan: 'It is hot, but I have small money. I only need a fan.',
  dining_6: 'We are six in my house. We want to eat together.', dining_4: 'We are four in my house. We want to eat at one table.', sideboard: 'I need something long and low in the dining room, for my plates.', bar_stool: 'I want one tall chair for my kitchen counter.', home_bar: 'I want my own bar at home, with drinks.',
  bed_king: 'I want the biggest bed, with a tall head.', bed_queen: 'I want a bed for two, but not the biggest one.', bed_single: 'I want a bed for one child.', nightstand: 'I want something small beside my bed, with a lamp on it.', wardrobe_2: 'I want a wardrobe for one person. Two doors is enough.', wardrobe_4: 'I have plenty clothes. I want the wide wardrobe with four doors.', dresser: 'I want a table with a mirror, to do my make-up.', desk_set: 'I work from home. I need a table and a chair.',
  fridge: 'I want a big fridge with two doors.', cooker: 'I want to cook with gas.', freezer: 'I sell fish. I need something to freeze plenty of it.', water_dispenser: 'I want cold and hot water to drink, from one machine.', kitchen_island: 'I want a big table in the middle of my kitchen, with stools.',
  piano: 'My daughter plays music. I want a real piano.', pool_table: 'I want a game with balls and sticks for my friends.', aquarium: 'I want to see fish swimming in my parlour.', treadmill: 'I want to run every morning, inside my house.', gaming_setup: 'I want everything for games: screen, chair, all in one corner.' };
// the last question before they pay: [what they say, the good answer, [bad answers]]
const CLOSE = [
  ['"It is too dear. Take half!"', '"I cannot do half, but we bring it to you free."', ['"Take it for half then."', '"If you have no money, go."']],
  ['"How will it get to my house?"', '"We bring it into your house. No delivery fee."', ['"Carry it on your head."', '"That is your problem."']],
  ['"Can I pay with transfer?"', '"Yes. Cash, POS or transfer, all at the till."', ['"Send it to my own account."', '"Only cash. Hurry up."']],
  ['"Will it enter my room?"', '"Let us check the size before you pay."', ['"Just pay first."', '"Break the wall if it does not."']],
  ['"Another shop said it is cheaper there."', '"This is the showroom price, and we bring it free."', ['"Then go there."', '"They are all thieves."']],
  ['"My wife must see it first."', '"Send her a picture. I will wait for you."', ['"Does your wife pay you?"', '"Buy it now or leave."']],
  ['"Is it strong? I have three children."', '"Try it yourself. Touch it and see."', ['"Keep your children outside."', '"I don\'t know."']],
  ['"The one on show looks used."', '"You will get a new one, still in its box."', ['"It is your eyes."', '"Manage it like that."']],
  ['"I am only looking."', '"Take your time. Call me when you need me."', ['"Looking is not free."', '"Then why did you come?"']]];
const TROUBLE = [
  ['"My sofa came with a hole in it!"', 'Say sorry, look at it and bring a new one', ['Tell them to cover it with cloth', 'Say they made the hole']],
  ['"I have waited two days for my bed."', 'Call the driver now and tell them the time', ['Tell them to sleep on the floor', 'Put off your phone']],
  ['"You sent me the blue one. I bought the green one."', 'Check the receipt and change it free', ['Say blue is also fine', 'Charge them again']],
  ['"I paid two times by mistake."', 'Check the till and give back the extra money', ['Keep it and say thank you', 'Say the machine is never wrong']],
  ['Two workers are shouting at each other in front of customers.', 'Take them to the back and hear both of them', ['Shout louder than them', 'Film them for your status']],
  ['A customer forgot her bag on a chair.', 'Keep it safe and call her', ['Look inside for money', 'Throw it outside']],
  ['A child is jumping on the white sofa.', 'Ask the mother kindly to hold the child', ['Shout at the child', 'Jump with the child']],
  ['A worker came late for the third time.', 'Talk to them alone and write it down', ['Insult them in front of everybody', 'Lock them outside']],
  ['"The salesman told me a lower price than the tag."', 'Ask the salesman, then give one honest price', ['Say the customer is lying', 'Make the price higher']],
  ['The light went off while the store is full.', 'Put on the generator and tell people to stand still', ['Close the door and go home', 'Use the dark to hide stock']],
  ['Somebody wants to buy twenty beds for a hotel.', 'Sit down with them and write the full order', ['Say twenty is too many', 'Sell them one and run']],
  ['A heavy wardrobe is not standing well.', 'Move people away and fix it now', ['Leave it till tomorrow', 'Put more things on it']],
  ['"I lost my receipt. I want to return this lamp."', 'Find the sale in the computer with their name', ['Say no receipt, no talk', 'Take the lamp and keep it']]];

// A: what the game gives (see game.js STOJ)
export function createStoreJob(A) {
  const S = { me: null, go: -1, sure: 0 }, N = A.naira, W = { on: false }, TOP = POSTS.length - 1;
  const mine = () => S.me && S.me.on ? S.me.s : -1, post = () => S.me ? S.me.p : 0, left = () => S.me && S.me.on ? Math.max(0, PER_DAY - S.me.n) : PER_DAY, title = () => POSTS[post()][0], label = r => POSTS[r] ? `🛋️ ${POSTS[r][0]}` : '';
  const store = i => A.stores().find(q => q.name === NAMES[i]) || null, dist = i => { const h = store(i), p = A.pos(); return h ? Math.hypot(h.door.x - p.x, h.door.z - p.z) : 1e9; };
  const near = () => NAMES.map((_, i) => i).filter(i => store(i)).sort((a, b) => dist(a) - dist(b))[0] || 0;
  const place = () => { const i = mine() >= 0 ? mine() : near(), h = store(i); return h ? { x: h.door.x, z: h.door.z, name: h.name } : null; };
  const prog = () => { const p = post(), nx = POSTS[p + 1], sh = S.me ? S.me.sh : 0; return { next: nx ? nx[0] : '', from: POSTS[p][1], to: nx ? nx[1] : 0, n: sh - POSTS[p][1], of: nx ? nx[1] - POSTS[p][1] : 0 }; };
  const atWork = () => mine() >= 0 && A.cur() === NAMES[mine()];   // in the store you work in
  const it = id => A.item(id), low = id => it(id).name.replace(/^[A-Z](?=[a-z])/, c => c.toLowerCase()), ids = () => Object.keys(WANT).filter(k => A.has(k));
  const rank = () => { const g = prog(), m = S.me; return { n: `${title()} · ${N(POSTS[post()][2])} a day`, pay: 0, next: g.next, pts: m ? m.sh : 0, of: g.to, from: g.from, by: 'shifts', u: 'shifts', pol: false, set: '' }; };

  // ---------------------------------------------------------------- a shift
  function begin(m) {   // the server said yes
    const k = m.k, n = COUNT[k], G = ids(), L = k === 'sell' ? (m.w || some(G, n)).map(id => ({ id })) : k === 'clean' ? [{ floor: 1 }, ...some(G, n - 1).map(id => ({ id }))] : DESK.includes(k) ? some(G, n).map(id => ({ id, id2: pick(G) })) : some(G, n).map(id => ({ id }));
    Object.assign(W, { on: true, k, n: m.n, i: 0, of: L.length, ok: 0, L, st: 0, sold: 0, carry: '', sent: false, sentT: 0, re: 0, up: 9, q: null, dl: -1, guest: null, asked: new Set(), out: 0, wait: 0 });
    A.toast(`Shift ${m.n} of ${PER_DAY}: ${WORKS[k]}.`, 4); A.changed(); }
  function stop(say) { if (!W.on) return; W.on = false; W.carry = ''; if (W.guest) W.guest.away = 1; W.guest = null; if (say) A.toast(say, 4); A.changed(); }
  function next(good = true) { if (good) { W.ok++; if (W.k === 'sell') W.sold |= 1 << W.i; } W.i++; W.q = null; W.dl = -1; W.st = 0; W.carry = ''; W.wait = 1.2; if (W.i >= W.of) finish(); }
  const report = () => W.up < 3 ? 0 : A.send({ a: 'end', ok: W.ok, of: W.of, ...(W.k === 'sell' ? { s: W.sold } : {}) });
  function finish() { if (W.sent) return; W.sent = true; W.carry = ''; report(); }
  const job = () => W.on && !W.sent ? W.L[W.i] : null, deskWork = () => W.on && !W.sent && DESK.includes(W.k) && atWork();

  // what to do now: where (to), the words over the gold arrow (txt) and, when you stand there, the button (label, act)
  function step() {
    const q = job(); if (!atWork() || !q) return null; const n = q.id ? low(q.id) : '', P = 'piece:' + q.id;
    if (W.k === 'clean') return q.floor ? { to: 'dirt', txt: 'CLEAN HERE' } : { to: P, txt: 'WIPE IT', label: `Wipe the ${n}`, act: () => A.fade(() => { A.beep(); A.toast(pick(['It shines like new!', 'No dust again. Well done.', 'Clean! A customer will like this one.']), 1.8); next(); }) };
    if (W.k === 'stock') return W.st ? { to: P, txt: 'PUT IT HERE', label: `Put the new ${n} here`, act: () => A.fade(() => { A.beep(); A.toast(`The ${n} is in its place.`, 1.8); next(); }) }
      : { to: 'load', txt: 'TAKE THE NEXT BOX', label: `Take the box: ${n}`, act: () => { W.st = 1; W.carry = 'cart'; A.beep(); A.toast(`This is the ${n}. Push it to its place.`, 2.6); } };
    if (W.k === 'check') return { to: P, txt: 'CHECK THE PRICE TAG', label: `Check the tag · ${it(q.id).name}`, act: () => keep(checkNew) };
    const here = W.guest && W.guest.here;
    if (W.k === 'sell') return here ? { to: 'guest', txt: W.st ? 'CLOSE THE SALE' : 'TALK TO THE CUSTOMER', label: 'Talk to the customer', act: () => keep(W.st ? closeNew : sellNew) } : null;
    return { to: 'back', txt: 'STAND BEHIND THE DESK', label: here ? 'Talk to the customer' : 'A customer is coming…', act: () => here ? keep(W.k === 'greet' ? greetNew : W.k === 'till' ? tillNew : solveNew) : A.toast('Stay behind the desk. A customer is coming.', 2) }; }
  // no phone inside the store: the board itself takes you on
  function ask() {
    if (!A.signed()) return A.signIn(); if (!S.me) return A.toast('The line is slow. Try again.', 2.4); const i = near(), b = S.me.sh > 0, row = (name, sub, btn, act) => ({ name, sub, price: 0, btn, act: () => { A.closeMenu(); act(); } });
    A.openMenu('STAFF BOARD', b ? `Welcome back to ${NAMES[i]}. You are still ${title()}.` : `${NAMES[i]} needs workers. You start as a Cleaner and climb to Store Manager.`, [row(b ? 'Come back to work' : 'Work here', `${N(POSTS[post()][2])} a day · ${PER_DAY} shifts · free work clothes`, 'Apply', () => { S.go = i; A.join(i); }), row('Not now', 'You can come back any time', 'Close', () => {})], true); }
  const board = () => { const me = atWork(); return W.on && me ? { label: 'Staff board · you are on shift', act: () => {} } : !me ? { label: 'Staff board · ask for work here', act: ask } : { label: left() > 0 ? `Start work · shift ${PER_DAY - left() + 1} of ${PER_DAY}` : 'Your work is done for today', act: () => left() > 0 ? A.signed() ? A.send({ a: 'start' }) : A.toast('The line is bad. Wait small and try again.', 3) : A.toast('You have worked your four shifts today. Come back tomorrow.', 3) }; };
  // the cleaner has finished a dirty place (n are left)
  function spot(n) { if (!W.on || W.sent || W.k !== 'clean' || W.i) return; W.dl = n; if (n) return A.toast(`${n} dirty place${n > 1 ? 's' : ''} left`, 1.3); A.toast('The floor shines! Now wipe 3 pieces.', 2.6); next(); }
  const dirt = () => { const q = job(); return q && q.floor && atWork() ? W.dl >= 0 ? W.dl : 6 : 0; };

  // the questions
  const keep = f => { if (!W.q) W.q = f(); A.openMenu(...W.q, true); };   // (closed without an answer: the same question again)
  const options = (right, wrong, done, sub = () => '') => mix([right, ...wrong]).map(o => ({ name: o, sub: sub(o), price: 0, btn: 'Choose', act: () => { A.closeMenu(); A.beep(); done(o === right, right); } }));
  const bye = (via, tag) => { if (W.guest) { W.guest.via = via; W.guest.tag = tag; W.guest.away = 1; } W.guest = null; };
  const of = () => `Customer ${W.i + 1} of ${W.of}`, answer = (via, tag) => (good, right) => { A.toast(good ? pick(['Customer: "Thank you very much!"', 'Customer: "You are good at this."', 'Customer: "Well done. I will come again."']) : `Not right. It was: ${right}`, good ? 2.2 : 4); bye(good ? via : '', good ? tag : ''); next(good); };
  const cat = id => it(id).cat, fam = id => id.split('_')[0], price = o => { const id = ids().find(k => it(k).name === o); return id ? N(it(id).price) : ''; };
  function greetNew() { const { id } = job(), other = some(ids().filter(k => cat(k) !== cat(id)), 2); return [of(), `"${WANT[id]} Where is it?"`, options(it(id).name, other.map(k => it(k).name), answer(id), price)]; }
  function tillNew() { const q = job(), two = W.i % 2 && q.id2 !== q.id, a = it(q.id), b = it(q.id2), sum = a.price + (two ? b.price : 0);
    if (two) { const bad = [...new Set([sum + 1e5, sum - 1e5, sum + 1e6])].filter(x => x > 0).slice(0, 2); return [of(), `The customer buys two: ${a.name} (${N(a.price)}) and ${b.name} (${N(b.price)}). How much is it together?`, options(N(sum), mix(bad).map(x => N(x)), answer('', `${N(sum)} paid`))]; }
    const unit = sum < 1e6 ? 1e6 : sum < 1e7 ? 5e6 : 1e7, give = Math.ceil((sum + 1) / unit) * unit, ch = give - sum, bad = [...new Set([ch + 1e5, Math.abs(ch - 1e5) || 2e5, ch + 1e6])].filter(x => x !== ch && x > 0).slice(0, 2);
    return [of(), `${a.name}: ${N(sum)}. The customer gives you ${N(give)}. How much do you give back?`, options(N(ch), bad.map(x => N(x)), answer('', `${N(sum)} paid`))]; }
  function solveNew() { let i; do i = rnd(TROUBLE.length); while (W.asked.has(i)); W.asked.add(i); const [q, r, w] = TROUBLE[i]; return [`Problem ${W.i + 1} of ${W.of}`, q, options(r, w, answer(''))]; }
  function sellNew() { const { id } = job(), p = it(id).price, unit = p < 1e6 ? 1e5 : p < 1e7 ? 5e5 : 1e6, have = Math.ceil(p * 1.08 / unit) * unit, dear = ids().filter(k => k !== id && fam(k) === fam(id) && it(k).price > have), rest = mix(ids().filter(k => cat(k) !== cat(id))), wrong = [...(dear.length ? [pick(dear)] : []), ...rest].slice(0, 2);
    return [of(), `"${WANT[id]} I have ${N(have)}." What do you show them?`, options(it(id).name, wrong.map(k => it(k).name), (good, right) => { if (!good) { A.toast(`Customer: "That is not what I asked for." It was: ${right}`, 4); bye(''); return next(false); } W.st = 1; W.q = null; if (W.guest) { W.guest.here = false; W.guest.to = 'piece:' + id; } A.toast(`Customer: "Show me." Go with them to the ${low(id)}.`, 3); }, price)]; }
  function closeNew() { const { id } = job(); let i; do i = rnd(CLOSE.length); while (W.asked.has(i)); W.asked.add(i); const [q, r, w] = CLOSE[i];
    return [`${it(id).name} · ${N(it(id).price)}`, q, options(r, w, (good, right) => { const c = good ? com(id) : 0; A.toast(good ? `Sold! 🎉 Your part: ${N(c)}, paid at the end of the shift.` : `The customer goes away. Better: ${right}`, good ? 3.4 : 4); bye(good ? 'desk' : '', good ? 'SOLD' : ''); next(good); })]; }
  const com = id => Math.round(Math.min(CAP, it(id).price * POSTS[post()][4]) / 100) * 100;
  function checkNew() { const { id } = job(), p = it(id).price, bad = Math.random() < .5, s = String(p), list = bad ? pick([p * 10, Math.round(p * 1.2 / 5e4) * 5e4, Math.round(p * .8 / 5e4) * 5e4, s.length > 2 && s[0] !== s[1] && s[1] !== '0' ? +(s[1] + s[0] + s.slice(2)) : p + 5e5].filter(x => x !== p)) : p;
    const end = good => () => { A.closeMenu(); A.beep(); A.toast(good ? bad ? 'Right. The tag is changed now.' : 'Right. The tag is correct.' : bad ? 'Look well: the two prices were not the same.' : 'That tag was correct.', 2.8); next(good); };
    return [`${it(id).name} · tag ${W.i + 1} of ${W.of}`, `The tag says ${N(p)}. Your price list says ${N(list)}.`, [{ name: 'The tag is right', sub: 'Leave it', price: 0, btn: 'Choose', act: end(!bad) }, { name: 'Change the tag', sub: 'The prices are not the same', price: 0, btn: 'Choose', act: end(bad) }]]; }

  function tick(dt) {
    W.up = A.signed() ? Math.min(9, (W.up || 0) + dt) : 0; if (!W.on) return; if (!atWork()) { if ((W.out += dt) > 2) { A.send({ a: 'stop' }); stop('You left the store. This shift is not paid.'); } return; } W.out = 0;
    if (W.sent && W.sentT > 4 && W.up >= 3 && (W.re += dt) > 5) { W.re = 0; report(); }   // the line dropped: ask for the pay again
    if (W.sent && (W.sentT += dt) > 240) return stop('The line is bad. Your shift was not saved.');
    if (job() && !W.guest && (W.k === 'sell' || DESK.includes(W.k)) && (W.wait -= dt) <= 0) W.guest = A.guest(W.k === 'sell' ? 'hall' : 'desk'); }

  // the card at the top of the screen
  function goal() {
    const m = S.me; if (!A.cur()) return null; if (!m || !m.on) return { id: 'store_a', ic: 'cash', tag: 'Store Job', t: 'Apply here: read the STAFF BOARD', calm: true };
    const G = prog(), b = { id: 'store', ic: 'cash', tag: G.next ? `Next: ${G.next}` : POSTS[TOP][0], ...(G.of ? { n: G.n, of: G.of, m: `${G.n} of ${G.of}` } : {}) };
    if (!atWork()) return { ...b, id: 'store_x', t: `You work at ${NAMES[m.s]}`, quiet: true }; if (!W.on) return left() > 0 ? { ...b, t: `Go to the staff board · shift ${m.n + 1} of ${PER_DAY}` } : { ...b, id: 'store_d', t: 'Today is done. Come back tomorrow', quiet: true };
    const q = job(), c = { ...b, id: `store_w${W.i}${W.st}`, n: W.i, of: W.of, m: `${W.i} of ${W.of}`, tag: `Shift ${W.n} of ${PER_DAY} · ${title()}` }; if (!q) return { ...c, t: W.sentT > 6 ? 'The line is slow. Wait here for your pay' : 'Well done. Your pay is coming' }; const n = q.id ? low(q.id) : '';
    return { ...c, t: W.k === 'clean' ? q.floor ? `Clean the floor · ${A.dirtLeft()} left` : `Wipe the ${n}` : W.k === 'stock' ? W.st ? `Push the ${n} to its place` : 'Take the next box by the door' : W.k === 'check' ? `Check the price tag: ${n}` : W.k === 'sell' ? W.st ? `Go with the customer to the ${n}` : W.guest && W.guest.here ? 'Ask the customer what they want' : 'A customer is coming in' : W.k === 'solve' ? 'Stand behind the desk and settle the problem' : W.k === 'till' ? 'Stand behind the desk and take the money' : 'Stand behind the desk and help the customer' }; }

  function on(m) {
    if (m.t === 'stome') { S.me = m.m; A.changed(); return; }
    if (m.t === 'stoshift') return begin(m);
    if (m.t === 'stowait') { setTimeout(() => { if (W.on && W.sent) report(); }, m.ms + 400); return; }
    if (m.t === 'stoshare') { A.toast(`🛋️ ${m.n} bought furniture in your store. ${N(m.x)} for you.`, 4); return; }
    if (m.t === 'stopaid') { stop(); A.paid(m); A.toast(`🛋️ Shift ${m.n} of ${PER_DAY} done. ${N(m.pay)} paid${m.com ? ` and ${N(m.com)} for what you sold` : ''}.${m.ok < m.of ? ` ${m.ok} of ${m.of} right.` : ''}${m.n >= PER_DAY ? ' Your day is finished. See you tomorrow.' : ''}`, 4.6); if (m.up) A.promoted(m.up, POSTS[m.p][2]); return; }
    if (m.t === 'ok' && S.go >= 0) { S.go = -1; A.hired(m.m, place()); return; }
    if (m.t === 'err') { S.go = -1; stop(); A.toast(m.m, 3.8); A.changed(); } else if (m.t === 'ok') A.toast(m.m, 3.6); }

  // ---------------------------------------------------------------- the Store Job app (the look of Bank Job and Hotel Job)
  function view(T) {
    const AC = '#1f4d3a', { h, btn } = T, { CSS, IC } = A.ui, go = p => T.open(p), sv = k => { const d = h('span'); d.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true">${IC[k]}</svg>`; return d.firstChild; }, ic = k => { const i = h('i'); i.append(sv(k)); return i; };
    const s = t => h('p', 's', t), card = (...k) => h('div', 'c', ...k), big = (t, f, k, c = '') => btn('go ' + c, [k ? sv(k) : null, t], f), list = L => h('div', 'l', ...L), tile = (k, t, x, f) => btn('t', [ic(k), h('b', null, t), h('span', '', x)], f, `${t}: ${x}`), row = (a, t, x, e, c = '') => h('div', 'r ' + c, a, h('div', null, h('b', null, t), x ? h('span', 's', x) : null), e), nb = (x, c = '') => h('span', 'nb ' + c, x), nice = n => String(n || '').replace(/_/g, ' ');
    const km = d => d < 950 ? `${Math.round(d / 10) * 10} m` : `${(d / 1000).toFixed(1)} km`, pc = p => `${POSTS[p][4] * 100}%`;
    const stores = () => list(NAMES.map((_, i) => i).filter(i => store(i)).sort((a, b) => dist(a) - dist(b)).map(i => { const me = mine() === i; return row(h('span', 'lg', NAMES[i][0]), NAMES[i], me ? 'You work here' : `${km(dist(i))} away`, btn('pb', [me ? 'Go' : mine() >= 0 ? 'Move' : 'Apply'], () => { if (me) return A.way(place()); S.go = i; A.join(i); }, NAMES[i]), me ? 'h' : ''); }));
    const tiles = () => h('div', 'g', tile('stairs', 'Posts and pay', `${POSTS.length} posts to climb`, () => go('road')), ...(mine() >= 0 ? [tile('team', 'Workmates', `${S.me.crew.length} in your store`, () => go('team')), tile('bank', 'My store', 'Move or leave', () => go('move'))] : []), tile('help', 'Help', 'How it works', () => go('help')));
    function home(b) { const m = S.me, G = prog(), each = POSTS[m.p][2] / PER_DAY, done = m.n >= PER_DAY, my = h('div', 'c bkm', h('div', 'pl', h('span', 'lg', NAMES[m.s][0]), NAMES[m.s]), h('h2', null, title()), h('div', 'pay', N(POSTS[m.p][2]), h('span', null, 'a day')));
      if (G.next) { const i = h('i'); i.style.width = Math.max(3, Math.round(100 * G.n / G.of)) + '%'; my.append(h('div', 'br', i), h('div', 'nx', h('b', null, `Next: ${G.next}`), h('span', null, `${G.to - m.sh} more shift${G.to - m.sh === 1 ? '' : 's'}`))); } b.append(my);
      const sh = h('div', 'sh'); for (let i = 0; i < PER_DAY; i++) sh.append(h('i', i < m.n ? 'd' : i === m.n ? 'n' : '', i < m.n ? sv('ok') : i + 1)); const c = card(h('h2', null, done ? 'Work is done for today' : 'Work today'), sh, s(done ? 'Well done. Come back tomorrow.' : `Your work: ${WORKS[POSTS[m.p][3]].toLowerCase()}. ${N(each)} after every shift.`)); if (!done) c.append(big('Take me to my store', () => A.way(place()), 'walk')); b.append(c);
      if (POSTS[m.p][4]) b.append(s(`You also get ${pc(m.p)} of every piece you sell, and 3% when a player buys while you work.`)); if (m.p === TOP) b.append(s('You also get 5% when a player buys furniture in your store.')); if (m.com) b.append(s(`From sales so far: ${N(m.com)}.`)); b.append(tiles()); }
    function start(b, ok) { const back = ok && S.me.sh > 0; b.append(card(h('h2', null, back ? 'Welcome back' : 'Work in a furniture store'), s(back ? `You are still ${title()}. Pick a store and go on.` : `Start as a Cleaner with ${N(POSTS[0][2])} a day. Climb up to Store Manager: ${N(POSTS[TOP][2])} a day.`))); if (!ok) b.append(big('Sign in to start', A.signIn)); else b.append(h('h3', null, 'Apply here'), stores());
      if (!back) b.append(h('h3', null, 'How it goes'), list([row(nb(1, 'h'), 'Apply', 'Women and men. No letter.'), row(nb(2, 'h'), 'Work 4 shifts a day', 'You are paid after every shift. Your work clothes are free.'), row(nb(3, 'h'), 'Move up', 'Cleaner, receptionist, cashier, salesperson, manager.')])); b.append(tiles()); }
    const road = b => { const k = post(), on = S.me && (S.me.on || S.me.sh); b.append(s('Pay for a full day of 4 shifts.'), list(POSTS.map(([n, sh, p, w, c], i) => { const me = on && i === k, d = on && i < k; return row(nb(d ? sv('ok') : i + 1, d ? 'd' : me ? 'h' : ''), n, (me ? 'You are here' : i ? `After ${sh} shifts · ${WORKS[w].toLowerCase()}` : WORKS[w]) + (c ? ` · and ${pc(i)} of every sale` : ''), h('span', 'mn', N(p)), me ? 'h' : ''); }))); };
    const team = b => b.append(s(`${NAMES[S.me.s]}`), list(S.me.crew.map(q => row(nb(nice(q.n)[0].toUpperCase(), q.on ? 'on' : ''), nice(q.n) + (q.n === A.name() ? ' (you)' : ''), POSTS[q.p][0], h('span', 's', q.on ? 'Online' : ''), q.n === A.name() ? 'h' : ''))));
    const move = b => { b.append(s('Your post stays the same wherever you work.'), stores()); if (mine() >= 0) b.append(S.sure ? card(h('h2', null, 'Leave the store?'), s('Your post is kept if you come back.'), big('No, I stay', () => { S.sure = 0; go('move'); }, '', 'q'), big('Yes, leave', () => { S.sure = 0; A.quit(); go(''); }, '', 'r')) : big('Leave the store', () => { S.sure = 1; go('move'); }, '', 'q')); };
    const help = b => { for (const [t, x] of [['How do I start?', 'Apply here, go to the store and press the button at the staff board by the door.'], ['How do I get paid?', 'After every shift. You can work 4 shifts a day.'], ['What about my clothes?', 'The uniform goes into your wardrobe by itself, and the sales suit when you become a Receptionist. You can wear them anywhere.'], ['How do I move up?', 'Every shift counts. When you have enough, the next post comes by itself.'], ['How do I earn from sales?', `A Salesperson gets ${pc(4)} of every piece sold, a Senior Salesperson ${pc(5)}. Never more than ${N(CAP)} for one piece.`], ['What if I make a mistake?', 'You are still paid, but less. The lowest is 60%.']]) { const p = s(x); p.style.marginTop = '1.2cqw'; b.append(card(h('h2', null, t), p)); } };
    const PAGES = { road: ['Posts and pay', road], team: ['Workmates', team], move: ['My store', move], help: ['Help', help] };
    return (p, frame) => { if (!document.getElementById('bkCss')) { const e = document.createElement('style'); e.id = 'bkCss'; e.textContent = CSS; document.head.append(e); } const in1 = A.signed(), on1 = in1 && S.me && S.me.on; if (!on1 && p !== 'road' && p !== 'help') p = ''; if (p !== 'move') S.sure = 0;
      const P = PAGES[p], b = frame(P ? P[0] : 'Store Job', !!P), v = b.parentNode; v.classList.add('bk'); v.style.setProperty('--ac', AC); if (in1 && !S.me) return b.append(s('Loading…')); if (P) P[1](b); else if (on1) home(b); else start(b, in1); for (const q of b.querySelectorAll('.lg')) if (!q.closest('.bkm')) q.style.background = AC; }; }
  return { S, W, view, on, step, board, spot, dirt, deskWork, tick, goal, stop, label, title, place, left, prog, rank, atWork, done: () => left() <= 0, get me() { return S.me; } };
}

/* ---------------- the store itself: the staff board, the boxes that came, the customers who walk in, look and buy, and the staff.
   G: what the game gives. body, step, path, put, tag, board, prop are the hotel's own (game.js), so people walk the same way here. */
const FIT = { m: ['senator', 'ankara', 'polo', 'kaftan', 'tee_jeans'], f: ['ankara', 'gown', 'jeans', 'iro_buba', 'jumpsuit'] };
export function createStoreFloor(G, job) {
  const { THREE } = G, F = { by: {}, prop: null, kind: '' }, box = (g, m, x, y, z, w, h, d, r = 0) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, y + h / 2, z); o.rotation.y = r; o.castShadow = o.receiveShadow = true; g.add(o); return o; };
  const mat = (c, r = .9, m = 0) => new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: m }); let CB = null, TP = null; const carton = () => CB || (CB = mat('#a97c4f')), tape = () => TP || (TP = mat('#d8c39a', .7));
  const parcel = (g, x, y, z, w, h, d, r) => { box(g, carton(), x, y, z, w, h, d, r); box(g, tape(), x, y + .002, z, w * .14, h + .002, d + .006, r); };
  function pile() { const g = new THREE.Group(); parcel(g, 0, 0, 0, 1.0, .62, .6, 0); parcel(g, -.12, .622, .02, .62, .42, .46, .12); parcel(g, .78, 0, .04, .48, .46, .46, -.1); return g; }
  function cart() { const g = new THREE.Group(), st = mat('#8b9096', .45, .5), dk = mat('#1b1c1f', .7); box(g, st, 0, .14, 0, .62, .04, .96); for (const x of [-.24, .24]) for (const z of [-.38, .38]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(.06, .06, .035, 16).rotateZ(Math.PI / 2), dk); w.position.set(x, .06, z); w.castShadow = true; g.add(w); }
    for (const x of [-.27, .27]) box(g, st, x, .16, -.45, .03, .86, .03); box(g, st, 0, 1, -.45, .57, .03, .03); parcel(g, 0, .18, .06, .52, .5, .72, 0); parcel(g, .02, .682, .06, .38, .26, .46, .1); return g; }
  const solid = (R, x, z, hw, hd) => { const q = R.grid; for (let j = Math.floor((z - hd - q.z0) / q.CS); j <= Math.floor((z + hd - q.z0) / q.CS); j++) for (let i = Math.floor((x - hw - q.x0) / q.CS); i <= Math.floor((x + hw - q.x0) / q.CS); i++) if (i >= 0 && j >= 0 && i < q.gw && j < q.gd) q.grid[j * q.gw + i] = 1; };
  const here = () => { const R = G.room(); return R && R.store ? R : null; };

  // once the furniture stands in the room
  function setup(R, items) {
    if (R.store) return; for (const q of items) F.by[q.id] = q; const M = R.marks, near = (x, z) => R.nearFree(x, z), h = { L: [], spots: {} }, lite = G.lite();
    const B = { x: 4.6, z: 12.35, yaw: Math.PI }; G.board(R, B); const pl = pile(); pl.position.set(-2.15, 0, 12.3); R.scene.add(pl); solid(R, -2, 12.3, .75, .32);
    Object.assign(h, { door: near(M.door.x, M.door.z - .9), desk: near(M.till.x, M.till.z), back: near(M.staff_1.x - 1.1, M.staff_1.z), face: Math.atan2(M.staff_1.x - M.till.x, M.staff_1.z - M.till.z), hall: near(.4, 7.4), load: near(-2, 11.3), board: near(B.x, B.z - .9) });
    for (const k in M) { const id = k.slice(5), q = F.by[id]; if (!k.startsWith('slot_') || !q) continue; const r = M[k].yaw || 0, e = (q.kind === 'rug' ? .3 : q.d / 2) + .55; h.spots[id] = { ...near(M[k].x + Math.sin(r) * e, M[k].z + Math.cos(r) * e), face: r + Math.PI }; }
    R.store = h;
    // on shift nobody buys: the tags of the pieces are quiet, and one button follows the work
    for (const s of R.spots) if (typeof s.label === 'string' && s.label.startsWith('Buy ')) { const r = s.r; Object.defineProperty(s, 'r', { get: () => job.W.on && job.atWork() ? 0 : r }); }
    for (const s of R.spots) if (s.x === M.till.x && s.z === M.till.z) { const l = s.label, a = s.act; s.label = () => job.deskWork() ? 'Go behind the desk' : l; s.act = () => job.deskWork() ? behind(h, M) : a(); }
    R.spot(h.board, () => job.board().label, () => job.board().act(), 1.5);
    const w = R.spot({ x: 0, z: 0 }, () => { const q = job.step(); return q && q.label || ''; }, () => { const q = job.step(); if (q && q.act) q.act(); }, 1.6), at = () => { const q = job.step(); return q && q.label ? pos(h, q.to) : null; };
    Object.defineProperties(w, { x: { get: () => (at() || { x: 1e6 }).x }, z: { get: () => (at() || { z: 1e6 }).z }, r: { get: () => at() ? 1.7 : 0 } });
    for (let i = 0; i < (lite ? 2 : 4); i++) h.L.push({ k: 'guest', f: (i + 1) % 2, st: 'out', t: 1.5 + i * 6 });
    const ids = Object.keys(h.spots), stop = () => h.spots[pick(ids)]; h.L.push({ k: 'round', f: 1, fit: ['storesuit'], t: 2, sp: .95, stops: [h.hall, stop(), h.desk, stop()] }); if (!lite) h.L.push({ k: 'round', f: 0, fit: ['store'], t: 4, sp: 1.1, stops: [h.load, stop(), stop(), h.hall] });
    const tk = R.tick; R.tick = dt => { if (tk) tk(dt); people(R, Math.min(dt, .1)); }; }
  const behind = (h, M) => G.fade(() => { Object.assign(G.player, { x: h.back.x, z: h.back.z, speed: 0, yaw: Math.atan2(M.till.x - h.back.x, M.till.z - h.back.z) }); G.cam.yaw = G.player.yaw; });
  const pos = (h, to) => to === 'guest' ? h.gs : to.startsWith('piece:') ? h.spots[to.slice(6)] : h[to];

  // where the gold trail leads. undefined = this is not a store; null = nothing to show
  function guide() {
    const R = here(); if (!R || !job.me || !job.me.on || !job.atWork()) return undefined; const h = R.store; if (!job.W.on) return job.left() > 0 ? { m: h.board, txt: 'STAFF BOARD · START WORK' } : null; const q = job.step(); if (!q) return null;
    const d = p => Math.hypot(p.x - G.player.x, p.z - G.player.z), m = q.to === 'dirt' ? G.tidy().busy() ? null : G.tidy().spots().map(([x, z]) => ({ x, z })).sort((a, b) => d(a) - d(b))[0] : pos(h, q.to); return m && d(m) > (q.to === 'back' ? 1.2 : 0) ? { m, txt: q.txt } : null; }
  // the dirt of the cleaner's shift, for src/tidy.js
  const dirtKey = () => { const R = here(), n = R ? job.dirt() : 0; return n ? { key: `store:${job.W.n}`, R, mode: 'store', n } : null; };
  const dirtLeft = () => { const w = dirtKey(), T = G.tidy(); return w ? T.key() === w.key && T.mode() === 'store' ? T.left() : w.n : 0; };

  function drop(R, g) { if (g.b) { g.b.mixer.stopAllAction(); g.b.root.removeFromParent(); const i = R.folk.indexOf(g.b); if (i >= 0) R.folk.splice(i, 1); } G.tag(R, g, ''); R.store.L = R.store.L.filter(q => q !== g); }
  const turn = (g, y, dt) => { const r = g.b.root.rotation; r.y = G.lerpA(r.y, y, Math.min(1, dt * 6)); };
  function people(R, dt) {
    const h = R.store, at = g => g.b.root.position, go = (g, to) => { g.way = G.path(R, at(g), to); }, ids = Object.keys(h.spots), real = G.real(); let rn = 0;
    for (const g of [...h.L]) {
      if (g.k === 'round' && g.b) { const off = ++rn > 1 && real >= rn * 2; if (g.off !== off) { g.off = off; g.b.root.visible = !off; } if (off) continue; }   // real workers take the place of the game's own
      if (!g.b) { if ((g.t -= dt) > 0) continue; g.b = G.body(R, g.f, g.fit || FIT[g.f ? 'f' : 'm'], false); if (!g.b) { g.t = 2; continue; } if (g.k === 'round') { G.put(g, g.stops[0]); g.i = 0; g.w = 3; } else if (g.k === 'guest') g.b.root.visible = false; g.t = 0; }
      if (g.tag) { g.tag.userData.t += dt; const k = g.tag.userData.t, p = at(g); g.tag.position.set(p.x, 2 + k * .12, p.z); g.tag.material.opacity = Math.max(0, Math.min(1, 3.4 - k)); if (k > 3.4) G.tag(R, g, ''); }
      if (g.k === 'round') { if (G.step(g, dt, g.sp) && (g.w -= dt) <= 0) { g.i = (g.i + 1) % g.stops.length; go(g, g.stops[g.i]); g.w = 4 + Math.random() * 7; } continue; }
      if (g.k === 'call') { caller(R, g, dt, go, at); continue; }
      // a customer of the game: in by the door, looks at one to three pieces, some buy, out again
      if (g.st === 'out') { if ((g.t -= dt) > 0) continue; if (real >= 8 && h.L.some(q => q.k === 'guest' && q !== g && q.st !== 'out')) { g.t = 4; continue; } G.put(g, h.door); g.n = 1 + rnd(3); g.id = pick(ids); go(g, h.spots[g.id]); g.st = 'see'; g.t = 4 + Math.random() * 5; }
      if (!G.step(g, dt)) continue;
      if (g.st === 'see') { turn(g, h.spots[g.id].face, dt); if ((g.t -= dt) > 0) continue; if (--g.n > 0) { g.id = pick(ids); go(g, h.spots[g.id]); g.t = 4 + Math.random() * 5; } else if (Math.random() < .55 && !h.busy && !job.deskWork()) { h.busy = g; go(g, h.desk); g.st = 'pay'; g.t = 5; g.told = 0; } else { go(g, h.door); g.st = 'leave'; } }
      else if (g.st === 'pay') { turn(g, h.face, dt); g.t -= dt; if (!g.told && g.t < 3.4) { g.told = 1; const q = F.by[g.id]; G.tag(R, g, `${q.name} · ${G.naira(q.price)}`); } if (g.t <= 0) { h.busy = null; go(g, h.door); g.st = 'leave'; } }
      else { g.b.root.visible = false; g.st = 'out'; g.t = 6 + Math.random() * 16; } } }
  // the customer of your shift: to the desk or to the middle of the store; with you to the piece; then to the till or out
  function caller(R, g, dt, go, at) { const h = R.store, o = g.o;
    if (!g.st) { G.put(g, h.door); g.to = h[o.where]; go(g, g.to); g.st = 'come'; }
    if (o.to && !o.away) { g.to = h.spots[o.to.slice(6)] || g.to; o.to = ''; go(g, g.to); g.st = 'come'; }
    if (o.away && g.st !== 'go' && g.st !== 'see') { o.here = false; if (o.tag) G.tag(R, g, o.tag); const v = o.via === 'desk' ? h.desk : h.spots[o.via]; g.face = o.via === 'desk' ? h.face : v && v.face; if (v) { go(g, v); g.st = 'see'; g.t = 3.5; } else { go(g, h.door); g.st = 'go'; } }
    const end = G.step(g, dt, 1.4); if (!end) return;
    if (g.st === 'come') { g.st = 'stay'; o.here = true; h.gs = { x: at(g).x, z: at(g).z }; G.beep(); }
    else if (g.st === 'stay') turn(g, o.where === 'desk' ? h.face : Math.atan2(G.player.x - at(g).x, G.player.z - at(g).z), dt);
    else if (g.st === 'see') { turn(g, g.face, dt); if ((g.t -= dt) <= 0) { go(g, h.door); g.st = 'go'; } } else if (g.st === 'go') drop(R, g); }
  function guest(where) { const R = here(); if (!R) return null; const h = R.store, o = { here: false, away: 0, where, to: '', via: '', tag: '' };
    if (where === 'desk') for (const g of h.L) if (g.k === 'guest' && g.st === 'pay') { g.way = g.b ? G.path(R, g.b.root.position, h.door) : []; g.st = 'leave'; h.busy = null; }   // the desk is yours now
    h.L.push({ k: 'call', o, f: Math.random() < .55 ? 1 : 0, t: .3 }); return o; }
  // the trolley you push
  function tick() { const R = here(), c = R && job.W.on ? job.W.carry : ''; if (c !== F.kind) { if (F.prop) F.prop.removeFromParent(); F.kind = c; F.prop = c ? cart() : null; } if (!F.prop) return; if (F.prop.parent !== R.scene) R.scene.add(F.prop); const p = G.player; G.prop(F.prop, false, p.x, p.z, p.yaw, p.speed > .1); }
  return { setup, guide, dirtKey, dirtLeft, guest, tick, item: id => F.by[id] || { id, name: id.replace(/_/g, ' '), price: 0, cat: '' }, has: id => { const R = here(); return !!(R && R.store.spots[id]); } };
}
