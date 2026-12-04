// stub_three.mjs — THREE simulado mínimo (matemática real de transformaciones) para probar la lógica sin navegador.
const rad = (d) => d;
class V3 { constructor(x = 0, y = 0, z = 0) { this.x = x; this.y = y; this.z = z; }
  set(x, y, z) { this.x = x; this.y = y; this.z = z; return this; } setScalar(s) { return this.set(s, s, s); } copy(v) { return this.set(v.x, v.y, v.z); } clone() { return new V3(this.x, this.y, this.z); }
  add(v) { return this.set(this.x + v.x, this.y + v.y, this.z + v.z); } sub(v) { return this.set(this.x - v.x, this.y - v.y, this.z - v.z); }
  multiplyScalar(s) { return this.set(this.x * s, this.y * s, this.z * s); } length() { return Math.hypot(this.x, this.y, this.z); }
  normalize() { const l = this.length() || 1; return this.multiplyScalar(1 / l); } distanceTo(v) { return this.clone().sub(v).length(); }
  applyQuaternion(q) { const { x, y, z } = this, qx = q.x, qy = q.y, qz = q.z, qw = q.w; const ix = qw * x + qy * z - qz * y, iy = qw * y + qz * x - qx * z, iz = qw * z + qx * y - qy * x, iw = -qx * x - qy * y - qz * z; return this.set(ix * qw + iw * -qx + iy * -qz - iz * -qy, iy * qw + iw * -qy + iz * -qx - ix * -qz, iz * qw + iw * -qz + ix * -qy - iy * -qx); } }
class Q { constructor(x = 0, y = 0, z = 0, w = 1) { this.x = x; this.y = y; this.z = z; this.w = w; }
  copy(q) { this.x = q.x; this.y = q.y; this.z = q.z; this.w = q.w; return this; } clone() { return new Q(this.x, this.y, this.z, this.w); }
  invert() { this.x *= -1; this.y *= -1; this.z *= -1; return this; }
  multiply(b) { const a = this; const x = a.x * b.w + a.w * b.x + a.y * b.z - a.z * b.y, y = a.y * b.w + a.w * b.y + a.z * b.x - a.x * b.z, z = a.z * b.w + a.w * b.z + a.x * b.y - a.y * b.x, w = a.w * b.w - a.x * b.x - a.y * b.y - a.z * b.z; this.x = x; this.y = y; this.z = z; this.w = w; return this; }
  setFromEuler(e) { const c1 = Math.cos(e.x / 2), c2 = Math.cos(e.y / 2), c3 = Math.cos(e.z / 2), s1 = Math.sin(e.x / 2), s2 = Math.sin(e.y / 2), s3 = Math.sin(e.z / 2);
    this.x = s1 * c2 * c3 + c1 * s2 * s3; this.y = c1 * s2 * c3 - s1 * c2 * s3; this.z = c1 * c2 * s3 + s1 * s2 * c3; this.w = c1 * c2 * c3 - s1 * s2 * s3; return this; }
  setFromUnitVectors(a, b) { let r = a.x * b.x + a.y * b.y + a.z * b.z + 1; let x, y, z; if (r < 1e-6) { r = 0; if (Math.abs(a.x) > Math.abs(a.z)) { x = -a.y; y = a.x; z = 0; } else { x = 0; y = -a.z; z = a.y; } } else { x = a.y * b.z - a.z * b.y; y = a.z * b.x - a.x * b.z; z = a.x * b.y - a.y * b.x; } this.x = x; this.y = y; this.z = z; this.w = r; const l = Math.hypot(x, y, z, r) || 1; this.x /= l; this.y /= l; this.z /= l; this.w /= l; return this; } }
class Eu { constructor() { this.x = 0; this.y = 0; this.z = 0; } set(x, y, z) { this.x = x; this.y = y; this.z = z; return this; } }
class Col { constructor(c) { this.r = 1; this.g = 1; this.b = 1; if (typeof c === 'string' && /^#[0-9a-f]{6}/i.test(c)) { const n = parseInt(c.slice(1, 7), 16); this.r = (n >> 16) / 255; this.g = ((n >> 8) & 255) / 255; this.b = (n & 255) / 255; } else if (typeof c === 'number') { this.r = (c >> 16) / 255; this.g = ((c >> 8) & 255) / 255; this.b = (c & 255) / 255; } else if (c && typeof c === 'object') { this.r = c.r ?? 1; this.g = c.g ?? 1; this.b = c.b ?? 1; } }
  lerp(o, u) { this.r += (o.r - this.r) * u; this.g += (o.g - this.g) * u; this.b += (o.b - this.b) * u; return this; } set(c) { Object.assign(this, new Col(c)); return this; }
  copy(c) { this.r = c.r; this.g = c.g; this.b = c.b; return this; } clone() { return new Col().copy(this); } setRGB(r, g, b) { this.r = r; this.g = g; this.b = b; return this; } }
// matrices 4x4 column-major
const mul = (a, b) => { const o = new Array(16).fill(0); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) for (let k = 0; k < 4; k++) o[j * 4 + i] += a[k * 4 + i] * b[j * 4 + k]; return o; };
const compose = (p, q, s) => { const { x, y, z, w } = q; const x2 = x + x, y2 = y + y, z2 = z + z, xx = x * x2, xy = x * y2, xz = x * z2, yy = y * y2, yz = y * z2, zz = z * z2, wx = w * x2, wy = w * y2, wz = w * z2;
  return [(1 - (yy + zz)) * s.x, (xy + wz) * s.x, (xz - wy) * s.x, 0, (xy - wz) * s.y, (1 - (xx + zz)) * s.y, (yz + wx) * s.y, 0, (xz + wy) * s.z, (yz - wx) * s.z, (1 - (xx + yy)) * s.z, 0, p.x, p.y, p.z, 1]; };
class O3 { constructor() { this.position = new V3(); this.rotation = new Eu(); this.scale = new V3(1, 1, 1); this.quaternion = new Q(); this.children = []; this.parent = null; this.visible = true; this.userData = {}; this.matrixWorld = null; this.up = new V3(0, 1, 0); this.renderOrder = 0; }
  add(...o) { for (const c of o) { if (c.parent) c.parent.remove(c); c.parent = this; this.children.push(c); } return this; }
  remove(c) { const i = this.children.indexOf(c); if (i >= 0) this.children.splice(i, 1); c.parent = null; return this; }
  traverse(f) { f(this); this.children.forEach((c) => c.traverse(f)); }
  localM() { const q = this._qOverride || new Q().setFromEuler(this.rotation); return compose(this.position, q, this.scale); }
  updateWorldMatrix() { const m = this.localM(); this.matrixWorld = this.parent ? mul((this.parent.updateWorldMatrix(), this.parent.matrixWorld), m) : m; }
  updateMatrixWorld() { this.updateWorldMatrix(); }
  getWorldPosition(v) { this.updateWorldMatrix(); return v.set(this.matrixWorld[12], this.matrixWorld[13], this.matrixWorld[14]); }
  getWorldQuaternion(q) { return q.copy(new Q()); }
  lookAt() {} }
Object.defineProperty(O3.prototype, '_q', { get() { return null; } });
const generic = (name) => class { constructor(...a) { this.args = a; this.name = name; this.userData = {}; this.attributes = {}; } dispose() {} translate() { return this; } setAttribute(k, v) { this.attributes[k] = v; } moveTo() {} lineTo() {} };
const Tex = class extends generic('Texture') { constructor(...a) { super(...a); this.repeat = new V3(1, 1, 1); this.offset = new V3(0, 0, 0); this.wrapS = this.wrapT = 0; this.anisotropy = 1; this.needsUpdate = false; } };
class Mesh extends O3 { constructor(g, m) { super(); this.geometry = g; this.material = m; } }
class Cam extends O3 { constructor(...a) { super(); this.fov = a[0] || 40; this.aspect = 1; this.left = 0; this.right = 0; this.top = 0; this.bottom = 0; } updateProjectionMatrix() {} lookAt() {} }
class Fog { constructor(color, near = 1, far = 1000) { this.color = new Col(color); this.near = near; this.far = far; } }
class ShaderMat { constructor(o = {}) { this.uniforms = o.uniforms || {}; this.side = o.side; this.depthWrite = o.depthWrite; this.depthTest = o.depthTest; this.fog = o.fog; this.vertexShader = o.vertexShader; this.fragmentShader = o.fragmentShader; } dispose() {} }
const base = { WebGLRenderer: class { constructor() { this.autoClear = true; } setPixelRatio() {} setSize() {} clear() {} clearDepth() {} render() {} }, Vector3: V3, Quaternion: Q, Euler: Eu, Color: Col, Object3D: O3, Group: class extends O3 {}, Scene: class extends O3 {}, Mesh, Points: class extends Mesh {}, PerspectiveCamera: Cam, OrthographicCamera: Cam,
  SRGBColorSpace: 's', NearestFilter: 1, RedFormat: 2, BackSide: 1, DoubleSide: 2, RepeatWrapping: 1000, Fog, ShaderMaterial: ShaderMat, HemisphereLight: class extends O3 { constructor(sky, ground, int) { super(); this.color = new Col(sky); this.groundColor = new Col(ground); this.intensity = int; } }, DirectionalLight: class extends O3 { constructor(color, int) { super(); this.color = new Col(color); this.intensity = int; } },
  Texture: Tex, CanvasTexture: Tex, DataTexture: Tex };
const mats = ['MeshToonMaterial', 'MeshBasicMaterial', 'PointsMaterial'];
export const THREE = new Proxy(base, { get(t, k) { if (k in t) return t[k]; if (typeof k !== 'string') return undefined; if (mats.includes(k)) return (t[k] = class { constructor(o = {}) { Object.assign(this, { opacity: 1, transparent: false, userData: {}, color: new Col(o.color) }, o); } dispose() {} }); return (t[k] = generic(k)); } });

// DOM mínimo
const ctx2d = () => new Proxy({ measureText: (s) => ({ width: String(s).length * 40 }), createLinearGradient: () => ({ addColorStop() {} }), createRadialGradient: () => ({ addColorStop() {} }) }, { get: (t, k) => (k in t ? t[k] : () => {}), set: () => true });
if (typeof document === 'undefined') globalThis.document = { createElement: () => ({ width: 0, height: 0, getContext: () => ctx2d() }) };
export const worldPos = (o) => { const v = new V3(); o.getWorldPosition(v); return v; };
