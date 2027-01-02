// Game news by email (the player's own choice), the owner's messages, and which device you play on (server: contacts.js)
/* The tick box sits on the account card for a new account, and under your email when you are signed in. It starts empty.
   Players who had an account before get the question once, while they play. The owner's messages and money are a letter, the daily bonus is a bus ticket. */
const CSS = `.nwT{display:flex!important;flex-direction:row!important;align-items:flex-start;gap:11px;cursor:pointer;color:var(--cream);font-weight:600;font-size:15px;line-height:1.3;margin:2px 0;padding:6px 0;min-height:44px;box-sizing:border-box}.nwT[hidden]{display:none!important}
.obox .nwT input{flex:none;width:24px;height:24px;min-height:0;margin:0;padding:0;accent-color:var(--danfo)}.nwT small{display:block;font-size:12.5px;font-weight:400;color:var(--muted)}.nwP{margin:0;font-size:12.5px;line-height:1.35;color:var(--muted)}.nwP[hidden]{display:none}

#nwL,#nwK{position:fixed;z-index:47;left:50%;top:calc(66px + env(safe-area-inset-top));transform:translateX(-50%);box-sizing:border-box;pointer-events:auto;overflow-wrap:anywhere}#nwL[hidden],#nwK[hidden],#nwS[hidden]{display:none}body.fbon :is(#nwL,#nwK,#nwS),body.filming :is(#nwL,#nwK,#nwS),body:has(#menu:not([hidden])) :is(#nwL,#nwK,#nwS){display:none}
body:has(#phone:not([hidden])) :is(#nwL,#nwK:not(.top),#nwS){display:none!important}
#nwL *,#nwK *{box-sizing:border-box}#nwL button,#nwK button{border:0;min-height:44px;cursor:pointer}#nwS{position:fixed;inset:0;z-index:46;background:#0b0d1259;pointer-events:none;animation:nwFade .3s}
#nwL{width:min(430px,calc(100vw - 24px));font:700 16px/1.4 "Nunito","Barlow Semi Condensed",system-ui,sans-serif;color:#3b2a20;filter:drop-shadow(0 14px 18px #0007)}#nwL .e{position:relative;padding:0 18px 74px;clip-path:inset(0 0 1px);border-radius:8px 8px 10px 10px}#nwL .bk,#nwL .fr{position:absolute;left:0;right:0;bottom:0;height:150px;border-radius:0 0 10px 10px}#nwL .bk{background:#a8402c}
#nwL .pp{position:relative;background:#fffaf0;border-radius:8px 8px 0 0;padding:18px 22px 66px;min-height:172px}#nwL h3{margin:0;font:800 18px/1.25 "Nunito",system-ui,sans-serif}#nwL p{margin:9px 0 0}#nwL .by{color:#8f3423;font-size:15px}#nwL .am{margin-top:9px;display:flex;align-items:baseline;gap:2px 9px;flex-wrap:wrap}#nwL .am b{font:800 31px/1 "Nunito",system-ui,sans-serif;color:#1a7a4f}#nwL .am span{font-size:14px;color:#6c584a}
#nwL .st{float:right;margin:0 -4px 8px 12px;width:50px;height:56px;background:#fff;outline:3px dotted #e0d1b6;outline-offset:-2px;display:grid;place-items:center}#nwL .st img{width:36px;height:36px;border-radius:6px;display:block}
#nwL .fr{background:#c9533a;clip-path:polygon(0 0,50% 44%,100% 0,100% 100%,0 100%);display:flex;justify-content:center;align-items:flex-end;padding-bottom:14px}#nwL button{background:#fffaf0;color:#8f3423;border-radius:99px;padding:0 30px;font:800 15px/1 "Nunito",system-ui,sans-serif}
#nwL.in{animation:nwUp .4s cubic-bezier(.2,.8,.3,1)}#nwL.in .pp{animation:nwPaper .55s .22s cubic-bezier(.2,.8,.3,1) both}#nwL.out{transition:transform .25s ease-in,opacity .25s;transform:translate(-50%,-30px);opacity:0}
#nwK{width:min(468px,calc(100vw - 24px));display:flex;color:#1b1708;font:600 16.5px/1.35 "Barlow Semi Condensed",system-ui,sans-serif;filter:drop-shadow(0 12px 16px #0007);transform-origin:50% -60px}#nwK .l{flex:1;min-width:0;background:#f4b81c;padding:0 20px 14px;border-radius:14px 0 0 14px;--h:100%;-webkit-mask:radial-gradient(circle 10px at var(--h) 0,#0000 98%,#000) top/100% 51% no-repeat,radial-gradient(circle 10px at var(--h) 100%,#0000 98%,#000) bottom/100% 51% no-repeat}
#nwK .k{height:22px;margin:0 -20px 12px;background:#1b1708;color:#f4b81c;font-size:12.5px;line-height:22px;padding:0 26px 0 20px;display:flex;justify-content:space-between;gap:12px;white-space:nowrap;overflow:hidden}#nwK h3{margin:0;font:400 20px/1.15 Bungee,Impact,sans-serif}#nwK p{margin:7px 0 0}
#nwK .pu{display:flex;gap:7px;margin-top:9px}#nwK .pu i{width:19px;height:19px;border-radius:50%;border:2px solid #1b170859;font:700 11.5px/15px "Barlow Semi Condensed",system-ui,sans-serif;text-align:center}#nwK .pu i.d{background:#1b1708;border-color:#1b1708;color:#f4b81c}#nwK .pu i.w{border-color:#1b1708;background:#fff8e3}
#nwK .rt{flex:none;width:166px;background:#fff8e3;border-left:2.5px dashed #1b170866;border-radius:0 14px 14px 0;padding:16px 14px 14px;display:flex;flex-direction:column;justify-content:space-between;gap:10px;text-align:center;transform-origin:0 100%;-webkit-mask:radial-gradient(circle 10px at 0 0,#0000 98%,#000) top/100% 51% no-repeat,radial-gradient(circle 10px at 0 100%,#0000 98%,#000) bottom/100% 51% no-repeat}#nwK .am{font:400 25px/1.1 Bungee,Impact,sans-serif}#nwK .am{white-space:nowrap}#nwK .am.sm{font-size:18px;line-height:1.5}#nwK small{display:block;margin-top:4px;font-size:13.5px}#nwK button{background:#1b1708;color:#fff8e3;border-radius:10px;width:100%;font:700 16px/1 "Barlow Semi Condensed",system-ui,sans-serif}#nwK button[disabled]{background:#1a7a4f;opacity:1}
#nwK.ask small{margin-top:7px;font-size:13px;line-height:1.3;color:#4a3d10}#nwK .ic{flex:1;display:grid;place-items:center}#nwK .ic svg{width:72px;height:72px;display:block;margin:0 auto;fill:none;stroke:#1b1708;stroke-width:2.6;stroke-linejoin:round;stroke-linecap:round}#nwK .bs{display:grid;gap:7px}#nwK button.n{background:none;color:#1b1708;box-shadow:inset 0 0 0 2px #1b170855}#nwK.top{z-index:80}#nwK.in{animation:nwDrop .55s cubic-bezier(.2,.9,.3,1.1)}#nwK.tear .rt{transition:transform .5s ease-in,opacity .5s ease-in;transform:translate(26px,70px) rotate(16deg);opacity:0}#nwK.tear .l{transition:transform .35s .3s ease-in,opacity .35s .3s;transform:translateY(-70px);opacity:0}
@keyframes nwFade{from{opacity:0}}@keyframes nwUp{from{transform:translate(-50%,60px);opacity:0}}@keyframes nwPaper{from{transform:translateY(calc(100% - 74px))}}@keyframes nwDrop{from{transform:translate(-50%,-190px) rotate(-5deg)}60%{transform:translate(-50%,4px) rotate(1.2deg)}}
@media (max-height:480px){#nwL,#nwK{top:calc(10px + env(safe-area-inset-top))}}@media (max-height:400px){#nwL{font-size:14.5px;line-height:1.32}#nwL .e{padding-bottom:58px}#nwL .bk,#nwL .fr{height:118px}#nwL .fr{padding-bottom:8px}#nwL .pp{padding:12px 20px 54px;min-height:128px}#nwL .am b{font-size:26px}#nwL p,#nwL .am{margin-top:6px}}
@media (max-width:500px){#nwK{flex-direction:column}#nwK .l{border-radius:14px 14px 0 0;-webkit-mask:none;overflow:hidden}#nwK .rt{width:100%;border-left:0;border-top:2.5px dashed #1b170866;border-radius:0 0 14px 14px;padding:12px 14px 14px;-webkit-mask:none}#nwK.ask .rt{flex-direction:row;align-items:center;text-align:left}#nwK.ask .bs{flex:1}#nwK.ask .bs button{white-space:normal}}
@media (prefers-reduced-motion:reduce){#nwL.in,#nwL.in .pp,#nwK.in,#nwS{animation:none}#nwL.out,#nwK.tear .rt,#nwK.tear .l{transform:none;transition:opacity .2s}#nwL.out{transform:translateX(-50%)}}`;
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

  const sec = id => { const c = mk('section'); c.id = id; c.hidden = true; c.setAttribute('role', 'dialog'); document.body.append(c); for (const e of ['pointerdown', 'touchstart', 'mousedown', 'click', 'wheel']) c.addEventListener(e, x => x.stopPropagation()); return c; };
  const L = sec('nwL'), K = sec('nwK'), S = mk('div'); S.id = 'nwS'; S.hidden = true; document.body.append(S); let T0 = null, tkT = 0, calm = 0;
  const naira = x => '₦' + x.toLocaleString('en-NG'), shut = () => { cur = null; L.hidden = K.hidden = S.hidden = true; clearTimeout(tkT); };
  // another screen covers it (choose your hustle, a film scene): wait for a better moment
  const clear = e => { const r = e.getBoundingClientRect(), top = document.elementFromPoint(r.x + r.width / 2, r.bottom - 30); if (top && e.contains(top)) { A.seen(); return true; } shut(); return false; };
  const press = (t, f) => { const b = mk('button', '', t); b.type = 'button'; b.addEventListener('click', f); return b; };
  // the owner's messages and money: a letter that comes out of its envelope
  function letter(it, text, sum, btn, done) {
    cur = it; L.textContent = ''; L.className = ''; const e = mk('div', 'e'), p = mk('div', 'pp'), s = mk('div', 'st'), i = mk('img'), f = mk('div', 'fr'), nm = A.name(); i.src = 'assets/icon-192.png'; i.alt = ''; s.append(i);
    p.append(s, mk('h3', '', nm ? `Dear ${nm},` : 'Hello,')); if (sum) { const a = mk('div', 'am'); a.append(mk('b', '', naira(sum)), mk('span', '', 'is in your pocket')); p.append(a); } p.append(mk('p', '', text), mk('p', 'by', 'Naija Streets'));
    f.append(press(btn, () => { if (L.className === 'out') return; done(); L.className = 'out'; S.hidden = true; setTimeout(() => { if (cur === it) shut(); setTimeout(next, 400); }, 260); })); e.append(mk('div', 'bk'), p, f); L.append(e); L.setAttribute('aria-label', 'A letter from Naija Streets'); L.hidden = false;
    if (clear(L)) { S.hidden = false; L.className = 'in'; }
  }
  // the daily bonus: a bus ticket, its stub comes off when you collect
  function ticket(t) { if (t.off) { if (T0 && cur === T0) shut(); T0 = null; return; } if (t.got) { const on = cur === T0 && T0 && !K.hidden; T0 = null; if (on) return torn(); if (!cur) { draw(t, true); torn(3200); } else A.toast(`Daily bonus: ${naira(t.n)}`, 4); return; } if (!T0) T0 = t; next(); }
  function torn(ms = 900) { const b = K.querySelector('button'); b.textContent = 'Collected'; b.disabled = true; K.querySelector('small').textContent = 'In your pocket now'; clearTimeout(tkT); tkT = setTimeout(() => { K.className += ' tear'; tkT = setTimeout(() => { shut(); setTimeout(next, 400); }, 700); }, ms); }
  function draw(t, top) {
    cur = t; K.textContent = ''; K.className = ''; const l = mk('div', 'l'), k = mk('div', 'k'), r = mk('div', 'rt'), a = mk('div'), nm = A.name(); k.append(mk('span', '', 'LAGOS'), mk('span', '', nm ? 'Passenger: ' + nm : 'One passenger')); l.append(k, mk('h3', '', 'Daily bonus'));
    if (t.day) { const q = mk('div', 'pu'); for (let i = 1; i <= 7; i++) q.append(mk('i', i < t.day ? 'd' : i === t.day ? 'w' : '', String(i))); l.append(q); }
    l.append(mk('p', '', t.tasks ? 'You finished all three tasks today. New ones come tomorrow.' : t.day === 7 ? 'Seven days in a row, well done! Tomorrow you start again from day 1.' : `Day ${t.day} of 7. Come back tomorrow for ${naira(t.next)}.`));
    a.append(mk('div', 'am' + (t.n > 999999 ? ' sm' : ''), naira(t.n)), mk('small', '', t.got ? 'In your pocket now' : 'Your bonus is ready'));
    const b = press('Collect', () => { b.disabled = true; b.textContent = 'One moment…'; if (A.daily() === false) A.toast('No connection. Try again.', 2.5); clearTimeout(tkT); tkT = setTimeout(() => { if (cur === t) { b.disabled = false; b.textContent = 'Collect'; } }, 5000); });
    r.append(a, b); K.append(l, r); K.setAttribute('aria-label', 'Your daily bonus'); K.hidden = false; if (top) { K.className = 'top in'; return; } if (clear(K)) K.className = 'in';
  }
  // a question or an offer of the game: the same bus ticket. The stub has a picture of what it is about and the answers
  const PIC = { gift: '<path d="M7 20h34v8H7zM10 28h28v14H10zM24 20v22" fill="#f4b81c"/><path d="M24 20c-10 0-13-4-11-8s9-1 11 8c2-9 9-12 11-8s-1 8-11 8z" fill="#fff8e3"/>', cash: '<rect x="4" y="12" width="40" height="25" rx="3" fill="#fff8e3"/><circle cx="24" cy="24.500" r="6.500"/><path d="M10 18v13M38 18v13M22 22v5M26 22v5M21 24.500h6"/>', cuff: '<circle cx="14" cy="29" r="9.500" fill="#fff8e3"/><circle cx="34" cy="29" r="9.500" fill="#fff8e3"/><path d="M18 17c3-6 9-6 12 0"/>', mail: '<rect x="5" y="12" width="38" height="26" rx="4" fill="#fff8e3"/><path d="M6 14l18 15 18-15"/>', work: '<rect x="5" y="15" width="38" height="25" rx="4" fill="#fff8e3"/><path d="M17 15v-4a3 3 0 0 1 3-3h8a3 3 0 0 1 3 3v4M5 26h38M21 26v4h6v-4"/>', cap: '<path d="M24 10 3 20l21 10 21-10z" fill="#fff8e3"/><path d="M11 24v10c7 6 19 6 26 0V24M43 21v12"/>', bell: '<path d="M9 35h30c-4-4-4-8-4-14a11 11 0 0 0-22 0c0 6 0 10-4 14z" fill="#fff8e3"/><path d="M20 40a4 4 0 0 0 8 0"/>' };
  function card(kind, title, text, small, btns, pic) {
    title = title.replace(/^\p{Extended_Pictographic}\uFE0F?\s*/u, '');   // (the picture is on the stub)
    cur = kind; K.textContent = ''; K.className = 'ask'; K.setAttribute('aria-label', title); const l = mk('div', 'l'), k = mk('div', 'k'), r = mk('div', 'rt'), i = mk('div', 'ic'), d = mk('div', 'bs'), nm = A.name();
    k.append(mk('span', '', 'LAGOS'), mk('span', '', nm ? 'Passenger: ' + nm : 'One passenger')); l.append(k, mk('h3', '', title), mk('p', '', text)); if (small) l.append(mk('small', '', small));
    i.innerHTML = `<svg viewBox="0 0 48 48" aria-hidden="true">${PIC[pic] || PIC.bell}</svg>`; for (const [t, y, f] of btns) { const b = press(t, () => { if (/tear/.test(K.className)) return; f(); K.className += ' tear'; clearTimeout(tkT); tkT = setTimeout(() => { if (cur === kind) shut(); setTimeout(next, 400); }, 700); }); if (!y) b.className = 'n'; d.append(b); }
    r.append(i, d); K.append(l, r); K.hidden = false; if (clear(K)) K.className = 'ask in';
  }
  function next() {
    const g = G[0], n = Q[0], due = ask && Date.now() - inAt > A.wait; if (cur || !(g || n || due || T0) || !A.signed()) return;
    if (!A.free()) { calm = 0; return; } calm = calm || Date.now(); if (Date.now() - calm < 2500) return;   // never in the middle of a dark screen or right after another card
    if (g) return letter(g, g.m, g.n, 'Thank you', () => { G = G.filter(x => x.id !== g.id); A.send({ t: 'nw', a: 'got', id: g.id }); });
    if (T0 && T0.end && Date.now() > T0.end) T0 = null;   // that day is over
    if (T0) return draw(T0);
    if (n && n.offer) { const o = n.offer(); return card(n, o.title, o.text, o.small, o.btns.map(([t, y, f]) => [t, y, () => { Q = Q.filter(x => x.id !== n.id); f(); }]), o.pic); }
    if (n) return letter(n, n.m, 0, 'OK', () => { Q = Q.filter(x => x.id !== n.id); A.send({ t: 'nw', a: 'ok', id: n.id }); });
    if (!due) return;
    const say = on => { ask = false; A.send({ t: 'nw', a: 'news', on }); if (on) A.toast('Thank you. You can stop it under your email in Settings.', 3.5); };
    card('ask', 'Game news by email?', 'New places, clothes and events in Lagos, now and then. You can stop it any time.', KEPT, [['Yes, send it', 1, () => say(true)], ['No, thanks', 0, () => say(false)]], 'mail');
  }
  setInterval(next, 1500);

  function on(m) {
    if (m.x) { Q = Q.filter(x => x.id !== m.x); if (cur && cur.id === m.x) shut(); return; }   // the owner took it back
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
  function bye() { no = false; look(); Q = []; G = []; ask = false; T0 = null; shut(); }
  // a card made by the game itself (a new career): the words are asked for when it is shown
  const offer = (id, f) => { if (!Q.some(x => x.id === id)) Q.push({ id, offer: f }); };
  return { on, hello, bye, mail, offer, ticket, busy: () => !!cur || G.length > 0 };
}
