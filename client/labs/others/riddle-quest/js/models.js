// Procedural low-poly models: the explorer, the four riddle-givers, riddle props, chests, clue wisps and gems.
import * as THREE from 'three';
import { std, glow, mesh, canvasTex, beamTexture, dotTexture } from './scenes/common.js';

const sphere = (r, w = 20, h = 14) => new THREE.SphereGeometry(r, w, h);
const box = (x, y, z) => new THREE.BoxGeometry(x, y, z);
const cyl = (rt, rb, h, s = 16) => new THREE.CylinderGeometry(rt, rb, h, s);
const cone = (r, h, s = 12) => new THREE.ConeGeometry(r, h, s);

// ---------------------------------------------------------------------------------
// Player: a little explorer with hat, scarf and backpack
export function makePlayer() {
  const g = new THREE.Group();
  const skin = std(0xf2c29b, { rough: 0.7 }), coat = std(0x2f7d6d, { rough: 0.8 }), pants = std(0x5b4636), hatM = std(0x8b5a2b, { rough: 0.9 });
  const scarf = std(0xd1495b), pack = std(0x7a4a22);
  const body = mesh(g, new THREE.CapsuleGeometry(0.3, 0.45, 6, 12), coat, 0, 0.85, 0);
  mesh(g, new THREE.TorusGeometry(0.27, 0.07, 8, 16), scarf, 0, 1.18, 0, { rx: Math.PI / 2 });
  mesh(g, new THREE.CylinderGeometry(0.06, 0.06, 0.5, 6), scarf, 0.2, 1.0, -0.2, { rx: 0.4, rz: 0.15 });
  const head = mesh(g, sphere(0.27), skin, 0, 1.52, 0);
  [-1, 1].forEach(s => { mesh(g, sphere(0.04, 8, 6), std(0x222222), s * 0.1, 1.55, 0.23, { cast: false }); });
  mesh(g, cyl(0.45, 0.45, 0.05, 20), hatM, 0, 1.72, 0);
  mesh(g, cyl(0.2, 0.3, 0.3, 16), hatM, 0, 1.88, 0);
  mesh(g, cyl(0.31, 0.31, 0.06, 16), std(0xd9b44a), 0, 1.78, 0);
  mesh(g, box(0.4, 0.5, 0.2), pack, 0, 0.9, -0.34);
  const legL = new THREE.Group(), legR = new THREE.Group();
  [legL, legR].forEach((l, i) => { l.position.set(i ? 0.14 : -0.14, 0.52, 0); g.add(l); mesh(l, new THREE.CapsuleGeometry(0.1, 0.3, 4, 8), pants, 0, -0.22, 0); mesh(l, box(0.2, 0.12, 0.3), std(0x2a1d14), 0, -0.45, 0.05); });
  const armL = new THREE.Group(), armR = new THREE.Group();
  [armL, armR].forEach((a, i) => { a.position.set(i ? 0.36 : -0.36, 1.1, 0); g.add(a); mesh(a, new THREE.CapsuleGeometry(0.08, 0.3, 4, 8), coat, 0, -0.2, 0); mesh(a, sphere(0.08, 8, 6), skin, 0, -0.42, 0); });
  g.userData = { legL, legR, armL, armR, body, phase: 0, speed: 0 };
  return g;
}

export function animatePlayer(p, dt, speed, t) {
  const u = p.userData;
  u.phase += dt * speed * 2.6;
  const amp = Math.min(1, speed / 3);
  const s = Math.sin(u.phase) * 0.8 * amp;
  u.legL.rotation.x = s; u.legR.rotation.x = -s;
  u.armL.rotation.x = -s * 0.8; u.armR.rotation.x = s * 0.8;
  u.body.position.y = 0.85 + Math.abs(Math.sin(u.phase)) * 0.05 * amp + Math.sin(t * 2) * 0.01 * (1 - amp);
}

// ---------------------------------------------------------------------------------
// NPCs
export function makeNPC(type, name) {
  const g = new THREE.Group();
  const builders = { owl: owl, golem: golem, detective: detective, pirate: pirate };
  const inner = new THREE.Group(); g.add(inner);
  const parts = (builders[type] || owl)(inner);
  g.userData = { inner, parts, react: null, rt: 0, base: 0, name, type };
  return g;
}

function owl(g) {
  const brown = std(0x8a6a45, { rough: 0.95 }), belly = std(0xe9d7ae, { rough: 1 }), dark = std(0x5a4128, { rough: 1 });
  const body = mesh(g, sphere(0.62, 20, 16), brown, 0, 1.1, 0, { s: [1, 1.2, 0.95] });
  mesh(g, sphere(0.45, 16, 12), belly, 0, 0.98, 0.3, { s: [1, 1.25, 0.6] });
  const head = new THREE.Group(); head.position.set(0, 1.95, 0.02); g.add(head);
  mesh(head, sphere(0.5, 20, 14), brown, 0, 0, 0, { s: [1.1, 0.9, 1] });
  [-1, 1].forEach(s => {
    mesh(head, sphere(0.2, 14, 10), std(0xfff4d6), s * 0.2, 0.06, 0.38, { s: [1, 1, 0.5] });
    mesh(head, sphere(0.11, 12, 8), std(0xf5b800, { emissive: 0xf59e00, ei: 0.7 }), s * 0.2, 0.06, 0.45, { cast: false });
    mesh(head, sphere(0.06, 8, 6), std(0x111111), s * 0.2, 0.06, 0.52, { cast: false });
    mesh(head, cone(0.1, 0.32, 5), dark, s * 0.34, 0.5, 0, { rz: -s * 0.35 });
    mesh(head, new THREE.TorusGeometry(0.2, 0.025, 8, 20), std(0xd9b44a, { metal: 0.8, rough: 0.3 }), s * 0.2, 0.06, 0.5, { cast: false });
  });
  mesh(head, new THREE.BoxGeometry(0.1, 0.02, 0.02), std(0xd9b44a, { metal: 0.8 }), 0, 0.06, 0.5, { cast: false });
  mesh(head, cone(0.09, 0.2, 6), std(0xf09a2c), 0, -0.1, 0.5, { rx: Math.PI / 2 });
  // Wizard hat
  mesh(head, cyl(0.52, 0.52, 0.04, 20), std(0x3b3f8f), 0, 0.42, 0);
  mesh(head, cone(0.33, 0.7, 16), std(0x3b3f8f), 0, 0.78, 0, { rz: 0.1 });
  mesh(head, sphere(0.06, 8, 6), std(0xffd54a, { emissive: 0xffc107, ei: 1 }), 0.06, 1.12, 0, { cast: false });
  const wings = [-1, 1].map(s => { const w = new THREE.Group(); w.position.set(s * 0.58, 1.2, 0); g.add(w); mesh(w, sphere(0.3, 12, 10), dark, s * 0.06, -0.2, 0, { s: [0.45, 1.3, 0.8] }); return w; });
  [-1, 1].forEach(s => mesh(g, box(0.2, 0.06, 0.28), std(0xf09a2c), s * 0.2, 0.28, 0.12));
  return { head, wings, hover: 0 };
}

function golem(g) {
  const stone = std(0xc9a25a, { rough: 0.9, flat: true }), gold = std(0xe6b422, { metal: 0.9, rough: 0.3 }), dark = std(0x6b5a3a, { flat: true });
  const rune = std(0x66f0ff, { emissive: 0x33d6ff, ei: 1.6, rough: 0.4 });
  mesh(g, box(0.9, 1.1, 0.6), stone, 0, 1.15, 0);
  mesh(g, box(0.5, 0.35, 0.65), gold, 0, 1.55, 0);
  mesh(g, box(0.5, 0.5, 0.5), dark, 0, 0.45, 0);
  [-1, 1].forEach(s => { mesh(g, box(0.28, 0.5, 0.3), stone, s * 0.2, 0.25, 0); mesh(g, box(0.32, 0.32, 0.38), gold, s * 0.2, 0.06, 0.04); });
  const head = new THREE.Group(); head.position.set(0, 1.95, 0); g.add(head);
  mesh(head, box(0.55, 0.55, 0.5), stone, 0, 0, 0);
  mesh(head, new THREE.CylinderGeometry(0.35, 0.65, 0.65, 4, 1).rotateY(Math.PI / 4), std(0x1a4f9c, { rough: 0.6 }), 0, 0.12, -0.02, { s: [1, 1, 0.8] });
  [-1, 1].forEach(s => {
    mesh(head, box(0.12, 0.07, 0.05), std(0xfff0a0, { emissive: 0xffb300, ei: 2 }), s * 0.14, 0.05, 0.27, { cast: false });
    mesh(head, box(0.1, 0.62, 0.1), std(0x1a4f9c), s * 0.38, -0.05, 0.05);
  });
  mesh(head, box(0.16, 0.2, 0.06), gold, 0, 0.45, 0.2, { rx: -0.2 });
  mesh(g, box(0.12, 0.4, 0.04), rune, 0, 1.2, 0.32, { cast: false });
  mesh(g, box(0.4, 0.06, 0.04), rune, 0, 1.3, 0.32, { cast: false });
  const arms = [-1, 1].map(s => { const a = new THREE.Group(); a.position.set(s * 0.7, 1.55, 0); g.add(a); mesh(a, box(0.26, 0.75, 0.26), stone, 0, -0.35, 0); mesh(a, box(0.34, 0.3, 0.34), gold, 0, -0.8, 0); return a; });
  mesh(g, box(0.4, 0.03, 0.4), rune, 0, 0.0, 0, { cast: false });
  return { head, wings: arms, hover: 0.0 };
}

function detective(g) {
  const coat = std(0x8c7a5a, { rough: 0.9 }), dark = std(0x2b2b33), skin = std(0xf0c8a0), hatM = std(0x3a2f26);
  mesh(g, cone(0.62, 1.5, 18), coat, 0, 0.75, 0);
  mesh(g, sphere(0.34, 14, 10), coat, 0, 1.45, 0, { s: [1.2, 0.8, 0.9] });
  mesh(g, new THREE.TorusGeometry(0.26, 0.06, 8, 18), std(0xb23a48), 0, 1.58, 0, { rx: Math.PI / 2 });
  const head = new THREE.Group(); head.position.set(0, 1.85, 0); g.add(head);
  mesh(head, sphere(0.3, 18, 14), skin, 0, 0, 0);
  mesh(head, cyl(0.52, 0.52, 0.04, 20), hatM, 0, 0.17, 0);
  mesh(head, cyl(0.28, 0.33, 0.3, 18), hatM, 0, 0.33, 0);
  mesh(head, cyl(0.335, 0.335, 0.07, 18), std(0xb23a48), 0, 0.22, 0);
  mesh(head, new THREE.CylinderGeometry(0.2, 0.2, 0.04, 14, 1, false, 0, Math.PI).rotateX(Math.PI / 2), std(0x2b2b33), 0, 0.02, 0.3, { cast: false }); // moustache band approximation
  mesh(head, box(0.36, 0.06, 0.05), std(0x4a3426), 0, -0.07, 0.28, { cast: false });
  [-1, 1].forEach(s => mesh(head, sphere(0.045, 8, 6), dark, s * 0.11, 0.06, 0.26, { cast: false }));
  // pipe
  mesh(head, cyl(0.02, 0.02, 0.28, 6), std(0x4a2d12), 0.14, -0.14, 0.34, { rx: Math.PI / 2 });
  mesh(head, cyl(0.07, 0.05, 0.1, 10), std(0x4a2d12), 0.14, -0.08, 0.5);
  // magnifying glass arm
  const arm = new THREE.Group(); arm.position.set(0.5, 1.3, 0.1); g.add(arm);
  mesh(arm, new THREE.CapsuleGeometry(0.09, 0.4, 4, 8), coat, 0, -0.2, 0.1, { rx: -0.5 });
  const lens = new THREE.Group(); lens.position.set(0, -0.35, 0.45); arm.add(lens);
  mesh(lens, new THREE.TorusGeometry(0.2, 0.035, 8, 24), std(0xd9b44a, { metal: 0.9, rough: 0.25 }), 0, 0, 0);
  mesh(lens, new THREE.CircleGeometry(0.19, 24), std(0xaad8ff, { opacity: 0.35, rough: 0.05, metal: 0.2 }), 0, 0, 0, { cast: false });
  mesh(lens, cyl(0.025, 0.025, 0.35, 6), std(0x4a2d12), 0, -0.3, 0, { rz: 0 });
  [-1, 1].forEach(s => mesh(g, box(0.2, 0.08, 0.3), dark, s * 0.2, 0.04, 0.1));
  return { head, wings: [arm], hover: 0 };
}

function pirate(g) {
  const coat = std(0x7a2d2d), trim = std(0xd9b44a, { metal: 0.8, rough: 0.35 }), skin = std(0xe0a878), dark = std(0x1d1a1a);
  mesh(g, cone(0.64, 1.45, 18), coat, 0, 0.72, 0);
  mesh(g, box(1.0, 0.1, 0.5), dark, 0, 0.9, 0); // belt-ish
  mesh(g, box(0.16, 0.16, 0.06), trim, 0, 0.9, 0.26);
  mesh(g, sphere(0.35, 14, 10), coat, 0, 1.45, 0, { s: [1.25, 0.8, 0.9] });
  const head = new THREE.Group(); head.position.set(0, 1.85, 0); g.add(head);
  mesh(head, sphere(0.31, 18, 14), skin, 0, 0, 0);
  mesh(head, sphere(0.3, 14, 10), std(0x2a1c10), 0, -0.2, 0.1, { s: [0.9, 1, 0.7] }); // beard
  mesh(head, box(0.3, 0.05, 0.06), std(0x2a1c10), 0, -0.04, 0.3, { cast: false });
  // eye + patch
  mesh(head, sphere(0.045, 8, 6), dark, 0.1, 0.06, 0.27, { cast: false });
  mesh(head, cyl(0.075, 0.075, 0.03, 10), dark, -0.1, 0.06, 0.28, { rx: Math.PI / 2, cast: false });
  mesh(head, new THREE.TorusGeometry(0.31, 0.012, 4, 20), dark, 0, 0.08, 0, { rx: Math.PI / 2 - 0.2, cast: false, s: [1, 1, 1] });
  // tricorn
  const hat = new THREE.Group(); hat.position.y = 0.25; head.add(hat);
  mesh(hat, cyl(0.62, 0.62, 0.06, 3), dark, 0, 0, 0, { ry: Math.PI / 2 });
  mesh(hat, cyl(0.3, 0.4, 0.22, 14), dark, 0, 0.12, 0);
  mesh(hat, new THREE.CircleGeometry(0.1, 12), std(0xf4f4f4), 0, 0.13, 0.4, { cast: false });
  mesh(hat, cyl(0.42, 0.42, 0.04, 14), trim, 0, 0.04, 0);
  // parrot on shoulder
  const parrot = new THREE.Group(); parrot.position.set(-0.62, 1.7, 0); g.add(parrot);
  mesh(parrot, sphere(0.14, 10, 8), std(0xd62828), 0, 0, 0, { s: [1, 1.2, 1] });
  mesh(parrot, sphere(0.09, 10, 8), std(0xd62828), 0, 0.18, 0.04);
  mesh(parrot, cone(0.035, 0.1, 6), std(0xf5b800), 0, 0.17, 0.14, { rx: Math.PI / 2 });
  mesh(parrot, cone(0.06, 0.34, 6), std(0x2a9d8f), 0, -0.24, -0.05, { rx: Math.PI });
  // hook arm
  const arm = new THREE.Group(); arm.position.set(0.55, 1.3, 0.05); g.add(arm);
  mesh(arm, new THREE.CapsuleGeometry(0.09, 0.4, 4, 8), coat, 0, -0.2, 0.1, { rx: -0.35 });
  mesh(arm, new THREE.TorusGeometry(0.09, 0.025, 6, 12, Math.PI * 1.3), std(0xc0c0c8, { metal: 0.9, rough: 0.2 }), 0, -0.5, 0.25);
  [-1, 1].forEach(s => mesh(g, box(0.22, 0.14, 0.34), dark, s * 0.22, 0.07, 0.1));
  return { head, wings: [arm, parrot], hover: 0 };
}

/** Idle animation + reaction animation ('happy' hop & spin, 'sad' shake). */
export function animateNPC(npc, dt, t) {
  const u = npc.userData, inner = u.inner, head = u.parts.head;
  let y = Math.sin(t * 1.6) * 0.04 + u.parts.hover;
  let rotY = 0, rotZ = 0;
  head.rotation.z = Math.sin(t * 0.9) * 0.05; head.rotation.x = Math.sin(t * 1.3) * 0.03;
  u.parts.wings.forEach((w, i) => { if (u.type === 'owl') w.rotation.z = (i ? -1 : 1) * (0.05 + Math.sin(t * 1.3 + i) * 0.04); });
  if (u.type === 'pirate') u.parts.wings[1].rotation.z = Math.sin(t * 3) * 0.08;
  if (u.react) {
    u.rt += dt;
    const k = u.rt;
    if (u.react === 'happy') {
      y += Math.abs(Math.sin(k * 7)) * 0.55 * Math.max(0, 1 - k / 1.6);
      rotY = k * 7 * Math.max(0, 1 - k / 1.6);
      u.parts.wings.forEach((w, i) => { w.rotation.z = (i ? -1 : 1) * (0.6 + Math.sin(k * 20) * 0.3); });
      if (k > 1.6) { u.react = null; }
    } else if (u.react === 'sad') {
      rotZ = Math.sin(k * 34) * 0.12 * Math.max(0, 1 - k / 0.9);
      head.rotation.y = Math.sin(k * 24) * 0.5 * Math.max(0, 1 - k / 0.9);
      if (k > 0.9) { u.react = null; head.rotation.y = 0; }
    } else if (u.react === 'think') {
      head.rotation.z = 0.25; if (k > 1.2) u.react = null;
    }
  }
  inner.position.y = y; inner.rotation.y = rotY; inner.rotation.z = rotZ;
}
export function npcReact(npc, kind) { npc.userData.react = kind; npc.userData.rt = 0; }

// ---------------------------------------------------------------------------------
// Riddle props (≈0.8 units tall), origin at their base
export function makeProp(kind, text) {
  const g = new THREE.Group();
  const gold = std(0xe6b422, { metal: 0.9, rough: 0.28 }), wood = std(0x7a4a22), steel = std(0xb9c0c8, { metal: 0.9, rough: 0.25 });
  switch (kind) {
    case 'candle': {
      mesh(g, cyl(0.12, 0.13, 0.5, 16), std(0xf6efd8, { rough: 0.6 }), 0, 0.25, 0);
      mesh(g, cyl(0.01, 0.01, 0.1, 5), std(0x222222), 0, 0.55, 0);
      mesh(g, sphere(0.1, 10, 8), std(0xffe6a0, { emissive: 0xffa800, ei: 2.5 }), 0, 0.68, 0, { s: [0.6, 1.4, 0.6], cast: false });
      mesh(g, cyl(0.2, 0.22, 0.05, 16), gold, 0, 0.02, 0);
      mesh(g, cyl(0.04, 0.04, 0.25, 8), std(0xf6efd8), 0.1, 0.12, 0.08, { cast: false });
      const h = new THREE.Sprite(new THREE.SpriteMaterial({ map: dotTexture(), color: 0xffa040, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, opacity: 0.8, fog: false })); h.position.y = 0.7; h.scale.setScalar(1.3); g.add(h);
      break; }
    case 'egg': mesh(g, sphere(0.24, 18, 14), std(0xf3ead6, { rough: 0.5 }), 0, 0.33, 0, { s: [1, 1.3, 1] });
      [[0.1, 0.42, 0.18], [-0.12, 0.28, 0.17], [0.05, 0.2, 0.22]].forEach(p => mesh(g, sphere(0.035, 6, 5), std(0x7a5a3a), ...p, { cast: false })); break;
    case 'key':
      mesh(g, new THREE.TorusGeometry(0.15, 0.04, 10, 20), gold, 0, 0.68, 0);
      mesh(g, cyl(0.035, 0.035, 0.55, 8), gold, 0, 0.3, 0);
      mesh(g, box(0.16, 0.06, 0.05), gold, 0.08, 0.06, 0); mesh(g, box(0.12, 0.06, 0.05), gold, 0.06, 0.16, 0);
      mesh(g, box(0.1, 0.05, 0.05), gold, 0.05, 0.26, 0);
      break;
    case 'mirror':
      mesh(g, new THREE.TorusGeometry(0.3, 0.045, 10, 28), gold, 0, 0.55, 0);
      mesh(g, new THREE.CircleGeometry(0.29, 28), std(0xdff3ff, { metal: 1, rough: 0.04, emissive: 0x6fb6ff, ei: 0.35 }), 0, 0.55, 0.012, { cast: false });
      mesh(g, cyl(0.04, 0.05, 0.3, 8), gold, 0, 0.12, 0);
      break;
    case 'clock': {
      mesh(g, cyl(0.3, 0.3, 0.14, 24), gold, 0, 0.45, 0, { rx: Math.PI / 2 });
      const face = canvasTex(128, 128, (c, w, h) => { c.fillStyle = '#fff6df'; c.beginPath(); c.arc(64, 64, 62, 0, 7); c.fill(); c.fillStyle = '#3b2a1a'; for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; c.fillRect(64 + Math.sin(a) * 50 - 3, 64 - Math.cos(a) * 50 - 3, 6, 6); } c.strokeStyle = '#3b2a1a'; c.lineWidth = 6; c.beginPath(); c.moveTo(64, 64); c.lineTo(64, 28); c.moveTo(64, 64); c.lineTo(92, 74); c.stroke(); });
      mesh(g, new THREE.CircleGeometry(0.26, 24), new THREE.MeshStandardMaterial({ map: face, roughness: 0.6 }), 0, 0.45, 0.072, { cast: false });
      [-1, 1].forEach(s => mesh(g, sphere(0.06, 8, 6), gold, s * 0.17, 0.78, 0));
      mesh(g, box(0.3, 0.06, 0.2), wood, 0, 0.1, 0);
      break; }
    case 'book':
      mesh(g, box(0.5, 0.12, 0.38), std(0x7a1f2b, { rough: 0.7 }), 0, 0.1, 0);
      mesh(g, box(0.46, 0.08, 0.34), std(0xf3ead6), 0.01, 0.1, 0.0, { s: [1.0, 1, 1.0] });
      mesh(g, box(0.5, 0.12, 0.38), std(0x244a8a, { rough: 0.7 }), 0, 0.22, 0, { ry: 0.3 });
      mesh(g, box(0.5, 0.1, 0.38), std(0x2b6e43, { rough: 0.7 }), 0, 0.33, 0, { ry: -0.2 });
      mesh(g, box(0.52, 0.015, 0.2), gold, 0, 0.22, 0.01, { ry: 0.3 });
      break;
    case 'bell':
      mesh(g, new THREE.SphereGeometry(0.3, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.62), gold, 0, 0.3, 0, { s: [1, 1.2, 1] });
      mesh(g, new THREE.TorusGeometry(0.31, 0.03, 8, 24), gold, 0, 0.32, 0, { rx: Math.PI / 2, s: [1, 1, 1] });
      mesh(g, sphere(0.07, 10, 8), steel, 0, 0.3, 0);
      mesh(g, sphere(0.06, 8, 6), gold, 0, 0.82, 0);
      break;
    case 'feather':
      mesh(g, cyl(0.012, 0.012, 0.8, 5), std(0xeeeeee), 0, 0.4, 0, { rz: 0.08 });
      mesh(g, sphere(0.14, 12, 8), std(0xffffff, { rough: 0.9 }), 0.03, 0.5, 0, { s: [0.6, 2.4, 0.15], rz: 0.08 });
      mesh(g, sphere(0.08, 8, 6), gold, 0, 0.05, 0);
      break;
    case 'tablet': {
      const tex = canvasTex(128, 128, (c, w, h) => {
        c.fillStyle = '#b79a68'; c.fillRect(0, 0, w, h);
        for (let i = 0; i < 400; i++) { c.fillStyle = `rgba(${90 + Math.random() * 60},${70 + Math.random() * 40},40,${Math.random() * 0.2})`; c.fillRect(Math.random() * w, Math.random() * h, 3, 3); }
        c.strokeStyle = '#6b4f2a'; c.lineWidth = 6; c.strokeRect(6, 6, w - 12, h - 12);
        c.fillStyle = '#3a2a12'; c.font = 'bold 66px serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(text || '?', w / 2, h / 2 + 4);
      });
      mesh(g, box(0.62, 0.78, 0.12), std(0xb79a68, { rough: 0.95, flat: true }), 0, 0.42, 0);
      mesh(g, new THREE.PlaneGeometry(0.56, 0.72), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.9, emissive: 0xffa010, emissiveMap: tex, emissiveIntensity: 0.18 }), 0, 0.42, 0.065, { cast: false });
      break; }
    case 'compass':
      mesh(g, cyl(0.3, 0.3, 0.1, 24), gold, 0, 0.3, 0, { rx: Math.PI / 2 });
      mesh(g, new THREE.CircleGeometry(0.25, 24), std(0xfdf6e3), 0, 0.3, 0.056, { cast: false });
      mesh(g, cone(0.05, 0.4, 4), std(0xd62828), 0, 0.3, 0.07, { rz: Math.PI * 0.8, s: [1, 1, 0.2] });
      mesh(g, cone(0.05, 0.4, 4), std(0x333333), 0, 0.3, 0.07, { rz: -Math.PI * 0.2, s: [1, 1, 0.2] });
      mesh(g, sphere(0.045, 8, 6), gold, 0, 0.3, 0.09);
      mesh(g, box(0.18, 0.05, 0.12), wood, 0, 0.0, 0);
      break;
    case 'coin':
      mesh(g, cyl(0.3, 0.3, 0.05, 28), gold, 0, 0.38, 0, { rx: Math.PI / 2 });
      mesh(g, new THREE.TorusGeometry(0.25, 0.015, 6, 28), std(0xb88a12, { metal: 0.9 }), 0, 0.38, 0.03, { cast: false });
      mesh(g, box(0.1, 0.22, 0.01), std(0xb88a12, { metal: 0.9 }), 0, 0.38, 0.03, { cast: false });
      mesh(g, box(0.2, 0.05, 0.12), wood, 0, 0.0, 0);
      break;
    default: mesh(g, sphere(0.25), gold, 0, 0.3, 0);
  }
  g.traverse(o => { if (o.isMesh) { o.userData.propRoot = g; } });
  return g;
}

// ---------------------------------------------------------------------------------
// Treasure chest with animated lid, coin pile and glow
export function makeChest(scale = 1) {
  const g = new THREE.Group();
  const wood = std(0x7a4521, { rough: 0.8 }), band = std(0xc9a23a, { metal: 0.85, rough: 0.35 }), dark = std(0x3e2210);
  mesh(g, box(1.2, 0.6, 0.8), wood, 0, 0.3, 0);
  [-0.45, 0.45].forEach(x => mesh(g, box(0.1, 0.62, 0.84), band, x, 0.3, 0));
  mesh(g, box(1.24, 0.08, 0.84), band, 0, 0.58, 0);
  const inside = mesh(g, box(1.06, 0.04, 0.66), std(0x2a1608), 0, 0.58, 0, { cast: false });
  const coins = new THREE.Group(); coins.position.y = 0.58; g.add(coins);
  const goldM = std(0xffd24a, { metal: 1, rough: 0.2, emissive: 0xffa500, ei: 0.7 });
  for (let i = 0; i < 26; i++) mesh(coins, cyl(0.1, 0.1, 0.03, 12), goldM, (Math.random() - 0.5) * 0.9, 0.02 + Math.random() * 0.1, (Math.random() - 0.5) * 0.5, { rx: (Math.random() - 0.5) * 0.9, rz: (Math.random() - 0.5) * 0.9, cast: false });
  mesh(coins, sphere(0.09, 8, 6), std(0xff4d6d, { emissive: 0xff2050, ei: 1.2 }), -0.2, 0.14, 0.05, { cast: false });
  mesh(coins, sphere(0.08, 8, 6), std(0x4dd2ff, { emissive: 0x20b8ff, ei: 1.2 }), 0.25, 0.12, -0.05, { cast: false });
  coins.visible = false;
  const lid = new THREE.Group(); lid.position.set(0, 0.6, -0.4); g.add(lid);
  const lidGeo = new THREE.CylinderGeometry(0.4, 0.4, 1.2, 20, 1, false, 0, Math.PI).rotateZ(Math.PI / 2).rotateY(Math.PI / 2);
  mesh(lid, lidGeo, wood, 0, 0, 0.4, { rx: 0 });
  [-0.45, 0.45].forEach(x => mesh(lid, new THREE.CylinderGeometry(0.42, 0.42, 0.1, 20, 1, false, 0, Math.PI).rotateZ(Math.PI / 2).rotateY(Math.PI / 2), band, x, 0, 0.4));
  const lock = mesh(lid, box(0.18, 0.2, 0.06), band, 0, 0.28, 0.82);
  mesh(lid, cyl(0.025, 0.025, 0.06, 8), dark, 0, 0.27, 0.86, { rx: Math.PI / 2, cast: false });
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.8, 4, 16, 1, true), glow(0xffd26a, { add: true, opacity: 0, map: beamTexture(), side: THREE.DoubleSide }));
  beam.position.y = 2.5; g.add(beam);
  g.scale.setScalar(scale);
  g.userData = { lid, coins, beam, open: 0, target: 0, lock, isChest: true, opened: false };
  g.traverse(o => { if (o.isMesh) o.userData.chestRoot = g; });
  return g;
}

export function setChestOpen(c, open, instant = false) {
  c.userData.target = open ? 1 : 0; c.userData.opened = !!open;
  if (instant) { c.userData.open = c.userData.target; }
}
export function updateChest(c, dt, t) {
  const u = c.userData;
  u.open += (u.target - u.open) * Math.min(1, dt * 3.2);
  const k = u.open;
  u.lid.rotation.x = -k * 1.95;
  u.coins.visible = k > 0.05;
  u.beam.material.opacity = k * 0.42 * (0.85 + 0.15 * Math.sin(t * 4));
  u.lock.visible = k < 0.2;
  u.coins.children.forEach((m, i) => { m.rotation.y += dt * (i % 2 ? 1 : -1) * k; });
}

/** A glowing wisp that marks a hidden clue. */
export function makeClueOrb(color = 0x7ff7e6) {
  const g = new THREE.Group();
  const core = new THREE.Mesh(sphere(0.2, 16, 12), glow(color, { add: true, opacity: 0.95 }));
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: dotTexture(), color, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, opacity: 0.8, fog: false }));
  halo.scale.setScalar(1.8);
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.55, 0.7, 36), glow(color, { add: true, opacity: 0.6, side: THREE.DoubleSide }));
  ring.rotation.x = -Math.PI / 2; ring.position.y = -0.95;
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.28, 3.4, 12, 1, true), glow(color, { add: true, opacity: 0.35, map: beamTexture(), side: THREE.DoubleSide }));
  beam.position.y = 0.75;
  g.add(core, halo, ring, beam);
  g.userData = { core, halo, ring, beam, isClue: true, color };
  g.traverse(o => { if (o.isMesh || o.isSprite) o.userData.clueRoot = g; });
  return g;
}

export function makeGem(color = 0x66e0ff) {
  const g = new THREE.Group();
  const m = new THREE.Mesh(new THREE.OctahedronGeometry(0.22), std(color, { emissive: color, ei: 1.8, rough: 0.15, metal: 0.3, flat: true }));
  m.scale.y = 1.4; m.castShadow = false;
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: dotTexture(), color, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, opacity: 0.7, fog: false }));
  halo.scale.setScalar(1.1);
  g.add(m, halo);
  g.userData = { gem: m, isGem: true };
  g.traverse(o => { o.userData.gemRoot = g; });
  return g;
}

/** Floating marker (beam) above an interactable. */
export function makeBeacon(color = 0xffd36a, height = 5) {
  const b = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.45, height, 14, 1, true), glow(color, { add: true, opacity: 0.5, map: beamTexture(), side: THREE.DoubleSide }));
  b.position.y = height / 2;
  const g = new THREE.Group(); g.add(b);
  const arrow = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.5, 4), glow(color, { add: true, opacity: 0.95 }));
  arrow.rotation.x = Math.PI; g.add(arrow);
  g.userData = { arrow, beam: b };
  return g;
}
