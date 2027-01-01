/* ================= THE LIFT SCREEN =================
   The building cut open: the top floor on top, the basement under the street, the lift standing in its shaft on the floor you
   are on. Every floor says who works there and what they do. Used by the Central Bank, the banks and the big houses.
   floors, any order: { f: number, no: what the button says, name, what, col, n: [taken, desks], mine: 'your desk 31', lock: 'STAFF ONLY', act } */
const CSS = `
#menu.lift{width:min(440px,calc(100vw - 28px));padding:0;overflow:hidden;display:flex;flex-direction:column;background:var(--lf-bg);border:1px solid var(--lf-edge);border-radius:18px;box-shadow:0 14px 40px rgba(0,0,0,.4);color:var(--lf-ink)}
#menu.lift[hidden]{display:none}#menu.lift>h2,#menu.lift>.note{display:none}#menu.lift>#menuBody{min-height:0;display:flex;flex-direction:column;overflow:hidden}
#menu.lift .done{flex:none;margin:8px 12px 12px;width:calc(100% - 24px);min-height:40px;border-radius:11px;border:1px solid var(--lf-edge);background:transparent;color:var(--lf-ink);font-weight:600}
#menu.lift.k1{--lf-bg:#171c22;--lf-ink:#f1eee6;--lf-dim:#a9b0b6;--lf-edge:#313a43;--lf-slab:#0e1216;--lf-room:#222a32;--lf-shaft:#0d1114;--lf-btn:#2d363f;--lf-lit:#f2b84b;--lf-litink:#1a1407;--lf-car:#c4cbd1;--lf-win:#f6cf7a}
#menu.lift.k2{--lf-bg:#f3eee3;--lf-ink:#26221b;--lf-dim:#756c5e;--lf-edge:#d6cbb6;--lf-slab:#cfc3ac;--lf-room:#fffdf8;--lf-shaft:#e2d8c5;--lf-btn:#efe6d4;--lf-lit:#1f6b45;--lf-litink:#fff;--lf-car:#b08d57;--lf-win:#e0a534}
#menu.lift.k3{--lf-bg:#10213a;--lf-ink:#eef3fb;--lf-dim:#9fb2cc;--lf-edge:#274368;--lf-slab:#0a1729;--lf-room:#183052;--lf-shaft:#0a1729;--lf-btn:#21416d;--lf-lit:#ffffff;--lf-litink:#10213a;--lf-car:#8fb0dc;--lf-win:#ffd98a}
.lf-top{flex:none;display:flex;align-items:center;gap:12px;padding:12px 14px 10px}.lf-top div{flex:1;min-width:0}.lf-top b{display:block;font-size:18px;line-height:1.15}.lf-top small{display:block;color:var(--lf-dim);font-size:13px;margin-top:2px}
.lf-led{flex:none;min-width:58px;height:44px;padding:0 8px;display:grid;place-items:center;border-radius:9px;background:#120d08;color:#ff9a3a;font:700 25px/1 'Barlow Semi Condensed',system-ui,sans-serif;font-variant-numeric:tabular-nums}
.lf-b{position:relative;flex:1;min-height:0;overflow-y:auto;overscroll-behavior:contain;margin:0 12px;border-radius:10px 10px 0 0;scrollbar-width:thin;scrollbar-color:var(--lf-btn) transparent}
.lf-in{position:relative;padding-top:9px}.lf-in:before{content:'';position:absolute;left:0;right:0;top:0;height:9px;background:var(--lf-slab);border-radius:9px 9px 0 0}
.lf-shaft{position:absolute;left:0;top:9px;bottom:0;width:36px;background:var(--lf-shaft)}.lf-shaft:before,.lf-shaft:after{content:'';position:absolute;top:0;bottom:0;width:1px;background:var(--lf-dim);opacity:.35}.lf-shaft:before{left:8px}.lf-shaft:after{right:8px}
.lf-car{position:absolute;left:5px;width:26px;height:38px;border-radius:4px;background:linear-gradient(90deg,var(--lf-car) 0 47%,rgba(0,0,0,.45) 47% 53%,var(--lf-car) 53%);transition:top .5s cubic-bezier(.45,.05,.3,1);z-index:2}.lf-car:before{content:'';position:absolute;left:12px;bottom:100%;height:900px;width:2px;background:var(--lf-dim);opacity:.4}
.lf-in{overflow:hidden}
.lf-f{position:relative;display:flex;align-items:center;gap:11px;width:calc(100% - 36px);margin-left:36px;min-height:52px;padding:4px 10px 4px 13px;text-align:left;background:var(--lf-room);color:inherit;border:0;border-bottom:3px solid var(--lf-slab);font:inherit;cursor:pointer}
.lf-f:before{content:'';position:absolute;left:0;top:0;bottom:0;width:4px;background:var(--c,transparent)}

.lf-f i{flex:none;width:38px;height:38px;display:grid;place-items:center;border-radius:50%;background:var(--lf-btn);border:2px solid var(--lf-edge);font:700 18px/1 'Barlow Semi Condensed',system-ui,sans-serif;font-style:normal;transition:background .15s,color .15s}
.lf-f>span:not(.lf-r){flex:1;min-width:0}.lf-f b{display:block;font-size:15.500px;line-height:1.2}.lf-f small{display:block;color:var(--lf-dim);font-size:12.500px;line-height:1.3;margin-top:1px}
.lf-f em{flex:none;font-style:normal;font-size:11.500px;font-weight:700;padding:3px 8px;border-radius:7px;border:1px solid var(--lf-edge);color:var(--lf-dim);text-align:center;max-width:104px;line-height:1.15}
.lf-r{flex:none;display:flex;flex-direction:column;align-items:flex-end;gap:4px}.lf-w{display:grid;grid-template-columns:repeat(12,5px);gap:3px 2px}.lf-w s{height:7px;border-radius:1px;background:var(--lf-btn)}.lf-w s.on{background:var(--lf-win)}.lf-r u{text-decoration:none;font-size:11.500px;line-height:1.1;color:var(--lf-dim)}
.lf-f.mine i,.lf-f.go i{background:var(--lf-lit);color:var(--lf-litink);border-color:var(--lf-lit)}.lf-f.mine em{background:var(--lf-lit);color:var(--lf-litink);border-color:var(--lf-lit)}
.lf-f.here{cursor:default}.lf-f.lock i{opacity:.55}.lf-f.no{animation:lfno .3s}@keyframes lfno{25%{transform:translateX(-5px)}75%{transform:translateX(5px)}}
@media(hover:hover){.lf-f:not(.here):hover i{border-color:var(--lf-lit)}}.lf-f:focus-visible{outline:2px solid var(--lf-lit);outline-offset:-3px}
.lf-gap{margin-left:36px;height:15px;padding-left:13px;font-size:10.500px;line-height:14px;color:var(--lf-dim);background:var(--lf-slab)}
.lf-road{position:relative;z-index:1;height:20px;padding-right:10px;font-size:11px;line-height:20px;text-align:right;color:#f3ecd6;background:#3c3a36;border-top:3px solid #6f6a5f}
@media(max-height:440px){.lf-top{padding:8px 12px 7px}.lf-led{height:36px;font-size:21px}.lf-f{min-height:52px;padding-top:4px;padding-bottom:4px}#menu.lift .done{margin:6px 12px 8px;min-height:34px}}
@media(prefers-reduced-motion:reduce){.lf-car{transition:none}.lf-f.no{animation:none}}`;
export const LIFT_LOOK = { k: 2 };
export function liftUI(box, menu, T, el) {
  if (!document.getElementById('lf-css')) { const s = document.createElement('style'); s.id = 'lf-css'; s.textContent = CSS; document.head.append(s); }
  menu.classList.remove('k1', 'k2', 'k3'); menu.classList.add('k' + LIFT_LOOK.k); box.textContent = '';
  const F = [...T.floors].sort((a, b) => b.f - a.f), no = q => q.no || String(q.f), at = F.find(q => q.f === T.here);
  const top = el('div', 'lf-top'), t = el('div'), led = el('span', 'lf-led', at ? no(at) : ''); t.append(el('b', null, T.title), el('small', null, at ? `You are here: ${at.name}` : 'Choose a floor')); top.append(t, led);
  const b = el('div', 'lf-b'), n = el('div', 'lf-in'), shaft = el('div', 'lf-shaft'), car = el('div', 'lf-car'); n.append(shaft); shaft.append(car); let last = null, busy = false; const rows = new Map();
  const put = r => { car.style.top = `${r.offsetTop - shaft.offsetTop + (r.offsetHeight - 3 - 38) / 2}px`; };
  for (const q of F) {
    if (last && last.f >= 0 && q.f < 0) n.append(el('div', 'lf-road', 'Street'));
    else if (last && last.f - q.f > 1) { const hi = last.f - 1, lo = q.f + 1; n.append(el('div', 'lf-gap', hi === lo ? `Floor ${lo}` : `Floors ${lo} to ${hi}`)); }
    const here = q.f === T.here, r = el('button', 'lf-f' + (here ? ' here' : '') + (q.mine ? ' mine' : '') + (q.lock ? ' lock' : '')); r.type = 'button'; if (q.col) r.style.setProperty('--c', q.col);
    r.setAttribute('aria-label', `${no(q)}: ${q.name}${here ? ', you are here' : ''}`); const tx = el('span'); tx.append(el('b', null, q.name), el('small', null, q.what));
    r.append(el('i', null, no(q)), tx); const tag = here ? 'You are here' : q.mine || q.lock, R = el('span', 'lf-r');
    if (q.n) { const w = el('span', 'lf-w'); for (let k = 0; k < q.n[1]; k++) w.append(el('s', k < q.n[0] ? 'on' : '')); R.append(w); }   // an office window for every desk, lit when somebody has it
    if (tag) R.append(el('em', null, tag)); else if (q.n) R.append(el('u', null, `${q.n[0]} of ${q.n[1]} desks`)); if (R.childNodes.length) r.append(R);
    r.addEventListener('click', () => { if (busy || here) return; if (q.lock) { r.classList.remove('no'); void r.offsetWidth; r.classList.add('no'); q.act(); return; } busy = true; r.classList.add('go'); led.textContent = `${no(q)} ${q.f > T.here ? '▲' : '▼'}`; put(r); setTimeout(q.act, 520); });
    n.append(r); rows.set(q.f, r); last = q; }
  b.append(n); box.append(top, b); menu.hidden = false;
  const me = rows.get(T.here), mine = F.find(q => q.mine); if (me) { car.style.transition = 'none'; put(me); void car.offsetWidth; car.style.transition = ''; }
  const see = mine && mine.f !== T.here ? rows.get(mine.f) : me; if (see) b.scrollTop = Math.max(0, see.offsetTop - (b.clientHeight - see.offsetHeight) / 2);
}
