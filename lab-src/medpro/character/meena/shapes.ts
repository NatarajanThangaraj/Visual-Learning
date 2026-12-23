import * as THREE from "three";
import { mergeVertices } from "three/examples/jsm/utils/BufferGeometryUtils.js";

/**
 * Procedural shapes for Meena. Everything is built from deformed spheres and lathes so
 * the head, face, hair and coat read as one sculpted figure instead of stacked primitives.
 * Units are metres; the head group's origin is the top of the neck.
 */

const gauss = (dx: number, dy: number, s: number) => Math.exp(-(dx * dx + dy * dy) / (2 * s * s));
const smooth = THREE.MathUtils.smoothstep;

/** Centre of the skull in head-group space. */
export const HEAD_C = new THREE.Vector3(0, 0.115, 0.004);

/** Maps a point on the unit sphere to the sculpted head surface (optionally pushed out). */
export function headPoint(ux: number, uy: number, uz: number, inflate = 0, out = new THREE.Vector3()) {
  let x = ux;
  let z = uz;
  const y = uy;
  if (y < 0) {
    const k = Math.pow(-y, 1.6);
    x *= 1 - 0.2 * k; // jaw narrows towards the chin
    z *= 1 - (z < 0 ? 0.32 : 0.06) * k; // and the nape tucks into the neck
  }
  if (y > 0 && z < 0) z *= 1 + 0.07 * y; // fuller back of the skull
  if (z > 0) z *= 1 - 0.035 * (1 - Math.abs(y)); // slightly flatter face
  let X = x * 0.071;
  let Y = y * 0.104;
  let Z = z * 0.09;
  if (uz > 0) {
    const ax = Math.abs(ux);
    const f = Math.min(1, uz * 1.6);
    Z -= 0.0072 * gauss(ax - 0.42, uy - 0.06, 0.12) * f; // eye sockets
    Z += 0.0022 * gauss(ax - 0.38, uy - 0.24, 0.13) * f; // brow ridge
    const ck = gauss(ax - 0.56, uy + 0.16, 0.16) * f; // cheekbones
    Z += 0.004 * ck;
    X += Math.sign(ux) * 0.0025 * ck;
    Z += 0.006 * gauss(ux * 0.8, uy + 0.52, 0.2) * f; // mouth area
    Z += 0.003 * gauss(ux, uy + 0.82, 0.18) * f; // chin
  }
  if (inflate) {
    const l = Math.hypot(X, Y, Z) || 1;
    X += (X / l) * inflate;
    Y += (Y / l) * inflate;
    Z += (Z / l) * inflate;
  }
  return out.set(X + HEAD_C.x, Y + HEAD_C.y, Z + HEAD_C.z);
}

/** A point on the face, addressed by unit-sphere x and y (front hemisphere). */
export function facePoint(ux: number, uy: number, lift = 0, out = new THREE.Vector3()) {
  const uz = Math.sqrt(Math.max(0, 1 - ux * ux - uy * uy));
  return headPoint(ux, uy, uz, lift, out);
}

export function makeHeadGeometry() {
  const g = new THREE.SphereGeometry(1, 88, 66, -Math.PI / 2);
  g.deleteAttribute("uv");
  const p = g.attributes.position as THREE.BufferAttribute;
  const col = new Float32Array(p.count * 3);
  const v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    const ux = p.getX(i);
    const uy = p.getY(i);
    const uz = p.getZ(i);
    headPoint(ux, uy, uz, 0, v);
    p.setXYZ(i, v.x, v.y, v.z);
    const ax = Math.abs(ux);
    const f = Math.max(0, uz);
    const blush = gauss(ax - 0.55, uy + 0.24, 0.17) * f;
    const lid = gauss(ax - 0.42, uy - 0.13, 0.09) * f;
    const nose = gauss(ux, uy + 0.3, 0.1) * f;
    const under = smooth(-uy, 0.55, 1) * 0.12; // under the jaw sits in shadow
    col[i * 3] = 1 - 0.07 * lid - under;
    col[i * 3 + 1] = 1 - 0.08 * blush - 0.1 * lid - 0.03 * nose - under;
    col[i * 3 + 2] = 1 - 0.09 * blush - 0.1 * lid - 0.04 * nose - under;
  }
  g.setAttribute("color", new THREE.BufferAttribute(col, 3));
  const m = mergeVertices(g, 1e-5);
  m.computeVertexNormals();
  return m;
}

// Front hairline, temples, over the ears and down to the nape, by angle round the head (0 front, 1 back).
const HAIRLINE: [number, number][] = [
  [0, 0.43],
  [0.1, 0.41],
  [0.2, 0.36],
  [0.28, 0.34],
  [0.38, 0.33],
  [0.46, 0.27],
  [0.52, 0.2],
  [0.6, -0.18],
  [0.75, -0.45],
  [1, -0.6],
];
function hairline(t: number) {
  for (let i = 1; i < HAIRLINE.length; i++) {
    const [t1, h1] = HAIRLINE[i];
    if (t <= t1) {
      const [t0, h0] = HAIRLINE[i - 1];
      return h0 + ((t - t0) / (t1 - t0)) * (h1 - h0);
    }
  }
  return HAIRLINE[HAIRLINE.length - 1][1];
}

/** Hair parted in the middle and drawn back, as a shell over the skull trimmed at the hairline. */
export function makeHairGeometry() {
  const g = new THREE.SphereGeometry(1, 104, 78, -Math.PI / 2);
  const p = g.attributes.position as THREE.BufferAttribute;
  const keep = new Uint8Array(p.count);
  const v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    const ux = p.getX(i);
    const uy = p.getY(i);
    const uz = p.getZ(i);
    const t = Math.abs(Math.atan2(ux, uz)) / Math.PI;
    const h = hairline(t);
    const m = uy - h;
    keep[i] = m > 0 ? 1 : 0;
    if (m <= 0) {
      // Pull the vertex up onto the hairline so the edge is a smooth curve, not a sawtooth.
      const ring = Math.sqrt(Math.max(0, 1 - h * h));
      const rr = Math.hypot(ux, uz) || 1;
      headPoint((ux / rr) * ring, h, (uz / rr) * ring, 0.0007, v);
      p.setXYZ(i, v.x, v.y, v.z);
      continue;
    }
    const edge = smooth(m, 0, 0.16);
    const vol =
      0.0042 +
      0.0024 * smooth(uy, 0.4, 0.95) +
      0.0035 * gauss(t - 0.4, 0, 0.12) * smooth(uy, 0.05, 0.45) - // soft fullness over the temples
      0.0012 * gauss(ux, 0, 0.05) * smooth(uy, 0.6, 0.9); // the parting dips in
    headPoint(ux, uy, uz, 0.0007 + vol * edge, v);
    p.setXYZ(i, v.x, v.y, v.z);
  }
  const idx = g.index!.array;
  const out: number[] = [];
  for (let i = 0; i < idx.length; i += 3) {
    const a = idx[i];
    const b = idx[i + 1];
    const c = idx[i + 2];
    if (keep[a] + keep[b] + keep[c] >= 1) out.push(a, b, c);
  }
  g.setIndex(out);
  g.computeVertexNormals();
  return g;
}

/** A tube along a curve that tapers from r0 to r1, flattened against the surface it lies on. */
export function makeTaperedTube(points: THREE.Vector3[], r0: number, r1: number, flatZ = 0.5, segments = 18) {
  const curve = new THREE.CatmullRomCurve3(points);
  const rs = 8;
  const g = new THREE.TubeGeometry(curve, segments, 1, rs, false);
  const p = g.attributes.position as THREE.BufferAttribute;
  const v = new THREE.Vector3();
  for (let i = 0; i <= segments; i++) {
    const u = i / segments;
    const c = curve.getPointAt(u);
    const r = r0 + (r1 - r0) * u;
    for (let j = 0; j <= rs; j++) {
      const k = i * (rs + 1) + j;
      v.fromBufferAttribute(p, k).sub(c);
      v.z *= flatZ;
      v.multiplyScalar(r);
      p.setXYZ(k, c.x + v.x, c.y + v.y, c.z + v.z);
    }
  }
  g.computeVertexNormals();
  return g;
}

/** A lip: a flattened ellipsoid bent into a soft smile and round the face. */
export function makeLipGeometry(w: number, h: number, d: number, smile: number) {
  const g = new THREE.SphereGeometry(1, 28, 14);
  const p = g.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i) * w;
    let y = p.getY(i) * h;
    let z = p.getZ(i) * d;
    const taper = 1 - Math.pow(Math.abs(x) / w, 2.2) * 0.75; // thinner at the corners
    y *= taper;
    y += smile * x * x;
    z -= 22 * x * x;
    p.setXYZ(i, x, y, z);
  }
  g.computeVertexNormals();
  return g;
}

// ---- Coat ----------------------------------------------------------------------------------

const COAT_PROFILE: [number, number][] = [
  [0.74, 0.13],
  [0.8, 0.135],
  [0.88, 0.128],
  [0.95, 0.121],
  [1.02, 0.13],
  [1.08, 0.143],
  [1.13, 0.149],
  [1.17, 0.148],
  [1.2, 0.14],
  [1.232, 0.118],
  [1.252, 0.08],
  [1.264, 0.048],
];
export const COAT_DEPTH = 0.66;

export function coatRadius(y: number) {
  for (let i = 1; i < COAT_PROFILE.length; i++) {
    const [y1, r1] = COAT_PROFILE[i];
    if (y <= y1) {
      const [y0, r0] = COAT_PROFILE[i - 1];
      const t = (y - y0) / (y1 - y0);
      return r0 + (r1 - r0) * (t * t * (3 - 2 * t));
    }
  }
  return COAT_PROFILE[COAT_PROFILE.length - 1][1];
}

export function coatPoint(phi: number, y: number, lift = 0, out = new THREE.Vector3()) {
  const r = coatRadius(y) + lift;
  const front = Math.max(0, Math.cos(phi));
  const bust = 0.016 * gauss(0, y - 1.105, 0.045) * front * front;
  return out.set(r * Math.sin(phi), y, r * COAT_DEPTH * Math.cos(phi) + bust);
}

function profileRings(y0: number, y1: number, n: number) {
  const pts: THREE.Vector2[] = [];
  for (let i = 0; i <= n; i++) {
    const y = y0 + ((y1 - y0) * i) / n;
    pts.push(new THREE.Vector2(coatRadius(y), y));
  }
  return pts;
}

function reshapeLathe(g: THREE.BufferGeometry, lift: number) {
  const p = g.attributes.position as THREE.BufferAttribute;
  const v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    const phi = Math.atan2(p.getX(i), p.getZ(i));
    coatPoint(phi, p.getY(i), lift, v);
    p.setXYZ(i, v.x, v.y, v.z);
  }
}

export function makeCoatGeometry() {
  const g = new THREE.LatheGeometry(profileRings(0.74, 1.264, 40), 56, Math.PI);
  reshapeLathe(g, 0);
  g.deleteAttribute("uv");
  const m = mergeVertices(g, 1e-5);
  m.computeVertexNormals();
  return m;
}

/** Opening of the coat: half-angle at height y. */
export const vOpen = (y: number) => Math.max(0, (y - 1.07) * 3.3);

/** The kurta showing in the V of the open coat. */
export function makeKurtaGeometry() {
  const g = new THREE.LatheGeometry(profileRings(1.05, 1.264, 26), 30, -0.75, 1.5);
  reshapeLathe(g, 0.0012);
  const p = g.attributes.position as THREE.BufferAttribute;
  const keep = new Uint8Array(p.count);
  for (let i = 0; i < p.count; i++) {
    const phi = Math.atan2(p.getX(i), p.getZ(i));
    const lim = vOpen(p.getY(i)) + 0.02;
    keep[i] = Math.abs(phi) < lim ? 1 : 0;
    if (!keep[i]) {
      const q = coatPoint(Math.sign(phi) * lim, p.getY(i), 0.0012);
      p.setXYZ(i, q.x, q.y, q.z);
    }
  }
  const idx = g.index!.array;
  const out: number[] = [];
  for (let i = 0; i < idx.length; i += 3) {
    if (keep[idx[i]] + keep[idx[i + 1]] + keep[idx[i + 2]] >= 1) out.push(idx[i], idx[i + 1], idx[i + 2]);
  }
  g.setIndex(out);
  g.computeVertexNormals();
  return g;
}

/** A lapel edge running down one side of the V. */
export function makeLapelGeometry(side: 1 | -1) {
  const pts: THREE.Vector3[] = [];
  for (let i = 0; i <= 8; i++) {
    const y = 1.07 + (0.19 * i) / 8;
    pts.push(coatPoint(side * (vOpen(y) + 0.035), y, 0.003));
  }
  return makeTaperedTube(pts, 0.0035, 0.006, 0.45, 20);
}

// ---- Textures -----------------------------------------------------------------------------

function canvas(w: number, h: number) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  return [c, c.getContext("2d")!] as const;
}

export function makeHairTexture() {
  const [c, x] = canvas(512, 64);
  x.fillStyle = "#17100c";
  x.fillRect(0, 0, 512, 64);
  for (let i = 0; i < 900; i++) {
    const px = Math.random() * 512;
    const light = Math.random() < 0.45;
    x.strokeStyle = light ? `rgba(92,66,52,${0.08 + Math.random() * 0.2})` : `rgba(4,2,1,${0.15 + Math.random() * 0.3})`;
    x.lineWidth = 0.6 + Math.random() * 1.4;
    x.beginPath();
    x.moveTo(px, 0);
    x.lineTo(px + (Math.random() - 0.5) * 6, 64);
    x.stroke();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(2, 1);
  t.anisotropy = 4;
  return t;
}

export function makeIrisTexture() {
  const [c, x] = canvas(128, 128);
  const g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, "#050302");
  g.addColorStop(0.3, "#060403");
  g.addColorStop(0.34, "#5a3620");
  g.addColorStop(0.7, "#3b2213");
  g.addColorStop(0.9, "#25150c");
  g.addColorStop(1, "#120a06");
  x.fillStyle = g;
  x.fillRect(0, 0, 128, 128);
  // radial fibres
  for (let i = 0; i < 160; i++) {
    const a = Math.random() * Math.PI * 2;
    const r0 = 22 + Math.random() * 6;
    const r1 = 44 + Math.random() * 16;
    x.strokeStyle = Math.random() < 0.5 ? "rgba(140,96,58,0.35)" : "rgba(20,10,5,0.35)";
    x.lineWidth = 0.8;
    x.beginPath();
    x.moveTo(64 + Math.cos(a) * r0, 64 + Math.sin(a) * r0);
    x.lineTo(64 + Math.cos(a) * r1, 64 + Math.sin(a) * r1);
    x.stroke();
  }
  // clip to a disc
  x.globalCompositeOperation = "destination-in";
  x.beginPath();
  x.arc(64, 64, 63, 0, Math.PI * 2);
  x.fill();
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export function makeBadgeTexture(name: string, role: string) {
  const [c, x] = canvas(320, 96);
  x.fillStyle = "#2F6F66";
  x.beginPath();
  x.roundRect(0, 0, 320, 96, 14);
  x.fill();
  x.fillStyle = "#ffffff";
  x.font = "700 44px system-ui, -apple-system, Segoe UI, sans-serif";
  x.textBaseline = "middle";
  x.fillText(name.toUpperCase(), 22, 38);
  x.font = "600 20px system-ui, -apple-system, Segoe UI, sans-serif";
  x.fillStyle = "rgba(255,255,255,0.8)";
  x.fillText(role.toUpperCase(), 22, 74);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

// ---- Arm IK -------------------------------------------------------------------------------

const _d = new THREE.Vector3();
const _n = new THREE.Vector3();
const _u = new THREE.Vector3();
const _w = new THREE.Vector3();
const _x = new THREE.Vector3();
const _y = new THREE.Vector3();
const _m = new THREE.Matrix4();

/**
 * Two-bone IK for an arm modelled along local −y whose elbow bends towards local +z
 * (elbow rotation.x = −bend). Fills `q` with the shoulder rotation and returns the bend.
 */
export function solveArm(S: THREE.Vector3, T: THREE.Vector3, pole: THREE.Vector3, L1: number, L2: number, q: THREE.Quaternion) {
  _d.subVectors(T, S);
  const dist = THREE.MathUtils.clamp(_d.length(), Math.abs(L1 - L2) + 0.01, L1 + L2 - 0.002);
  _d.normalize();
  const cosA = THREE.MathUtils.clamp((L1 * L1 + dist * dist - L2 * L2) / (2 * L1 * dist), -1, 1);
  const a = Math.acos(cosA);
  _n.copy(pole).addScaledVector(_d, -pole.dot(_d));
  if (_n.lengthSq() < 1e-6) _n.set(0, -1, 0).addScaledVector(_d, _d.y);
  _n.normalize();
  _u.copy(_d).multiplyScalar(Math.cos(a)).addScaledVector(_n, Math.sin(a)); // upper arm direction
  // Direction the forearm swings towards, perpendicular to the upper arm.
  _w.copy(_d).multiplyScalar(dist).addScaledVector(_u, -L1);
  _w.addScaledVector(_u, -_w.dot(_u));
  if (_w.lengthSq() < 1e-8) _w.copy(_n).multiplyScalar(-1).addScaledVector(_u, _n.dot(_u));
  _w.normalize();
  _y.copy(_u).negate();
  _x.crossVectors(_y, _w);
  _m.makeBasis(_x, _y, _w);
  q.setFromRotationMatrix(_m);
  const cosG = THREE.MathUtils.clamp((L1 * L1 + L2 * L2 - dist * dist) / (2 * L1 * L2), -1, 1);
  return Math.PI - Math.acos(cosG);
}
