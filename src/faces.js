// The four faces of a hotel. Nobody chats inside a hotel (people work there): you see the names, and you send a face, which stands
// over your head for everybody around you. A tap on the bar in the left corner, or keys 1 to 4 on a computer.
const CSS = `.fcb{order:3;display:flex;width:fit-content;gap:6px;margin-top:6px;padding:4px 6px;border-radius:999px;border:1px solid rgba(214,170,92,.55);background:rgba(20,15,13,.82);pointer-events:auto}
.fcb[hidden]{display:none}.fcb button{position:relative;width:42px;height:42px;border:0;border-radius:50%;padding:0;background:rgba(255,255,255,.09);color:#ff5d72;font:25px/42px "Segoe UI Emoji","Apple Color Emoji","Noto Color Emoji",sans-serif;cursor:pointer;touch-action:manipulation}
.fcb button:hover{background:rgba(255,255,255,.2)}.fcb button:active{transform:scale(.9)}.fcb button:focus-visible{outline:2px solid #ffd27a;outline-offset:1px}.fcb button:disabled{opacity:.45}
.fcb i{position:absolute;right:-2px;bottom:-2px;min-width:15px;height:15px;border-radius:8px;background:#14100d;color:#f1dfc0;font:700 10px/15px system-ui,sans-serif;text-align:center}body.touchui .fcb i{display:none}
body.homedm .fcb,body.fbon .fcb,body.pplon .fcb,body.talkon .fcb{display:none!important}body.fcon .chatlog{display:none!important}`;
export const FACE_NAMES = ['Laugh', 'Smile', 'Love', 'Wrinkled face'];

export function createFaces(A) {
  const st = document.createElement('style'); st.textContent = CSS; document.head.append(st);
  const bar = document.createElement('div'); bar.className = 'fcb'; bar.hidden = true; bar.setAttribute('role', 'group'); bar.setAttribute('aria-label', 'Send a face'); (document.querySelector('#hud .tl') || document.getElementById('hud')).append(bar);
  let on = false, mine = null, t = 0, last = -1e9, chk = 0;
  const bs = A.faces.map((f, k) => { const b = document.createElement('button'), n = document.createElement('i'); b.type = 'button'; b.textContent = f; n.textContent = k + 1; b.append(n); b.setAttribute('aria-label', FACE_NAMES[k]); b.title = FACE_NAMES[k]; b.addEventListener('click', () => { send(k); b.blur(); }); bar.append(b); return b; });
  function drop() { if (!mine) return; mine.removeFromParent(); mine.material.map.dispose(); mine.material.dispose(); mine = null; }
  function send(k) {
    const now = performance.now(); if (!on || now - last < 1200) return; last = now; if (!A.send({ t: 'face', k })) return A.toast('Not connected right now.', 2);
    drop(); mine = A.sprite(k); t = 4; for (const b of bs) b.disabled = true; setTimeout(() => { for (const b of bs) b.disabled = false; }, 1200);
  }
  addEventListener('keydown', e => { if (!on || e.repeat || e.ctrlKey || e.altKey || e.metaKey || !/^(Digit|Numpad)[1-4]$/.test(e.code) || (e.target && /INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) || !A.free()) return; send(+e.code.slice(-1) - 1); });
  return {
    send,
    tick(dt) {
      if ((chk -= dt) <= 0) { chk = .3; const w = !!A.here(); if (w !== on) { on = w; bar.hidden = !on; document.body.classList.toggle('fcon', on); if (on) A.hush(); else drop(); } }
      if (!mine) return; t -= dt; const q = A.where(); if (t <= 0 || !q) return drop();
      if (mine.parent !== q.hold) q.hold.add(mine); mine.visible = true; const d = Math.hypot(q.cx - q.x, q.cz - q.z), s = Math.min(3, Math.max(.45, d / 9)); mine.position.set(q.x, q.y + 2.1 + mine.userData.h * s * .55, q.z); mine.scale.set(mine.userData.w * s, mine.userData.h * s, 1); mine.material.opacity = Math.min(1, t * 2);
    },
  };
}
