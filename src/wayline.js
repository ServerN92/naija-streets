// The way to your place, painted on the road: arrows that run toward the place, round corners, in the lane you use, in flat
// road paint that does not shine (the user's pick). And the next turn in words ("Turn left · 40 m") on a small chip.
import * as THREE from 'three';

const N = 150;   // cross-sections of the band
const VS = `attribute vec2 way; varying vec2 vW; varying vec3 vP;
#include <common>
#include <logdepthbuf_pars_vertex>
void main(){ vW=way; vec4 w=modelMatrix*vec4(position,1.); vP=w.xyz; gl_Position=projectionMatrix*viewMatrix*w;
#include <logdepthbuf_vertex>
}`;
const FS = `uniform vec3 uC, uMe; uniform float uT, uW, uFar, uPitch, uK, uB; varying vec2 vW; varying vec3 vP;
#include <common>
#include <logdepthbuf_pars_fragment>
float hs(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
float ns(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(hs(i),hs(i+vec2(1.,0.)),f.x),mix(hs(i+vec2(0.,1.)),hs(i+vec2(1.,1.)),f.x),f.y); }
void main(){
#include <logdepthbuf_fragment>
  float a=abs(vW.x), m=(1.-a)*uW, aa=max(fwidth(m),.004), d=distance(vP.xz,uMe.xz);
  // the arrows: a V with its tip toward the place, running that way; too far to see one from the next, a pale band
  float p=(vW.y-a*uW*.95+uT)/uPitch, q=fract(p), w=max(fwidth(p),.002), on=smoothstep(0.,w,q)*(1.-smoothstep(.34,.34+w,q));
  // like road paint: not shining, a little worn, the road shows through
  float wear=mix(1.,.8+.2*smoothstep(.25,.6,ns(vP.xz*9.)*.6+ns(vP.xz*31.)*.4),1.-smoothstep(12.,30.,d));
  float k=mix(on,.4,smoothstep(.35,.9,w))*smoothstep(0.,aa*1.5,m)*.95*wear*smoothstep(uK,uK+2.2,d)*(1.-smoothstep(uFar*.72,uFar,d));
  if(k<.01) discard; vec3 c=mix(uC,vec3(dot(uC,vec3(.3,.6,.1))),.1)*.82; gl_FragColor=vec4(c*uB,k);
  #include <colorspace_fragment>
}`;

export function createWayLine({ scene, height, lane }) {
  const pos = new Float32Array(N * 2 * 3), way = new Float32Array(N * 2 * 2), idx = [];
  for (let i = 0; i < N - 1; i++) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  const g = new THREE.BufferGeometry(), P = new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage), Q = new THREE.BufferAttribute(way, 2).setUsage(THREE.DynamicDrawUsage);
  g.setAttribute('position', P); g.setAttribute('way', Q); g.setIndex(idx); g.setDrawRange(0, 0);
  const U = { uC: { value: new THREE.Color() }, uMe: { value: new THREE.Vector3() }, uT: { value: 0 }, uW: { value: .5 }, uFar: { value: 60 }, uPitch: { value: 2 }, uK: { value: 1 }, uB: { value: 1 } };
  const mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: U, vertexShader: VS, fragmentShader: FS, transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }));
  mesh.frustumCulled = false; mesh.renderOrder = 3.5; mesh.layers.set(1); mesh.visible = false; scene.add(mesh);
  const xs = new Float32Array(N), zs = new Float32Array(N), sx = new Float32Array(N), sz = new Float32Array(N), L = { mesh, turn: null, t: 0, col: '' };

  // where you are on the route: the piece nearest to you, how far along it
  function here(rt, me) { let bi = 0, bt = 0, bd = 1e18; for (let i = 0; i < Math.min(rt.length - 1, 40); i++) { const [ax, az] = rt[i], [bx, bz] = rt[i + 1], l2 = (bx - ax) ** 2 + (bz - az) ** 2 || 1, t = Math.min(1, Math.max(0, ((me.x - ax) * (bx - ax) + (me.z - az) * (bz - az)) / l2)), d = (ax + (bx - ax) * t - me.x) ** 2 + (az + (bz - az) * t - me.z) ** 2; if (d < bd) { bd = d; bi = i; bt = t * Math.sqrt(l2); } } return [bi, bt]; }

  // the next real turn: the way ten metres before a corner against the way ten metres after it
  function nextTurn(rt, bi, bt, car) { const pts = [], cum = []; let s = -bt; for (let i = bi; i < rt.length && s < 900; i++) { if (i > bi) s += Math.hypot(rt[i][0] - rt[i - 1][0], rt[i][1] - rt[i - 1][1]); pts.push(rt[i]); cum.push(s); }
    const end = cum[cum.length - 1], at = q => { q = Math.min(end, Math.max(cum[0], q)); let i = 0; while (i < pts.length - 2 && cum[i + 1] < q) i++; const l = cum[i + 1] - cum[i] || 1, t = (q - cum[i]) / l; return [pts[i][0] + (pts[i + 1][0] - pts[i][0]) * t, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * t]; };
    const R = car ? 12 : 7; for (let i = 1; i < pts.length - 1; i++) { if (cum[i] < 2 || end - cum[i] < 5) continue; const a = at(cum[i] - R), b = at(cum[i]), c = at(cum[i] + R), ux = b[0] - a[0], uz = b[1] - a[1], vx = c[0] - b[0], vz = c[1] - b[1], an = Math.atan2(ux * vz - uz * vx, ux * vx + uz * vz);
      if (Math.abs(an) > .62) return { k: Math.abs(an) > 2.5 ? 'back' : an > 0 ? 'right' : 'left', d: cum[i] }; }
    return { k: i900(end) ? 'on' : 'end', d: end }; }
  const i900 = e => e >= 900;

  // you look the wrong way: the band is behind you or beside you
  function facing(rt, bi, bt, car, look) { if (!look) return null; let s = -bt, i = bi; const R = car ? 14 : 5; while (i < rt.length - 2 && s + Math.hypot(rt[i + 1][0] - rt[i][0], rt[i + 1][1] - rt[i][1]) < R) { s += Math.hypot(rt[i + 1][0] - rt[i][0], rt[i + 1][1] - rt[i][1]); i++; }
    const [ax, az] = rt[i], [bx, bz] = rt[i + 1], l = Math.hypot(bx - ax, bz - az) || 1, t = Math.min(1, (R - s) / l), x = ax + (bx - ax) * t - L.x, z = az + (bz - az) * t - L.z; if (Math.hypot(x, z) < 2.5) return null;
    const an = Math.atan2(look[0] * z - look[1] * x, look[0] * x + look[1] * z), lim = car ? 1.9 : 1.05; if (Math.abs(an) < lim) return null; return { k: Math.abs(an) > 2.2 ? 'back' : an > 0 ? 'right' : 'left', d: 0 }; }

  L.hide = () => { mesh.visible = false; L.turn = null; };
  // me {x,z}, rt the route [[x,z]...], car: you drive, col: its colour, look [x,z]: the way you face, lum: how bright (the night picture is opened up, so less)
  L.update = (dt, me, rt, car, col, look, lum = 1) => {
    if (!rt || rt.length < 2) return L.hide(); mesh.visible = true;
    U.uT.value = (U.uT.value + dt * (car ? 7 : 2.6)) % (U.uPitch.value * 64); U.uMe.value.set(me.x, 0, me.z); U.uB.value = lum;
    if (L.col !== col) { L.col = col; U.uC.value.set(col); }
    if ((L.t -= dt) > 0 && L.car === car) return; L.t = .12; if (L.car !== car) { L.car = car; U.uT.value = 0; }
    const W = car ? .85 : .42, step = car ? 1.25 : .55, far = car ? 150 : 65; U.uW.value = W; U.uFar.value = far; U.uPitch.value = car ? 5 : 2.4; U.uK.value = car ? 3.2 : .9;
    const [bi, bt] = here(rt, me); L.x = me.x; L.z = me.z; L.turn = facing(rt, bi, bt, car, look) || nextTurn(rt, bi, bt, car);
    // points at fixed distances from the END of the route, so they stay where they are while you move
    let left = 0; for (let i = bi; i < rt.length - 1; i++) left += Math.hypot(rt[i + 1][0] - rt[i][0], rt[i + 1][1] - rt[i][1]); left -= bt;
    const k0 = Math.floor(left / step), base = Math.floor(left / (U.uPitch.value * 64)) * U.uPitch.value * 64; let n = 0, i = bi, seg0 = left + bt;
    for (let k = k0; k >= 0 && n < N; k--) { const s = k * step; let l = Math.hypot(rt[i + 1][0] - rt[i][0], rt[i + 1][1] - rt[i][1]); while (seg0 - l > s + 1e-6 && i < rt.length - 2) { seg0 -= l; i++; l = Math.hypot(rt[i + 1][0] - rt[i][0], rt[i + 1][1] - rt[i][1]); }
      const t = l ? Math.min(1, (seg0 - s) / l) : 0, ux = l ? (rt[i + 1][0] - rt[i][0]) / l : 0, uz = l ? (rt[i + 1][1] - rt[i][1]) / l : 0, x = rt[i][0] + ux * l * t, z = rt[i][1] + uz * l * t, o = lane(x, z, ux, uz);
      xs[n] = x - uz * o; zs[n] = z + ux * o; way[n * 4] = -1; way[n * 4 + 2] = 1; way[n * 4 + 1] = way[n * 4 + 3] = s - base; n++; }
    // round corners and lane changes: twice an average with the neighbours
    const r = car ? 4 : 3; for (let q = 0; q < 2; q++) { for (let a = 0; a < n; a++) { const m = Math.min(r, a, n - 1 - a); let x = 0, z = 0; for (let b = a - m; b <= a + m; b++) { x += xs[b]; z += zs[b]; } sx[a] = x / (2 * m + 1); sz[a] = z / (2 * m + 1); } xs.set(sx); zs.set(sz); }
    for (let a = 0; a < n; a++) { const b = Math.max(0, a - 1), c = Math.min(n - 1, a + 1); let dx = xs[c] - xs[b], dz = zs[c] - zs[b]; const l = Math.hypot(dx, dz) || 1; dx /= l; dz /= l; const y = height(xs[a], zs[a], dx, dz) + .06, o = a * 6;
      pos[o] = xs[a] + dz * W; pos[o + 1] = y; pos[o + 2] = zs[a] - dx * W; pos[o + 3] = xs[a] - dz * W; pos[o + 4] = y; pos[o + 5] = zs[a] + dx * W; }
    P.needsUpdate = Q.needsUpdate = true; g.setDrawRange(0, Math.max(0, n - 1) * 6);
  };
  return L;
}

// ---- the chip with the next turn
const AR = { left: 'M17 20v-7a4 4 0 0 0-4-4H5M9.500 4.500L5 9l4.500 4.500', right: 'M7 20v-7a4 4 0 0 1 4-4h8M14.500 4.500L19 9l-4.500 4.500', on: 'M12 20V4.500M6.500 10L12 4.500l5.500 5.500', back: 'M17 20V9.500a4.500 4.500 0 0 0-9 0V15M4 11.500L8 15.500l4-4', end: 'M6.500 21V4M6.500 4.500h11l-2.500 4 2.500 4h-11' };
const WORD = { left: 'Turn left', right: 'Turn right', on: 'Go straight', back: 'Turn back', end: 'Go straight' };
export function createTurnChip() {
  const el = document.createElement('div'); el.id = 'wayTurn'; el.hidden = true; el.setAttribute('role', 'status'); el.innerHTML = '<b><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path/></svg></b><span><em></em><i></i></span>';
  document.body.append(el); const p = el.querySelector('path'), w = el.querySelector('em'), n = el.querySelector('i'); let key = '';
  return (T, name, col) => { if (!T) { if (!el.hidden) { el.hidden = true; document.body.classList.remove('wayon'); } return; }
    const d = T.d < 12 ? Math.round(T.d) : T.d < 995 ? Math.round(T.d / 5) * 5 : 0, near = T.d < (T.k === 'end' ? 12 : 9), ds = d ? d + ' m' : (T.d / 1000).toFixed(1) + ' km', a = near && T.k !== 'end' ? WORD[T.k] + ' now' : T.k === 'end' ? (near ? 'You don reach' : 'Go straight · ' + ds) : `${WORD[T.k]} · ${ds}`, k = T.k + a + name + col;
    if (k !== key) { key = k; p.setAttribute('d', AR[T.k === 'end' && !near ? 'on' : T.k]); w.textContent = a; n.textContent = name ? 'to ' + name : ''; el.style.setProperty('--wc', col); el.classList.toggle('near', T.d < 30 && T.k !== 'end' && T.k !== 'on'); }
    if (el.hidden) { el.hidden = false; document.body.classList.add('wayon'); } };
}
