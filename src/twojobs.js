// Two jobs at most (server/src/twojobs.js): when you want a third one, this bus ticket shows the pictures of the two you have, and you tear off the one you leave.
const CSS = `#twj{position:fixed;inset:0;z-index:95;display:grid;place-items:center;padding:14px;background:#0b0d12b0;font:600 16px/1.3 "Barlow Semi Condensed",system-ui,sans-serif;color:#1b1708}#twj[hidden]{display:none}#twj *{box-sizing:border-box}
#twj .t{width:min(460px,100%);max-height:100%;overflow:auto;background:#f4b81c;border-radius:16px;filter:drop-shadow(0 14px 20px #0008);animation:twIn .35s cubic-bezier(.2,.9,.3,1.1)}@keyframes twIn{from{transform:translateY(-24px);opacity:0}}#twj .k{display:flex;justify-content:space-between;background:#1b1708;color:#f4b81c;padding:7px 18px;font-size:14px;border-radius:16px 16px 0 0}
#twj h3{margin:13px 18px 3px;font:400 21px/1.12 Bungee,Impact,sans-serif}#twj p{margin:0 18px 12px;font-size:15.5px}#twj .g{display:grid;grid-template-columns:1fr 1fr;border-top:2.5px dashed #1b170866;background:#fff8e3}#twj .c{padding:13px 13px 15px;text-align:center}#twj .c+.c{border-left:2.5px dashed #1b170866}
#twj .pc{position:relative;height:clamp(84px,24vh,150px);border-radius:12px;background:#1b1708 center 25%/cover;display:grid;place-items:center;font-size:44px;margin-bottom:9px}#twj b{display:block;font-size:17px;line-height:1.15;min-height:39px;display:grid;place-items:center}
#twj button{font:inherit;font-weight:700;cursor:pointer;min-height:46px;border:0;border-radius:12px;padding:6px 14px;touch-action:manipulation}#twj .c button{width:100%;background:#1b1708;color:#fff8e3;margin-top:8px}#twj .z{display:block;width:100%;background:#fff8e3;color:#1b1708;border-top:2.5px dashed #1b170866;border-radius:0 0 16px 16px;min-height:52px}#twj button:focus-visible{outline:3px solid #2b6fff;outline-offset:-3px}
@media (max-height:430px){#twj .pc{height:84px}#twj h3{font-size:18px;margin-top:8px}#twj p{margin-bottom:7px}#twj .c{padding:8px}#twj b{min-height:0}}@media (prefers-reduced-motion:reduce){#twj .t{animation:none}}`;
let box = null;
const el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x) e.textContent = x; return e; };
export const open = () => !!box && !box.hidden;
export function shut() { if (box) box.hidden = true; }
// want: the name of the new work ('' when you only have too many), have: [{ id, name, e, img }], leave(id), stay()
export function ask({ want, have, leave, stay }) {
  if (!box) { const s = el('style'); s.textContent = CSS; document.head.append(s); box = el('div'); box.id = 'twj'; box.setAttribute('role', 'dialog'); document.body.append(box); for (const k of ['pointerdown', 'mousedown', 'touchstart', 'wheel']) box.addEventListener(k, e => e.stopPropagation()); }
  box.textContent = ''; const t = el('div', 't'), k = el('div', 'k'), g = el('div', 'g'), z = el('button', 'z', want ? 'Keep both' : 'Not now'); z.type = 'button'; z.addEventListener('click', () => { shut(); if (stay) stay(); });
  k.append(el('span', '', 'LAGOS'), el('span', '', '2 jobs only')); t.append(k, el('h3', '', `You have ${have.length} jobs`), el('p', '', want ? `To be a ${want}, leave one of them. Your rank stays if you come back.` : 'Two is the most. Leave one to work again. Your rank stays if you come back.'));
  for (const j of have) { const c = el('div', 'c'), p = el('div', 'pc', j.img ? '' : j.e), b = el('button', '', 'Leave this'); b.type = 'button'; if (j.img) p.style.backgroundImage = `url(${j.img})`; b.addEventListener('click', () => { shut(); leave(j.id); }); c.append(p, el('b', '', j.name), b); g.append(c); }
  if (have.length > 2) g.style.gridTemplateColumns = 'repeat(auto-fit,minmax(130px,1fr))'; t.append(g, z); box.append(t); box.hidden = false; z.focus({ preventScroll: true });
}
