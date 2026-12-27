// The huge businesses in the game (the rules are on the server: server/src/mega.js): the Big Business app on the phone,
// the head-office signs in town with the owner's name on them, the news when one changes hands.
export function createMega(A) {
  const { THREE, naira, short } = A, S = { me: null, at: 0, sure: '', sureT: 0, ask: '' }, DAY = 864e5, L = [];
  const firm = k => S.me && S.me.l.find(q => q.k === k), send = o => A.send({ t: 'mg', ...o }), pct = n => `${Math.round(n * 100)}%`;
  const time = ms => ms > DAY * 1.5 ? `${Math.round(ms / DAY)} days` : ms > 54e5 ? `${Math.round(ms / 36e5)} hours` : `${Math.max(1, Math.round(ms / 6e4))} minutes`;
  const PLAN = { steady: ['🧱 Steady', 'Normal profit, no surprise'], grow: ['📈 Grow', 'Often half more, sometimes less than normal'], bold: ['🔥 Bold', 'Can double, but fails more than half the time'] };
  const NEWS = { steady: ['The workers did their normal work. Nobody complained.'], grow: ['New customers full everywhere! Profit is up.', 'The new branch opened late. Profit is down today.'], bold: ['The big deal entered! All Lagos is talking.', 'The big deal cast. Profit is low until tomorrow.'] };
  // a button that takes big money or gives the business away must be pressed twice
  const twice = (id, btn, act) => { const on = S.sure === id && Date.now() - S.sureT < 5000; return { btn: on ? 'SURE?' : btn, act: () => { if (on) { S.sure = ''; act(); } else { S.sure = id; S.sureT = Date.now(); setTimeout(() => A.refresh(), 5100); } A.refresh(); } }; };
  const who = q => q.mine ? 'YOURS' : q.u ? q.ask ? `${q.u} is selling: ${short(q.ask)}` : `Owner: ${q.u}` : `For sale: ${short(q.p)}`;
  const gate = by => by === 'cbn' ? 'Governor of the Central Bank' : by === 'park' ? 'chairman of the motor park' : A.bossTitle(by);

  function app(k) {
    if (!A.signed() || !S.me) return { title: 'Big Business', sections: [{ rows: [{ name: 'Sign in to see the huge businesses', sub: 'One owner each, all real players', btn: 'SIGN IN', act: A.signIn }] }] };
    if (Date.now() - S.at > 2e4) { S.at = Date.now(); send({ a: 'me' }); }
    const M = S.me, q = k && firm(k), mine = M.l.filter(x => x.mine);
    if (!q) {
      const row = x => ({ name: `${x.e} ${x.n}`, sub: x.mine ? `${short(x.box)} profit is waiting${x.met ? '' : '. The board is waiting for you'}` : who(x), wrap: true, me: !!x.mine, tag: x.mine ? '' : x.may ? '✅' : '🔒', btn: 'OPEN', open: ['mega', x.k] });
      const box = mine.reduce((a, x) => a + x.box, 0);
      return { title: 'Big Business', hero: mine.length ? ['Your huge businesses', short(box), `profit is waiting in ${mine.length} head office${mine.length > 1 ? 's' : ''}`] : ['The biggest businesses in Lagos', 'One owner each', 'Be the boss of the work first, then buy the company'],
        sections: [...(mine.length ? [{ h: `Yours · ${mine.length} of ${M.max}`, rows: mine.map(row) }] : []), { h: 'Companies', rows: M.l.filter(x => !x.mine).map(row) }] };
    }
    const day = q.p * M.rate, sec = [], go = { btn: 'WAY', act: () => A.way(k) };
    if (q.mine) {
      const rows = [{ name: `Profit waiting: ${short(q.box)}`, sub: q.full ? 'The office is full. Take it, or no more comes' : q.debt ? 'Half goes to the bank until the debt is finished' : `Take it within ${M.hold} days`, btn: 'TAKE', off: q.box < 1, act: () => send({ a: 'take', k }) }];
      if (q.debt) rows.push({ name: `Debt: ${short(q.debt)}`, sub: 'Pay it all now, and keep all the profit', ...twice('debt' + k, 'PAY', () => send({ a: 'debt', k })) });
      sec.push({ h: 'Your money', rows });
      sec.push({ h: q.met ? `Board meeting · next one tomorrow` : 'Board meeting · pick today\'s plan', rows: q.met && q.plan ? [{ name: `${PLAN[q.plan][0]} · ${pct(q.mul)} of normal`, sub: `${short(day * q.mul)} a day, for ${time(q.left)} more` }] : q.met ? [{ name: 'The board has met today', sub: `The workers are slow now: ${pct(q.mul)} of normal` }] : Object.entries(PLAN).map(([p, [n, s]]) => ({ name: n, sub: s, wrap: true, btn: 'PICK', act: () => send({ a: 'meet', k, plan: p }) })) });
      const sell = [q.ask ? { name: `For sale at ${short(q.ask)}`, sub: 'Another boss can buy it now', btn: 'STOP', act: () => send({ a: 'ask', k, n: 0 }) } : { name: 'Sell to another boss', sub: 'Pick your price', btn: S.ask === k ? 'CLOSE' : 'PRICE', act: () => { S.ask = S.ask === k ? '' : k; A.refresh(); } }];
      if (S.ask === k && !q.ask) for (const f of [.8, 1, 1.25, 1.5]) sell.push({ name: short(q.p * f), sub: f === 1 ? 'The real price' : f < 1 ? 'Cheap: sells fast' : 'Dear: you may wait', btn: 'SELL', off: q.p * f < q.debt, act: () => { S.ask = ''; send({ a: 'ask', k, n: Math.round(q.p * f) }); } });
      sell.push({ name: `Government pays ${short(Math.max(0, q.p * M.gov + q.box - q.debt))}`, sub: 'At once. Then it is gone: you cannot buy it back for 30 days', wrap: true, ...twice('gov' + k, 'SELL', () => send({ a: 'gov', k })) });
      sec.push({ h: 'Sell', rows: sell });
    } else {
      const sale = !q.u || q.ask, price = q.u ? q.ask : q.p, lent = Math.floor(Math.min(price || 0, q.p) * (1 - M.down)), no = q.out ? `You sold it. Open to you again in ${time(q.out)}` : M.own >= M.max ? `You own ${M.max} already. Sell one first` : '', off = !!no || !q.may;
      sec.push({ h: 'Who can buy', rows: [{ name: `${q.may ? '✅' : '🔒'} ${gate(q.by)}`, sub: q.may ? 'You have been the boss of this work' : 'Only somebody who is or has been the boss of this work', wrap: true, ...(q.may || q.by === 'cbn' || q.by === 'park' ? {} : { btn: 'RANKS', open: ['ranks', q.by] }) }] });
      if (sale) sec.push({ h: q.u ? `${q.u} is selling` : 'Buy from the government', rows: [...(no ? [{ name: 'Not now', sub: no, wrap: true }] : []),
        { name: naira(price), sub: 'Pay all: every profit is yours', off, ...(off ? { btn: 'BUY', act() { } } : twice('buy' + k, 'BUY', () => send({ a: 'buy', k, n: price }))) },
        { name: `${short(price - lent)} now, with the bank`, sub: M.loan ? 'Pay the debt on your other company first' : `The bank pays ${short(lent)}. Half of your profit pays it back, +${pct(M.fee)}`, wrap: true, off: off || !!M.loan, ...(off || M.loan ? { btn: 'BUY', act() { } } : twice('loan' + k, 'BUY', () => send({ a: 'buy', k, n: price, loan: 1 }))) }] });
      else sec.push({ h: 'Not for sale', rows: [{ name: `${q.on ? '🟢 ' : ''}${q.u}`, sub: 'The owner must put it up for sale first' }] });
    }
    sec.push({ h: 'The company', rows: [{ name: `Normal profit: ${short(day)} a day`, sub: 'Slower on days without a board meeting' }, ...(A.site(k) ? [{ name: 'Head office', sub: 'The sign with the owner\'s name', ...go }] : [])] });
    return { title: q.n, hero: [q.mine ? 'You own this company' : q.u ? `Owner: ${q.u}` : 'Nobody owns it yet', `${q.e} ${short(q.p)}`, `Normal profit ${short(day)} a day`], sections: sec };
  }
  function on(m) {
    if (m.t === 'mgme') { S.me = m.m; S.at = Date.now(); for (const o of L) paint(o); A.refresh(); return; }
    if (m.t === 'mgnew') { if (m.n === A.name()) { A.big('YOU OWN IT 🏢', 'ok', m.f); A.sms(m.e, `Congratulations! ${m.f} is yours. Hold the board meeting every day, and come for your profit before ${S.me ? S.me.hold : 3} days.`); } else A.toast(`🏢 ${m.n} don buy ${m.f} for ${short(m.p)}! Lagos, money dey talk.`, 6); return; }
    if (m.t === 'mgask') { if (m.n !== A.name()) A.toast(`🏢 ${m.n} is selling ${m.f} for ${short(m.p)}. Open Big Business.`, 5); return; }
    if (m.t === 'mgmeet') { A.toast(`${PLAN[m.plan][0]}: ${NEWS[m.plan][m.mul >= 1 ? 0 : 1]} ${short(m.day)} a day until this time tomorrow.`, 6); return; }
    if (m.t === 'err' || m.t === 'ok') A.toast(m.m, 4);
  }

  // ---------------------------------------------------------------- the head-office signs: a black stone slab with the company's name and its owner
  const COL = { water: '#1479c9', cleaning: '#0f9d8a', okada: '#c4252b', fashion: '#a3216b', dispatch: '#0b7a4b', farmer: '#3f7d1f', interior: '#8a5a2b', park: '#c98a00', police: '#1f3f8f', catering: '#b8860b', law: '#5b2333', medicine: '#c0392b', business: '#0b4f8a', computer: '#5b21b6', oil: '#20242b' };
  const EMO = "'Segoe UI Emoji','Apple Color Emoji','Noto Color Emoji',sans-serif", F = (w, s) => `${w} ${s}px 'Barlow Semi Condensed',Arial,sans-serif`;
  function draw(c, q, k) {
    const g = c.getContext('2d'), w = c.width, h = c.height, col = COL[k] || '#333', fit = (t, x, y, wt, s, max, fill) => { g.font = F(wt, s); const n = g.measureText(t).width; if (n > max) g.font = F(wt, s * max / n); g.fillStyle = fill; g.fillText(t, x, y); };
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#f6f3ea'; g.fillRect(0, 0, w, h); const b = g.createLinearGradient(0, 0, 0, h * .7); b.addColorStop(0, col); b.addColorStop(1, '#0c0e12'); g.fillStyle = b; g.fillRect(0, 0, w, h * .7);
    g.fillStyle = '#e0b04a'; g.fillRect(0, h * .7, w, h * .012); g.beginPath(); g.fillStyle = '#ffffff'; g.arc(w / 2, h * .2, w * .15, 0, 7); g.fill(); g.lineWidth = w * .012; g.strokeStyle = '#e0b04a'; g.stroke(); g.font = `${w * .17}px ${EMO}`; g.fillStyle = '#000'; g.fillText(q.e, w / 2, h * .208);
    const W = q.n.toUpperCase().split(' '), n = W.length > 2 ? 2 : 1, l1 = W.slice(0, n).join(' '), l2 = W.slice(n).join(' '); fit(l1, w / 2, h * .435, 800, w * .17, w * .9, '#ffffff'); fit(l2, w / 2, h * .565, 800, w * .13, w * .9, '#ffe2a0'); fit('HEAD OFFICE', w / 2, h * .655, 600, w * .05, w * .8, 'rgba(255,255,255,.75)');
    fit(q.u ? q.ask ? 'FOR SALE BY' : 'OWNED BY' : 'FOR SALE', w / 2, h * .765, 700, w * .065, w * .8, '#6b6458'); fit(q.u || short(q.p), w / 2, h * .855, 800, w * .15, w * .9, q.u ? '#10182c' : '#0b7a3e'); fit(q.u ? q.ask ? short(q.ask) : `Worth ${short(q.p)}` : 'Bosses only', w / 2, h * .945, 700, w * .07, w * .8, q.ask ? '#0b7a3e' : '#6b6458');
  }
  function paint(o) {   // only what is near is painted, and again when the owner or the price changes
    const q = firm(o.k) || o.q; if (!o.near) return; const key = [q.u, q.ask, q.p].join('|'); if (o.key === key) return; o.key = key;
    if (!o.map) { o.c = document.createElement('canvas'); o.c.width = A.small ? 256 : 512; o.c.height = o.c.width * 1.6; o.map = new THREE.CanvasTexture(o.c); o.map.colorSpace = THREE.SRGBColorSpace; o.map.anisotropy = 4; o.mat.map = o.map; o.mat.color.set(0xffffff); o.mat.needsUpdate = true; }
    draw(o.c, q, o.k); o.map.needsUpdate = true;
  }
  function site(k, q, g, x, z) {
    const mat = new THREE.MeshBasicMaterial({ color: 0x222222, toneMapped: false }), geo = new THREE.PlaneGeometry(2.5, 4); for (const s of [1, -1]) { const m = new THREE.Mesh(geo, mat); m.position.set(0, 3.05, s * .265); if (s < 0) m.rotation.y = Math.PI; m.layers.set(1); g.add(m); }
    const o = { k, q, g, x, z, mat, key: '', near: false, map: null }; g.visible = false; L.push(o); return o;
  }
  function tick(x, z, out, far, lamp) { for (const o of L) { const d = Math.hypot(o.x - x, o.z - z); o.g.visible = out && d < far; const near = d < 130; if (near !== o.near) { o.near = near; if (near) paint(o); else if (d > 260 && o.map) { o.map.dispose(); o.map = null; o.c = null; o.mat.map = null; o.mat.needsUpdate = true; o.key = ''; } } o.mat.color.setScalar(o.map ? .5 + .5 * lamp : .1); } }
  return { app, on, site, tick, firm, label: k => { const q = firm(k); return q ? `🏢 ${q.n}` : ''; }, out: () => { S.me = null; }, S, L };
}
