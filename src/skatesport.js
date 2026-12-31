// Skateboarding as a sport of its own: the speed, the boost, the trick line, the balance bar, the challenges and the
// levels, and the card that says what the board is and how to ride it. The ride itself is in game.js (updateSkate) and
// src/skater.js (the body).
//   api: {touch(), cash(n), toast, beep, naira, ride()}
const h = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; };
const nice = s => s.toLowerCase().replace(/(^|[\s-])[a-z]/g, m => m.toUpperCase());
export const SK_LEVELS = [['Beginner', 0], ['Street Kid', 1500], ['Roller', 5000], ['Pusher', 12000], ['Area Skater', 25000], ['Trickster', 45000], ['Lagos Flyer', 75000], ['Bridge Boss', 120000], ['City Legend', 200000], ['King of the Board', 350000]];
// the challenges, one after the other: [what to do (phone), (keyboard), what counts, how much of it, the pay]
const GOALS = [
  ['Tap OLLIE to jump', 'Press SPACE to jump', e => e.k === 'trick' && e.n === 'OLLIE', 1, 500],
  ['Reach 40 km/h', 0, e => e.k === 'speed' && e.v, 40, 500],
  ['Tap KICKFLIP and land it', 'Press J and land a Kickflip', e => e.k === 'land' && e.n === 'KICKFLIP', 1, 1000],
  ['Hold BOOST and reach 65 km/h', 'Hold SHIFT and reach 65 km/h', e => e.k === 'speed' && e.v, 65, 1000],
  ['Hold MANUAL for 1.5 seconds', 'Hold U for 1.5 seconds', e => e.k === 'manual' && e.v, 1.5, 1000],
  ['Land 2 tricks in one line', 0, e => e.k === 'bank' && e.tricks, 2, 1500],
  ['Jump on a road barrier and grind it', 0, e => e.k === 'grind' && e.v, .5, 2000],
  ['Brake and turn at speed: Power Slide', 0, e => e.k === 'slide' && e.v, .5, 1000],
  ['Land a 360 Flip', 0, e => e.k === 'land' && e.n === '360 FLIP', 1, 1500],
  ['Jump, then hold GRAB', 'Jump, then hold SPACE to grab', e => e.k === 'land' && e.n === 'INDY GRAB', 1, 1500],
  ['Skate 500 m without falling', 0, e => e.k === 'dist' && e.v, 500, 2000],
  ['Score 1,500 in one line', 0, e => e.k === 'bank' && e.pts, 1500, 2000],
  ['Land a 360 Spin', 0, e => e.k === 'land' && e.n === '360 SPIN', 1, 2000],
  ['Hold a manual for 3 seconds', 0, e => e.k === 'manual' && e.v, 3, 2000],
  ['Land 4 tricks in one line', 0, e => e.k === 'bank' && e.tricks, 4, 2500],
  ['Grind for 1.5 seconds', 0, e => e.k === 'grind' && e.v, 1.5, 2500],
  ['Land a Double Flip', 0, e => e.k === 'land' && e.n === 'DOUBLE FLIP', 1, 3000],
  ['Score 5,000 in one line', 0, e => e.k === 'bank' && e.pts, 5000, 3000],
  ['Skate 2 km without falling', 0, e => e.k === 'dist' && e.v, 2000, 4000],
  ['Land a 720 Spin', 0, e => e.k === 'land' && e.n === '720 SPIN', 1, 5000],
  ['Score 12,000 in one line', 0, e => e.k === 'bank' && e.pts, 12000, 6000],
];
const CSS = `
#skh{position:absolute;inset:0;pointer-events:none;z-index:6;color:#fff;font-family:"Barlow Semi Condensed",system-ui,sans-serif}#skh [hidden]{display:none!important}
body.skating #speedo,body.touchui.skating #loc{display:none}body.touchui.skating:has(#prompt:not([hidden])) #skh .skv{opacity:0}
/* the speed and the boost */
#skh .skv{position:absolute;left:50%;transform:translateX(-50%);bottom:calc(12px + var(--sb,0px));display:flex;align-items:baseline;gap:5px;padding:6px 16px 12px;border-radius:14px;background:rgba(14,17,22,.62)}
#skh .skv b{font:700 30px/1 "Barlow Semi Condensed",system-ui,sans-serif;font-variant-numeric:tabular-nums;min-width:1.1em;text-align:right}#skh .skv small{font-size:12.5px;font-weight:600;color:#c9ccd2}
#skh .skv i{position:absolute;left:14px;right:14px;bottom:6px;height:3px;border-radius:3px;background:rgba(255,255,255,.18);overflow:hidden}#skh .skv i::before{content:'';position:absolute;inset:0;border-radius:3px;background:#3ddc84;transform-origin:left;transform:scaleX(var(--bo,1))}
#skh.bo .skv i::before{background:#ffb020}
body:not(.touchui) #skh .skv{left:auto;right:calc(24px + var(--sr,0px));transform:none;bottom:24px}body:not(.touchui) #skh .skv b{font-size:44px}
/* the trick line */
#skh .skl{position:absolute;left:50%;width:max-content;top:21%;transform:translateX(-50%);display:flex;align-items:center;gap:10px;max-width:min(560px,56vw);padding:7px 14px 9px;border-radius:14px;background:rgba(14,17,22,.72);overflow:hidden;transition:opacity .2s}
#skh .skl .n{font-size:16px;font-weight:600;line-height:1.15;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;direction:ltr}#skh .skl .p{font-size:20px;font-weight:700;line-height:1;font-variant-numeric:tabular-nums;color:#ffd257;white-space:nowrap}
#skh .skl .x{font-size:13px;font-weight:700;line-height:1;padding:4px 7px;border-radius:8px;background:rgba(255,255,255,.14);white-space:nowrap}#skh .skl .bst{font-size:12px;font-weight:700;color:#7ff0ae;white-space:nowrap}
#skh .skl u{position:absolute;left:0;bottom:0;width:100%;height:2.5px;background:#ffd257;transform-origin:left}
#skh .skl.done{animation:skin .28s cubic-bezier(.2,.9,.3,1.15)}@keyframes skin{from{transform:translateX(-50%) scale(.9);opacity:.3}to{transform:translateX(-50%) scale(1);opacity:1}}
/* a list at the side, one trick under the other */
#skh .skl{left:calc(150px + var(--sl,0px));top:30%;transform:none;display:block;background:none;overflow:visible;padding:0 0 0 11px;border-left:3px solid #ffd257;border-radius:0;text-shadow:0 1px 3px rgba(0,0,0,.8)}#skh .skl .n{white-space:pre-line;font-size:15.5px;line-height:1.3}#skh .skl .p{display:inline-block;font-size:24px;margin-top:4px}#skh .skl .x{display:inline-block;margin-left:7px;vertical-align:3px}#skh .skl .bst{margin-left:7px}#skh .skl u{display:none}#skh .skl.done{animation:none}
#skh .skv{background:none;text-shadow:0 1px 4px rgba(0,0,0,.8)}#skh .skv b{font-size:36px}
/* the balance on a manual */
#skh .skb{position:absolute;left:50%;transform:translateX(-50%);bottom:calc(84px + var(--sb,0px));width:132px;text-align:center;font-size:12.5px;font-weight:600;text-shadow:0 1px 3px rgba(0,0,0,.8)}#skh .skb i{display:block;height:7px;margin-bottom:4px;border-radius:5px;background:linear-gradient(90deg,#3ddc84 0 55%,#ffb020 78%,#e5484d);position:relative}#skh .skb i::after{content:'';position:absolute;top:-3px;left:calc(var(--q,0)*100% - 2px);width:4px;height:13px;border-radius:3px;background:#fff;box-shadow:0 0 0 1.5px rgba(0,0,0,.5)}
body:not(.touchui) #skh .skb{bottom:60px}
/* the challenge */
#skh .skg{position:absolute;left:calc(64px + var(--sl,0px));top:calc(62px + var(--st,0px));display:flex;align-items:center;gap:8px;max-width:250px;padding:5px 12px 5px 6px;border-radius:999px;background:rgba(14,17,22,.62);font-size:13.5px;font-weight:600;line-height:1.15}#skh .skg em{flex:none;width:28px;height:28px;border-radius:50%;font:700 12.5px/28px "Barlow Semi Condensed",system-ui,sans-serif;text-align:center;background:radial-gradient(circle,#11151b 0 11px,transparent 11.5px),conic-gradient(#3ddc84 calc(var(--gp,0)*1%),rgba(255,255,255,.2) 0)}
#skh .skg.ok{background:#1c7c45}body:not(.touchui) #skh .skg{left:auto;right:calc(176px + var(--sr,0px));top:auto;bottom:26px;font-size:15px;max-width:340px;padding:8px 16px 8px 8px}
@media (orientation:portrait){body.touchui.skating #prompt{bottom:calc(96px + var(--sb,0px))!important;top:auto!important}body.touchui #skh .skg{top:calc(154px + var(--st,0px));left:14px}body.touchui #skh .skv{bottom:calc(96px + var(--sb,0px))}body.touchui #skh .skb{bottom:calc(158px + var(--sb,0px))}#skh .skl{max-width:86vw;top:29%}#skh .skl{left:20px}}
@media (orientation:landscape) and (max-width:640px){body.touchui #skh .skl{top:calc(124px + var(--st,0px))}body.touchui #skh .skg{left:calc(12px + var(--sl,0px));top:calc(80px + var(--st,0px));max-width:210px}}
/* the card: what it is and how to ride */
#skCard{position:fixed;z-index:61;left:50%;top:50%;transform:translate(-50%,-50%);width:min(560px,calc(100vw - 28px));max-height:calc(100vh - 24px);max-height:calc(100dvh - 24px);overflow:auto;box-sizing:border-box;padding:14px 16px;border-radius:18px;background:rgba(16,17,20,.96);color:#fff;font:500 14.5px/1.35 "Barlow Semi Condensed",system-ui,sans-serif;box-shadow:0 16px 48px rgba(0,0,0,.6);pointer-events:auto;touch-action:pan-y}#skCard[hidden]{display:none}
#skCard .t{display:flex;align-items:center;gap:10px}#skCard .t b{flex:1;font-size:21px;font-weight:700}#skCard button{font:inherit;color:inherit;cursor:pointer;border:0}#skCard .c{width:44px;height:44px;margin:-6px -8px -6px 0;border-radius:50%;background:rgba(255,255,255,.1);font-size:17px}
#skCard p{margin:4px 0 10px;color:#d3d5da}#skCard .lv{display:flex;align-items:center;gap:10px;padding:9px 12px;border-radius:12px;background:rgba(255,255,255,.07);margin-bottom:10px}#skCard .lv div{flex:1}#skCard .lv b{font-size:15.5px}#skCard .lv i{display:block;height:6px;border-radius:4px;margin-top:6px;background:rgba(255,255,255,.16);overflow:hidden}#skCard .lv i::before{content:'';display:block;height:100%;border-radius:4px;width:calc(var(--p,0)*1%);background:#3ddc84}#skCard .lv span{color:#c9ccd2;font-size:13px}
#skCard dl{display:grid;grid-template-columns:auto 1fr auto 1fr;gap:7px 10px;margin:0 0 12px;align-items:baseline}#skCard dt{font-weight:700;font-size:13px;padding:2px 8px;border-radius:7px;background:rgba(255,255,255,.13);text-align:center;white-space:nowrap}#skCard dd{margin:0;color:#e6e7ea;font-size:14px;line-height:1.25}
#skCard .r{width:100%;min-height:48px;border-radius:13px;background:#3ddc84;color:#0b1a10;font-weight:700;font-size:17px}@media (max-width:480px){#skCard dl{grid-template-columns:auto 1fr}}`;

export function createSkate(api) {
  { const s = document.createElement('style'); s.textContent = CSS; document.head.append(s); }
  const KEY = 'naija-skate', D = (() => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; } })(); D.xp = +D.xp || 0; D.g = D.g | 0; D.best = +D.best || 0; D.top = +D.top || 0;
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(D)); } catch (e) { } };
  const S = { on: false, show: 0, dist: 0, okT: 0, k: {}, live: '' };
  const R = h('div'); R.id = 'skh'; R.hidden = true;
  const sp = h('div', 'skv'), spB = h('b', null, '0'); sp.append(spB, h('small', null, 'km/h'), h('i')); sp.hidden = true;
  const tr = h('div', 'skl'), tn = h('div', 'n'), tp = h('div', 'p'), tx = h('div', 'x'), tb = h('div', 'bst', 'New best'), tu = h('u'); tr.append(tn, tp, tx, tb, tu); tr.hidden = true;
  const ba = h('div', 'skb'); ba.append(h('i'), h('span', null, 'Let go before red')); ba.hidden = true;
  const go = h('div', 'skg'), ge = h('em'), gt = h('span'); go.append(ge, gt); go.hidden = true;
  R.append(sp, tr, ba, go); (document.getElementById('hud') || document.body).append(R);
  const set = (e, k, v) => { if (S.k[k] === v) return; S.k[k] = v; e.style.setProperty(k, v); }, txt = (e, v) => { if (e.textContent !== v) e.textContent = v; };
  const level = () => { let i = 0; while (i < SK_LEVELS.length - 1 && D.xp >= SK_LEVELS[i + 1][1]) i++; const a = SK_LEVELS[i][1], n = SK_LEVELS[i + 1]; return { n: i + 1, name: SK_LEVELS[i][0], p: n ? Math.round((D.xp - a) / (n[1] - a) * 100) : 100, left: n ? n[1] - D.xp : 0, next: n ? n[0] : '' }; };
  const goalText = () => { const G = GOALS[D.g]; return G ? (!api.touch() && G[1]) || G[0] : D.best ? `Beat your best: ${D.best.toLocaleString()}` : 'Make your best line'; };
  function goal() { go.classList.remove('ok'); txt(ge, String(level().n)); txt(gt, goalText()); set(go, '--gp', '0'); }
  // something happened on the board
  function ev(e) {
    const G = GOALS[D.g]; if (!G || S.okT > 0) return; const v = +G[2](e) || 0; if (v <= 0) return; if (G[3] > 1) { const p = Math.min(100, Math.round(v / G[3] * 100)); if (e.k !== 'bank') set(go, '--gp', String(p)); }
    if (v >= G[3]) { D.g++; save(); S.okT = 3; go.classList.add('ok'); set(go, '--gp', '100'); txt(gt, `Done! ${api.naira(G[4])} for you`); api.cash(G[4]); api.beep(880, .1, .12); setTimeout(() => api.beep(1320, .14, .12), 110); } }
  const names = L => { const c = new Map(); for (const x of L) c.set(x, (c.get(x) || 0) + 1); return [...c].slice(-4).map(([k, n]) => nice(k) + (n > 1 ? ` ×${n}` : '')).join('\n'); };
  function line(n, p, m, live, best) { tr.hidden = false; txt(tn, n); txt(tp, (live ? '' : '+') + Math.round(p).toLocaleString()); tx.hidden = !(m > 1); txt(tx, '×' + m); tb.hidden = !best; tu.hidden = !live; }
  // the line is finished and landed: show what it is worth
  function bank(list, pts, mult) { const all = Math.round(pts * mult), tricks = list.filter(x => !/OLLIE$/.test(x)).length, lv = level().n, best = all > D.best && all >= 300; D.xp += all; if (all > D.best) D.best = all; save();
    line(names(list), all, 1, false, best); tr.classList.remove('done'); void tr.offsetWidth; tr.classList.add('done'); S.show = 2.4; S.live = ''; ev({ k: 'bank', pts: all, tricks });
    const L = level(); if (L.n > lv) { api.toast(`Skate level ${L.n}: ${L.name}!`, 3); api.beep(990, .16, .14); } return all; }
  // any other skill (drift, wheelie): the same clean line
  function flash(n, pts, sub) { line(nice(n), pts, 1, false, false); if (sub) { tx.hidden = false; txt(tx, sub); } S.show = 2.2; R.hidden = false; tr.classList.remove('done'); void tr.offsetWidth; tr.classList.add('done'); }
  function on(v) { if (S.on === v) return; S.on = v; S.dist = 0; document.body.classList.toggle('skating', v); sp.hidden = go.hidden = !v; ba.hidden = true; S.live = ''; if (v) { D.rode = 1; save(); R.hidden = false; goal(); } else if (S.show <= 0) tr.hidden = true; }
  // every frame on the board: q {sp, boost, boosting, man (0..1 or 0), combo {list, pts, t}}
  function ride(dt, q) { const k = Math.round(q.sp * 3.6); if (k !== S.kv) { S.kv = k; txt(spB, String(k)); ev({ k: 'speed', v: k }); if (k > D.top) D.top = k; }
    set(R, '--bo', q.boost.toFixed(2)); if (S.bo !== q.boosting) { S.bo = q.boosting; R.classList.toggle('bo', !!q.boosting); }
    ba.hidden = !(q.man > 0); if (q.man > 0) set(ba, '--q', Math.min(1, q.man).toFixed(2));
    S.dist += q.sp * dt; if ((S.dT = (S.dT || 0) - dt) <= 0) { S.dT = .4; ev({ k: 'dist', v: Math.round(S.dist) }); }
    const C = q.combo || (q.now ? { list: [], pts: 0, t: 2.4 } : null); if (C && (C.list.length || q.now)) { const m = q.mult, s = names(q.now ? [...C.list, q.now] : C.list); S.show = 0; tr.classList.remove('done'); line(s, C.pts + (q.extra || 0), m, true, false); tu.style.transform = `scaleX(${Math.max(0, Math.min(1, C.t / 2.4)).toFixed(3)})`; } }
  function fall() { S.dist = 0; tr.hidden = true; S.show = 0; }
  function tick(dt) { if (S.show > 0 && (S.show -= dt) <= 0) { tr.hidden = true; if (!S.on) R.hidden = true; } if (S.okT > 0 && (S.okT -= dt) <= 0) goal(); }
  // ---- the card
  const C = h('section'); C.id = 'skCard'; C.hidden = true; C.setAttribute('role', 'dialog'); C.setAttribute('aria-label', 'Your skateboard'); document.body.append(C); for (const e of ['pointerdown', 'mousedown', 'touchstart', 'wheel']) C.addEventListener(e, x => x.stopPropagation(), { passive: true });
  function close() { C.hidden = true; }
  function card() { const T = api.touch(), L = level(); C.textContent = ''; const t = h('div', 't'), x = h('button', 'c', '✕'); x.type = 'button'; x.setAttribute('aria-label', 'Close'); x.addEventListener('click', close); t.append(h('b', null, 'Your skateboard'), x);
    const lv = h('div', 'lv'), a = h('div'), bar = h('i'); bar.style.setProperty('--p', L.p); a.append(h('b', null, `Level ${L.n} · ${L.name}`), bar); lv.append(a, h('span', null, L.next ? `${L.left.toLocaleString()} points to ${L.next}` : 'Top level'));
    const dl = h('dl'), rows = T ? [['PUSH', 'Hold to go'], ['BRAKE', 'Slow down'], ['OLLIE', 'Jump. Tap again and hold: grab'], ['TRICK', 'Tap for a trick, or swipe up, down, left, right'], ['BOOST', 'Hold to fly. Tricks fill it'], ['MANUAL', 'Hold to ride on two wheels'], ['Slide', 'BRAKE and turn at speed'], ['Grind', 'Jump on a road barrier']]
      : [['W', 'Push'], ['S', 'Brake'], ['Space', 'Jump. Hold again in the air: grab'], ['J K L I O', 'Tricks. Hold A or D for harder ones'], ['Shift', 'Hold to boost. Tricks fill it'], ['U', 'Hold to ride on two wheels'], ['Slide', 'S and turn at speed'], ['Grind', 'Jump on a road barrier']];
    for (const [k, v] of rows) dl.append(h('dt', null, k), h('dd', null, v)); const r = h('button', 'r', 'Ride now'); r.type = 'button'; r.addEventListener('click', () => { close(); api.ride(); });
    C.append(t, h('p', null, 'It is yours, free. It stays in your bag, so you can ride anywhere outside. Do tricks, link them in one line, finish challenges and earn money.'), lv, dl, r); C.hidden = false; C.scrollTop = 0; if (document.pointerLockElement) document.exitPointerLock(); }
  return { on, ride, ev, bank, flash, fall, tick, card, close, level, isOpen: () => !C.hidden, D, save, goalText, state: () => ({ ...D, goal: goalText(), lv: level(), tr: tr.hidden ? null : tr.innerText, gp: S.k['--gp'], ok: S.okT }) };
}
