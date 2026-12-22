// Particle effects: sparkle bursts, coin showers, fireworks and ambient particle fields.
import * as THREE from 'three';
import { dotTexture, std } from './scenes/common.js';

/** One pooled Points object for all short-lived sparkles / smoke / confetti. */
export class Bursts {
  constructor(scene, max = 2400) {
    this.max = max; this.n = 0;
    this.pos = new Float32Array(max * 3); this.col = new Float32Array(max * 3);
    this.vel = new Float32Array(max * 3); this.life = new Float32Array(max); this.maxLife = new Float32Array(max);
    this.grav = new Float32Array(max); this.base = new Float32Array(max * 3);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3));
    g.setAttribute('color', new THREE.BufferAttribute(this.col, 3));
    this.points = new THREE.Points(g, new THREE.PointsMaterial({
      size: 0.32, map: dotTexture(), vertexColors: true, transparent: true, depthWrite: false,
      blending: THREE.AdditiveBlending, sizeAttenuation: true, fog: false
    }));
    this.points.frustumCulled = false;
    scene.add(this.points);
    this.cursor = 0;
    for (let i = 0; i < max; i++) this.pos[i * 3 + 1] = -999;
  }

  burst(p, count, { colors = [0xffd24a, 0xffffff], speed = 5, gravity = 6, life = 1.2, spread = 1, up = 0.5, dir = null } = {}) {
    const c = new THREE.Color();
    for (let k = 0; k < count; k++) {
      const i = this.cursor; this.cursor = (this.cursor + 1) % this.max;
      const th = Math.random() * Math.PI * 2, ph = Math.acos(2 * Math.random() - 1);
      const sp = speed * (0.35 + Math.random() * 0.65) * spread;
      this.pos[i * 3] = p.x; this.pos[i * 3 + 1] = p.y; this.pos[i * 3 + 2] = p.z;
      this.vel[i * 3] = Math.sin(ph) * Math.cos(th) * sp + (dir ? dir.x : 0);
      this.vel[i * 3 + 1] = Math.abs(Math.cos(ph)) * sp * (0.6 + up) + (dir ? dir.y : 0);
      this.vel[i * 3 + 2] = Math.sin(ph) * Math.sin(th) * sp + (dir ? dir.z : 0);
      c.set(colors[(Math.random() * colors.length) | 0]);
      this.base[i * 3] = c.r; this.base[i * 3 + 1] = c.g; this.base[i * 3 + 2] = c.b;
      this.life[i] = this.maxLife[i] = life * (0.6 + Math.random() * 0.6); this.grav[i] = gravity;
    }
  }

  /** Spherical firework shell. */
  firework(p, colors) {
    this.burst(p, 90, { colors, speed: 7, gravity: 3.2, life: 1.8, up: 0.0 });
    this.burst(p, 24, { colors: [0xffffff], speed: 3, gravity: 1.5, life: 2.2, up: 0 });
  }

  update(dt) {
    for (let i = 0; i < this.max; i++) {
      if (this.life[i] <= 0) { this.col[i * 3] = this.col[i * 3 + 1] = this.col[i * 3 + 2] = 0; continue; }
      this.life[i] -= dt;
      const a = Math.max(0, this.life[i] / this.maxLife[i]);
      this.vel[i * 3 + 1] -= this.grav[i] * dt;
      this.vel[i * 3] *= 1 - dt * 0.8; this.vel[i * 3 + 2] *= 1 - dt * 0.8;
      this.pos[i * 3] += this.vel[i * 3] * dt; this.pos[i * 3 + 1] += this.vel[i * 3 + 1] * dt; this.pos[i * 3 + 2] += this.vel[i * 3 + 2] * dt;
      const f = a * a;
      this.col[i * 3] = this.base[i * 3] * f; this.col[i * 3 + 1] = this.base[i * 3 + 1] * f; this.col[i * 3 + 2] = this.base[i * 3 + 2] * f;
      if (this.life[i] <= 0) this.pos[i * 3 + 1] = -999;
    }
    this.points.geometry.attributes.position.needsUpdate = true;
    this.points.geometry.attributes.color.needsUpdate = true;
  }
}

/** Physical gold coins that pop out of a chest. */
export class CoinShower {
  constructor(scene, groundY) {
    this.items = []; this.groundY = groundY;
    this.geo = new THREE.CylinderGeometry(0.12, 0.12, 0.035, 14);
    this.mat = std(0xffd24a, { metal: 1, rough: 0.25, emissive: 0xff9d00, ei: 0.6 });
    this.scene = scene;
  }
  spawn(p, n = 16) {
    for (let i = 0; i < n; i++) {
      const m = new THREE.Mesh(this.geo, this.mat);
      m.position.copy(p); m.castShadow = true;
      const a = Math.random() * Math.PI * 2, s = 1.2 + Math.random() * 2.4;
      this.scene.add(m);
      this.items.push({ m, vx: Math.cos(a) * s, vy: 4.5 + Math.random() * 3.5, vz: Math.sin(a) * s, rx: (Math.random() - 0.5) * 14, rz: (Math.random() - 0.5) * 14, life: 2.6 + Math.random() });
    }
  }
  update(dt) {
    for (let i = this.items.length - 1; i >= 0; i--) {
      const c = this.items[i]; c.life -= dt;
      c.vy -= 14 * dt;
      c.m.position.x += c.vx * dt; c.m.position.y += c.vy * dt; c.m.position.z += c.vz * dt;
      c.m.rotation.x += c.rx * dt; c.m.rotation.z += c.rz * dt;
      const gy = this.groundY(c.m.position.x, c.m.position.z) + 0.05;
      if (c.m.position.y < gy) { c.m.position.y = gy; c.vy = Math.abs(c.vy) * 0.38; c.vx *= 0.6; c.vz *= 0.6; if (c.vy < 0.6) { c.vy = 0; c.rx = c.rz = 0; } }
      if (c.life < 0.5) c.m.scale.setScalar(Math.max(0.001, c.life / 0.5));
      if (c.life <= 0) { this.scene.remove(c.m); this.items.splice(i, 1); }
    }
  }
}

/**
 * Ambient particle field (fireflies, dust, embers, snow...). Points drift inside a box/cylinder.
 * mode: 'wander' (fireflies), 'drift' (dust motes), 'rise' (embers)
 */
export function makeField(parent, { count = 80, center = new THREE.Vector3(), radius = 20, height = 4, y0 = 0.3, color = 0xbfff6a, size = 0.3, mode = 'wander', opacity = 0.9 }) {
  const pos = new Float32Array(count * 3), seed = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    const a = Math.random() * Math.PI * 2, r = Math.sqrt(Math.random()) * radius;
    seed[i * 3] = center.x + Math.cos(a) * r; seed[i * 3 + 1] = y0 + Math.random() * height; seed[i * 3 + 2] = center.z + Math.sin(a) * r;
    pos[i * 3] = seed[i * 3]; pos[i * 3 + 1] = seed[i * 3 + 1]; pos[i * 3 + 2] = seed[i * 3 + 2];
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const mat = new THREE.PointsMaterial({ color, size, map: dotTexture(), transparent: true, opacity, depthWrite: false, blending: THREE.AdditiveBlending, sizeAttenuation: true, fog: false });
  const pts = new THREE.Points(g, mat); pts.frustumCulled = false; parent.add(pts);
  pts.userData.update = (t) => {
    for (let i = 0; i < count; i++) {
      const sx = seed[i * 3], sy = seed[i * 3 + 1], sz = seed[i * 3 + 2], k = i * 1.7;
      if (mode === 'wander') {
        pos[i * 3] = sx + Math.sin(t * 0.45 + k) * 1.4 + Math.sin(t * 1.1 + k * 2) * 0.3;
        pos[i * 3 + 1] = sy + Math.sin(t * 0.7 + k * 1.3) * 0.6;
        pos[i * 3 + 2] = sz + Math.cos(t * 0.38 + k) * 1.4;
      } else if (mode === 'drift') {
        pos[i * 3] = sx + Math.sin(t * 0.12 + k) * 2.5 + t * 0.15 % 4;
        pos[i * 3 + 1] = sy + Math.sin(t * 0.3 + k) * 0.5;
        pos[i * 3 + 2] = sz + Math.cos(t * 0.1 + k) * 2.5;
      } else { // rise
        const h = ((t * 0.5 + i * 0.137) % 1);
        pos[i * 3] = sx + Math.sin(t + k) * 0.4 * h; pos[i * 3 + 1] = y0 + h * height; pos[i * 3 + 2] = sz + Math.cos(t * 0.8 + k) * 0.4 * h;
      }
    }
    g.attributes.position.needsUpdate = true;
    if (mode === 'wander') mat.opacity = opacity * (0.75 + 0.25 * Math.sin(t * 3));
  };
  return pts;
}

/** Falling rain streaks inside a box (for the detective's window and island storm hints). */
export function makeRain(parent, { count = 300, box = new THREE.Box3(new THREE.Vector3(-10, 0, -10), new THREE.Vector3(10, 8, 10)), color = 0xaad4ff, speed = 14, len = 0.5, opacity = 0.5 }) {
  const pos = new Float32Array(count * 6), seed = [];
  const size = new THREE.Vector3(); box.getSize(size);
  for (let i = 0; i < count; i++) seed.push([box.min.x + Math.random() * size.x, Math.random() * size.y, box.min.z + Math.random() * size.z, 0.7 + Math.random() * 0.6]);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const ls = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color, transparent: true, opacity, fog: false }));
  ls.frustumCulled = false; parent.add(ls);
  ls.userData.update = (t, dt) => {
    for (let i = 0; i < count; i++) {
      const s = seed[i]; s[1] -= speed * s[3] * dt; if (s[1] < 0) s[1] += size.y;
      pos[i * 6] = s[0]; pos[i * 6 + 1] = box.min.y + s[1]; pos[i * 6 + 2] = s[2];
      pos[i * 6 + 3] = s[0] - 0.05; pos[i * 6 + 4] = box.min.y + s[1] + len; pos[i * 6 + 5] = s[2];
    }
    g.attributes.position.needsUpdate = true;
  };
  return ls;
}
