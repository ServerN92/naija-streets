// "Come and meet me": share where you are, live, in a chat, and find a friend who shares with you (server: meet.js)
/* The map button beside the message line (and beside a name in the chat list) opens a small sheet: 15 minutes or an hour, or stop.
   The other one gets a card with a small map in the chat; a tap opens the big map with the way to them, and the way follows them as they move.
   While you share, a small pin button stays on your screen: one tap stops it. */
import { IC, mk, face, facePic } from './chatlook.js?v=1';
const CSS = `#lvS{position:fixed;inset:0;z-index:48;background:#0006;display:grid;place-items:center;pointer-events:auto}#lvS[hidden]{display:none}#lvS section{position:relative;width:min(400px,calc(100vw - 28px));max-height:calc(100dvh - 16px);overflow:auto;box-sizing:border-box;background:var(--cp2);color:var(--ct);border-radius:26px;padding:14px;font:700 14.5px/1.3 var(--cfn);box-shadow:var(--csh)}#lvS h3{margin:0 40px 8px 4px;font:800 19px/1.2 var(--cfn)}#lvS p{margin:9px 4px 11px;color:var(--cm)}#lvS canvas{display:block;width:100%;height:112px;border-radius:18px}#lvS .rw{display:flex;gap:8px}
#lvS button{font:800 15px/1.1 var(--cfn);border:0;border-radius:99px;min-height:46px;flex:1;cursor:pointer;background:var(--cs);color:var(--ca)}#lvS .go{background:var(--cg);color:#fff}#lvS .no{color:var(--cr)}#lvS .x{position:absolute;right:12px;top:10px;width:36px;min-height:36px;flex:none;display:grid;place-items:center;color:var(--cm)}#lvS .x svg{width:17px;height:17px}
.lvc{box-sizing:border-box;width:250px;max-width:100%;background:var(--cp);color:var(--ct);border:2px solid var(--cb);border-radius:20px;padding:7px;font:700 13px/1.25 var(--cfn)}.lvc .mp{position:relative;height:84px;border-radius:14px;overflow:hidden;background:#3a3e46}.lvc canvas{width:100%;height:100%;display:block}.lvc .mp .fc,#lvS .mp .fc{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);border-radius:50%;box-shadow:0 0 0 3px #fff,0 0 0 9px #2fd36b55}#lvS .mp{position:relative}.lvc.off .mp{height:auto;background:none}.lvc b{display:flex;align-items:center;gap:6px;font-size:14px;font-weight:800;margin:6px 4px 1px}.lvc b svg{width:17px;height:17px;color:var(--ca);flex:none}.lvc small{display:block;margin:0 4px;color:var(--cm);font-size:12.5px}.lvc button{width:100%;margin-top:7px;min-height:40px;border:0;border-radius:99px;font:800 14px/1 var(--cfn);cursor:pointer;background:var(--cg);color:#fff}.lvc button.no{background:var(--cs);box-shadow:none;color:var(--cr)}
#lvB{order:4;display:flex;width:fit-content;max-width:260px;align-items:center;gap:7px;margin-top:6px;padding:7px 13px 7px 9px;border:0;border-radius:99px;background:var(--cp);color:var(--ct);font:800 13px/1.1 var(--cfn);pointer-events:auto;cursor:pointer;box-shadow:0 2px 8px #0003}#lvB[hidden]{display:none}#lvB svg{width:17px;height:17px;flex:none;color:#138a48}body.lvon .chatlog,body.lvon.touchui .chatlog{margin-top:42px}body.gcon.lvon .chatlog,body.gcon.lvon.touchui .chatlog{margin-top:84px}body.fbon #lvB,body.filming #lvB{display:none}`;
export function createLiveMap(A) {
  const st = mk('style'); st.textContent = CSS; document.head.append(st);
  const F = new Map();   // who shares with me: name -> { n, x, z, i: inside a building, s, e }
  let mine = [], off = 0, to = null, cv = new Map();   // off: the server's clock against this phone's
  const low = n => String(n).toLowerCase(), t0 = () => Date.now() + off, live = n => { const f = F.get(low(n)); return f && f.e > t0() ? f : null; }, left = e => { const m = Math.max(1, Math.round((e - t0()) / 60e3)); return `${m} min left`; };
  const sharing = q => mine.find(s => (q.g ? s.g === q.g : !s.g && low(s.n) === low(q.n || '')) && s.e > t0());
  const S = mk('div'); S.id = 'lvS'; S.hidden = true; document.body.append(S); const b = mk('button'); b.id = 'lvB'; b.type = 'button'; b.hidden = true; const bt = mk('span'); b.innerHTML = IC.pin; b.append(bt); (document.querySelector('#hud .tl') || document.getElementById('hud')).append(b); b.addEventListener('click', () => { const s = mine.filter(q => q.e > t0()); if (s.length === 1) sheet({ n: s[0].n, g: s[0].g }); else { A.send({ t: 'lo', a: 'off' }); A.toast('You stopped sharing your place.', 2.5); } });
  // a small map around a place; drawn once for each place (of about 25 m) and kept
  function pic(x, z, w, h) { const k = [Math.round(x / 25), Math.round(z / 25), w].join(); let c = cv.get(k); if (!c) { c = mk('canvas'); c.width = w * 2; c.height = h * 2; try { A.map(c, x, z); } catch (e) { /* the card works without the picture */ } cv.set(k, c); if (cv.size > 8) cv.delete(cv.keys().next().value); } const q = mk('canvas'); q.width = c.width; q.height = c.height; q.getContext('2d').drawImage(c, 0, 0); return q; }
  const but = (t, c, f) => { const q = mk('button', c, t); q.type = 'button'; q.addEventListener('click', f); return q; };
  function sheet(q) {
    if (!A.signed()) return A.signIn(); A.look(); to = q; S.textContent = ''; const s = mk('section'), on = sharing(q), P = A.pos(), mp = mk('div', 'mp'), r = mk('div', 'rw'), x = but('', 'x', shut); s.setAttribute('role', 'dialog'); x.innerHTML = IC.x; x.setAttribute('aria-label', 'Close'); mp.append(pic(P.x, P.z, 372, 112), face(A.me(), 38));
    s.append(mk('h3', '', on ? `Sharing with ${q.n}` : `Share your map with ${q.n}`), x, mp, mk('p', '', on ? `They can see where you are in the game. ${left(on.e)}.` : q.g ? 'Everybody in the group sees where you are in the game and can come and meet you. It moves with you, and you can stop it anytime.' : `${q.n} sees where you are in the game and can come and meet you. It moves with you, and you can stop it anytime.`));
    const go = min => () => { if (A.send({ t: 'lo', a: 'on', ...(q.g ? { g: q.g } : { n: q.n }), min, x: Math.round(P.x), z: Math.round(P.z) })) shut(); else A.toast('Not connected right now.', 2); };
    if (on) r.append(but('Stop sharing', 'no', () => { stop(q); shut(); }), but('Keep sharing', 'go', shut)); else r.append(but('Share for 15 minutes', 'go', go(15)), but('1 hour', '', go(60))); s.append(r); S.append(s); S.hidden = false; A.typing(true);
  }
  function shut() { S.hidden = true; S.textContent = ''; to = null; A.typing(false); }
  function stop(q) { A.send({ t: 'lo', a: 'off', ...(q.g ? { g: q.g } : { n: q.n }) }); }
  S.addEventListener('click', e => { if (e.target === S) shut(); }); for (const e of ['pointerdown', 'mousedown', 'touchstart', 'wheel', 'touchmove', 'keyup', 'pointerup']) S.addEventListener(e, v => v.stopPropagation(), { passive: true }); addEventListener('keydown', e => { if (!S.hidden && e.key === 'Escape') { e.stopPropagation(); shut(); } }, true);
  function go(n) { const f = live(n); if (!f) return A.toast(`${n} is not sharing their place now.`, 2.5); A.go(f); }
  // the card in a chat for a line that shared a place at time `t`. from: '' = mine
  function card(from, t, q) {
    const f = from ? live(from) : sharing(q), on = f && Math.abs(t - f.s) < 15e3, c = mk('div', 'lvc' + (on ? '' : ' off')), h = mk('b'); h.innerHTML = IC.pin; h.append(from ? `${from}'s place` : 'Your place');
    if (on) { const P = from ? f : A.pos(), m = mk('div', 'mp'); m.append(pic(P.x, P.z, 232, 84), face(from || A.me(), 32)); c.append(m); }
    c.append(h, mk('small', '', on ? `Live now${from && f.i ? ', inside a building' : ''} · ${left(f.e)}` : 'This share has ended')); if (on) c.append(from ? but(`Go to ${from}`, '', () => go(from)) : but('Stop sharing', 'no', () => stop(q))); return c;
  }
  function hud() { const l = mine.filter(s => s.e > t0()), hide = !l.length, t = hide ? '' : `Sharing with ${l.length > 1 ? `${l.length} chats` : l[0].n} · ${Math.max(1, Math.round((l[0].e - t0()) / 60e3))} min`; if (b.hidden !== hide) { b.hidden = hide; document.body.classList.toggle('lvon', !hide); } if (bt.textContent !== t) bt.textContent = t; }
  setInterval(() => { for (const [k, f] of F) if (f.e <= t0()) { F.delete(k); A.gone(f); A.changed(); } hud(); }, 5000);
  return {
    on(m) {
      if (m.t === 'lome') { mine = m.l; if (m.now) off = m.now - Date.now(); hud(); A.changed(); }
      else if (m.t === 'lop') { const k = low(m.n), was = F.get(k); if (!m.e) { F.delete(k); if (was) A.gone(was); A.changed(); } else { F.set(k, m); if (m.now) off = m.now - Date.now(); A.moved(m); if (!was || was.i !== m.i) A.changed(); } }
    },
    sheet, card, go, live, sharing, list: () => [...F.values()].filter(f => f.e > t0()), pic: facePic, get open() { return !S.hidden; }, out: () => { F.clear(); mine = []; hud(); if (!S.hidden) shut(); }, test: () => ({ mine, F: [...F.values()] }),
  };
}
