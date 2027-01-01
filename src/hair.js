/* Hairstyles: the barbers and the salons change your hair, and it stays with you.
   The styles were made in the user's Blender (naija_rooms/hair/hair_job.py): assets/models/hair/hair_<style>.glb is one style
   fitted to a reference head, moved so its anchor (the top of the head) is the origin; hair.json says how it sits on every
   person (k: a scale, a: the anchor in that person's own rest frame) and the caps made on each head (hair_<style>_<pid>.glb).
   A style goes on as a skinned mesh bound to the person's own skeleton: the Head bone, and below the neck the shoulders too
   for long hair. The person's own hair (and a man's cut, his "scalp") hide under it.
   Your hair is in the life record (hair: {pid: style}); wigs you own in wigs: [style]. */
export function createHair(A) {
  const THREE = A.THREE, H = { J: null, P: null, glbs: new Map(), busy: false };
  const CAT = { cut: 'Cuts', natural: 'Natural', braids: 'Braids and locs', euro: 'Other styles', wig: 'Wigs', beard: 'Beards' };
    function load() {
    if (H.P) return H.P;
    H.P = A.json('assets/models/hair/hair.json').then(J => { H.J = J; H.by = {}; for (const s of J.styles) H.by[s.id] = s; return J; });
    H.P.catch(e => { console.warn('hair', e); H.P = null; }); return H.P;
  }
  const styles = () => (H.J ? H.J.styles : []), byId = id => H.by && H.by[id];
  const thumb = (s, px) => { const J = H.J; if (!J || !J.atlas || s.ti == null) return ''; const c = J.atlas.cols, r = J.atlas.rows, x = s.ti % c, y = Math.floor(s.ti / c);
    return `background:url(${A.assetUrl('hair/' + J.atlas.file)}) ${-x * px}px ${-y * px}px/${c * px}px ${r * px}px no-repeat`; };
  // the same picture filling a square card of any size
  const tile = s => { const J = H.J; if (!J || !J.atlas || s.ti == null) return ''; const c = J.atlas.cols, r = J.atlas.rows, p = (i, n) => n > 1 ? (i / (n - 1) * 100).toFixed(3) : 0;
    return `width:100%;height:100%;background:url(${A.assetUrl('hair/' + J.atlas.file)}) ${p(s.ti % c, c)}% ${p(Math.floor(s.ti / c), r)}%/${c * 100}% ${r * 100}% no-repeat`; };
  // the style's mesh for a person: the shared one, or the cap made on that head
  function glb(name) {
    if (H.glbs.has(name)) return H.glbs.get(name);
    const p = A.glb('hair/' + name).then(g => { let mesh = null; g.scene.traverse(o => { if (!mesh && o.isMesh) mesh = o; }); if (!mesh) throw new Error('no mesh in ' + name);
      mesh.updateMatrixWorld(true); const geo = mesh.geometry.clone().applyMatrix4(mesh.matrixWorld); const m = mesh.material;
      m.side = THREE.DoubleSide; if (m.map) { m.map.colorSpace = THREE.SRGBColorSpace; m.map.anisotropy = 4; } if (m.transparent || m.alphaTest > 0 || (m.map && (m.map.format === THREE.RGBAFormat))) { m.transparent = false; m.alphaTest = .34; m.depthWrite = true; }
      m.roughness = Math.max(.45, m.roughness || .5); m.metalness = 0; m.emissive = m.map ? new THREE.Color(0xffffff) : m.color.clone(); m.emissiveMap = m.map || null; m.emissiveIntensity = 0;
      let paint = null; g.scene.traverse(o => { if (o.userData.paint) paint = o.userData.paint; });   // a cut painted on the skin itself: [u, v, width, height] of its place in the person's own skin picture
      if (paint) { const t = m.map; t.offset.set(-paint[0] / paint[2], -paint[1] / paint[3]); t.repeat.set(1 / paint[2], 1 / paint[3]); }
      return { geo, mat: m, paint }; });
    p.catch(() => H.glbs.delete(name)); H.glbs.set(name, p); return p;
  }
  const fileFor = (s, pid) => (H.J.caps && H.J.caps[s.id] && H.J.caps[s.id][pid] ? `hair_${s.id}_${pid}` : s.fits && s.fits[pid] ? `hair_${s.id}` : null);
  // the person's own hair groups (and a man's cut) on or off
  function own(root, on, scalpOff) { const s = root.userData.outfitAs || root.userData.outfitChar || '-';   // a woman's dark scalp cap stays under a style (it hides the skin between the strands); a man's cut goes
    root.traverse(o => { let m; if ((m = /^hair~([0-9a-z]*)~/.exec(o.name)) && !o.userData.hairx) { o.userData.hairOff = !on; o.visible = on && !m[1].includes(s); } else if (/^scalp/.test(o.name)) o.visible = on || !scalpOff; }); }
  function clear(root) { const gone = []; root.traverse(o => { if (o.userData.hairx) gone.push(o); }); for (const o of gone) o.parent.remove(o);
    let un = false; root.traverse(o => { if (o.userData.bareMat) { o.material = o.userData.bareMat; o.userData.bareMat = null; un = true; } }); if (un && A.skin) A.skin(root, null); }
  // a cut painted on his own head: the same skin with another picture, so there is no edge anywhere and every skin tone still works
  function paintOn(root, d) { root.traverse(o => { if (!o.isMesh || Array.isArray(o.material) || !/_head_\d+$/.test(o.material.name || '')) return; const m0 = o.material.toneOf || o.material;
      d.on = d.on || new Map(); let m = d.on.get(m0); if (!m) { m = m0.clone(); m.map = d.mat.map; m.emissiveMap = d.mat.map; if (d.mat.roughnessMap) m.roughnessMap = d.mat.roughnessMap; m.onBeforeCompile = m0.onBeforeCompile; m.customProgramCacheKey = m0.customProgramCacheKey; d.on.set(m0, m); if (A.skin) A.skin(null, m, m0); }
      o.userData.bareMat = m0; o.material = m; }); if (A.skin) A.skin(root, null); }
  // a woman's style and the dark cap under it, made to agree with her head (worked out once for each person and style):
  // where the cap would come through the hair, the hair is lifted a little, smoothly; the cap keeps only what lies under the hair, so no dark band shows on her forehead or neck
  const FIT = new Map(), GAP = .0045, ROOT = { bone_blonde: 0x6b4a1c, bone_wine: 0x2a060c, bob_brown: 0x3a2010, bob_red: 0x6a1a10, pixie_blue: 0x0c1c4c, knotless: 0x2c180a };
  // how solid the hair's picture is at a place (many styles are see-through at the front, where the strands end)
  function solid(d) { if (d.solid !== undefined) return d.solid; d.solid = null; const I = d.mat.map && d.mat.map.image, N = 128; if (I && d.geo.attributes.uv) try { const c = document.createElement('canvas'); c.width = c.height = N; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(I, 0, 0, N, N); const D = g.getImageData(0, 0, N, N).data, fl = d.mat.map.flipY, w = v => Math.min(N - 1, Math.floor((v - Math.floor(v)) * N)); d.solid = (u, v) => D[(w(fl ? 1 - v : v) * N + w(u)) * 4 + 3] > 87; } catch (e) { d.solid = null; } return d.solid; }
  function seat(key, d0, fit, cap, whole) {
    if (FIT.has(key)) return FIT.get(key); const hair = d0.geo, HU = hair.attributes.uv, see = solid(d0);
    const HP = hair.attributes.position, HN = HP.count, HI = hair.index, CP = cap.attributes.position, CN = CP.count, CI = cap.index, k = fit.k, h = new Float32Array(HN * 3);
    cap.computeBoundingBox(); const b = cap.boundingBox, cx = (b.min.x + b.max.x) / 2, cy = b.min.y * .4 + b.max.y * .6, cz = (b.min.z + b.max.z) / 2;   // the middle of her head
    for (let i = 0; i < HN; i++) { h[i * 3] = HP.getX(i) * k + fit.a[0] - cx; h[i * 3 + 1] = HP.getY(i) * k + fit.a[2] - cy; h[i * 3 + 2] = HP.getZ(i) * k - fit.a[1] - cz; }
    // the hair's triangles, sorted by the direction they lie in, seen from the middle of the head
    const U = 40, V = 20, cell = Array.from({ length: U * V }, () => []), T = HI ? HI.count : HN, at = i => (HI ? HI.getX(i) : i) * 3, uOf = (x, z) => (Math.atan2(x, z) / Math.PI + 1) / 2 * U, vOf = (x, y, z) => Math.acos(Math.max(-1, Math.min(1, y / (Math.hypot(x, y, z) || 1)))) / Math.PI * V;
    for (let t = 0; t < T; t += 3) { const q = [at(t), at(t + 1), at(t + 2)], u = q.map(j => uOf(h[j], h[j + 2])), v = q.map(j => vOf(h[j], h[j + 1], h[j + 2])); let u0 = Math.min(...u), u1 = Math.max(...u); const v0 = Math.max(0, Math.floor(Math.min(...v) - .3)), v1 = Math.min(V - 1, Math.floor(Math.max(...v) + .3)), all = u1 - u0 > U / 2 || v0 === 0;
      if (all) { u0 = 0; u1 = U - 1; } else { u0 = Math.floor(u0 - .2); u1 = Math.floor(u1 + .2); }
      for (let y = v0; y <= v1; y++) for (let x = u0; x <= u1; x++) cell[y * U + (x + U) % U].push(q); }
    let full = false;   // (is there solid hair in the direction last looked at)
    const far = (x, y, z) => { let best = 0; full = false; for (const [a, c, d] of cell[Math.min(V - 1, Math.floor(vOf(x, y, z))) * U + Math.min(U - 1, Math.floor(uOf(x, z)))]) {   // how far out the hair is in this direction (0: no hair there)
      const ax = h[a], ay = h[a + 1], az = h[a + 2], e1x = h[c] - ax, e1y = h[c + 1] - ay, e1z = h[c + 2] - az, e2x = h[d] - ax, e2y = h[d + 1] - ay, e2z = h[d + 2] - az;
      const px = y * e2z - z * e2y, py = z * e2x - x * e2z, pz = x * e2y - y * e2x, det = e1x * px + e1y * py + e1z * pz; if (Math.abs(det) < 1e-12) continue;
      const u = -(ax * px + ay * py + az * pz) / det; if (u < 0 || u > 1) continue; const qx = -(ay * e1z - az * e1y), qy = -(az * e1x - ax * e1z), qz = -(ax * e1y - ay * e1x), v = (x * qx + y * qy + z * qz) / det; if (v < 0 || u + v > 1) continue;
      const t = (e2x * qx + e2y * qy + e2z * qz) / det; if (t <= 0) continue; if (t > best) best = t; if (!full) { const i = a / 3, j = c / 3, m = d / 3, w = 1 - u - v; full = !see || see(HU.getX(i) * w + HU.getX(j) * u + HU.getX(m) * v, HU.getY(i) * w + HU.getY(j) * u + HU.getY(m) * v); } } return best; };
    // the cap's corners (joined where they are the same place) and the middle of its faces, against the hair
    const c = new Float32Array(CN * 3), id = new Map(), same = new Int32Array(CN), cover = [], low = [];
    const check = (x, y, z) => { const r = Math.hypot(x, y, z), f = far(x / r, y / r, z / r); if (f > 0 && f < r + GAP) low.push([x / r, y / r, z / r, Math.min(.03, r + GAP - f)]); return full; };
    for (let i = 0; i < CN; i++) { const x = c[i * 3] = CP.getX(i) - cx, y = c[i * 3 + 1] = CP.getY(i) - cy, z = c[i * 3 + 2] = CP.getZ(i) - cz, w = `${Math.round(x * 4e3)},${Math.round(y * 4e3)},${Math.round(z * 4e3)}`; if (!id.has(w)) id.set(w, i); same[i] = id.get(w); cover[i] = same[i] === i ? check(x, y, z) : cover[same[i]]; }
    const M = CI ? CI.count : CN, ci = i => (CI ? CI.getX(i) : i), edge = new Map(), next = new Map();
    for (let t = 0; t < M; t += 3) { const q = [ci(t), ci(t + 1), ci(t + 2)]; check((c[q[0] * 3] + c[q[1] * 3] + c[q[2] * 3]) / 3, (c[q[0] * 3 + 1] + c[q[1] * 3 + 1] + c[q[2] * 3 + 1]) / 3, (c[q[0] * 3 + 2] + c[q[1] * 3 + 2] + c[q[2] * 3 + 2]) / 3);
      for (let e = 0; e < 3; e++) { const a = same[q[e]], d = same[q[(e + 1) % 3]], w = a < d ? a + '_' + d : d + '_' + a; edge.set(w, (edge.get(w) || 0) + 1); for (const [m, o] of [[a, d], [d, a]]) { if (!next.has(m)) next.set(m, []); next.get(m).push(o); } } }
    const out = new Set(), go = []; for (const [w, m] of edge) if (m === 1) for (const i of w.split('_')) if (!cover[+i] && !out.has(+i)) { out.add(+i); go.push(+i); }   // bare from the cap's rim inwards; a bare spot in the middle of the hair keeps its cap (and locs keep it all: their partings are open)
    while (go.length) for (const j of next.get(go.pop()) || []) if (!cover[j] && !out.has(j)) { out.add(j); go.push(j); }
    const keep = []; for (let t = 0; t < M; t += 3) { const q = [ci(t), ci(t + 1), ci(t + 2)]; if (whole || !q.some(i => out.has(same[i]))) keep.push(...q); }
    let geo = null; if (low.length) { geo = hair.clone(); const P = geo.attributes.position, C0 = Math.cos(.16), C1 = Math.cos(.55);
      for (let i = 0; i < HN; i++) { const x = h[i * 3], y = h[i * 3 + 1], z = h[i * 3 + 2], r = Math.hypot(x, y, z) || 1; let up = 0; for (const L of low) { const d = (x * L[0] + y * L[1] + z * L[2]) / r; if (d <= C1) continue; let w = d >= C0 ? 1 : (d - C1) / (C0 - C1); w = w * w * (3 - 2 * w) * L[3]; if (w > up) up = w; }
        if (up) { const f = up / r / k; P.setXYZ(i, HP.getX(i) + x * f, HP.getY(i) + y * f, HP.getZ(i) + z * f); } } P.needsUpdate = true; }
    const under = cap.clone(); under.setIndex(keep); const R = { hair: geo || hair, cap: keep.length ? under : null, low: low.length }; FIT.set(key, R); return R;
  }
  // one hair mesh, skinned to the person's Head bone (and Spine2 below the neck for long hair)
  function bindOn(root, body, d, fit, long, neck, hairList) {
    const geo = d.geo.clone(), P = geo.attributes.position, n = P.count, k = fit.k, ax = fit.a[0], ay = fit.a[2], az = -fit.a[1];   // Blender x,y,z -> game x,z,-y
    const bones = body.skeleton.bones, hi = bones.findIndex(b => /Head$/.test(b.name)), si = bones.findIndex(b => /Spine2$/.test(b.name));
    const JI = new Uint16Array(n * 4), JW = new Float32Array(n * 4);
    for (let i = 0; i < n; i++) { const x = P.getX(i) * k + ax, y = P.getY(i) * k + ay, z = P.getZ(i) * k + az; P.setXYZ(i, x, y, z);
      const w = long && si >= 0 ? Math.min(1, Math.max(0, (y - (neck - .1)) / .14)) : 1;
      JI[i * 4] = hi; JI[i * 4 + 1] = si >= 0 ? si : hi; JW[i * 4] = w; JW[i * 4 + 1] = 1 - w; }
    P.needsUpdate = true; geo.applyMatrix4(body.matrix.clone().invert());   // into the body's own (quantized) space: the skin's bind matrices were made for that space (gltfpack), not for metres
    geo.setAttribute('skinIndex', new THREE.BufferAttribute(JI, 4)); geo.setAttribute('skinWeight', new THREE.BufferAttribute(JW, 4)); geo.computeBoundingSphere();
    const mesh = new THREE.SkinnedMesh(geo, d.mat); mesh.name = `hair~${hairList}~x`; mesh.userData.hairx = 1; mesh.frustumCulled = false; mesh.castShadow = true; mesh.receiveShadow = true; mesh.layers.mask = body.layers.mask;
    body.parent.add(mesh); mesh.bind(body.skeleton, new THREE.Matrix4());   // the hair is in the person's own rest frame (metres), the frame the skin's bind matrices expect; the body itself is quantized and carries its own bind
    if (long && A.shaped) A.shaped(root, mesh, body);   // (long hair lies on her back: it follows her size)
    mesh.visible = !(hairList && root.userData.outfitChar && hairList.includes(root.userData.outfitAs || root.userData.outfitChar));
    return mesh;
  }
  // put a style on a person's body (root: the cloned person; pid: who they are). style null: their own hair back
  async function apply(root, pid, style) {
    if (!root) return false; await load().catch(() => null); if (!H.J) return false;
    clear(root);
    if (!style || style === 'own') { own(root, true); root.userData.hair = null; return true; }
    root.userData.hair = style;
    const s = byId(style), per = H.J.people[pid];
    const cap = !!(s && H.J.caps && H.J.caps[s.id] && H.J.caps[s.id][pid]);   // a man's own cut (his 'scalp') stays under a style as its base; it goes under a new cut or a clean shave
    own(root, false, !!(s && s.none) || (!!root.userData.male && cap));
    if (s && s.none && !cap) return true;   // (a clean shave: nothing on, or his own bare scalp where his skin has the cut painted on)
    if (!s || !per) { own(root, true); root.userData.hair = null; return false; }
    const file = fileFor(s, pid); if (!file) { own(root, true); root.userData.hair = null; return false; }
    let d; try { d = await glb(file); } catch (e) { console.warn('hair', file, e); own(root, true); root.userData.hair = null; return false; }
    if (root.userData.hair !== style) return false;   // changed again while it loaded
    let body = null, hairList = ''; root.traverse(o => { if (!body && o.isSkinnedMesh && o.skeleton) body = o; const m = /^hair~([0-9a-z]*)~/.exec(o.name); if (m) hairList = m[1]; });
    if (!body) return false;
    const fit = H.J.caps && H.J.caps[s.id] && H.J.caps[s.id][pid] ? { k: 1, a: [0, 0, 0] } : s.fits[pid];
    if (d.paint) { paintOn(root, d); return true; }
    // a woman gets her own dark low cut under a style, so no skin shows between the strands: only the part under the hair, in the hair's own dark
    let under = null; if (!root.userData.male && !cap && H.J.caps && H.J.caps.lowcut && H.J.caps.lowcut[pid]) { try { under = await glb(`hair_lowcut_${pid}`); } catch (e) { under = null; } if (root.userData.hair !== style) return false; }
    if (!under) { bindOn(root, body, d, fit, !!s.long, per.neck, hairList); return true; }
    let q = null; try { q = seat(pid + '~' + s.id, d, fit, under.geo, s.id === 'locs'); } catch (e) { console.warn('hair fit', e); q = { hair: d.geo, cap: under.geo }; }
    own(root, false, true);   // (the whole cap she came with goes: the trimmed one takes its place)
    bindOn(root, body, { geo: q.hair, mat: d.mat }, fit, !!s.long, per.neck, hairList);
    if (q.cap) { if (ROOT[s.id] != null && !d.root) { d.root = under.mat.clone(); d.root.color.setHex(ROOT[s.id]); d.root.emissive.copy(d.root.color); } bindOn(root, body, { geo: q.cap, mat: d.root || under.mat }, { k: 1, a: [0, 0, 0] }, false, per.neck, hairList); }
    return true;
  }
  // ---- beards: made on that man's own face (hair/beard_<style>_<pid>.glb: a soft painted ground and the hairs), over a clean-shaven skin.
  // Kept beside the hair in the life record, under pid+'beard' (so the server's record needs nothing new)
  const beardsOf = pid => (H.J && H.J.beards && H.J.beards[pid] ? H.J.beards[pid] : []), bkey = pid => pid + 'beard', BEARD0 = { p_chidi: 'conn' }, myBeard = pid => { const b = (A.life().hair || {})[bkey(pid)] || BEARD0[pid]; return b && b !== 'none' ? b : null; };   // (he comes with his full beard; 'none' = shaved)
  function beardGlb(name) {
    if (H.glbs.has(name)) return H.glbs.get(name);
    const p = A.glb('hair/' + name).then(g => { const L = []; g.scene.updateMatrixWorld(true); g.scene.traverse(o => { if (!o.isMesh) return; const m = o.material, ground = /ground/.test(m.name), geo = o.geometry.clone().applyMatrix4(o.matrixWorld);
        if (m.map) { m.map.colorSpace = THREE.SRGBColorSpace; m.map.anisotropy = 4; } m.metalness = 0; m.emissive = new THREE.Color(0xffffff); m.emissiveMap = m.map || null; m.emissiveIntensity = 0;
        if (ground) { m.transparent = true; m.depthWrite = false; m.alphaTest = 0; m.polygonOffset = true; m.polygonOffsetFactor = -2; m.polygonOffsetUnits = -2; m.side = THREE.FrontSide; } else { m.transparent = false; m.alphaTest = .24; m.depthWrite = true; m.side = THREE.DoubleSide; }
        L.push({ geo, mat: m, ground }); }); return L; });
    p.catch(() => H.glbs.delete(name)); H.glbs.set(name, p); return p;
  }
  // his beard goes with his mouth: the same smile and jaw his face was given (tools/character/anim/face_moves.py), from the corner of his mouth
  const MOUTH = { p_chidi: [.026, 1.72673, .16603] };
  function smiling(root, pid, geo, body) {
    const M = MOUTH[pid]; let face = null; if (M) root.traverse(o => { if (!face && o.isMesh && !o.userData.beardx && o.morphTargetDictionary && o.morphTargetDictionary.smile != null) face = o; }); if (!face) return null;
    const [cx, cy, cz] = M, P = geo.attributes.position, n = P.count, D = new Float32Array(n * 3), J = new Float32Array(n * 3), k = 1 / body.scale.x, sq = v => v * v, sm = (a, b, v) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
    for (let i = 0; i < n; i++) { const x = P.getX(i), y = P.getY(i), z = P.getZ(i), ax = Math.abs(x), s = x < 0 ? -1 : 1, fr = Math.max(0, Math.min(1, (z - cz + .045) / .03));
      const a = Math.exp(-sq((ax - cx) / .017) - sq((y - cy) / .016)) * fr, b = Math.exp(-sq((ax - cx - .016) / .02) - sq((y - cy - .032) / .018)) * fr, c = Math.exp(-sq(ax / .013) - sq((y - cy) / .011)) * fr;
      D[i * 3] = s * (.0045 * a + .0008 * b) * Math.min(1, ax / .006) * k; D[i * 3 + 1] = (.0068 * a + .0032 * b - .0009 * c) * k; D[i * 3 + 2] = (-.0022 * a + .0022 * b - .0008 * c) * k;
      const lip = Math.sqrt(Math.max(0, 1 - sq(ax / cx))), f2 = sm(cz - .065, cz - .01, z) * sm(cy - .066, cy - .044, y), low = y < cy - .001, w = low ? (lip + (1 - lip) * sm(0, .024, cy - .001 - y)) * f2 : 0;   // (under the mouth it goes down with the jaw)
      J[i * 3 + 1] = (-.0062 * w + (low ? 0 : .0007 * lip * (1 - sm(0, .012, y - cy)) * f2)) * k; J[i * 3 + 2] = -.0016 * w * k; }
    const L = [], T = face.morphTargetDictionary; for (const q in T) L[T[q]] = new THREE.BufferAttribute(q === 'smile' ? D : q === 'mouth_open' ? J : new Float32Array(n * 3), 3); geo.morphAttributes.position = L; geo.morphTargetsRelative = true; return face;
  }
  async function applyBeard(root, pid, id) {
    if (!root) return false; await load().catch(() => null); if (!H.J) return false; root.userData.beard = id || null;
    let L = null; if (id && beardsOf(pid).some(b => b.id === id)) { try { L = await beardGlb(`beard_${id}_${pid}`); } catch (e) { console.warn('beard', id, e); } }
    if (root.userData.beard !== (id || null)) return false;   // changed again while it loaded
    const gone = []; let body = null; root.traverse(o => { if (o.userData.beardx) gone.push(o); else if (!body && o.isSkinnedMesh && o.skeleton) body = o; }); for (const o of gone) o.parent.remove(o); if (!L || !body) return !id;
    const bones = body.skeleton.bones, hi = bones.findIndex(b => /Head$/.test(b.name)), ni = bones.findIndex(b => /Neck$/.test(b.name));
    for (const d of L) { const geo = d.geo.clone(), n = geo.attributes.position.count, W = geo.attributes._headw, JI = new Uint16Array(n * 4), JW = new Float32Array(n * 4);
      for (let i = 0; i < n; i++) { const w = W ? W.getX(i) : 1; JI[i * 4] = hi; JI[i * 4 + 1] = ni; JW[i * 4] = w; JW[i * 4 + 1] = 1 - w; }
      const face = smiling(root, pid, geo, body);
      geo.applyMatrix4(body.matrix.clone().invert()); geo.setAttribute('skinIndex', new THREE.BufferAttribute(JI, 4)); geo.setAttribute('skinWeight', new THREE.BufferAttribute(JW, 4));
      const m = new THREE.SkinnedMesh(geo, d.mat); m.name = 'beard~' + (d.ground ? 'ground' : 'hair'); if (face) m.morphTargetInfluences = face.morphTargetInfluences; m.userData.beardx = 1; m.frustumCulled = false; m.castShadow = !d.ground; m.receiveShadow = true; m.renderOrder = d.ground ? 1 : 0; m.layers.mask = body.layers.mask; body.parent.add(m); m.bind(body.skeleton, new THREE.Matrix4()); if (A.shaped) A.shaped(root, m, body); }
    return true;
  }
  // everything the barber gave this person: hair and beard
  // online: hair and beard travel as one short word, 'fade__long' (the server passes it on as a hairstyle); a word with no beard in it (an older game) is his usual beard
  const code = pid => { const h = myStyle(pid) || ''; return pid in BEARD0 ? `${h}__${myBeard(pid) || 'none'}` : h; };
  async function wear(root, pid, c) { const [h, b] = String(c || '').split('__'), bd = b === undefined ? BEARD0[pid] : b === 'none' ? null : b;
    root.userData.worn = c; if (h || root.userData.hair) await apply(root, pid, h || null); if (pid in BEARD0 && root.userData.worn === c) await applyBeard(root, pid, bd || null); }
  async function dress(root, pid) { const h = myStyle(pid); if (h) await apply(root, pid, h); await applyBeard(root, pid, myBeard(pid)); }
  // ---- buying: the menu rows for a place (who: 'f' or 'm'; kinds: the categories it does; mult: the place's price factor)
  const price = (s, sex, mult) => { const i = Math.max(0, s.sex.indexOf(sex)); return Math.round(s.price[Math.min(i, s.price.length - 1)] * mult / 100) * 100; };
  function list(sex, kinds, mult = 1) {
    const out = []; if (!H.J) return out;
    for (const s of styles()) if (s.sex.includes(sex) && kinds.includes(s.cat) && (s.none || !H.J.people[A.myId()] || fileFor(s, A.myId()))) out.push({ id: s.id, name: s.name, cat: s.cat, price: price(s, sex, mult), wig: s.cat === 'wig', s });
    return out;
  }
  const myStyle = pid => (A.life().hair || {})[pid] || null;
  const ownsWig = id => (A.life().wigs || []).includes(id);
  /* ---- the board at the chair: what the barber or the stylist can do, in groups. You choose a haircut, a beard or both, see one
     bill, and pay when you sit down. Only a wig is a thing you buy. Photos: assets/shop/hair_m_<style>.webp (on a man), hair_f_ (on a woman), beard_. */
  const SAY = { lowcut: ['Machine cut, one length all round'], fade: ['Skin on the sides, hair on top'], waves: ['Brushed in circles, sharp line'], mohawk: ['Sides off, high in the middle'], bald: ['All off with the razor, hot towel', 'Bald head'],
    cornrows: ['Braided tight to the head'], boxbraids: ['Swept to the side, one braid at the back', 'One long braid'], knotless: ['The same braid in brown', 'One long braid, brown'], afro: ['Combed out, big and round'], puff: ['Pulled up, with soft strands in front', 'Loose bun'], locs: ['Twisted and tidy', 'Locs'], short_nat: ['Short all round, with a small fringe', 'Short crop'],
    ponytail: ['Gelled back with a long tail'], messy: ['Short, combed to the back', 'Brushed back'], sidepart: ['Combed to one side'], slick: ['Gelled to the back'], curtains: ['Parted in the middle'] },
    NOT_M = ['boxbraids', 'messy', 'sidepart', 'slick', 'curtains'],   // (made for a woman's head: on a man they stand away from the skin. Who wears one already keeps it)
    SAYB = { none: 'Razor and hot towel', stubble: 'Trimmed very short', moustache: 'Only the top lip', small: 'Just the chin', side: 'A thin line on the jaw', full: 'Trimmed and lined up', conn: 'Joined to the moustache', long: 'Shaped, combed and oiled' };
  const TABS = { m: [['cut', 'Haircut', ['cut']], ['beard', 'Beard and shave', ['beard']], ['locs', 'Locs and braids', ['natural', 'braids']], ['wig', 'Wigs', ['wig']]],
    f: [['braids', 'Braids', ['braids']], ['natural', 'Natural hair', ['natural']], ['euro', 'Styling', ['euro']], ['cut', 'Low cuts', ['cut']], ['wig', 'Wigs', ['wig']]] };
  const PCSS = `#menu.salon{width:min(790px,calc(100vw - 28px));padding:0;overflow:hidden;display:flex;flex-direction:column;background:#15191f}#menu.salon[hidden]{display:none}#menu.salon>h2,#menu.salon>.note,#menu.salon>.done{display:none}#menu.salon>.shX{position:absolute;right:10px;top:9px;left:auto;margin:0;z-index:3}#menu.salon>#menuBody{flex:1;min-height:0;display:flex}
.hp{flex:1;min-height:0;min-width:0;display:grid;grid-template-columns:212px minmax(0,1fr);color:#f3efe6;font-family:'Barlow',system-ui,sans-serif}
.hp-l{display:flex;flex-direction:column;min-height:0;padding:14px 14px 14px 16px;background:#1d232b}.hp-l h3{margin:0;font:700 19px/1.15 'Barlow Semi Condensed',system-ui,sans-serif}.hp-l q{display:block;margin-top:4px;quotes:none;color:#b7b2a6;font-size:13px;line-height:1.3}
.hp-now{margin-top:10px;font-size:13px;line-height:1.35;color:#b7b2a6}.hp-now b{display:block;color:#f3efe6;font-weight:600;font-size:14px}.hp-now button{margin-top:3px;padding:6px 0;border:0;background:none;color:#8fd0a8;font:600 13px/1.2 inherit;font-family:inherit;text-decoration:underline;text-underline-offset:3px;cursor:pointer;text-align:left}
.hp-b{margin-top:auto;padding-top:10px}.hp-b p{display:flex;justify-content:space-between;gap:8px;margin:0 0 5px;font-size:14px;line-height:1.25}.hp-b p b{font-weight:600;font-variant-numeric:tabular-nums;white-space:nowrap}.hp-b p.t{margin-top:7px;padding-top:7px;border-top:1px solid #3a434e;font-weight:700;font-size:15px}.hp-b p.e{color:#b7b2a6;font-size:13px}.hp-b small{display:block;margin-bottom:7px;font-size:12px;color:#b7b2a6}.hp-b small.no{color:#ff9d8a}
.hp-go{width:100%;min-height:44px;padding:8px 10px;border:0;border-radius:11px;background:#e9b41c;color:#17130a;font:700 15.5px/1.15 'Barlow',system-ui,sans-serif;cursor:pointer}.hp-go:disabled{background:#39414b;color:#98a0a8;cursor:default}
.hp-r{display:flex;flex-direction:column;min-width:0;min-height:0}.hp-t{flex:none;display:flex;align-items:center;gap:6px;padding:12px 62px 10px 14px;overflow-x:auto;scrollbar-width:none}.hp-t::-webkit-scrollbar{display:none}.hp-t button{flex:none;min-height:38px;padding:0 13px;border:0;border-radius:19px;background:#262d36;color:#d9d4c8;font:600 14px/1 'Barlow',system-ui,sans-serif;white-space:nowrap;cursor:pointer}.hp-t button.on{background:#f3efe6;color:#17130a}.hp-t button i{display:inline-block;width:7px;height:7px;margin-left:7px;border-radius:50%;background:#2f9e5f;vertical-align:1px}
.hp-g{flex:1;min-height:0;overflow-y:auto;overscroll-behavior:contain;display:grid;grid-template-columns:repeat(auto-fill,minmax(148px,1fr));gap:10px;align-content:start;grid-auto-rows:max-content;padding:3px 14px 14px;scrollbar-width:thin;scrollbar-color:#3a434e transparent}
.hp-c{position:relative;display:flex;flex-direction:column;padding:0;border:0;border-radius:12px;overflow:hidden;background:#222932;color:inherit;font:inherit;text-align:left;cursor:pointer;box-shadow:inset 0 0 0 1px #313a45}.hp-c img{display:block;width:100%;aspect-ratio:1.1;object-fit:cover;object-position:50% 40%;background:#a3b1b8}.hp-c span{display:block;padding:7px 9px 9px}.hp-c b{display:block;font-size:14.5px;font-weight:650;line-height:1.2}.hp-c small{display:block;margin-top:2px;min-height:2.5em;font-size:12.5px;line-height:1.25;color:#b7b2a6}.hp-c u{display:block;margin-top:5px;text-decoration:none;font-weight:700;font-size:14.5px;font-variant-numeric:tabular-nums}
.hp-c.on{box-shadow:0 0 0 2.5px #e9b41c}.hp-c.on:after{content:'✓';position:absolute;top:7px;right:7px;width:26px;height:26px;border-radius:50%;background:#e9b41c;color:#17130a;font:800 15px/26px system-ui,sans-serif;text-align:center}.hp-c.have{cursor:default}.hp-c.have img{opacity:.6}.hp-c.have u{color:#8fd0a8}.hp button:focus-visible{outline:2px solid #fff;outline-offset:2px}
@media (max-width:620px){.hp{grid-template-columns:minmax(0,1fr);grid-template-rows:auto minmax(0,1fr) auto}.hp-l{display:contents}.hp-h{grid-row:1;padding:14px 62px 8px 14px;background:#1d232b}.hp-r{grid-row:2}.hp-t{padding-right:14px}.hp-b{grid-row:3;margin:0;padding:10px 14px 14px;background:#1d232b}.hp-g{grid-template-columns:repeat(auto-fill,minmax(132px,1fr))}}
@media (max-height:440px){.hp-l{padding:11px 12px 11px 14px}.hp-l h3{font-size:17px}.hp-t{padding-top:9px;padding-bottom:8px}.hp-go{min-height:42px}.hp-now{margin-top:7px}}`;
  function menu(title, note, sex, kinds, mult, opt = {}) {
    load().then(() => {
      const pid = A.myId(), cur = myStyle(pid), b0 = myBeard(pid), g = sex === 'f' ? 'f' : 'm', hair = list(sex, kinds, mult).filter(r => g === 'f' || !NOT_M.includes(r.id)), B = sex === 'm' && kinds.includes('cut') ? beardsOf(pid) : [];
      const I = hair.map(r => { const s = g === 'f' && r.id === 'bald' ? ['Taken down close to the skin', 'Very low cut'] : SAY[r.id] || [], own = r.wig && ownsWig(r.id); return { ...r, part: 'hair', name: r.wig ? r.name.replace(/ \(wig\)/, '') : s[1] || r.name, say: own ? 'Your own wig' : r.wig ? 'Real hair, yours to keep' : s[0] || '', own, price: own ? 0 : r.price, cat: r.id === 'puff' ? 'euro' : r.id === 'short_nat' ? 'cut' : r.cat, now: cur === r.id, pic: `hair_${g}_${r.id}` }; });
      if (B.length) I.push({ id: null, part: 'beard', beard: 1, cat: 'beard', name: 'Clean shave', say: SAYB.none, price: 5000, now: !b0, pic: 'beard_none' }, ...B.map(b => ({ id: b.id, part: 'beard', beard: 1, cat: 'beard', name: b.name, say: SAYB[b.id] || '', price: Math.round(b.price * mult / 100) * 100, now: b0 === b.id, pic: 'beard_' + b.id })));
      const tabs = TABS[g].map(([k, n, c]) => ({ k, n, L: I.filter(r => c.includes(r.cat)) })).filter(t => t.L.length), pick = { hair: null, beard: null }; let tab = tabs[0];
      const draw = (box, M, el) => {
        if (!document.getElementById('hp-css')) { const s = el('style', null, PCSS); s.id = 'hp-css'; document.head.append(s); }
        box.textContent = ''; const W = el('div', 'hp'), Lf = el('div', 'hp-l'), R = el('div', 'hp-r'), hd = el('div', 'hp-h'), now = el('div', 'hp-now'), bill = el('div', 'hp-b'), T = el('div', 'hp-t'), G = el('div', 'hp-g');
        hd.append(el('h3', null, title)); if (note) hd.append(el('q', null, note));
        const ch = I.find(r => r.part === 'hair' && r.now) || (cur && byId(cur) ? { name: byId(cur).name.replace(/ \(.*\)/, '') } : null), cb = B.length ? I.find(r => r.part === 'beard' && r.now) : null;
        now.append('On you now', el('b', null, [ch ? ch.name : 'Your own hair', cb ? (cb.id ? cb.name.toLowerCase() : 'no beard') : ''].filter(Boolean).join(', ')));
        if (cur) { const q = el('button', null, 'Go back to my own hair (free)'); q.type = 'button'; q.addEventListener('click', () => { A.closeMenu(); start({ id: null, name: 'your own hair', cat: 'own' }, 0, sex, opt); }); now.append(q); }
        hd.append(now); Lf.append(hd, bill); R.append(T, G); W.append(Lf, R); box.append(W);
        const money = () => { bill.textContent = ''; const S = [pick.hair, pick.beard].filter(Boolean), sum = S.reduce((n, r) => n + r.price, 0), buys = S.some(r => r.wig && !r.own), poor = A.cash() < sum;
          for (const r of S) { const p = el('p'); p.append(el('span', null, r.name), el('b', null, r.price ? A.naira(r.price) : 'Free')); bill.append(p); }
          if (S.length > 1) { const p = el('p', 't'); p.append(el('span', null, 'Total'), el('b', null, A.naira(sum))); bill.append(p); }
          if (!S.length) bill.append(el('p', 'e', B.length ? 'Choose a haircut, a beard, or both.' : tabs.length === 1 && tabs[0].k === 'wig' ? 'Choose a wig.' : 'Choose a style.'));
          bill.append(el('small', poor ? 'no' : null, poor ? `You have only ${A.naira(A.cash())}` : `You have ${A.naira(A.cash())}`));
          const go = el('button', 'hp-go', !S.length ? 'Nothing chosen yet' : poor ? 'Not enough money' : !sum ? 'Put it on' : buys ? `Buy and wear ${A.naira(sum)}` : `Sit down and pay ${A.naira(sum)}`); go.type = 'button'; go.disabled = !S.length || poor;
          go.addEventListener('click', () => { if (H.busy || A.cash() < sum) return; if (sum && !A.pay(sum, `${title} · ${S.map(r => r.name).join(' + ')}`)) return; A.closeMenu(); start(S[0], S[0].price, sex, opt, S[1]); }); bill.append(go); };
        const cards = top => { G.textContent = ''; T.hidden = tabs.length < 2; T.textContent = '';
          for (const t of tabs) { const q = el('button', t === tab ? 'on' : '', t.n); q.type = 'button'; q.setAttribute('aria-pressed', t === tab); if (t.L.includes(pick.hair) || t.L.includes(pick.beard)) q.append(el('i')); q.addEventListener('click', () => { tab = t; cards(1); }); T.append(q); }
          for (const r of tab.L) { const on = pick[r.part] === r, c = el('button', 'hp-c' + (on ? ' on' : '') + (r.now ? ' have' : '')), i = el('img'), s = el('span'); c.type = 'button'; c.disabled = r.now; c.setAttribute('aria-pressed', on); i.alt = ''; i.decoding = 'async'; i.src = A.photo(r.pic); i.addEventListener('error', () => { i.style.visibility = 'hidden'; });
            s.append(el('b', null, r.name), el('small', null, r.say), el('u', null, r.now ? 'On you now' : r.price ? A.naira(r.price) : 'Free')); c.append(i, s);
            c.addEventListener('click', () => { const y = G.scrollTop; pick[r.part] = on ? null : r; cards(); G.scrollTop = y; money(); }); G.append(c); }
          if (top) G.scrollTop = 0; };
        cards(1); money(); };
      A.openMenu(title, note, [], false, { draw });
    }).catch(() => A.toast('The salon no ready. Try again small time.'));
  }
  // also: a second service in the same sitting (a haircut and a beard)
  function start(r, p, sex, opt, also) {
    if (H.busy) return;
    H.busy = true; const pid = A.myId(), wig = r.wig; if (wig && p && !ownsWig(r.id)) { (A.life().wigs = A.life().wigs || []).push(r.id); }
    const dur = r.cat === 'wig' || r.cat === 'own' ? 6 : r.cat === 'braids' ? 14 : r.cat === 'cut' ? 9 : 10;
    const set = r.beard ? setBeard : setMine;
    const done = () => { H.busy = false; set(pid, r.id); if (also) { (also.beard ? setBeard : setMine)(pid, also.id, true); A.toast(`${r.name} and ${also.name.toLowerCase()} done. You look clean!`, 3.5); if (opt.done) opt.done(r); return; } if (r.beard) { A.toast(`${r.name} done. You look clean!`, 3.5); if (opt.done) opt.done(r); return; } A.toast(r.id ? (wig ? `${r.name} on. ${sex === 'f' ? 'Fine girl!' : 'Fresh!'}` : `${r.name} done. ${sex === 'f' ? 'You fine pass!' : 'You look clean!'}`) : 'Your own hair, back as it was.', 3.5); if (opt.done) opt.done(r); };
    A.sit({ dur: also ? dur + 4 : dur, label: wig ? `Fitting the wig… ` : r.cat === 'cut' || r.beard ? 'The barber dey work… ' : 'The stylist dey work… ', sound: r.cat === 'cut' || r.beard ? 'clipper' : 'scissors', at: opt.at, yaw: opt.yaw,
      mid: () => { set(pid, r.id, true); if (also) (also.beard ? setBeard : setMine)(pid, also.id, true); }, done });
  }
  function setMine(pid, id, quiet) { const L = A.life(); L.hair = L.hair || {}; if (id) L.hair[pid] = id; else delete L.hair[pid]; A.save(true); A.onMine(pid, id, quiet); }
  function setBeard(pid, id, quiet) { const L = A.life(); L.hair = L.hair || {}; L.hair[bkey(pid)] = id || 'none'; A.save(true); A.onMine(pid, L.hair[pid] || null, quiet, true); }
  const put = id => load().then(() => setMine(A.myId(), id));   // a cut paid for elsewhere (a player's barbing salon): straight on
  return { load, apply, applyBeard, dress, code, wear, beards: beardsOf, myBeard, setBeard, list, menu, styles, byId, thumb, myStyle, mine: () => myStyle(A.myId()), put, cats: CAT, busy: () => H.busy };
}
