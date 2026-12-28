/* ================= THE ROYAL COLLECTION =================
   25 couture gowns (src/couture/), each in six colours. A colour is bought by itself; every colour bought stays in her
   wardrobe. The umbrella of a gown comes in the gown's colour; its other colours are bought too.
   Nothing here is downloaded before somebody wears a gown.
   life.gw = {gown: colours owned, one bit each}, life.gu = the same for umbrellas, life.gon = 'gown.colour.umbrella' on her now ('' = none, umbrella 9 = left at home) */
export const GOWNS = [
  ["swan", "Swan Queen", "A crystal corset that melts into a ball gown of real-looking feathers, with feathered shoulders", 25000000, 0, [["White swan", "#dfe3ec"], ["Black swan", "#17171c"], ["Blush", "#e9a9b4"], ["Ice", "#8fb6e2"], ["Golden", "#d9a94a"], ["Crimson", "#8c0c1e"]]],
  ["phoenix", "Phoenix", "Fire: a jewelled sheath, a high slit and a long burning train of plumes", 25000000, 0, [["Fire", "#c8261a"], ["Blue flame", "#1746c8"], ["Jungle", "#0b7a44"], ["Violet", "#6a1cb8"], ["Rose gold", "#c8586c"], ["Black gold", "#1a1614"]]],
  ["empress", "Diamond Empress", "Open velvet robe over a skirt of diamond scrolls, a standing crystal collar, a long royal cape and a crystal umbrella", 40000000, 1, [["Imperial ruby", "#7a0a20"], ["Sapphire", "#122878"], ["Emerald", "#054a32"], ["Purple", "#42126e"], ["Black", "#101014"], ["Rose", "#c04a74"]]],
  ["aurora", "Aurora Wave", "Living sculpture: two waves of pleated light climb round the body and curl over the shoulder", 25000000, 0, [["Northern light", "#2b7fc4"], ["Sunset", "#e2603c"], ["Rose", "#e0588c"], ["Emerald", "#0f8a5c"], ["Moonlight", "#aab4c8"], ["Black pearl", "#1c1a26"]]],
  ["eko", "Eko Royal Gala", "Lagos party queen: beaded lace, a giant silk overskirt, a tall gele, gold and a fringed umbrella", 30000000, 1, [["Teal", "#0a7680"], ["Royal purple", "#5a1a94"], ["Coral", "#d84a36"], ["Royal blue", "#1a40b0"], ["Wine", "#7e0e2a"], ["Hot pink", "#d4267c"]]],
  ["diamond", "Diamond Rain", "A dress made of diamonds, with diamond strings that hang to the floor", 20000000, 0, [["Diamond", "#c3cfe2"], ["Champagne", "#d9b48a"], ["Ruby", "#a80d22"], ["Sapphire", "#1c3fae"], ["Emerald", "#0b7a4c"], ["Black", "#1b1c22"]]],
  ["ice", "Ice Palace", "Crystal ball gown, pale blue silk under two clouds of tulle", 15000000, 0, [["Ice blue", "#7fb0e4"], ["Rose pink", "#e884a8"], ["Lilac", "#9f79d8"], ["Mint", "#66c49a"], ["Gold", "#e0b65c"], ["Snow white", "#e6e9f0"]]],
  ["cathedral", "Cathedral Bride", "Long-sleeved lace over ivory silk, a long train and a veil", 12000000, 0, [["Ivory", "#e9e0d2"], ["Pure white", "#f1f2f5"], ["Champagne", "#dcbd94"], ["Blush", "#eebcb8"], ["Pale blue", "#b9d0ea"], ["Lilac", "#cdbbe4"]]],
  ["mermaid", "Pearl Mermaid Bride", "Fitted lace and pearls, a burst of tulle at the knee", 8000000, 0, [["Pearl", "#ddcbb8"], ["Pure white", "#eceef2"], ["Rose gold", "#dda28c"], ["Silver grey", "#a9b0bd"], ["Sky blue", "#9dbfe2"], ["Soft gold", "#d8b266"]]],
  ["blossom", "Blossom Princess Bride", "Blush tulle ball gown covered in silk flowers", 8000000, 0, [["Blush", "#d99a98"], ["Lilac", "#b093d6"], ["Peach", "#efa571"], ["Sky blue", "#8fb8e4"], ["Mint", "#8fcdb0"], ["Red rose", "#b8182f"]]],
  ["state", "State Banquet", "Ivory and silver brocade, blue sash, long gloves and the big tiara", 10000000, 0, [["Ivory and blue", "#1f4fb0"], ["Ruby", "#b0142a"], ["Emerald", "#0c7a48"], ["Purple", "#6426a8"], ["Pink", "#e0508a"], ["Gold", "#d89c26"]]],
  ["coronation", "Coronation Day", "Gold embroidery, crimson velvet cape with ermine, and the crown", 18000000, 0, [["Crimson", "#6d0b1b"], ["Royal blue", "#14287e"], ["Royal purple", "#451470"], ["Emerald", "#075037"], ["Black", "#121116"], ["Rose", "#b23a63"]]],
  ["garden", "Royal Garden Party", "Powder-blue coat dress, tilted hat and a matching lace parasol", 3000000, 1, [["Powder blue", "#9dbbd8"], ["Rose pink", "#e695b0"], ["Lemon", "#ecd25f"], ["Lilac", "#b49bdc"], ["Mint", "#8fcbab"], ["Coral red", "#d8484a"]]],
  ["windsor", "Midnight Velvet", "Royal blue velvet off the shoulder, sapphires and a soft train", 4000000, 0, [["Royal blue", "#101f63"], ["Wine", "#5c0a1e"], ["Emerald", "#06452f"], ["Purple", "#3d1266"], ["Black", "#0d0d12"], ["Rose", "#b03a64"]]],
  ["benin", "Queen of Benin", "Royal coral: beaded top, coral crown and cape, wine velvet and gold", 12000000, 0, [["Wine", "#6b0a18"], ["Royal purple", "#3f1168"], ["Emerald", "#064a31"], ["Royal blue", "#122a80"], ["Black", "#121014"], ["Royal white", "#e9e1d3"]]],
  ["oba", "Yoruba Royal Bride", "Purple and gold aso-oke, fishtail, gele and a fringed royal umbrella", 12000000, 1, [["Royal purple", "#4b1468"], ["Royal blue", "#122c82"], ["Emerald", "#075238"], ["Wine", "#6a0c22"], ["Coral", "#c8452e"], ["Teal", "#08606b"]]],
  ["sultana", "Moroccan Sultana", "Emerald takchita with gold needlework, wide sleeves and a jewelled belt", 6000000, 0, [["Emerald", "#07523a"], ["Royal blue", "#14307f"], ["Ruby", "#7d0c20"], ["Purple", "#481672"], ["Turquoise", "#0b7f8a"], ["Black", "#141417"]]],
  ["sheba", "Queen of Sheba", "Ethiopian royal white: woven gold crosses, pleats and a white cape", 5000000, 0, [["White", "#eae3d6"], ["Sky blue", "#9cc0e2"], ["Rose", "#e3a0ac"], ["Green", "#2f8a5b"], ["Purple", "#63309a"], ["Black", "#1a191d"]]],
  ["scarlet", "Scarlet Premiere", "Red carpet silk: high slit, giant bow and a sweeping train", 4000000, 0, [["Scarlet", "#b30016"], ["Black", "#111114"], ["Emerald", "#04724a"], ["Royal blue", "#1436a8"], ["Hot pink", "#e02a7a"], ["White", "#eceae6"]]],
  ["rose", "Rose Garden Couture", "Seven clouds of organza petals from blush to deep rose", 10000000, 0, [["Rose pink", "#c81e5c"], ["Sunset", "#e8621c"], ["Lavender", "#7a3fc0"], ["Ocean", "#1467c0"], ["Green garden", "#148a52"], ["Red", "#a80a1c"]]],
  ["goddess", "Golden Goddess", "Liquid gold pleats, a high slit and wings of silk from the shoulders", 5000000, 0, [["Gold", "#c98f2f"], ["Silver", "#aab2c2"], ["Rose gold", "#cf7f6c"], ["Emerald", "#0c7f56"], ["Sapphire", "#2048b8"], ["Ruby", "#a3142a"]]],
  ["peacock", "Emerald Peacock", "High fashion: jewelled mini in front, a fan of feathers behind", 6000000, 0, [["Emerald", "#04583c"], ["Sapphire", "#0e2f8c"], ["Purple", "#4d1683"], ["Ruby", "#86091e"], ["Turquoise", "#067a86"], ["Gold", "#b8842a"]]],
  ["stars", "Midnight Constellation", "Night-blue tulle with gold stars, a sheer star cape", 10000000, 0, [["Midnight blue", "#0b1437"], ["Night purple", "#2a0c4a"], ["Deep wine", "#430818"], ["Forest", "#06301f"], ["Black", "#0b0b0f"], ["Rose dusk", "#a8486c"]]],
  ["victoria", "Lavender Promenade", "Old-royal lace gown with a draped back and a ruffled parasol", 6000000, 1, [["Lavender", "#a98cc6"], ["Rose", "#dc8fa6"], ["Sky blue", "#86aeda"], ["Sage green", "#8dba96"], ["Butter", "#e6c978"], ["Wine", "#7c2038"]]],
  ["onyx", "Black Diamond", "Black velvet sculpted like a flower, lit with diamonds, crystal parasol", 8000000, 1, [["Black", "#08080b"], ["Midnight blue", "#0c1650"], ["Wine", "#4c0716"], ["Emerald", "#053a27"], ["Purple", "#331058"], ["White", "#e8e6e2"]]]
].map(([id, name, sub, price, um, cols]) => ({ id, name, sub, price, um, cols }));
export const GOWN = Object.fromEntries(GOWNS.map(g => [g.id, g]));
export const umPrice = g => Math.round(g.price * .1 / 100000) * 100000;
export const gownPic = (id, c) => `assets/gowns/${id}_${c}.jpg`;
const mask = o => { const r = {}; if (o && typeof o === 'object' && !Array.isArray(o)) for (const g of GOWNS) { const v = o[g.id] & 63; if (v) r[g.id] = v; } return r; };
export function gownClean(d) { const gw = mask(d.gw), gu = mask(d.gu), q = /^([a-z]{3,12})\.([0-5])\.([0-59])$/.exec(d.gon || ''); return { gw, gu, gon: q && GOWN[q[1]] && gw[q[1]] >> +q[2] & 1 ? q[0] : '' }; }
export const parse = s => { const q = /^([a-z]{3,12})\.([0-5])\.([0-59])$/.exec(s || ''); return q && GOWN[q[1]] ? { id: q[1], c: +q[2], p: +q[3] } : null; };

export function createGowns({ THREE, nameOf, build, setOutfit, light, say }) {
  let CP = null, job = null, failT = 0;
  const load = () => job || (job = Promise.all(['couture', 'fabrics', 'designs', 'kit'].map(n => import(`./couture/${n}.js?v=${build}`))).then(([a, b, c, d]) => CP = a.createCouture({ THREE, nameOf, createFabrics: b.createFabrics, DESIGNS: c.DESIGNS, addKit: d.addKit })).catch(e => { console.warn('gowns could not load', e); job = null; failT = performance.now(); return null; }));
  const ready = () => { if (CP) return true; if (!job && performance.now() - failT > 8000) load(); return false; };
  function make(root, look, lod) { setOutfit(root, -1); const w = CP.wear(root, look.id, { color: look.c, parasol: look.p === 9 ? look.c : look.p, lod }); if (!w || !w.meshes.length) { if (w) w.off(); return null; } let mk = 0; root.traverse(o => { if (!mk && o.isSkinnedMesh) mk = o.layers.mask; }); if (w.parasol) w.parasol.traverse(o => { o.layers.mask = mk; }); w.sf = 0; w.on = true; return w; }
  // every frame: the cloth goes along her legs when she sits, lies on the ground she stands on, her arms stay clear of the skirt
  function live(w, root, y, dt, posed, hold) { const b = w.bent(); if (w.slim ? b < .34 : b > .5) w.setSlim(!w.slim); w.floor.value = w.slim ? -1e4 : y; w.sf += ((posed && !w.slim ? 1 : 0) - w.sf) * Math.min(1, dt * 7); const h = hold && posed && !w.slim; if (w.parasol) w.parasol.visible = h; if (w.pose && (w.sf > .02 || h)) w.pose(root, h, w.sf); }
  // ---- the player herself
  const M = { w: null, root: null, key: '', bad: '', wait: 0 };
  const drop = () => { if (!M.w) return; const o = M.w; M.w = null; const r = M.root; M.root = null; M.key = ''; if (r.parent) r.parent.position.y = 0; try { o.off(); } catch (e) { console.warn('gown off', e); } };
  function mine({ root, look, key, want, fit, y, dt, posed, hold }) {
    const k = look ? look.id + '.' + look.c + '.' + (look.p === 9 ? look.c : look.p) + '|' + key : '';
    if (M.w && (M.root !== root || M.key !== k)) { const same = M.root === root, was = M.w.on; drop(); if (same && was && !(want && look) && root.userData.outfitChar === '-') setOutfit(root, fit); }
    if (!root) return false;
    if (!want || !look) { if (M.w && M.w.on) { M.w.on = false; M.w.show(false); if (root.parent) root.parent.position.y = 0; if (root.userData.outfitChar === '-') setOutfit(root, fit); } M.wait = 0; return false; }
    if (!M.w) { if (M.bad === k || !ready()) return false; if (!M.wait) { M.wait = 1; if (say) say(); return false; } if (++M.wait < 4) return false; M.wait = 0;   // (the words come on the screen first: sewing takes a moment)
      let w = null; try { w = make(root, look, light() ? 1 : 0); } catch (e) { console.warn('gown', look.id, e); } if (!w) { M.bad = k; setOutfit(root, fit); return false; } M.w = w; M.root = root; M.key = k; }
    const w = M.w; if (!w.on || root.userData.outfitChar !== '-') { setOutfit(root, -1); w.show(true); w.on = true; }
    live(w, root, y, dt, posed, hold && look.p !== 9); if (root.parent) root.parent.position.y = w.slim ? 0 : w.lift; return true; }
  const pre = () => { if (M.w && M.w.on && M.w.unpose) M.w.unpose(); };   // before the next move is played
  const hide = fit => { if (M.w && M.w.on) { M.w.on = false; M.w.show(false); if (M.root.parent) M.root.parent.position.y = 0; if (M.root.userData.outfitChar === '-') setOutfit(M.root, fit); } };
  // ---- other players: the nearest few in their gowns, the rest in their everyday clothes
  const O = new Set(); let next = 0;
  const otherOff = R => { if (!R.gw) return; const w = R.gw; R.gw = null; O.delete(R); try { w.off(); } catch (e) {} };
  function other(R, max) { const L = parse(R.dr); if (R.gw && (!L || R.gwk !== R.dr || R.gwr !== R.inner || R.d > 70)) { const same = R.gwr === R.inner; otherOff(R); if (same && R.inner) setOutfit(R.inner, R.f >= 0 ? R.f : 0); }
    if (!R.gw && L && R.inner && R.d < 40 && O.size < max && performance.now() > next && R.gwb !== R.dr && ready()) { next = performance.now() + 1500; let w = null; try { w = make(R.inner, L, 1); } catch (e) { console.warn('gown of ' + R.n, e); } if (w) { R.gw = w; R.gwk = R.dr; R.gwr = R.inner; O.add(R); } else { R.gwb = R.dr; setOutfit(R.inner, R.f >= 0 ? R.f : 0); } }
    return !!R.gw; }
  const otherPre = R => { if (R.gw && R.gw.unpose) R.gw.unpose(); };
  const otherLive = (R, y, dt, posed, hold) => { if (R.gw) { const L = parse(R.gwk); live(R.gw, R.inner, y, dt, posed, hold && L.p !== 9); } };
  return { mine, pre, hide, drop, load, other, otherOff, otherPre, otherLive, get on() { return !!(M.w && M.w.on); }, get w() { return M.w; } }; }
