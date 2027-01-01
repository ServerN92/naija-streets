/* ================= SWIMWEAR =================
   Bath and pool clothes, cut from the person's own body so they fit everybody: a strip of the body's surface is lifted a few
   millimetres off the skin, moves with the same bones, and its edges are drawn exactly (the shader leaves out what is past the cut).
   Men: shorts, shorts and singlet. Women: three bikinis (src/tailor.js) or a covered set from
   their own wardrobe in the colour picked, with bare feet. Nothing to download. */
export const SWIM_STYLES = { f: [['lagos', 'Lagos bikini: Ankara print, high waist'], ['balcony', 'Balcony bikini: satin and gold rings'], ['riviera', 'Riviera bikini: gold cords and bows'], ['two', 'Two-piece: bra top and short pant'], ['sport', 'Tank top and leggings'], ['tee', 'T-shirt and joggers']], m: [['short', 'Shorts only'], ['vest', 'Shorts and singlet']] };
export const SWIM_COL = [['Ocean blue', '1f6fb2', 'f4f7fa'], ['Naija green', '0b7a3e', 'ffffff'], ['Red', 'c22f2a', 'ffd9a0'], ['Black', '1b1c20', 'd8ac52'], ['Sun yellow', 'f0b71f', '20242c'], ['Pink', 'e0568f', 'fff0f5'], ['Orange', 'e5702a', 'fff3e0'], ['White', 'f3f1ea', '1f6fb2']];
const NUM = v => (Number.isFinite(v) ? v : 0).toFixed(4);
export function createSwim({ THREE, nameOf, setOutfit, tailor }) {
  const V = THREE.Vector3;
  // where every point of the body is in metres, standing straight: x to the body's left, y up from the hips, z forward
  function measure(m) {
    const B = m.skeleton.bones, at = re => { const i = B.findIndex(b => re.test(b.name)); return i < 0 ? null : { i, p: new V().setFromMatrixPosition(m.skeleton.boneInverses[i].clone().invert()), b: B[i] }; };
    const hips = at(/Hips$/), neck = at(/Neck$/), lu = at(/LeftUpLeg$/), ru = at(/RightUpLeg$/), ll = at(/LeftLeg$/), la = at(/LeftArm$/), s1 = at(/Spine1$/); if (!hips || !neck || !lu || !ru || !ll || !la) return null;
    const k = lu.b.getWorldPosition(new V()).distanceTo(ll.b.getWorldPosition(new V())) / lu.p.distanceTo(ll.p), up = neck.p.clone().sub(hips.p).normalize(), left = lu.p.clone().sub(ru.p); left.addScaledVector(up, -left.dot(up)).normalize(); const fwd = new V().crossVectors(left, up);
    const P = m.geometry.attributes.position, SI = m.geometry.attributes.skinIndex, SW = m.geometry.attributes.skinWeight, n = P.count, R = new Float32Array(n * 3), arm = new Float32Array(n), v = new V(), to = p => { const d = p.clone().sub(hips.p); return new V(d.dot(left) * k, d.dot(up) * k, d.dot(fwd) * k); }, isArm = B.map(b => /(Arm|Hand)/.test(b.name)), isLeg = B.map(b => /(Leg|Foot|Toe)/.test(b.name)), leg = new Float32Array(n);
    for (let i = 0; i < n; i++) { v.fromBufferAttribute(P, i).applyMatrix4(m.bindMatrix); const q = to(v); R[i * 3] = q.x; R[i * 3 + 1] = q.y; R[i * 3 + 2] = q.z; for (let j = 0; j < 4; j++) { const w = SW.getComponent(i, j), b = SI.getComponent(i, j); if (isArm[b]) arm[i] += w; if (isLeg[b]) leg[i] += w; } }
    return { R, arm, leg, n, k, legY: to(lu.p).y, armY: to(la.p).y, armX: Math.abs(to(la.p).x), neckY: to(neck.p).y, s1: s1 ? to(s1.p).y : .2 };
  }
  function cutOf(L, style) {   // the lines of the cut, found on this body
    let cr = 1e9, W = 0, ax = .09, ay = 0, az = -1, zc = 0, zn = 0;
    for (const Q of L) for (let i = 0; i < Q.n; i++) { const x = Q.R[i * 3], y = Q.R[i * 3 + 1], z = Q.R[i * 3 + 2], q = L[0]; if (Q.arm[i] > .3) continue; if (Math.abs(x) < .014 && y > q.legY - .22 && y < q.legY + .02) cr = Math.min(cr, y); if (Math.abs(y - q.legY - .02) < .02) W = Math.max(W, Math.abs(x)); if (x > .045 && x < .16 && y > q.s1 && y < q.armY - .06 && z > az) { az = z; ax = x; ay = y; } if (Math.abs(y - q.s1) < .03) { zc += z; zn++; } }
    const q = L[0]; if (cr > 1e8) cr = q.legY - .1; if (!W) W = .17; zc = zn ? zc / zn : 0; return { cr, W, ax, ay, zc, y0: q.legY, ys: q.armY, xs: q.armX };
  }
  // some bodies have no skin where the shorts were: the lowest open edge of the skin between two heights (Infinity: the skin is whole), so the hem can reach past it
  function skinFrom(q, y0, y1) { const P = q.m.geometry.attributes.position, I = q.m.geometry.index, K = new Map(), E = new Map(); let lo = Infinity;
    const id = i => { const s = Math.round(P.getX(i) * 1e4) + ',' + Math.round(P.getY(i) * 1e4) + ',' + Math.round(P.getZ(i) * 1e4), n = K.get(s); if (n !== undefined) return n; K.set(s, i); return i; }, y = i => q.R[i * 3 + 1], on = i => y(i) > y0 && y(i) < y1 && q.arm[i] < .2;
    for (let t = 0; t < I.count; t += 3) { const v = [I.getX(t), I.getX(t + 1), I.getX(t + 2)]; if (!v.some(on)) continue; const k = v.map(id); for (let j = 0; j < 3; j++) { const a = k[j], b = k[(j + 1) % 3]; if (a === b) continue; const s = Math.min(a, b) + '_' + Math.max(a, b), e = E.get(s); if (e) e[0]++; else E.set(s, [1, a, b]); } }
    for (const [n, a, b] of E.values()) if (n === 1 && on(a) && on(b)) lo = Math.min(lo, y(a), y(b)); return lo; }
  const GL = (style, C) => { const N = NUM, H = `float a=abs(p.x); bool fr=p.z>${N(C.zc)}; float yt=${N(C.y0 + .06)};`, bottom = `(p.y<yt && p.y>${N(C.cr)}-.05+(yt-.05-${N(C.cr)}+.05)*pow(clamp(a/${N(C.W)},0.,1.),fr?.72:1.25))`;
    const ay = C.ay, ax = C.ax, sx = Math.max(.06, C.xs * .52), y1 = ay + .06, y2 = C.ys + .06;
    const strap = `(p.y>${N(ay + .03)} && abs(a-mix(${N(ax)},${N(sx)},clamp((p.y-${N(y1)})/${N(y2 - y1)},0.,1.)))<.013)`;
    if (style === 'short') return `${H} return p.y<${N(C.top)} && p.y>${N(C.hem)};`;
    return `${H} if(p.y<${N(C.y0 - .02)}) return false; float t=clamp((p.y-${N(C.ys - .17)})/.17,0.,1.); if(p.y>${N(C.ys - .17)}){ if(a>mix(${N(C.xs + .03)},${N(C.xs - .035)},sqrt(t))) return false; if(a<${N(C.xs * .5)}*sqrt(clamp((p.y-(fr?${N(C.ys - .13)}:${N(C.ys - .05)}))/.1,0.,1.))) return false; } return p.y<${N(C.ys + .09)};`; };
  function mat(style, C, c1, c2) {
    const m = new THREE.MeshStandardMaterial({ color: '#' + c1, roughness: .82, side: THREE.DoubleSide }); m.onBeforeCompile = s => { s.uniforms.uC2 = { value: new THREE.Color('#' + c2) }; s.vertexShader = 'attribute vec3 aR; varying vec3 vR;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vR=aR;');
      const trim = style === 'short' ? `if(vR.y>${NUM(C.top - .026)} || vR.y<${NUM(C.hem + .012)}) diffuseColor.rgb=uC2;` : '';
      s.fragmentShader = `varying vec3 vR; uniform vec3 uC2;\nbool cut(vec3 p){ ${GL(style, C)} }\n` + s.fragmentShader.replace('#include <map_fragment>', `if(!cut(vR)) discard; ${trim}\n#include <map_fragment>`); }; m.customProgramCacheKey = () => 'swim' + style + JSON.stringify(C); return m; }
  // women: one of their own outfits, dyed, without the shoes (the feet come back from the whole body)
  function dressed(root, fit, col, two) { let W = dress(root, fit, col, two), done = false; const out = { get meshes() { return W.meshes; }, off() { done = true; W.off(); } };
    if (root.userData.outfitChar !== String(fit) && W.job) W.job.then(() => { if (done || root.userData.outfitChar !== String(fit)) return; W.off(); W = dress(root, fit, col, two); });   // those clothes were still on the way: till then the ones she has
    return out; }
  // cloth that stops at two heights (metres from the hips), with the edges drawn exactly
  function cropped(o, m, lo, hi) { const q = measure(o); if (!q) return null; const g0 = o.geometry, g = new THREE.BufferGeometry(); for (const n in g0.attributes) g.setAttribute(n, g0.attributes[n]); Object.assign(g, { morphAttributes: g0.morphAttributes, morphTargetsRelative: g0.morphTargetsRelative, boundingBox: g0.boundingBox, boundingSphere: g0.boundingSphere }); g.setIndex(g0.index); g.setAttribute('aH', new THREE.BufferAttribute(Float32Array.from({ length: q.n }, (_, i) => q.R[i * 3 + 1]), 1));
    m.onBeforeCompile = s => { s.vertexShader = 'attribute float aH; varying float vH;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vH=aH;'); s.fragmentShader = 'varying float vH;\n' + s.fragmentShader.replace('#include <map_fragment>', `if(vH<${NUM(lo)} || vH>${NUM(hi)}) discard;\n#include <map_fragment>`); }; m.customProgramCacheKey = () => 'crop' + NUM(lo) + NUM(hi); return g; }
  function dress(root, fit, col, two) { const c = SWIM_COL[col] || SWIM_COL[0], back = [], dye = new Map(), all = new Map(); setOutfit(root, -1); root.traverse(o => { if (o.isSkinnedMesh && o.visible && /^body/.test(nameOf(o)) && o.geometry.index) all.set(o, o.geometry.index); });
    // the tank top (outfit 15) goes with the leggings (outfit 6): the skin either of them covers is left out
    let tank = null, bra = null; const under = new Map(); root.traverse(o => { if (o.name === 'of~tank') tank = o; if (o.name === 'o6~sports_bra') bra = o; }); const mix = fit === 6 && tank && bra, crop = two && mix; let T = 0, P0 = 0, P1 = 0; if (crop) { const L = []; for (const o of all.keys()) { const q = measure(o); if (q) L.push(q); } const C = cutOf(L); T = C.ay - .115; P0 = C.y0 - .15; P1 = C.y0 + .1; }
    if (mix) { setOutfit(root, 15); for (const o of all.keys()) under.set(o, o.geometry.index); }
    const job = setOutfit(root, fit); if (mix) { tank.visible = true; bra.visible = false; } root.updateMatrixWorld(true); const feet = [];
    root.traverse(o => { if (!o.isMesh) return; const n = nameOf(o); if ((n.startsWith('o' + fit + '~') || mix && n === 'of~tank') && !/sandal|shoe|pump|sole/.test(n)) { let m = dye.get(o.material); if (!m) { m = new THREE.MeshStandardMaterial({ color: '#' + (/legging|jogger/.test(n) ? c[1] : c[2]), roughness: .7, normalMap: o.material.normalMap || null, side: THREE.DoubleSide }); dye.set(o.material, m); } back.push([o, 'material', o.material]); o.material = m; if (crop && o.isSkinnedMesh) { const g = n === 'of~tank' ? cropped(o, m, T, 9) : cropped(o, m, P0, P1); if (g) { back.push([o, 'geometry', o.geometry]); o.geometry = g; } } }
      else if (all.has(o) && o.visible && !o.geometry.groups.length) feet.push(o); });
    let shod = false; for (const o of feet) { const q = measure(o), g = o.geometry, A = all.get(o), I = g.index; if (!q || A === I) continue; const has = new Set(), ix = [], keep = under.get(o) && new Set(); if (keep) { const U = under.get(o); for (let t = 0; t < U.count; t += 3) keep.add(U.getX(t) + '_' + U.getX(t + 1) + '_' + U.getX(t + 2)); } let lo = 1e9; for (let i = 0; i < q.n; i++) lo = Math.min(lo, q.R[i * 3 + 1]); for (let t = 0; t < I.count; t += 3) { const a = I.getX(t), b = I.getX(t + 1), d = I.getX(t + 2); const id = a + '_' + b + '_' + d; has.add(id); if (!keep || keep.has(id)) ix.push(a, b, d); }
      if (crop) { ix.length = 0; const hid = (y0, y1, a, b, d) => [a, b, d].every(i => q.R[i * 3 + 1] > y0 && q.R[i * 3 + 1] < y1);   // skin everywhere but under the two pieces
        for (let t = 0; t < A.count; t += 3) { const a = A.getX(t), b = A.getX(t + 1), d = A.getX(t + 2), id = a + '_' + b + '_' + d; if (!(keep && !keep.has(id) && hid(T + .015, 9, a, b, d)) && !(!has.has(id) && hid(P0 + .015, P1 - .015, a, b, d))) ix.push(a, b, d); } }
      else for (let t = 0; t < A.count; t += 3) { const a = A.getX(t), b = A.getX(t + 1), d = A.getX(t + 2); if (q.R[a * 3 + 1] < lo + .16 && q.leg[a] > .5 && !has.has(a + '_' + b + '_' + d)) ix.push(a, b, d); }
      const b = new THREE.BufferGeometry(); for (const n in g.attributes) b.setAttribute(n, g.attributes[n]); Object.assign(b, { morphAttributes: g.morphAttributes, morphTargetsRelative: g.morphTargetsRelative, boundingBox: g.boundingBox, boundingSphere: g.boundingSphere }); b.setIndex(ix); back.push([o, 'geometry', g]); o.geometry = b; shod = true; }
    if (shod) root.traverse(o => { if (o.isMesh && o.visible && /^(shoe|o[0-9a-z]~(sandal|pump|sole))/.test(nameOf(o))) { back.push([o, 'visible', true]); o.visible = false; } });
    return { job, meshes: back.map(b => b[0]), off() { for (const [o, key, v] of back) { if (o[key] !== v) { const x = o[key]; o[key] = v; if (key === 'geometry') x.dispose(); } } for (const m of dye.values()) m.dispose(); back.length = 0; } }; }
  // put it on: root must be in its bare skin (outfit -1). Gives the way to take it off again.
  function wear(root, style, col) {
    if (tailor && tailor.has(style)) return tailor.wear(root, style, SWIM_COL[col] ? '#' + SWIM_COL[col][1] : '');
    if (style === 'two' || style === 'sport' || style === 'tee') return dressed(root, style === 'tee' ? 4 : 6, col, style === 'two');
    const body = []; root.traverse(o => { if (o.isSkinnedMesh && o.visible && /^body/.test(nameOf(o)) && o.geometry.index) body.push(o); }); root.updateMatrixWorld(true);
    const L = [], ms = [], swaps = []; for (const m of body) { const q = measure(m); if (q) { q.m = m; L.push(q); } } if (!L.length) return null;
    const C = cutOf(L), c = SWIM_COL[col] || SWIM_COL[0], parts = style === 'vest' ? ['vest', 'short'] : [style]; C.top = C.y0 + .075; C.hem = C.y0 - .235;
    // shorts are cut from the person's own football shorts when they have them: tailored cloth that hangs, not painted on (two of the men have no skin at all there)
    let G = null; root.traverse(o => { if (o.isSkinnedMesh && /^o2~shorts$/.test(nameOf(o)) && o.geometry.index) G = o; }); const SG = G && parts.includes('short') ? measure(G) : null; if (SG) { SG.m = G; let hi = -1e9, lo = 1e9; for (let i = 0; i < SG.n; i++) { hi = Math.max(hi, SG.R[i * 3 + 1]); lo = Math.min(lo, SG.R[i * 3 + 1]); } C.top = hi + .002; C.hem = Math.max(lo + .05, C.y0 - .3); for (const q of L) C.hem = Math.min(C.hem, Math.max(lo + .035, skinFrom(q, C.y0 - .4, C.y0 - .2) - .012)); }
    for (const st of parts) { const mt = st === 'vest' ? mat('vest', C, c[2], c[1]) : mat(st, C, c[1], c[2]);
      for (const q of st === 'short' && SG ? [SG] : L) { const g0 = q.m.geometry, P = g0.attributes.position, N = g0.attributes.normal, pos = new Float32Array(q.n * 3), keep = new Uint8Array(q.n), lo = st === 'vest' ? C.y0 - .06 : st === 'short' ? C.hem - .07 : C.cr - .08, hi = st === 'short' ? C.top + .04 : C.ys + .12;
        for (let i = 0; i < q.n; i++) { const y = q.R[i * 3 + 1], off = (st === 'short' && SG ? .004 : st === 'short' ? .009 + .02 * Math.min(1, Math.max(0, (C.y0 + .03 - y) / .24)) : st === 'vest' ? .007 : .004) / q.k; pos[i * 3] = P.getX(i) + N.getX(i) * off; pos[i * 3 + 1] = P.getY(i) + N.getY(i) * off; pos[i * 3 + 2] = P.getZ(i) + N.getZ(i) * off; keep[i] = (q.arm[i] < (st === 'short' ? .2 : .75) ? 1 : 0) | (y > lo && y < hi ? 2 : 0); }
        const I = g0.index, ix = []; for (let t = 0; t < I.count; t += 3) { const a = I.getX(t), b = I.getX(t + 1), d = I.getX(t + 2); if (keep[a] & keep[b] & keep[d] & 1 && (keep[a] | keep[b] | keep[d]) & 2) ix.push(a, b, d); } if (!ix.length) continue;   // (a triangle over the edge stays whole: the shader cuts it)
        const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', N); g.setAttribute('skinIndex', g0.attributes.skinIndex); g.setAttribute('skinWeight', g0.attributes.skinWeight); g.setAttribute('aR', new THREE.BufferAttribute(q.R, 3)); g.setIndex(ix);
        const s = new THREE.SkinnedMesh(g, mt); s.name = 'swimwear'; s.position.copy(q.m.position); s.quaternion.copy(q.m.quaternion); s.scale.copy(q.m.scale); s.bind(q.m.skeleton, q.m.bindMatrix); s.frustumCulled = false; s.castShadow = s.receiveShadow = true; s.layers.mask = L[0].m.layers.mask; L[0].m.parent.add(s); ms.push(s);
        } }
    // the skin under the shorts is left out, so a thigh can't push through the cloth
    if (parts.includes('short')) for (const q of L) { const g0 = q.m.geometry, I = g0.index; if (g0.groups.length) continue; const un = i => q.arm[i] < .2 && q.R[i * 3 + 1] > C.hem + .04 && q.R[i * 3 + 1] < C.top - .04, bx = []; for (let t = 0; t < I.count; t += 3) { const a = I.getX(t), b = I.getX(t + 1), d = I.getX(t + 2); if (!(un(a) && un(b) && un(d))) bx.push(a, b, d); }
      const b = new THREE.BufferGeometry(); for (const k in g0.attributes) b.setAttribute(k, g0.attributes[k]); Object.assign(b, { morphAttributes: g0.morphAttributes, morphTargetsRelative: g0.morphTargetsRelative, boundingBox: g0.boundingBox, boundingSphere: g0.boundingSphere }); b.setIndex(bx); swaps.push([q.m, g0, b]); }
    for (const w of swaps) w[0].geometry = w[2];
    return { meshes: ms, cut: C, off() { for (const s of ms) { if (s.parent) s.parent.remove(s); s.geometry.dispose(); s.material.dispose(); } ms.length = 0; for (const [m, g, b] of swaps) { if (m.geometry === b) m.geometry = g; b.dispose(); } swaps.length = 0; } };
  }
  return { wear };
}
