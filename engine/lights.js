// lights.js — "looks" (día / hora dorada) del estilo cartoon-3D: luz tipo toon de dos tonos, cielo en cúpula, niebla = color del horizonte.
// El sol es relativo a la cámara (az medido desde la dirección de la cámara hacia delante) y se congela por plano.

export const LOOKS = {
  day: {
    sky: ['#3e7fd2', '#b8d0ec'], fog: ['#b8d0ec', 25, 300],
    sun: { az: 75, el: 48, color: '#fff0d4', int: 2.1 },
    hemi: { sky: '#eef3ff', ground: '#5560a8', int: 1.0 },
    card: [1, 1, 1], sat: 1.08, disc: null, shade: 110,
  },
  golden: {
    sky: ['#8a6f8a', '#ffd08a'], fog: ['#ffd08a', 50, 260],
    sun: { az: 6, el: 7, color: '#ffb36b', int: 2.6 },
    hemi: { sky: '#9a8ad0', ground: '#4a3f86', int: 0.95 },
    card: [1, 0.84, 0.7], sat: 1.1, disc: '#ffcf9e', shade: 100,
  },
};
export const LOOK_NAMES = Object.keys(LOOKS);

/** Cúpula de cielo con degradado (y disco solar en golden). Sigue a la cámara. */
export function makeSky(T) {
  const mat = new T.ShaderMaterial({
    side: T.BackSide, depthWrite: false, depthTest: false, fog: false,
    uniforms: { top: { value: new T.Color('#3e7fd2') }, hor: { value: new T.Color('#b8d0ec') }, disc: { value: new T.Color('#ffffff') }, hasDisc: { value: 0 }, sunDir: { value: new T.Vector3(0, 0.5, -1) } },
    vertexShader: 'varying vec3 vD; void main(){ vD = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: `uniform vec3 top; uniform vec3 hor; uniform vec3 disc; uniform float hasDisc; uniform vec3 sunDir; varying vec3 vD;
      void main(){ float h = clamp(vD.y, 0.0, 1.0); vec3 col = mix(hor, top, pow(h, 0.55));
        float s = max(dot(normalize(vD), normalize(sunDir)), 0.0);
        col += hasDisc * disc * (smoothstep(0.9985, 0.9996, s) * 1.6 + pow(s, 48.0) * 0.45);
        gl_FragColor = vec4(col, 1.0); }`,
  });
  const m = new T.Mesh(new T.SphereGeometry(350, 24, 16), mat);
  m.renderOrder = -10; m.frustumCulled = false; m.userData.nodepth = true; m.userData.sky = true;
  return m;
}

export function applyLook(eng, name) {
  const L = LOOKS[name] || LOOKS.day, T = eng.T;
  eng.look = LOOKS[name] ? name : 'day'; eng.lookDef = L;
  eng.hemi.color?.set?.(L.hemi.sky); eng.hemi.groundColor?.set?.(L.hemi.ground); eng.hemi.intensity = L.hemi.int;
  eng.sun.color?.set?.(L.sun.color); eng.sun.intensity = L.sun.int;
  if (eng.sky) {
    const u = eng.sky.material.uniforms;
    if (u) { u.top.value.set(L.sky[0]); u.hor.value.set(L.sky[1]); u.hasDisc.value = L.disc ? 1 : 0; if (L.disc) u.disc.value.set(L.disc); }
    eng.sky.visible = true;
  }
  eng.scene.background = null;
  eng.scene.fog = new T.Fog(L.fog[0], L.fog[1], L.fog[2]);
  eng.bg = L.fog[0];
  eng.cardTintRGB = L.card;
}

/** Sol relativo a la cámara (llamar cada update). */
export function updateSun(eng, camAzDeg, look) {
  const L = eng.lookDef; if (!L) return;
  const a = ((camAzDeg || 0) + 180) * Math.PI / 180, s = L.sun.az * Math.PI / 180, e = L.sun.el * Math.PI / 180;
  // dirección horizontal de la cámara hacia delante = -(sin az, cos az); el sol gira `s` desde ahí hacia la derecha de pantalla
  const fx = Math.sin(a), fz = Math.cos(a);
  const rx = Math.cos(a), rz = -Math.sin(a); // derecha de pantalla
  const dx = fx * Math.cos(s) + rx * Math.sin(s), dz = fz * Math.cos(s) + rz * Math.sin(s);
  const ce = Math.cos(e), se = Math.sin(e);
  eng.sun.position.set(look[0] + dx * ce * 10, look[1] + se * 10, look[2] + dz * ce * 10);
  if (eng.sky && eng.sky.material.uniforms) eng.sky.material.uniforms.sunDir.value.set(dx * ce, se, dz * ce);
}
