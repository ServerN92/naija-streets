// Game news by email (the player's own choice), the owner's messages, and which device you play on (server: contacts.js)
/* The tick box sits on the account card for a new account, and under your email when you are signed in. It starts empty.
   Players who had an account before get the question once, while they play. The owner's messages show as a card with OK. */
const CSS = `.nwT{display:flex!important;flex-direction:row!important;align-items:flex-start;gap:11px;cursor:pointer;color:var(--cream);font-weight:600;font-size:15px;line-height:1.3;margin:2px 0;padding:6px 0;min-height:44px;box-sizing:border-box}.nwT[hidden]{display:none!important}
.obox .nwT input{flex:none;width:24px;height:24px;min-height:0;margin:0;padding:0;accent-color:var(--danfo)}.nwT small{display:block;font-size:12.5px;font-weight:400;color:var(--muted)}.nwP{margin:0;font-size:12.5px;line-height:1.35;color:var(--muted)}.nwP[hidden]{display:none}
#nwC{position:fixed;z-index:47;left:50%;top:calc(66px + env(safe-area-inset-top));transform:translateX(-50%);width:min(380px,calc(100vw - 28px));max-height:calc(100% - 84px);overflow:auto;box-sizing:border-box;background:rgba(12,14,18,.985);border-top:3px solid #F2B705;border-radius:12px;padding:12px 16px 14px;color:#F7EFDF;font:500 16px/1.35 "Barlow Semi Condensed",system-ui,sans-serif;box-shadow:0 14px 40px rgba(0,0,0,.45);pointer-events:auto}
#nwC[hidden]{display:none}#nwC h3{margin:0 0 4px;font:700 17px/1.2 "Barlow Semi Condensed",system-ui,sans-serif;color:#F2B705}#nwC p{margin:0 0 12px;overflow-wrap:anywhere}#nwC p small{display:block;margin-top:4px;font-size:13px;color:#BDB5A6}#nwC div{display:flex;gap:8px}
#nwC button{flex:1;min-height:44px;border:0;border-radius:9px;font:inherit;font-weight:700;cursor:pointer;background:rgba(255,255,255,.13);color:#F7EFDF}#nwC button.y{background:#F2B705;color:#14120A}#nwC .g{margin:0 0 2px;font-size:34px;font-weight:800;line-height:1.1;color:#5FE08F}#nwC p.f{margin:0 0 8px;font-size:14px;color:#BDB5A6}body.fbon #nwC,body.filming #nwC{display:none}
@media (max-height:480px){#nwC{top:calc(8px + env(safe-area-inset-top));max-height:calc(100% - 16px)}}`;
const KEPT = 'We save your email, your kind of phone and your country, to look after your account and fix problems. We do not save your exact place.';

export function createNews(A) {
  const mk = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x !== undefined) e.textContent = x; return e; };
  const st = mk('style'); st.textContent = CSS; document.head.append(st);
  const tick = (big, small) => { const l = mk('label', 'nwT'), i = mk('input'), s = mk('span', '', big); i.type = 'checkbox'; s.append(mk('small', '', small)); l.append(i, s); return [l, i]; };
  const $ = s => document.querySelector(s);
  let shown = false, no = false, news = null, ask = false, Q = [], G = [], cur = null, inAt = 0;

  // on the card for a new account: next to the email box, and only while that box is there
  const [T, tI] = tick('Send me game news by email', 'You can stop it any time.'), P = mk('p', 'nwP', KEPT);
  const form = $('#olForm'), mailF = $('#olMailF'); let look = () => {};
  if (form && mailF) {
    const err = $('#olErr'); form.insertBefore(T, err && err.parentNode === form ? err : form.lastElementChild); form.insertBefore(P, T.nextSibling);
    look = () => { const on = !mailF.hidden && !no; T.hidden = P.hidden = !on; if (on) shown = true; };
    new MutationObserver(look).observe(mailF, { attributes: true, attributeFilter: ['hidden'] }); look();
  }
  // under your email, when you are signed in
  const [M, mI] = tick('Send me game news by email', 'New places, clothes and events.'), mf = $('#olMailForm'); M.hidden = true;
  if (mf) { mf.after(M, mk('p', 'nwP', KEPT)); mI.addEventListener('change', () => { if (!A.send({ t: 'nw', a: 'news', on: mI.checked })) { mI.checked = !mI.checked; A.toast('No connection. Try again.', 2.5); } }); }

  const C = mk('section'); C.id = 'nwC'; C.hidden = true; C.setAttribute('role', 'dialog'); document.body.append(C);
  for (const e of ['pointerdown', 'touchstart', 'mousedown', 'click', 'wheel']) C.addEventListener(e, x => x.stopPropagation());
  function card(kind, title, text, small, btns, sum) {
    cur = kind; C.textContent = ''; C.setAttribute('aria-label', title); const p = mk('p', '', text), d = mk('div'); if (small) p.append(mk('small', '', small));
    for (const [t, y, f] of btns) { const b = mk('button', y ? 'y' : '', t); b.type = 'button'; b.addEventListener('click', () => { cur = null; C.hidden = true; f(); setTimeout(next, 400); }); d.append(b); }
    C.append(mk('h3', '', title)); if (sum) C.append(mk('p', 'g', '₦' + sum.toLocaleString('en-NG')), mk('p', 'f', 'It is in your pocket now.')); C.append(p, d); C.hidden = false;
    const r = C.getBoundingClientRect(), top = document.elementFromPoint(r.x + r.width / 2, r.bottom - 30);   // another screen covers it (choose your hustle, a film scene): wait for a better moment
    if (!top || !C.contains(top)) { C.hidden = true; cur = null; } else A.seen();
  }
  function next() {
    const g = G[0], n = Q[0], due = ask && Date.now() - inAt > A.wait; if (cur || !(g || n || due) || !A.signed() || !A.free()) return;
    if (g) return card(g, g.n ? 'Naija Streets has credited you!' : 'A message for you from Naija Streets', g.m, '', [['OK, thank you', 1, () => { G = G.filter(x => x.id !== g.id); A.send({ t: 'nw', a: 'got', id: g.id }); }]], g.n);
    if (n && n.offer) { const o = n.offer(); return card(n, o.title, o.text, o.small, o.btns.map(([t, y, f]) => [t, y, () => { Q = Q.filter(x => x.id !== n.id); f(); }])); }
    if (n) return card(n, 'News from Naija Streets', n.m, '', [['OK', 1, () => { Q = Q.filter(x => x.id !== n.id); A.send({ t: 'nw', a: 'ok', id: n.id }); }]]);
    const say = on => { ask = false; A.send({ t: 'nw', a: 'news', on }); if (on) A.toast('Thank you. You can stop it under your email in Settings.', 3.5); };
    card('ask', 'Game news by email?', 'New places, clothes and events in Lagos, now and then. You can stop it any time.', KEPT, [['Yes, send it', 1, () => say(true)], ['No, thanks', 0, () => say(false)]]);
  }
  setInterval(next, 1500);

  function on(m) {
    if (m.x) { Q = Q.filter(x => x.id !== m.x); if (cur && cur.id === m.x) { cur = null; C.hidden = true; } return; }   // the owner took it back
    if (m.n) for (const n of m.n) if (!Q.some(x => x.id === n.id)) Q.push(n);
    if (m.g) for (const g of m.g) if (!G.some(x => x.id === g.id)) G.push(g);   // money or a message from the owner, to this player alone
    if (m.news !== undefined) { news = m.news; mI.checked = news === 1; M.hidden = no = !!m.no; look(); if (news != null) ask = false; }
    if (m.fresh && shown) { A.send({ t: 'nw', a: 'news', on: tI.checked }); tI.checked = false; }   // a new account: what they chose on the card
    else if (m.ask) ask = true;
    next();
  }
  // each time you come in: the kind of device and the country of its clock
  async function hello() {
    inAt = Date.now(); let d = {}; try { d = await A.device(); } catch (e) { /* not known */ }
    const u = navigator.userAgent, v = (u.match(/Version\/(\d+\.\d+)/) || [])[1] || '';
    if (d.os === 'other') { d.os = /Windows/.test(u) ? 'windows' : /CrOS/.test(u) ? 'chromeos' : /Mac/.test(u) ? 'mac' : /Linux|X11/.test(u) ? 'linux' : 'other'; d.dev = d.ver = ''; }
    if (d.os === 'ios' && parseInt(v, 10) > (parseInt(d.ver, 10) || 0)) d.ver = v;   // iOS 26 and later still say 18 in the old place
    const br = d.br === 'Chrome' || d.br === 'Safari' ? (/OPR\/|Opera|OPT\//.test(u) ? 'Opera' : /Edg(A|iOS)?\//.test(u) ? 'Edge' : /MiuiBrowser/.test(u) ? 'Mi Browser' : d.br) : d.br;
    let tz = ''; try { tz = Intl.DateTimeFormat().resolvedOptions().timeZone || ''; } catch (e) { /* not known */ }
    A.send({ t: 'nw', a: 'dev', os: d.os, dev: d.dev, ver: d.ver, br, scr: d.scr, tz });
  }
  // an old account just added its email on the card: what they chose next to it
  function mail() { if (no) return; ask = false; A.send({ t: 'nw', a: 'news', on: tI.checked }); tI.checked = false; }
  function bye() { no = false; look(); Q = []; G = []; ask = false; cur = null; C.hidden = true; }
  // a card made by the game itself (a new career): the words are asked for when it is shown
  const offer = (id, f) => { if (!Q.some(x => x.id === id)) Q.push({ id, offer: f }); };
  return { on, hello, bye, mail, offer };
}
