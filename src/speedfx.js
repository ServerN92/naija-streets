// The rush of speed at the edges of the screen (skateboard boost). Only a ring at the edges is drawn, the middle is never touched.
//   'blur'  : the finished picture is copied once and smeared outwards, more towards the edge (computers and strong phones)
//   'lines' : no copy, only thin light streaks that run outwards (weak phones, or when the game had to make itself lighter)
export function createSpeedFx({ THREE, renderer }) {
  const size = new THREE.Vector2(), cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), scene = new THREE.Scene();
  const U = { t: { value: null }, res: { value: size }, k: { value: 0 }, time: { value: 0 } };
  const vert = 'varying vec2 p; void main(){ p=position.xy; gl_Position=vec4(position.xy,0.,1.); }';
  const mat = (frag, more) => new THREE.ShaderMaterial({ uniforms: U, vertexShader: vert, fragmentShader: frag, depthTest: false, depthWrite: false, toneMapped: false, ...more });
  const blur = mat(`uniform sampler2D t; uniform vec2 res; uniform float k; varying vec2 p;
    void main(){ vec2 uv=gl_FragCoord.xy/res, d=uv-vec2(.5,.53); float a=k*smoothstep(.5,1.25,length(p));
      float j=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))); vec3 c=vec3(0.);
      for(int i=0;i<10;i++) c+=texture2D(t,uv-d*a*.2*(float(i)+j)*.1).rgb;
      gl_FragColor=vec4(c*.1,1.); }`);
  const lines = mat(`uniform vec2 res; uniform float k,time; varying vec2 p;
    float h(float n){ return fract(sin(n*91.345)*47453.5453); }
    void main(){ vec2 d=(gl_FragCoord.xy/res-vec2(.5,.53))*vec2(res.x/res.y,1.); float r=length(p), n=atan(d.y,d.x)*15.9155, c=floor(n), q=h(c+50.), f=abs(fract(n)-.5);
      float run=fract(length(d)*.9-time*(1.5+q)+h(c+7.)*5.), s=step(.45,q)*smoothstep(.24,.03,f)*smoothstep(0.,.25,run)*smoothstep(.62,.3,run);
      gl_FragColor=vec4(1.,1.,1.,s*k*.62*smoothstep(.6,1.1,r)); }`, { transparent: true });
  const mesh = new THREE.Mesh(new THREE.RingGeometry(.5, 1.6, 48, 1), blur); mesh.frustumCulled = false; scene.add(mesh);
  let tex = null, K = 0, bad = false;
  function draw(want, weak, dt) {
    K += (want - K) * Math.min(1, dt * (want > K ? 5 : 3.5)); if (K < .015) { K = want ? K : 0; if (!want && tex) { tex.dispose(); tex = null; U.t.value = null; } return; }
    renderer.getDrawingBufferSize(size); U.k.value = K; U.time.value = (U.time.value + dt) % 100; const auto = renderer.autoClear;
    try {
      if (!weak && !bad) { if (tex && (tex.image.width !== size.x || tex.image.height !== size.y)) { tex.dispose(); tex = null; }
        if (!tex) { tex = new THREE.FramebufferTexture(size.x, size.y); tex.minFilter = tex.magFilter = THREE.LinearFilter; U.t.value = tex; }
        renderer.copyFramebufferToTexture(tex); }
      mesh.material = weak || bad ? lines : blur; renderer.autoClear = false; renderer.render(scene, cam);
    } catch (e) { console.warn('speed blur off', e); bad = true; } finally { renderer.autoClear = auto; }
  }
  // get both ready while you step on, so the first boost does not stutter
  function warm() { for (const m of [blur, lines]) { mesh.material = m; renderer.compile(scene, cam); } }
  return { draw, warm, state: () => ({ k: +K.toFixed(2), kind: mesh.material === blur ? 'blur' : 'lines', bad }) };
}
