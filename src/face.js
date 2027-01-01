/* Living faces: our people blink, move their mouths when they talk, some keep a small smile, and the ones close to you
   turn their head to look at you. The heads carry three morph targets made in Blender from MakeHuman's own expression
   units (tools/character/face_units.py): blink, mouth_open, smile. Old files without them are simply skipped.
   Call on(inner, ctx) for each person's body when it is made (ctx: anything with .clip, the name of the move it plays),
   talk(inner, seconds) when they say something, and tick(dt, camera, me) once a frame after the moves are updated. */
const TALK = /talk|phone|argue|shout|laugh|sell|call|haggle|preach|beg/i;
export function createFaces(THREE) {
  const L = [], _p = new THREE.Vector3(), _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _f = new THREE.Vector3(), Y = new THREE.Vector3(0, 1, 0);
  let n = 0;
  function on(inner, ctx = null, opt = {}) {
    if (!inner) return;
    let head = null, bone = null;
    inner.traverse(o => { if (!head && o.isMesh && o.morphTargetDictionary && o.morphTargetDictionary.blink != null) head = o; if (!bone && o.isBone && /Head$/.test(o.name)) bone = o; });
    if (!head) return;
    const D = head.morphTargetDictionary;
    inner.traverse(o => { if (o !== head && o.isMesh && o.morphTargetDictionary && o.morphTargetDictionary.blink === D.blink && o.morphTargetInfluences.length === head.morphTargetInfluences.length) o.morphTargetInfluences = head.morphTargetInfluences; });   // a face in several parts (skin, teeth, lashes) moves as one
    L.push({ m: head, inf: head.morphTargetInfluences, b: D.blink, o: D.mouth_open, s: D.smile, root: inner, ctx, bone, look: opt.look !== false,
      nb: .5 + Math.random() * 4, bt: -1, mo: 0, ph: Math.random() * 50, sm: opt.smile != null ? opt.smile : Math.random() < .35 ? .2 + Math.random() * .25 : 0, g: 0, gq: null, gb: null });
  }
  function talk(inner, sec = 1.5) { if (inner) inner.userData.talkT = Math.max(inner.userData.talkT || 0, sec); }
  function live(r) { let o = r; while (o.parent) o = o.parent; return o.isScene; }
  function visible(r) { for (let o = r; o; o = o.parent) if (!o.visible) return false; return true; }
  function tick(dt, cam, me) {
    if (!L.length || !cam) return;
    if (++n % 60 === 0) for (let i = L.length - 1; i >= 0; i--) if (!live(L[i].root)) L.splice(i, 1);
    const cx = cam.position.x, cz = cam.position.z;
    for (const e of L) {
      const r = e.root, ud = r.userData; if (ud.talkT > 0) ud.talkT -= dt; if (ud.joyT > 0) ud.joyT -= dt;
      if (!visible(r)) continue;
      r.getWorldPosition(_p); const d = Math.hypot(_p.x - cx, _p.z - cz); if (d > 26) continue;   // too far to see a face
      // blink: every 2-6 s, a little under a fifth of a second
      e.nb -= dt; if (e.nb <= 0 && e.bt < 0) { e.bt = 0; e.nb = 2 + Math.random() * 4; if (Math.random() < .15) e.nb = .25; }   // (now and then a double blink)
      let k = 0; if (e.bt >= 0) { e.bt += dt; k = e.bt < .07 ? e.bt / .07 : e.bt < .17 ? 1 - (e.bt - .07) / .1 : (e.bt = -1, 0); }
      e.inf[e.b] = k;
      // the mouth: syllables while they talk
      const talking = ud.talkT > 0 || (e.ctx && e.ctx.clip && TALK.test(e.ctx.clip));
      e.ph += dt; const want = talking ? Math.max(0, .15 + .55 * Math.sin(e.ph * 13) * Math.sin(e.ph * 4.7 + 1) + .3 * Math.sin(e.ph * 23)) : 0;
      e.mo += (Math.min(1, want) - e.mo) * Math.min(1, dt * 18); if (e.o != null) e.inf[e.o] = e.mo;
      if (e.s != null) { e.j = (e.j || 0) + ((ud.joyT > 0 ? 1 : 0) - (e.j || 0)) * Math.min(1, dt * 9); e.inf[e.s] = (e.sm + (talking ? .15 : 0)) * (1 - e.j) + e.j * 1.6; }   // (joyT: a big smile, the money dance; the lips stay closed, there are no teeth)
      // look at you: a near person turns the head (not the body) toward you, smoothly, and only if you are in front
      if (!e.bone || !e.look || !me) continue;
      const B = e.bone;
      if (e.gq && e.gb && B.quaternion.equals(e.gb)) B.quaternion.copy(e.gq);   // their move did not set the head this frame: take our turn back off first
      const want2 = d < 9 && Math.hypot(me.x - _p.x, me.z - _p.z) < 3.6 ? 1 : 0;
      e.g += (want2 - e.g) * Math.min(1, dt * 3);
      if (e.g < .01) { e.gq = null; continue; }
      B.updateWorldMatrix(true, false); B.getWorldPosition(_p); B.getWorldQuaternion(_q);
      _f.set(0, 0, 1).applyQuaternion(_q); const now = Math.atan2(_f.x, _f.z), to = Math.atan2(me.x - _p.x, me.z - _p.z);
      let a = to - now; a = Math.atan2(Math.sin(a), Math.cos(a));
      if (Math.abs(a) > 1.9) { e.gq = null; continue; }   // you are behind them
      a = Math.max(-.7, Math.min(.7, a * .8)) * e.g;   // (most of the way: people turn the eyes too)
      e.gq = B.quaternion.clone();
      B.parent.getWorldQuaternion(_q2); _q.setFromAxisAngle(Y, a);
      B.quaternion.premultiply(_q2.clone().invert().multiply(_q).multiply(_q2));   // a turn about the world's up, in the bone's own frame
      e.gb = B.quaternion.clone();
    }
  }
  return { on, talk, tick, count: () => L.length };
}
