// post.js — postproceso del estilo cartoon-3D: tinta de contorno (silueta + pliegues) → desenfoque de lente (DOF) → tone map neutral + grade.
// Orden: color (MSAA 4) · normales+profundidad · tinta · lente+grade. Los personajes (cards) llevan su propia tinta y no reciben tinta de mundo.
export class Post {
  constructor(T, renderer, W, H) {
    this.T = T; this.r = renderer; this.W = W; this.H = H;
    const mk = (o) => new T.WebGLRenderTarget(W, H, o);
    this.rtC = mk({ type: T.HalfFloatType, samples: 4, depthBuffer: true });
    this.rtN = mk({ minFilter: T.NearestFilter, magFilter: T.NearestFilter, depthBuffer: true });
    this.rtN.depthTexture = new T.DepthTexture(W, H);
    this.rtI = mk({ type: T.HalfFloatType, depthBuffer: false });
    const vs = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';
    const lin = 'float lin(float d){ float z = d*2.0-1.0; return 2.0*cNear*cFar/(cFar+cNear - z*(cFar-cNear)); }';
    const common = { depthTest: false, depthWrite: false };
    this.inkMat = new T.ShaderMaterial({ ...common, vertexShader: vs,
      uniforms: { tC: { value: null }, tN: { value: null }, tD: { value: null }, res: { value: new T.Vector2(W, H) }, cNear: { value: 0.1 }, cFar: { value: 400 }, fogFar: { value: 300 }, hs: { value: 1 }, ink: { value: new T.Color('#241726') } },
      fragmentShader: `uniform sampler2D tC; uniform sampler2D tN; uniform sampler2D tD; uniform vec2 res; uniform float cNear; uniform float cFar; uniform float fogFar; uniform float hs; uniform vec3 ink; varying vec2 vUv;
        ${lin}
        float Z(vec2 uv){ float d = texture2D(tD, uv).r; return d >= 0.99999 ? cFar : lin(d); }
        float h21(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
        float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f);
          return mix(mix(h21(i), h21(i+vec2(1.0,0.0)), f.x), mix(h21(i+vec2(0.0,1.0)), h21(i+vec2(1.0,1.0)), f.x), f.y); }
        void main(){
          vec4 c = texture2D(tC, vUv); vec4 n0 = texture2D(tN, vUv); float z0 = Z(vUv);
          float jit = 0.72 + 0.56 * vn(gl_FragCoord.xy / (22.0 * hs));
          float w = mix(6.0, 3.0, smoothstep(6.0, 90.0, z0)) * hs * 0.5 * jit; vec2 px = vec2(w) / res;
          float edge = 0.0;
          if (n0.a > 0.5) {
            for (int k = 0; k < 2; k++) {
              vec2 o = k == 0 ? vec2(px.x, 0.0) : vec2(0.0, px.y);
              vec4 nA = texture2D(tN, vUv + o); vec4 nB = texture2D(tN, vUv - o);
              if (nA.a < 0.5 || nB.a < 0.5) continue;
              float zA = Z(vUv + o), zB = Z(vUv - o);
              float sec = abs(zA + zB - 2.0*z0) / max(min(z0, min(zA, zB)), 0.001);
              float sil = step(0.012, sec);
              vec3 a = n0.rgb*2.0-1.0; float cr = (dot(a, nA.rgb*2.0-1.0) < 0.82 || dot(a, nB.rgb*2.0-1.0) < 0.82) ? 0.8 : 0.0;
              float zn = min(z0, min(zA, zB));
              float fade = 1.0 - smoothstep(fogFar*0.55, fogFar*0.9, zn);
              edge = max(edge, max(sil, cr) * fade);
            }
          }
          gl_FragColor = vec4(mix(c.rgb, ink, edge), 1.0);
        }` });
    this.finMat = new T.ShaderMaterial({ ...common, vertexShader: vs,
      uniforms: { tI: { value: null }, tD: { value: null }, res: { value: new T.Vector2(W, H) }, cNear: { value: 0.1 }, cFar: { value: 400 }, hs: { value: 1 }, cInf: { value: 0 }, focus: { value: 5 }, sat: { value: 1.08 } },
      fragmentShader: `uniform sampler2D tI; uniform sampler2D tD; uniform vec2 res; uniform float cNear; uniform float cFar; uniform float hs; uniform float cInf; uniform float focus; uniform float sat; varying vec2 vUv;
        ${lin}
        float coc(vec2 uv){ float d = texture2D(tD, uv).r; float z = d >= 0.99999 ? cFar : lin(d); return clamp(cInf * abs(1.0 - focus / z), 0.0, 2.4*cInf) * hs; }
        vec3 neutral(vec3 c){ float x = min(c.r, min(c.g, c.b)); float off = x < 0.08 ? x - 6.25*x*x : 0.04; c -= off;
          float pk = max(c.r, max(c.g, c.b)); const float sc = 0.76; if (pk < sc) return c; const float d = 1.0 - sc;
          float np = 1.0 - d*d/(pk + d - sc); c *= np/pk; float g = 1.0 - 1.0/(0.15*(pk-np)+1.0); return mix(c, vec3(np), g); }
        void main(){
          float c0 = coc(vUv); vec3 acc = texture2D(tI, vUv).rgb; float ws = 1.0;
          if (c0 > 0.6) {
            for (int i = 0; i < 40; i++) {
              float r = sqrt((float(i) + 0.5) / 40.0) * c0; float a = float(i) * 2.39996;
              vec2 uv = vUv + vec2(cos(a), sin(a)) * r / res;
              float wg = clamp(coc(uv) / max(r, 1.0), 0.0, 1.0);
              acc += texture2D(tI, uv).rgb * wg; ws += wg;
            }
          }
          vec3 col = neutral(acc / ws); float l = dot(col, vec3(0.2126, 0.7152, 0.0722)); col = max(mix(vec3(l), col, sat), 0.0);
          gl_FragColor = vec4(mix(col*12.92, 1.055*pow(col, vec3(1.0/2.4)) - 0.055, step(0.0031308, col)), 1.0);
        }` });
    this.quad = new T.Mesh(new T.PlaneGeometry(2, 2), this.inkMat); this.quad.frustumCulled = false;
    this.qs = new T.Scene(); this.qs.add(this.quad); this.qc = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    this.normMat = new T.MeshNormalMaterial();
    this.cardNorm = new WeakMap();
  }
  setSize(W, H) { this.W = W; this.H = H; this.rtC.setSize(W, H); this.rtN.setSize(W, H); this.rtI.setSize(W, H); this.inkMat.uniforms.res.value.set(W, H); this.finMat.uniforms.res.value.set(W, H); }
  _cardMat(map) {
    let m = this.cardNorm.get(map);
    if (!m) { m = new this.T.ShaderMaterial({ uniforms: { map: { value: map } }, side: this.T.DoubleSide, blending: this.T.NoBlending,
      vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
      fragmentShader: 'uniform sampler2D map; varying vec2 vUv; void main(){ if (texture2D(map, vUv).a < 0.5) discard; gl_FragColor = vec4(0.5, 0.5, 1.0, 0.0); }' }); this.cardNorm.set(map, m); }
    return m;
  }
  _normalPass(scene, cam) {
    const swaps = [];
    const walk = (o, noink, nodepth) => {
      noink = noink || !!o.userData?.noink; nodepth = nodepth || !!o.userData?.nodepth;
      if (o.isMesh || o.isPoints) {
        const m = o.material;
        if (nodepth || o.isPoints || (m && m.transparent && !noink)) swaps.push([o, 'vis', o.visible]), o.visible = false;
        else if (noink && m && m.map) swaps.push([o, 'mat', m]), o.material = this._cardMat(m.map);
        else if (!noink) swaps.push([o, 'mat', m]), o.material = this.normMat;
      }
      for (const c of o.children) walk(c, noink, nodepth);
    };
    walk(scene, false, false);
    const bg = scene.background, fog = scene.fog; scene.background = null; scene.fog = null;
    const r = this.r, oc = r.getClearColor(new this.T.Color()), oa = r.getClearAlpha();
    r.setRenderTarget(this.rtN); r.setClearColor(0x8080ff, 1); r.clear(true, true, true);
    try { r.render(scene, cam); } finally {
      r.setClearColor(oc, oa); scene.background = bg; scene.fog = fog;
      for (const [o, k, v] of swaps) { if (k === 'vis') o.visible = v; else o.material = v; }
    }
  }
  /** fx: {dof (px a 1080), focus (m), sat, near, far, fogFar} */
  render(scene, cam, fx) {
    const r = this.r, hs = this.H / 1920;
    r.setRenderTarget(this.rtC); r.clear(true, true, true); r.render(scene, cam);
    this._normalPass(scene, cam);
    const iu = this.inkMat.uniforms; iu.tC.value = this.rtC.texture; iu.tN.value = this.rtN.texture; iu.tD.value = this.rtN.depthTexture;
    iu.cNear.value = cam.near; iu.cFar.value = cam.far; iu.fogFar.value = fx.fogFar ?? 300; iu.hs.value = hs;
    this.quad.material = this.inkMat; r.setRenderTarget(this.rtI); r.clear(true, true, true); r.render(this.qs, this.qc);
    const foc = Math.max(0.5, fx.focus || 5), boost = 1 + 1.5 * (1 - Math.min(1, Math.max(0, (foc - 3) / 12)));
    const fu = this.finMat.uniforms; fu.tI.value = this.rtI.texture; fu.tD.value = this.rtN.depthTexture;
    fu.cNear.value = cam.near; fu.cFar.value = cam.far; fu.hs.value = hs; fu.cInf.value = (fx.dof || 0) * boost; fu.focus.value = foc; fu.sat.value = fx.sat ?? 1.08;
    this.quad.material = this.finMat; r.setRenderTarget(null); r.clear(true, true, true); r.render(this.qs, this.qc);
  }
}