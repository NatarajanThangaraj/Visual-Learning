// Shared helpers for building scenes: materials, textures, instancing, sky, noise.
import * as THREE from 'three';

export function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6D2B79F5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const smoothstep = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
export const lerp = (a, b, t) => a + (b - a) * t;

// Cheap smooth 2D value noise
function hash(x, y) { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); }
export function noise2(x, y) {
  const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
  const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
  return lerp(lerp(hash(xi, yi), hash(xi + 1, yi), u), lerp(hash(xi, yi + 1), hash(xi + 1, yi + 1), u), v);
}
export function fbm(x, y) { return noise2(x, y) * 0.55 + noise2(x * 2.1, y * 2.1) * 0.3 + noise2(x * 4.3, y * 4.3) * 0.15; }

export function std(color, o = {}) {
  return new THREE.MeshStandardMaterial({
    color, roughness: o.rough ?? 0.85, metalness: o.metal ?? 0,
    emissive: o.emissive ?? 0x000000, emissiveIntensity: o.ei ?? 1,
    flatShading: !!o.flat, transparent: !!o.transparent || (o.opacity !== undefined && o.opacity < 1),
    opacity: o.opacity ?? 1, side: o.side ?? THREE.FrontSide, map: o.map ?? null, vertexColors: !!o.vertexColors,
    fog: o.fog ?? true
  });
}
export function glow(color, o = {}) {
  return new THREE.MeshBasicMaterial({ color, transparent: true, opacity: o.opacity ?? 1, blending: o.add ? THREE.AdditiveBlending : THREE.NormalBlending, depthWrite: o.depthWrite ?? false, side: o.side ?? THREE.FrontSide, map: o.map ?? null, fog: o.fog ?? false });
}

export function canvasTex(w, h, draw, opts = {}) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d'); draw(g, w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  if (opts.repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(opts.repeat[0], opts.repeat[1]); }
  return t;
}

export function mesh(parent, geo, mat, x = 0, y = 0, z = 0, o = {}) {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z);
  if (o.rx) m.rotation.x = o.rx; if (o.ry) m.rotation.y = o.ry; if (o.rz) m.rotation.z = o.rz;
  if (o.s) { if (typeof o.s === 'number') m.scale.setScalar(o.s); else m.scale.set(...o.s); }
  m.castShadow = o.cast ?? true; m.receiveShadow = o.receive ?? true;
  if (parent) parent.add(m);
  return m;
}

/** Build an InstancedMesh from a list of {x,y,z,ry,s:[x,y,z]|n,color}. */
export function instanced(parent, geo, mat, list, o = {}) {
  const im = new THREE.InstancedMesh(geo, mat, list.length);
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), p = new THREE.Vector3(), s = new THREE.Vector3(), c = new THREE.Color();
  list.forEach((it, i) => {
    e.set(it.rx || 0, it.ry || 0, it.rz || 0); q.setFromEuler(e);
    p.set(it.x, it.y, it.z);
    if (typeof it.s === 'number') s.setScalar(it.s); else if (it.s) s.set(...it.s); else s.setScalar(1);
    m.compose(p, q, s); im.setMatrixAt(i, m);
    if (it.color !== undefined) im.setColorAt(i, c.set(it.color));
  });
  im.instanceMatrix.needsUpdate = true;
  if (im.instanceColor) im.instanceColor.needsUpdate = true;
  im.castShadow = o.cast ?? true; im.receiveShadow = o.receive ?? true;
  if (parent) parent.add(im);
  return im;
}

/** Vertical gradient sky dome with optional stars. Returns {mesh, stars}. */
export function makeSky(parent, top, mid, bottom, o = {}) {
  const geo = new THREE.SphereGeometry(180, 32, 20);
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { top: { value: new THREE.Color(top) }, mid: { value: new THREE.Color(mid) }, bottom: { value: new THREE.Color(bottom) } },
    vertexShader: 'varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: 'uniform vec3 top; uniform vec3 mid; uniform vec3 bottom; varying vec3 vP; void main(){ float h = vP.y; vec3 c = h > 0.0 ? mix(mid, top, pow(h, 0.55)) : mix(mid, bottom, pow(-h, 0.6)); gl_FragColor = vec4(c, 1.0); }'
  });
  const sky = new THREE.Mesh(geo, mat); sky.renderOrder = -10; sky.frustumCulled = false; parent.add(sky);
  let stars = null;
  if (o.stars) {
    const n = o.stars, pos = new Float32Array(n * 3), r = rng(5);
    for (let i = 0; i < n; i++) {
      const th = r() * Math.PI * 2, ph = Math.acos(0.05 + r() * 0.95), R = 170;
      pos[i * 3] = R * Math.sin(ph) * Math.cos(th); pos[i * 3 + 1] = R * Math.cos(ph); pos[i * 3 + 2] = R * Math.sin(ph) * Math.sin(th);
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    stars = new THREE.Points(g, new THREE.PointsMaterial({ color: 0xffffff, size: 1.6, sizeAttenuation: false, transparent: true, opacity: 0.9, fog: false, depthWrite: false }));
    stars.renderOrder = -9; parent.add(stars);
  }
  return { mesh: sky, stars };
}

let _dot;
export function dotTexture() {
  if (_dot) return _dot;
  _dot = canvasTex(64, 64, (g, w, h) => {
    const gr = g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
    gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.35, 'rgba(255,255,255,0.55)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
  });
  return _dot;
}

let _beam;
export function beamTexture() {
  if (_beam) return _beam;
  _beam = canvasTex(8, 128, (g, w, h) => {
    const gr = g.createLinearGradient(0, h, 0, 0);
    gr.addColorStop(0, 'rgba(255,255,255,0.9)'); gr.addColorStop(0.5, 'rgba(255,255,255,0.35)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
  });
  return _beam;
}

export function disposeTree(root) {
  root.traverse(o => {
    if (o.geometry) o.geometry.dispose();
    if (o.material) {
      const ms = Array.isArray(o.material) ? o.material : [o.material];
      ms.forEach(m => { if (m.map) m.map.dispose(); m.dispose(); });
    }
    if (o.dispose && o.isInstancedMesh) o.dispose();
  });
}

/** Flickering light + flame helper used by fire pits and torches. */
export function makeFlame(parent, x, y, z, scale = 1, light = true, intensity = 14) {
  const g = new THREE.Group(); g.position.set(x, y, z); parent.add(g);
  const mats = [0xff6a00, 0xffb300, 0xfff3b0].map((c, i) => glow(c, { add: true, opacity: 0.9 - i * 0.1 }));
  const cones = mats.map((m, i) => { const c = new THREE.Mesh(new THREE.ConeGeometry(0.22 * scale * (1 - i * 0.28), 0.8 * scale * (1 - i * 0.2), 8), m); c.position.y = 0.4 * scale * (1 - i * 0.2); g.add(c); return c; });
  let pl = null;
  if (light) { pl = new THREE.PointLight(0xff8a2a, intensity, 16, 1.6); pl.position.y = 0.9 * scale; g.add(pl); }
  g.userData.update = (t) => {
    cones.forEach((c, i) => { const f = 1 + 0.18 * Math.sin(t * (9 + i * 3) + x * 3 + i); c.scale.set(1 + 0.1 * Math.sin(t * 13 + i), f, 1 + 0.1 * Math.cos(t * 11 + i)); });
    if (pl) pl.intensity = intensity * (0.85 + 0.2 * Math.sin(t * 17 + x) + 0.1 * Math.sin(t * 31));
  };
  return g;
}
