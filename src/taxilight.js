// The taxi light: a real lamp box standing on the roof of the car that comes for you, plain yellow, with the name on all
// four sides. On an okada it stands on a short pole behind the seat.
import * as THREE from 'three';

const TX = new Map();
function face(txt, w, h) { const id = txt + w; if (TX.has(id)) return TX.get(id); const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d');
  g.fillStyle = '#d9a11c'; g.fillRect(0, 0, w, h); const q = h * .1; for (let i = 0; i * q < w; i++) { g.fillStyle = i % 2 ? '#1a1c22' : '#cfc6b0'; g.fillRect(i * q, h - q, q + 1, q + 1); }   // the chequered band of a taxi
  g.fillStyle = '#1a1c22'; g.textAlign = 'center'; g.textBaseline = 'middle'; let s = h * .56; do { g.font = `${Math.round(s)}px Bungee, Impact, "Arial Black", sans-serif`; s *= .94; } while (g.measureText(txt).width > w * .86 && s > 10);
  g.fillText(txt, w / 2, h * .45); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; TX.set(id, t); return t; }
let HALO = null;
function halo() { if (HALO) return HALO; const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'), r = g.createRadialGradient(64, 64, 0, 64, 64, 64); r.addColorStop(0, 'rgba(255,205,80,.85)'); r.addColorStop(.35, 'rgba(255,180,40,.3)'); r.addColorStop(1, 'rgba(255,170,30,0)'); g.fillStyle = r; g.fillRect(0, 0, 128, 128); HALO = new THREE.CanvasTexture(c); HALO.colorSpace = THREE.SRGBColorSpace; return HALO; }

// the box: a little narrower at the top, w across the car, d along it (the car looks along +x)
function box(w, h, d) { const k = .86, X = d / 2, Z = w / 2, x = X * k, z = Z * .95, g = new THREE.BufferGeometry(), p = [], uv = [], n = [], idx = [];
  const quad = (a, b, c, e) => { const i = p.length / 3, ab = new THREE.Vector3().subVectors(b, a), ae = new THREE.Vector3().subVectors(e, a), m = ab.cross(ae).normalize(); for (const v of [a, b, c, e]) { p.push(v.x, v.y, v.z); n.push(m.x, m.y, m.z); } uv.push(0, 0, 1, 0, 1, 1, 0, 1); idx.push(i, i + 1, i + 2, i, i + 2, i + 3); }, V = (a, b, c) => new THREE.Vector3(a, b, c);
  quad(V(X, 0, Z), V(X, 0, -Z), V(x, h, -z), V(x, h, z)); quad(V(-X, 0, -Z), V(-X, 0, Z), V(-x, h, z), V(-x, h, -z));      // front, back
  quad(V(-X, 0, Z), V(X, 0, Z), V(x, h, z), V(-x, h, z)); quad(V(X, 0, -Z), V(-X, 0, -Z), V(-x, h, -z), V(x, h, -z));      // the two sides
  quad(V(-x, h, z), V(x, h, z), V(x, h, -z), V(-x, h, -z));                                                                  // the lid
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.addGroup(0, 12, 0); g.addGroup(12, 12, 1); g.addGroup(24, 6, 2); return g; }

// the top of the roof: rays straight down on the car's own body (nobody sitting in it)
function roofOf(c, along) { const root = c.hi || c.g; root.updateWorldMatrix(true, true); const M = c.g.matrixWorld, R = new THREE.Raycaster(), L = [], inv = M.clone().invert(); R.layers.enableAll();
  const occ = new Set(); for (const o of [c.occ, ...(c.seats || []).map(s => s.h && s.h.root)]) if (o) o.traverse(q => occ.add(q));
  root.traverse(o => { if (o.isMesh && !o.isSkinnedMesh && !occ.has(o) && o.geometry && o.geometry.attributes.position) L.push(o); });
  const dn = new THREE.Vector3(0, -1, 0).transformDirection(M), out = []; for (const x of along) { let y = -1; for (const z of [-.3, 0, .3]) { R.set(new THREE.Vector3(x, 6, z).applyMatrix4(M), dn); const h = R.intersectObjects(L, false)[0]; if (h) y = Math.max(y, h.point.clone().applyMatrix4(inv).y); } out.push([x, y]); }
  return out; }

export function taxiLight(c, { front = 'NAIJA RIDE', side = 'RIDE', bike = false, night = () => false } = {}) {
  const G = new THREE.Group(), w = bike ? .56 : 1.12, h = bike ? .17 : .31, d = bike ? .16 : .5, dark = new THREE.MeshStandardMaterial({ color: 0x15171c, roughness: .5, metalness: .3 });
  const lit = t => new THREE.MeshBasicMaterial({ map: t, fog: false }), A = lit(face(front, 1024, Math.round(1024 * h / w))), B = lit(face(side, 512, Math.round(512 * h / d))), T = new THREE.MeshBasicMaterial({ color: 0xffd552, fog: false });
  const m = new THREE.Mesh(box(w, h, d), [A, B, T]); m.position.y = .06; const base = new THREE.Mesh(new THREE.BoxGeometry(d + .05, .05, w + .05), dark); base.position.y = .035; G.add(m, base);
  const gl = new THREE.Sprite(new THREE.SpriteMaterial({ map: halo(), blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, fog: false, opacity: 0 })); gl.scale.set(w * 2.5, h * 6, 1); gl.position.y = .06 + h / 2; gl.renderOrder = 3; G.add(gl);
  if (bike) { const p = new THREE.Mesh(new THREE.CylinderGeometry(.016, .016, .9, 8), dark); p.position.y = -.42; G.add(p); G.position.set(-.98, 1.62, 0); }
  else { const R = roofOf(c, [-1.1, -.8, -.5, -.25, 0, .25]).filter(q => q[1] > .9); const mx = Math.max(...R.map(q => q[1])), top = R.length ? R.filter(q => q[1] > mx - .035).sort((a, q) => Math.abs(a[0] + .3) - Math.abs(q[0] + .3))[0] : [-.3, (c.def.roof && c.def.roof[2]) || 1.45]; G.position.set(top[0], top[1] - .015, 0); }
  // a plain lamp, day and night: the name stays clear, only a faint glow in the dark (the night picture is opened up, so less)
  m.onBeforeRender = r => { const n = night() ? 1 : 0, e = r.toneMappingExposure, k = Math.min(1, (n ? .5 : .62) / e); A.color.setScalar(k); B.color.setScalar(k); T.color.set(0xd9a11c).multiplyScalar(k); gl.material.opacity = .16 * n * Math.min(1, .98 / e); };
  for (const o of [m, base, gl, ...G.children]) o.layers.set(1); c.g.add(G);
  G.userData.off = () => { G.removeFromParent(); G.traverse(o => { if (o.isMesh) o.geometry.dispose(); }); A.dispose(); B.dispose(); T.dispose(); gl.material.dispose(); dark.dispose(); };
  return G;
}
