/* ================= THE BANKER'S CAREER, ON THE PAGE =================
   Twenty bank branches in Lagos, fifteen posts from Office Assistant to Branch Manager, then the Central Bank from Clerk to
   Governor. The server (server/src/banker.js, cbn.js) keeps the desks, the shifts and the pay; here are the places, the words
   of the Bank Job app and the card that tells old players about it. The numbers are the server's own (banker.test.js compares them). */
export const POSTS = [['Office Assistant', 0, 4e5], ['Customer Greeter', 4, 5e5], ['Trainee Teller', 8, 6.5e5], ['Teller', 12, 8.5e5], ['Senior Teller', 16, 1.1e6], ['Head Teller', 20, 1.4e6],
  ['Customer Service Officer', 26, 1.8e6], ['Account Officer', 32, 2.3e6], ['Loan Officer', 38, 3e6], ['Marketing Officer', 44, 4e6], ['Cash Officer', 50, 5.2e6], ['Operations Officer', 58, 6.8e6],
  ['Head of Operations', 66, 9e6], ['Assistant Manager', 74, 12e6], ['Branch Manager', 84, 16e6]];
export const CBN_POSTS = [['Clerk', 0, 30e6], ['Officer', 8, 50e6], ['Senior Officer', 20, 80e6], ['Manager', 36, 130e6], ['Assistant Director', 56, 220e6], ['Director', 80, 400e6], ['Deputy Governor', 120, 900e6], ['Governor', 180, 5e9]];
export const OUT = 100, PER_DAY = 4, MAIN = [6, 7, 10, 12], HALL = 15, UP = 35, BONUS = 2e5;
// fifty workers in a branch, a hundred in the four main branches: fifteen desks in the hall, the others upstairs, 35 to a floor
export const desksOf = b => MAIN.includes(b) ? 100 : 50, floorOf = d => d <= HALL ? 0 : 1 + Math.floor((d - HALL - 1) / UP), seatOf = d => d <= HALL ? d : (d - HALL - 1) % UP + 1;
// the Central Bank: five blocks of twenty-four desks, a floor each (server/src/cbn.js counts the same way): name, floor, the colour of its partitions, what it does
export const CB = { per: 24, blocks: [['Currency Operations', 8, '#2f6b4c', 'Prints, counts and sends out the naira'], ['Banking Supervision', 9, '#2b5784', 'Checks that every bank keeps the rules'], ['Payments System', 10, '#7a4a2c', 'Transfers, cards and POS across Nigeria'], ['Monetary Policy', 11, '#6a3550', 'Watches prices and sets interest rates'], ['Trade and Exchange', 12, '#3d6f73', 'Dollars, pounds and trade with the world']] };
export const cbBlock = k => Math.floor((k - 1) / CB.per), cbSeat = k => (k - 1) % CB.per + 1, cbName = b => `Block ${'ABCDE'[b]}`, cbFloor = b => CB.blocks[b][1];
// the four brands, and every branch: its name (the number is the server's), where the building stands
export const BRANDS = { gidi: ['GIDI BANK', '#0f8a4a', '#ffffff'], zobo: ['ZOBO BANK', '#9b1f4f', '#ffffff'], agege: ['AGEGE TRUST BANK', '#b96a00', '#ffffff'], lagoon: ['LAGOON TRUST BANK', '#14508f', '#ffffff'] };
// (x, z: the middle of its plot, bankyard.js; the way it looks; metres from its wall to the road)
export const BRANCHES = [
  ['Gidi Bank · Mushin', 115.85, -68.1, 0.1916, 10], ['Zobo Bank · Papa Ajao', -753.31, -1400.99, 2.0959, 2.5], ['Agege Trust Bank · Fadeyi', 1199.89, 314.99, -0.6365, 2],
  ['Lagoon Trust Bank · Onipanu', 1069.94, -1084.03, -2.7596, 2], ['Gidi Bank · Idi Oro', 565.88, 751.52, 1.3557, 2.5], ['Zobo Bank · Idi Araba', -282.63, 1372.66, 1.4871, 2],
  ['Agege Trust Bank · Isolo Road', 118.78, -483.89, 3.0631, 4.5], ['Lagoon Trust Bank · Ikeja', -2476.41, 545.2, 2.1566, 2.5], ['Agege Trust Bank · Agege Road', -2114.32, 936.5, 2.2826, 2.5],
  ['Gidi Bank · Oba Akran', -3735.26, -124.24, 0.6476, 2], ['Zobo Bank · Under Bridge', -4377.68, 649.64, 0.1144, 2], ['Lagoon Trust Bank · Computer Village', -3770.65, 642.52, 0.3837, 2],
  ['Gidi Bank · Toyin Street', -3116.98, -296.08, 0.3062, 2], ['Zobo Bank · Ilupeju', 124.59, -1630.62, 2.2266, 2.5], ['Agege Trust Bank · Matori', -924.61, -354.04, 2.7857, 2],
  ['Lagoon Trust Bank · Itire', 694.58, 1469.97, -0.3808, 2.5], ['Gidi Bank · Somolu', 1529.04, -507.39, 1.5367, 5], ['Zobo Bank · Ogba', -3247.57, 1016.11, -0.5128, 2.5],
  ['Agege Trust Bank · Palm Avenue', -647.16, 761.34, 3.1287, 1.5], ['Lagoon Trust Bank · Alausa', -2882.85, -1262.87, -2.7072, 2.5]]
  .map(([name, x, z, ry, gap], i) => ({ i, name, x, z, ry, gap, brand: BRANDS[name.split(' ')[0].toLowerCase()], bank: name.split(' · ')[0], area: name.split(' · ')[1], door: null }));

export function createBankJob(A) {
  const S = { me: null }, N = A.naira, day = v => `${N(v)} a day`, km = d => d < 950 ? `${Math.round(d / 10) * 10} m` : `${(d / 1000).toFixed(1)} km`;
  const cbn = () => { const m = A.cbn(); return m && m.on ? m : null; };
  const at = b => b.door || b, dist = b => { const p = A.pos(), q = at(b); return Math.hypot(q.x - p.x, q.z - p.z); };
  const mine = () => S.me && S.me.on ? BRANCHES[S.me.b] || null : null;
  // where you stand on the whole road: 0-14 in a bank, 15-22 at the Central Bank
  const step = () => { const c = cbn(); return c ? 15 + c.rank : S.me ? S.me.p : 0; };
  const title = (s = step()) => s >= 15 ? 'CBN ' + CBN_POSTS[Math.min(7, s - 15)][0] : POSTS[s][0];
  const label = r => r >= 27 ? '👑 CBN Governor' : r >= 20 ? `🏛️ CBN ${CBN_POSTS[r - 20][0]}` : POSTS[r] ? `🏦 ${POSTS[r][0]}` : '';   // over the name (the server's badge number)
  // how far to the next post: { next, n, of, to }. The Branch Manager's chair is one: the first in a bank has it, then its best worker
  const prog = (m = S.me) => { const p = m.p, i = m.h ? 0 : POSTS[p][1], to = m.h || p >= 13 ? OUT : POSTS[p + 1][1]; return { next: m.h || p >= 13 ? 'Central Bank' : POSTS[p + 1][0], n: Math.max(0, Math.min(to, m.sh) - i), of: to - i, to }; };
  const seen = d => floorOf(d) ? `desk ${d}, floor ${floorOf(d)}` : `desk ${d}`, boss = () => !!(S.me && S.me.on && S.me.h);
  const near = free => [...BRANCHES].filter(b => !free || !S.me || !S.me.free || S.me.free[b.i] > 0).sort((a, b) => dist(a) - dist(b))[0] || BRANCHES[0];
  // where a banker's work is now
  const place = () => { if (cbn()) return A.cbnPlace(); const b = mine() || near(true), q = at(b); return { x: q.x, z: q.z, name: b.name }; };
  const left = () => { const c = cbn(); return c ? Math.max(0, (c.per || 1) - (c.n || 0)) : S.me && S.me.on ? PER_DAY - S.me.n : PER_DAY; };
  const way = b => A.way({ x: at(b).x, z: at(b).z, name: b.name });

  // the whole road and its pay, you are lit
  function road() {
    const s = step(), on = !!(cbn() || S.me && (S.me.on || S.me.sh));
    const bank = POSTS.map(([n, sh, p], i) => ({ name: `${i + 1}. ${n}`, sub: i === s && on ? 'You are here' : i === 14 ? 'The first to join a bank, then its best worker' : i ? `After ${sh} shifts` : 'You start here', wrap: true, tag: N(p), me: on && i === s }));
    const top = CBN_POSTS.map(([n, sh, p, ], i) => ({ name: `${i + 16}. CBN ${n}`, sub: i + 15 === s && on ? 'You are here' : i === 7 ? 'One seat in all of Lagos. Never cut' : i ? `After ${sh} shifts at the CBN` : `After ${OUT} shifts in a bank`, tag: N(p), me: on && i + 15 === s }));
    return [{ h: 'In the bank · pay for a full day', rows: bank }, { h: 'At the Central Bank · pay for a full day', rows: top }]; }
  const rules = () => ({ h: 'How it works', rows: [{ name: '4 shifts a day, 2 minutes each', sub: 'Sit at your own desk. You are paid after every shift', wrap: true }, { name: 'Miss work and your pay is cut', sub: 'Monday to Friday: 10% for every day you miss, up to 50%, on the day you come back', wrap: true },
    { name: 'Be the first and you are the manager', sub: `The first player in a bank is its Branch Manager. The manager invites workers and gets ${N(BONUS)} for each one who comes to work that day`, wrap: true },
    { name: 'Promotion comes by itself', sub: `Every shift counts, up to Assistant Manager. The best worker gets the manager's office when it is free. At ${OUT} shifts anybody can go to the Central Bank`, wrap: true }, { name: 'A certificate pays more', sub: 'Business or Law from the school raises your bank pay', wrap: true }] });
  const dressRow = () => { const d = A.dress(); return d ? [{ name: `${d.ok ? '👔' : '⚠️'} Dress code: ${d.stars}`, sub: d.ok ? `You wear ${d.name}. You look correct` : `You wear ${d.name}. Security will send you to change`, wrap: true, btn: 'SEE', open: ['bankjob', 'dress'] }] : []; };
  const branches = (to = '') => ({ h: to || 'Pick your bank · the nearest first', rows: [...BRANCHES].sort((a, b) => dist(a) - dist(b)).map(b => { const T = desksOf(b.i), f = S.me.free ? S.me.free[b.i] : T, m = S.me.on && S.me.b === b.i, g = (S.me.mgr || [])[b.i];
    return { name: b.name, me: m, sub: `${km(dist(b))} away · ${m ? 'your bank' : f > 0 ? `${f} of ${T} desks free` : 'full'} · ${g ? `👑 ${g}` : 'no manager yet: join first and it is you'}`, wrap: true, btn: m ? 'WAY' : S.me.on ? 'MOVE' : 'JOIN', off: !m && f <= 0, act: () => m ? way(b) : (S.go = b.i, A.join(b.i)) }; }) });
  // a manager wants you
  const take = b => { S.go = b; A.join(b); };
  const asked = () => (S.me.inv || []).length ? [{ h: 'You are wanted', rows: S.me.inv.map(q => ({ name: `💼 ${q.n} wants you in the team`, sub: `${BRANCHES[q.b].name} · ${km(dist(BRANCHES[q.b]))} away`, wrap: true, btn: 'JOIN', act: () => { S.go = q.b; A.join(q.b); } })) }] : [];
  function app(p) {
    if (!A.signed()) return { title: 'Bank Job', hero: ['A new career', 'Become a banker', `From ${day(POSTS[0][2])} up to ₦5 billion a day`], sections: [{ rows: [{ name: 'Sign in to start', sub: 'Your desk and your post are kept in your account', wrap: true, btn: 'SIGN IN', act: A.signIn }] }, rules(), ...road()] };
    if (!S.me) return { title: 'Bank Job', sections: [{ rows: [{ name: 'Loading…', sub: '' }] }] };
    const m = S.me, c = cbn();
    if (p === 'road') return { title: 'All posts and pay', sections: road() };
    if (p === 'dress') { const d = A.dress(); return { title: 'Dress code', sections: d ? [{ rows: [{ name: `${d.ok ? '✅' : '🚫'} You wear: ${d.name}`, sub: `Smartness ${d.n} of 100. ${d.ok ? 'You may go in' : `You need ${d.need}: security will send you to change`}`, wrap: true }] }, { h: 'How smart you must look', rows: d.levels }, { h: 'Clothes for the bank', rows: d.rows }, { rows: [{ name: 'Not in the bank', sub: 'Torn clothes, street clothes, loud shirts and dresses, party gowns and king\'s robes. Security keeps work clothes at the gate: change or buy there', wrap: true }] }] : [{ rows: [{ name: 'No dress code for you', sub: '' }] }] }; }
    if (p === 'find') { if (!boss()) return { title: 'Find workers', sections: [{ rows: [{ name: 'Only the Branch Manager looks for workers', sub: '' }] }] };
      if (Date.now() - (S.fT || 0) > 4e3) { S.fT = Date.now(); A.find(); } const L = S.found; return { title: 'Find workers', sections: [{ rows: [{ name: `${m.crew.length} of ${desksOf(m.b)} desks taken`, sub: `You get ${N(BONUS)} a day for every worker who comes to work`, wrap: true }] },
        { h: 'In the game now, with no bank job', rows: !L ? [{ name: 'Looking…', sub: '' }] : L.length ? L.map(q => ({ name: q.n, sub: q.f ? 'Your friend' : '', btn: q.a ? 'ASKED' : 'INVITE', off: !!q.a, act: () => { q.a = 1; A.invite(q.n); } })) : [{ name: 'Nobody is free right now', sub: `Look again later, or tell your friends to open Bank Job and join ${mine().name}`, wrap: true }] }] }; }
    if (p === 'move') return { title: 'Banks', sections: [branches('Move to another bank · your post stays')] };
    if (c) { const R = CBN_POSTS[c.rank], nx = CBN_POSTS[c.rank + 1]; return { title: 'Bank Job', hero: ['Central Bank of Nigeria', title(), `${N(R[2])} a full day${nx ? ` · next: ${nx[0]} at ${nx[1]} shifts` : ''}`, nx ? Math.min(100, Math.round((c.shifts - R[1]) / (nx[1] - R[1]) * 100)) : 100],
      sections: [{ rows: [{ name: 'Your desk is at the Central Bank', sub: left() ? `${left()} of ${c.per || 1} shifts left today` : 'Today is done. Come back tomorrow', btn: 'WAY', act: () => A.way(A.cbnPlace()) }, { name: 'CBN Job', sub: 'Your position, promotion and staff', btn: 'OPEN', open: ['cbn'] }, ...dressRow()] }, ...road()] }; }
    if (!m.on) { const back = m.sh > 0; return { title: 'Bank Job', hero: [back ? 'Your post is kept for you' : 'A new career', back ? POSTS[m.p][0] : 'Become a banker', back ? `${m.sh} shifts worked · ${N(m.earned)} earned` : `From ${day(POSTS[0][2])} up to ₦5 billion a day`],
      sections: [{ rows: [{ name: 'All posts and pay', sub: '15 posts in the bank, 8 at the Central Bank', btn: 'SEE', open: ['bankjob', 'road'] }, ...dressRow()] }, ...asked(), branches(), rules()] }; }
    const b = mine(), P = POSTS[m.p], G = prog(), pay = Math.round(P[2] * (m.edu || 1) * (1 - m.cut)), rows = [];
    if (m.out) rows.push({ name: '🏛️ You are ready for the Central Bank', sub: `Write your letter. You start as Clerk: ${day(CBN_POSTS[0][2])}`, wrap: true, btn: 'APPLY', open: ['cbn'] });
    rows.push({ name: m.n >= PER_DAY ? '✅ Today is done' : `Today: ${m.n} of ${PER_DAY} shifts done`, sub: m.n >= PER_DAY ? 'Come back tomorrow' : `Each shift pays ${N(Math.round(pay / PER_DAY))}. ${m.h ? 'You sit in the manager\'s office' : `Your place: ${seen(m.d)}`}`, wrap: true, btn: 'WAY', act: () => way(b) });
    if (m.h) rows.push({ name: '👑 Find workers', sub: m.came ? `${m.came} came to work today: ${N(m.came * BONUS)} bonus for you` : `${N(BONUS)} a day for each worker who comes to work`, wrap: true, btn: 'INVITE', open: ['bankjob', 'find'] });
    if (m.cut > 0) rows.push({ name: `⚠️ Your pay is cut ${Math.round(m.cut * 100)}% today`, sub: 'You missed work. Come every work day and you get it all', wrap: true });
    rows.push(...dressRow());
    if (m.edu > 1) rows.push({ name: `🎓 Your certificate: ${Math.round((m.edu - 1) * 100)}% more pay`, sub: '' });
    return { title: 'Bank Job', hero: [`${b.name} · ${m.h ? 'the manager\'s office' : seen(m.d)}`, P[0], `${N(P[2])} a full day · ${m.sh} of ${G.to} shifts to ${G.next}`, Math.min(100, Math.round(G.n / G.of * 100))],
      sections: [{ rows }, { rows: [{ name: 'All posts and pay', sub: '15 posts in the bank, 8 at the Central Bank', btn: 'SEE', open: ['bankjob', 'road'] }, { name: 'Move to another bank', sub: m.h ? 'You leave the manager\'s office. Your shifts stay' : 'Your post stays the same', btn: 'SEE', open: ['bankjob', 'move'] }] },
        { h: `Your workmates · ${m.crew.length} of ${desksOf(m.b)}`, rows: m.crew.map(q => ({ name: `${q.on ? '🟢 ' : ''}${q.n === m.chief ? '👑 ' : ''}${q.n}`, me: q.n === A.name(), sub: `${POSTS[q.p][0]} · ${q.n === m.chief ? 'the office' : seen(q.d)}` })) }, rules(),
        { rows: [{ name: 'Leave the bank', sub: m.h ? 'Your shifts are kept, but another worker gets your office' : 'Your post is kept if you come back', btn: S.sure ? 'SURE?' : 'LEAVE', act: () => { if (S.sure) { S.sure = 0; A.quit(); } else { S.sure = 1; setTimeout(() => { S.sure = 0; }, 4000); } } }] }] }; }

  // the card for players who came before the bankers: once, with what it pays
  const offer = () => ({ title: '🏦 New career: Banker', text: `Work in one of 20 banks in Lagos. Start at ${day(POSTS[0][2])}, or be the first in a bank and you are its Branch Manager (${day(POSTS[14][2])}), then the Central Bank, up to Governor: ₦5 billion a day.`, small: 'You need 4 shifts a day at your desk. Miss work and your pay is cut. Do you want to change your work?' });
  return { S, take, app, prog, boss, step, title, label, place, left, mine, near, way, offer, road, get me() { return S.me; }, set me(m) { S.me = m; } };
}
