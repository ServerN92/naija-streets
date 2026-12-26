// The Third Mainland Bridge in the rain: a wet, shining road that shows the lamps, the cars and the sky, rings where drops
// land, and water thrown up by the tyres. It follows the game's own weather (ENV.wet), so it dries again after the rain.
// Two ways to draw it: 'mirror' (strong computers: the scene is drawn once more, upside down, in a smaller picture) and
// 'lite' (phones: no second picture, only the sky colour and streaks under the lamps and the car lights).
export function createWetBridge({ THREE, scene, camera, renderer, TMB, RY, ENV, hide = [], level = 0, touch = false, vehicles }) {
  const FX = h => Math.cos(h), FZ = h => -Math.sin(h);   // which way a car points
  const y = RY + .022, NL = 12, W = { mode: level >= 1 && !touch ? 'mirror' : 'lite', on: false, k: 0, force: null, slow: 0 };
  const SCALE = level >= 2 ? .5 : .36, FAR = level >= 2 ? 420 : 220, NS = level >= 2 ? 900 : touch || !level ? 160 : 420;
  let mesh = null, mat = null, rt = null, sp = null, T = 0, scan = 0, ni = 0, near = [];
  const vc = new THREE.PerspectiveCamera(), tm = new THREE.Matrix4(), spd = [], size = new THREE.Vector2(), lights = Array.from({ length: NL }, () => new THREE.Vector4()), cols = Array.from({ length: NL }, () => new THREE.Vector3());
  vc.matrixAutoUpdate = true;
  const fragment = `uniform sampler2D t; uniform float time,k,rainy,fd; uniform vec3 sky; uniform vec4 L[${NL}]; uniform vec3 LC[${NL}]; varying vec4 vT; varying vec3 vW;
  float h(vec2 p){ p=fract(p*vec2(.1031,.1137)); p+=dot(p,p.yx+33.33); return fract((p.x+p.y)*p.x); }
  float n(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y); }
  vec2 rip(vec2 p){ vec2 c=floor(p),r=vec2(0.); for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++){ vec2 q=c+vec2(i,j); float a=h(q),b=h(q+17.3),f=fract(time*1.7+a*7.); vec2 d=p-q-vec2(a,b); float l=length(d); r+=normalize(d+1e-4)*sin((l-f*.9)*34.)*smoothstep(.16,0.,abs(l-f*.9))*(1.-f); } return r; }
  void main(){ vec3 V=cameraPosition-vW; float D=length(V); vec3 I=V/D; float c=max(I.y,0.); vec2 p=vW.xz;
   float pud=smoothstep(.46,.66,n(p*vec2(.10,.34))*.65+n(p*.9+9.)*.35);
   vec2 g=(vec2(n(p*7.),n(p*7.+31.))-.5)*mix(.05,.012,pud);
   #ifdef RIPPLE
   float nr=smoothstep(26.,4.,D)*rainy; if(nr>.01) g+=rip(p*2.6)*.012*nr;
   #endif
   vec3 s=vec3(0.);
   #ifdef MIRROR
   vec2 u=vT.xy/vT.w+g*vec2(.5,1.)*clamp(9./D,.12,1.); float bl=mix(.050,.010,pud), w=0., j=h(gl_FragCoord.xy)-.5;
   for(int i=-TAPS;i<=TAPS;i++){ float f=(float(i)+j)/float(TAPS), a=exp(-f*f*2.2); s+=min(texture2D(t,clamp(u+vec2((h(gl_FragCoord.xy+float(i))-.5)*bl*.22,f*bl),.002,.998)).rgb,vec3(9.))*a; w+=a; } s/=w;
   #else
   s=sky*mix(.55,.95,pud)*mix(1.,.6,c);
   #endif
   // the lights lying in the wet road: long towards you, thin across
   vec3 R=vec3(-I.x,I.y,-I.z); R.xz+=g*1.6; vec2 rd=normalize(R.xz); float rs=R.y/length(R.xz);
   for(int i=0;i<${NL};i++){ if(L[i].w<=0.) continue; vec3 q=L[i].xyz-vW; float l=length(q.xz)+.01; vec2 d=q.xz/l; if(dot(d,rd)<.6) continue;
     float a=(d.x*rd.y-d.y*rd.x)*l/(.13+l*.013), b=(q.y/l-rs)/(.035+rs*mix(.55,.25,pud)); s+=LC[i]*L[i].w*exp(-a*a-b*b)*mix(.75,1.2,pud); }
   float F=mix(.10,1.,pow(1.-c,2.3)), fg=exp(-fd*fd*D*D), a=k*F*mix(.62,.95,pud)*fg, dk=k*mix(DARK,.5,pud)*(1.-F)*fg;
   gl_FragColor=vec4(s,1.);
   #include <tonemapping_fragment>
   #include <colorspace_fragment>
   gl_FragColor=vec4(gl_FragColor.rgb*a,clamp(a+dk,0.,1.)); }`;
  function make() {
    const pos = [], idx = []; let n = 0;
    for (let s = 0; s <= TMB.L; s += 6) { const a = TMB.at(s); for (const o of [-13.4, 13.4]) pos.push(...TMB.P(a, o, y)); if (n) idx.push(2 * n - 2, 2 * n - 1, 2 * n, 2 * n - 1, 2 * n + 1, 2 * n); n++; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx);
    mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, polygonOffset: true, polygonOffsetFactor: -8, polygonOffsetUnits: -8,
      defines: {}, uniforms: { t: { value: null }, tm: { value: tm }, time: { value: 0 }, k: { value: 0 }, rainy: { value: 0 }, fd: { value: 0 }, sky: { value: new THREE.Color() }, L: { value: lights }, LC: { value: cols } },
      vertexShader: 'uniform mat4 tm; varying vec4 vT; varying vec3 vW; void main(){ vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; vT=tm*w; gl_Position=projectionMatrix*viewMatrix*w; }', fragmentShader: fragment });
    mesh = new THREE.Mesh(g, mat); mesh.frustumCulled = false; mesh.renderOrder = 2; mesh.visible = false; scene.add(mesh); setMode(W.mode);
    // water thrown up by the tyres
    const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), gr = x.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,.9)'); gr.addColorStop(.4, 'rgba(255,255,255,.35)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = gr; x.fillRect(0, 0, 64, 64);
    const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.BufferAttribute(new Float32Array(NS * 3).fill(-999), 3)); G.setAttribute('a', new THREE.BufferAttribute(new Float32Array(NS * 2), 2));
    sp = new THREE.Points(G, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { m: { value: new THREE.CanvasTexture(c) }, col: { value: new THREE.Color() }, H: { value: 900 } },
      vertexShader: 'attribute vec2 a; varying float o; uniform float H; void main(){ vec4 v=modelViewMatrix*vec4(position,1.); o=a.y*smoothstep(1.,4.,-v.z); gl_Position=projectionMatrix*v; gl_PointSize=min(400.,a.x*H*projectionMatrix[1][1]*.5/max(.1,-v.z)); }',
      fragmentShader: 'uniform sampler2D m; uniform vec3 col; varying float o; void main(){ gl_FragColor=vec4(col,texture2D(m,gl_PointCoord).a*o);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}' }));
    sp.frustumCulled = false; sp.renderOrder = 5; sp.visible = false; scene.add(sp); for (let i = 0; i < NS; i++) spd.push({ l: 0 });
  }
  function setMode(m) { W.mode = m; if (!mat) return; mat.defines = m === 'mirror' ? { MIRROR: '', DARK: '.25', TAPS: level >= 2 ? 4 : 2, RIPPLE: '' } : level && !touch ? { RIPPLE: '', DARK: '.38' } : { DARK: '.38' }; mat.needsUpdate = true; if (m !== 'mirror' && rt) { mat.uniforms.t.value = null; rt.dispose(); rt = null; } }
  W.setMode = setMode;
  // the lamps nearest to you (lite only: the mirror already shows them) and the lights of the cars
  function light(dt) {
    if ((scan -= dt) <= 0) { scan = .25; const cx = camera.position.x, cz = camera.position.z, d = o => Math.hypot(o.x - cx, o.z - cz);
      near = vehicles.filter(v => v.c && v.c.def && d(v) < 110 && TMB.onDeck(v.x, v.z)).sort((a, b) => d(a) - d(b)).slice(0, 12);
      W.lamps = W.mode === 'lite' ? TMB.lamps.filter(l => d(l) < 190).sort((a, b) => d(a) - d(b)).slice(0, 7) : []; }
    let i = 0; const put = (x, yy, z, w, r, g, b) => { if (i < NL && w > .01) { lights[i].set(x, yy, z, w); cols[i++].set(r, g, b); } };
    const lamp = Math.min(1, ENV.lamp / 3), hd = Math.min(1, ENV.head / 2), tl = Math.min(1, ENV.tail / 1.6), cx = camera.position.x, cz = camera.position.z;
    for (const l of W.lamps || []) put(l.x, l.y, l.z, lamp, 4.2, 2.1, .62);
    for (const v of near) { if (i >= NL) break; const D = v.c.def, fx = FX(v.h), fz = FZ(v.h), front = (cx - v.x) * fx + (cz - v.z) * fz > 0, q = D.L / 2 * (front ? 1 : -1), o = D.W * .36, hy = Math.min(1, D.H * .48);
      for (const s of o < .32 ? [0] : [-1, 1]) front ? put(v.x + fx * q - fz * o * s, hy, v.z + fz * q + fx * o * s, hd, 2.4, 2.2, 1.9) : put(v.x + fx * q - fz * o * s, hy, v.z + fz * q + fx * o * s, tl, 1.9, .05, .03); }
    for (; i < NL; i++) lights[i].w = 0;
  }
  function spray(dt) {
    const P = sp.geometry.attributes.position, A = sp.geometry.attributes.a, U = sp.material.uniforms; U.H.value = renderer.domElement.height; U.col.value.copy(scene.fog.color).multiplyScalar(1.25).addScalar(.05);
    for (const v of near) { const s = Math.abs(v.speed || 0); if (s < 8) continue; const D = v.c.def, fx = FX(v.h), fz = FZ(v.h); v.wsp = Math.min(6, (v.wsp || 0) + dt * s * (NS > 500 ? 3 : 1.4) * W.k);
      while (v.wsp > 1) { v.wsp--; const d = spd[ni], o = (Math.random() < .5 ? -1 : 1) * D.W * .4, b = -D.L * .33 - Math.random() * .8; ni = (ni + 1) % NS;
        d.x = v.x + fx * b - fz * o; d.y = .12; d.z = v.z + fz * b + fx * o; d.vx = fx * s * .55 + (Math.random() - .5) * 2 - fz * o * 1.6; d.vy = .8 + Math.random() * 2; d.vz = fz * s * .55 + (Math.random() - .5) * 2 + fx * o * 1.6; d.l = 1; d.r = .18 + Math.random() * .25; } }
    for (let i = 0; i < NS; i++) { const d = spd[i]; if (d.l <= 0) { P.setXYZ(i, 0, -999, 0); A.setXY(i, 0, 0); continue; } d.l -= dt * 1.5; d.vy -= 2.6 * dt; d.vx *= 1 - 1.6 * dt; d.vz *= 1 - 1.6 * dt; d.x += d.vx * dt; d.y = Math.max(.05, d.y + d.vy * dt); d.z += d.vz * dt; d.r += dt * 1.5; P.setXYZ(i, d.x, d.y, d.z); A.setXY(i, d.r * 2, Math.max(0, d.l) * .24); }
    P.needsUpdate = A.needsUpdate = true;
  }
  const RP = new THREE.Vector3(), CP = new THREE.Vector3(), NR = new THREE.Vector3(0, 1, 0), RM = new THREE.Matrix4(), VW = new THREE.Vector3(), LA = new THREE.Vector3(), TG = new THREE.Vector3(), PL = new THREE.Plane(), CL = new THREE.Vector4(), Q = new THREE.Vector4();
  function mirror() {
    renderer.getDrawingBufferSize(size); const w = Math.max(64, Math.round(size.x * SCALE)), h = Math.max(64, Math.round(size.y * SCALE));
    if (!rt) { rt = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, samples: level >= 2 ? 2 : 0 }); mat.uniforms.t.value = rt.texture; } else if (rt.width !== w || rt.height !== h) rt.setSize(w, h);
    camera.updateMatrixWorld(); CP.setFromMatrixPosition(camera.matrixWorld); RP.set(CP.x, y, CP.z); RM.extractRotation(camera.matrixWorld);
    VW.subVectors(RP, CP).reflect(NR).negate().add(RP); LA.set(0, 0, -1).applyMatrix4(RM).add(CP); TG.subVectors(RP, LA).reflect(NR).negate().add(RP);
    vc.position.copy(VW); vc.up.set(0, 1, 0).applyMatrix4(RM).reflect(NR); vc.lookAt(TG); vc.near = camera.near; vc.far = Math.min(FAR, camera.far); vc.fov = camera.fov; vc.aspect = camera.aspect; vc.zoom = camera.zoom; vc.layers.mask = camera.layers.mask; vc.updateMatrixWorld(); vc.updateProjectionMatrix();
    tm.set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1).multiply(vc.projectionMatrix).multiply(vc.matrixWorldInverse);
    // cut away everything under the road
    PL.setFromNormalAndCoplanarPoint(NR, RP).applyMatrix4(vc.matrixWorldInverse); CL.set(PL.normal.x, PL.normal.y, PL.normal.z, PL.constant); const e = vc.projectionMatrix.elements;
    Q.set((Math.sign(CL.x) + e[8]) / e[0], (Math.sign(CL.y) + e[9]) / e[5], -1, (1 + e[10]) / e[14]); CL.multiplyScalar(2 / CL.dot(Q)); e[2] = CL.x; e[6] = CL.y; e[10] = CL.z + 1; e[14] = CL.w; vc.projectionMatrixInverse.copy(vc.projectionMatrix).invert();
    const off = [mesh, sp, ...hide].filter(o => o && o.visible), old = renderer.getRenderTarget(), sh = renderer.shadowMap.autoUpdate; for (const o of off) o.visible = false; renderer.shadowMap.autoUpdate = false;
    try { renderer.setRenderTarget(rt); renderer.clear(); renderer.render(scene, vc); } finally { for (const o of off) o.visible = true; renderer.shadowMap.autoUpdate = sh; renderer.setRenderTarget(old); }
  }
  // once a frame, right before the picture is drawn; `live` is false inside a room
  W.frame = (dt, live) => {
    const wet = W.force ?? ENV.wet, q = live && wet > .06 ? TMB.find(camera.position.x, camera.position.z) : null, on = !!q && q.s > -80 && q.s < TMB.L + 80 && Math.abs(q.o) < 70 && camera.position.y > y;
    if (!on) { if (W.on) { W.on = false; mesh.visible = sp.visible = false; for (const d of spd) d.l = 0; } return; }
    if (!mesh) make(); if (!W.on) { W.on = true; scan = 0; mesh.visible = sp.visible = true; }
    T = (T + dt) % 600; const x = Math.min(1, Math.max(0, (wet - .06) / .6)); W.k = x * x * (3 - 2 * x); const U = mat.uniforms; U.time.value = T; U.k.value = W.k; U.rainy.value = Math.min(1, ENV.rain * 1.5); U.fd.value = scene.fog.density; U.sky.value.copy(scene.fog.color);
    light(dt); spray(dt);
    if (W.mode === 'mirror') { mirror();
      if (!W.keep) { W.slow = dt > 1 / 36 ? W.slow + dt : Math.max(0, W.slow - dt * .5); if (W.slow > 4) setMode('lite'); } }   // this machine cannot carry the second picture
  };
  return W;
}
