// Watches and jewellery: 40 pieces, each in three metals. The list is here; how each one is made is in couture/jewels.js, which is loaded the first time somebody wears one.
// who: m men, f women, b both. price in millions of naira for one metal. metals: gold, white (gold) and rose (gold) when nothing else is written
export const JEWELS = [
  ["classic","Eko Classic","watch","b",2,"Slim dress watch, Roman numbers, crocodile strap"],
  ["diver","Bar Beach Diver","watch","m",3,"Black turning ring, glowing dots, steel bracelet",["steel","black","gold"]],
  ["racer","Danfo Racer","watch","m",5,"Yellow and black racing watch with three little dials",["black","steel","gold"]],
  ["pearlw","Lady Pearl","watch","f",4,"Mother of pearl face in a ring of diamonds"],
  ["president","Mr President","watch","m",8,"Heavy gold, cut ring, green face with the date"],
  ["moon","Moon over Lagos","watch","b",12,"Midnight blue face with stars and a gold moon"],
  ["octagon","Third Mainland","watch","m",15,"Eight sides, eight screws, one solid bracelet",["steel","gold","rose"]],
  ["tank","Emerald Lady","watch","f",18,"Long case framed in diamonds, emerald crown"],
  ["serpent","Golden Serpent","watch","f",22,"A jewelled snake three times round the arm, the time in its head"],
  ["engine","The Engine","watch","m",25,"No face: you see the wheels and rubies turning",["rose","gold","black"]],
  ["iced","Bust Down","watch","b",40,"Diamonds on everything: ring, face and every link"],
  ["cuban","Cuban Link","neck","m",6,"Heavy gold links, thick as a finger"],
  ["rope","Naija Map Chain","neck","m",9,"Twisted rope with Nigeria in diamonds and emeralds"],
  ["cross","Iced Cross","neck","m",10,"Diamond chain and a cross full of diamonds",["white","gold","rose"]],
  ["eagle","Super Eagle","neck","m",14,"The eagle with diamond feathers on a gold rope"],
  ["icecuban","Frozen Cuban","neck","m",30,"The big link, every one covered in diamonds",["white","gold","rose"]],
  ["crownp","King of Lagos","neck","m",35,"Frozen link with a ruby crown"],
  ["heart","First Love","neck","f",3,"Fine chain with a diamond heart"],
  ["pearls","Pearl Strand","neck","f",5,"Three rows of round pearls"],
  ["beads","Edo Coral Beads","neck","b",7,"Royal red coral with gold, four rows deep"],
  ["sapphire","Ocean Drop","neck","f",16,"A great blue sapphire on a line of diamonds",["white","gold","rose"]],
  ["cascade","Ruby Rain","neck","f",26,"Diamonds and rubies falling like rain",["white","gold","rose"]],
  ["collar","Queen's Collar","neck","f",40,"Emeralds and diamonds in three rows, made for a crown"],
  ["studs","Diamond Studs","ear","b",2,"One bright stone in each ear",["white","gold","rose"]],
  ["hoops","Gold Hoops","ear","f",2,"Big, round and shining"],
  ["pearle","Pearl Drops","ear","f",4,"A diamond with a hanging pearl"],
  ["icehoops","Frozen Hoops","ear","f",9,"Hoops lined with diamonds",["white","gold","rose"]],
  ["blued","Ocean Drops","ear","f",12,"Blue sapphires in a frame of diamonds",["white","gold","rose"]],
  ["chandelier","Chandeliers","ear","f",20,"Emeralds and diamonds down to the shoulder"],
  ["band","Diamond Band","ring","b",2,"Wide gold band with diamonds all round"],
  ["signet","Crown Signet","ring","m",5,"Black stone, gold crown, a frame of diamonds"],
  ["eternity","Forever Ring","ring","f",6,"Two rows of diamonds without an end",["white","gold","rose"]],
  ["solitaire","The Proposal","ring","f",10,"One great diamond. She will say yes",["white","gold","rose"]],
  ["champ","Champion Ring","ring","m",14,"Green face, gold star, diamonds down the sides"],
  ["royal","Royal Emerald","ring","f",24,"A square emerald inside a crown of diamonds"],
  ["bangles","Owambe Bangles","wrist","f",4,"Five gold bangles that sing when she moves"],
  ["coralw","Coral Bracelet","wrist","b",3,"Three rows of coral and gold"],
  ["cubanw","Cuban Bracelet","wrist","m",6,"The heavy link for the wrist"],
  ["tennis","Tennis Bracelet","wrist","b",11,"A line of diamonds that never stops",["white","gold","rose"]],
  ["cuff","Sheba Cuff","wrist","f",17,"Wide gold cuff with rubies and diamonds"]
].map(([id, name, kind, who, price, sub, metals]) => ({ id, name, kind, who, price: price * 1e6, sub, metals: metals || ['gold', 'white', 'rose'] }));
// the same rule as the royal collection: anybody with the money can buy, the grand ones are worn only from a rank up (0 = everybody, 4 = Big Boy … 9 = Eko Legend)
for (const g of JEWELS) g.lv = [6e6, 9e6, 14e6, 22e6, 30e6, 40e6].reduce((n, p, i) => g.price >= p ? i + 4 : n, 0);
export const JEWEL = Object.fromEntries(JEWELS.map(g => [g.id, g]));
export const JKINDS = [['watch', 'Watches'], ['neck', 'Chains and necklaces'], ['ear', 'Earrings'], ['ring', 'Rings'], ['wrist', 'Bracelets']];
export const METALS = { gold: ['Gold', '#e2b04a'], white: ['White gold', '#dfe3ea'], rose: ['Rose gold', '#dc9a80'], steel: ['Steel', '#aab1ba'], black: ['Black', '#1b1c20'] };
export const jewelPic = (id, m) => `assets/jewels/${id}_${m}.jpg`;
// what is worn: 'iced0-cuban2' (the piece and its metal), one of each kind at most
export const jewelParse = s => { const r = [], k = new Set(); for (const p of String(s || '').split('-').slice(0, 5)) { const q = /^([a-z]{3,12})([0-2])$/.exec(p), x = q && JEWEL[q[1]]; if (x && !k.has(x.kind)) { k.add(x.kind); r.push({ id: q[1], m: +q[2], x }); } } return r; };
export const jewelText = L => L.map(q => q.id + q.m).join('-');
export function jewelClean(d) { const jw = {}; if (d.jw && typeof d.jw === 'object' && !Array.isArray(d.jw)) for (const g of JEWELS) { const v = d.jw[g.id] & 7; if (v) jw[g.id] = v; } return { jw, jon: jewelText(jewelParse(d.jon).filter(q => jw[q.id] >> q.m & 1)) }; }
// the kinds that are worn: an outfit from the royal collection leaves its own out
export const jewelKinds = s => jewelParse(s).map(q => q.x.kind).sort().join();

export function createJewelWear({ THREE, nameOf, build, tools, low }) {
  let JM = null, job = null, failT = -1e5;
  const load = () => job || (job = Promise.all([import(`./couture/jewels.js?v=${build}`), import('three/addons/geometries/RoundedBoxGeometry.js')]).then(([a, b]) => { JM = a.createJewels({ THREE, ...tools, RoundedBoxGeometry: b.RoundedBoxGeometry }); }).catch(e => { console.warn('the jewellery could not load', e); job = null; failT = performance.now(); }));
  const ready = () => { if (JM) return true; if (!job && performance.now() - failT > 8000) load(); return false; };
  // everything on the body that can be seen: when it changes (other clothes, another body, a swim), the pieces are fitted again
  const seenOn = root => { let s = ''; const go = o => { if (!o.visible) return; if (o.isSkinnedMesh) s += o.geometry.id + ','; for (const c of o.children) go(c); }; for (const c of root.children) go(c); return s; };
  const take = L => { for (const g of L) { g.removeFromParent(); g.traverse(o => { if (o.geometry) o.geometry.dispose(); }); } };   // (the metals and stones are shared: they stay)
  function put(root, spec, lo) { const F = JM.fitter(root, nameOf), out = []; if (!F) return out; let mk = 1; root.traverse(o => { if (o.isSkinnedMesh && /^body/.test(nameOf(o))) mk = o.layers.mask; });
    for (const q of jewelParse(spec)) try { for (const g of JM.wear(F, q.id, q.x.metals[q.m], { low: lo })) { g.traverse(o => { o.layers.mask = mk; if (o.isMesh) { o.castShadow = false; o.receiveShadow = false; } }); out.push(g); } } catch (e) { console.warn('jewel', q.id, e); } return out; }
  // one wearer: S keeps the pieces, what they were fitted on, and when to look again
  function tick(S, root, spec, key, lo, every) { const now = performance.now();
    if (S.L && (S.root !== root || S.spec !== spec || !spec)) { take(S.L); S.L = null; S.t = 0; S.last = ''; } S.root = root; S.spec = spec; if (!spec || !root || now < (S.t || 0)) return;
    S.t = now + every; const s = key + '|' + lo + '|' + seenOn(root); if (S.L && S.sig === s) return; if (S.last !== s) { S.last = s; if (S.L) { take(S.L); S.L = null; } S.t = now + 90; return; }   // (still changing: wait until it stands still)
    if (!ready()) return; S.sig = s; S.L = put(root, spec, lo); }
  const M = {}, O = new Set(); let next = 0;
  const mine = (root, spec, key) => tick(M, root, spec, key, !!low(), 220);
  const otherOff = R => { O.delete(R); if (R.jx) { if (R.jx.L) take(R.jx.L); R.jx = null; } };
  function other(R, max) { if (!R.jw || !R.inner || R.d > 34) { if (R.jx) otherOff(R); return; } if (!R.jx) { if (R.d > 24 || O.size >= max || performance.now() < next) return; next = performance.now() + 400; R.jx = {}; O.add(R); } tick(R.jx, R.inner, R.jw, R.c + (R.z || ''), true, 500); }
  return { mine, other, otherOff, load, get on() { return M.L ? M.L.length : 0; }, get mod() { return JM; } }; }
