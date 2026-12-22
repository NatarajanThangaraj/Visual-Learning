// Level 2 — Ancient Temple: sunset courtyard with columns, obelisks, braziers and a sealed pylon gate.
import * as THREE from 'three';
import { rng, smoothstep, fbm, std, glow, mesh, instanced, makeSky, canvasTex, makeFlame, dotTexture } from './common.js';
import { makeField } from '../effects.js';

const NPC = { x: 0, z: -9 };
const FLOOR_R = 26;

function glyphTexture(w, h, seed, cols = 6, rows = 10, fg = '#ffbf5a', bg = '#7a5a36') {
  const R = rng(seed);
  return canvasTex(w, h, (g) => {
    g.fillStyle = bg; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 700; i++) { g.fillStyle = `rgba(40,20,0,${R() * 0.12})`; g.fillRect(R() * w, R() * h, 3, 3); }
    g.strokeStyle = fg; g.fillStyle = fg; g.lineWidth = 3; g.globalAlpha = 0.9;
    const cw = w / cols, ch = h / rows;
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      const x = c * cw + cw / 2, y = r * ch + ch / 2, k = (R() * 7) | 0, s = Math.min(cw, ch) * 0.28;
      g.beginPath();
      if (k === 0) { g.ellipse(x, y, s, s * 0.55, 0, 0, 7); g.stroke(); g.beginPath(); g.arc(x, y, s * 0.22, 0, 7); g.fill(); }
      else if (k === 1) { g.arc(x, y - s * 0.4, s * 0.4, 0, 7); g.moveTo(x, y); g.lineTo(x, y + s); g.moveTo(x - s * 0.5, y + s * 0.3); g.lineTo(x + s * 0.5, y + s * 0.3); g.stroke(); }
      else if (k === 2) { for (let j = 0; j < 3; j++) { g.moveTo(x - s, y - s * 0.5 + j * s * 0.5); g.quadraticCurveTo(x, y - s, x + s, y - s * 0.5 + j * s * 0.5); } g.stroke(); }
      else if (k === 3) { g.rect(x - s * 0.7, y - s * 0.7, s * 1.4, s * 1.4); g.stroke(); g.moveTo(x - s * 0.7, y); g.lineTo(x + s * 0.7, y); g.stroke(); }
      else if (k === 4) { g.moveTo(x - s, y + s * 0.6); g.lineTo(x, y - s); g.lineTo(x + s, y + s * 0.6); g.closePath(); g.stroke(); }
      else if (k === 5) { g.arc(x, y, s * 0.8, 0.3, Math.PI * 1.7); g.stroke(); }
      else { g.moveTo(x - s, y); g.lineTo(x + s, y); g.moveTo(x, y - s); g.lineTo(x, y + s); g.stroke(); }
    }
    g.globalAlpha = 1;
  });
}

function textSlab(lines, w = 256, h = 256, color = '#ffd27a') {
  return canvasTex(w, h, (g) => {
    g.fillStyle = '#6b4c2a'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 500; i++) { g.fillStyle = `rgba(30,15,0,${Math.random() * 0.15})`; g.fillRect(Math.random() * w, Math.random() * h, 3, 3); }
    g.strokeStyle = color; g.lineWidth = 6; g.strokeRect(10, 10, w - 20, h - 20);
    g.strokeStyle = 'rgba(255,210,122,.5)'; g.lineWidth = 2; g.strokeRect(20, 20, w - 40, h - 40);
    g.fillStyle = color; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = 'bold 38px serif';
    lines.forEach((l, i) => g.fillText(l, w / 2, h / 2 + (i - (lines.length - 1) / 2) * 52));
  });
}

export function buildTemple(scene, q) {
  const R = rng(23);
  const g = new THREE.Group(); scene.add(g);
  const updaters = [], colliders = [];
  const groundY = () => 0;

  scene.background = new THREE.Color(0xd98a52);
  scene.fog = new THREE.Fog(0xd98f5a, 30, 125);
  makeSky(g, 0x2a1e55, 0xe8935a, 0xf7b872);

  // --- lights: low sun + warm bounce ------------------------------------------------------
  const hemi = new THREE.HemisphereLight(0xffcf9a, 0x6a3a2a, 1.1); g.add(hemi);
  const sun = new THREE.DirectionalLight(0xffb06a, 3.3);
  sun.position.set(-36, 26, -44); sun.castShadow = q.shadows;
  sun.shadow.mapSize.setScalar(q.shadowSize); const sc = sun.shadow.camera; sc.left = -32; sc.right = 32; sc.top = 32; sc.bottom = -32; sc.near = 5; sc.far = 130;
  sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.05; g.add(sun); g.add(sun.target);
  const sunSpr = new THREE.Sprite(new THREE.SpriteMaterial({ map: dotTexture(), color: 0xffd9a0, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, fog: false }));
  sunSpr.position.set(-70, 42, -118); sunSpr.scale.setScalar(110); g.add(sunSpr);
  mesh(g, new THREE.SphereGeometry(8, 24, 16), new THREE.MeshBasicMaterial({ color: 0xfff1c9, fog: false }), -70, 42, -118, { cast: false, receive: false });

  // --- floor platform & desert ----------------------------------------------------------
  const tileTex = canvasTex(256, 256, (c, w, h) => {
    c.fillStyle = '#d6b27a'; c.fillRect(0, 0, w, h);
    for (let i = 0; i < 900; i++) { c.fillStyle = `rgba(${120 + R() * 60},${90 + R() * 40},50,${R() * 0.18})`; c.fillRect(R() * w, R() * h, 4, 4); }
    c.strokeStyle = '#8c6a3c'; c.lineWidth = 5; c.strokeRect(0, 0, w, h); c.beginPath(); c.moveTo(w / 2, 0); c.lineTo(w / 2, h); c.moveTo(0, h / 2); c.lineTo(w, h / 2); c.stroke();
  }, { repeat: [13, 13] });
  const sideM = std(0xb08850, { rough: 1, flat: true });
  mesh(g, new THREE.CylinderGeometry(FLOOR_R, FLOOR_R + 0.7, 1.0, 64), [sideM, new THREE.MeshStandardMaterial({ map: tileTex, roughness: 0.95 }), sideM], 0, -0.5, 0, { cast: false });
  {
    const geo = new THREE.PlaneGeometry(420, 420, 110, 110); geo.rotateX(-Math.PI / 2);
    const p = geo.attributes.position, col = new Float32Array(p.count * 3), c = new THREE.Color();
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), z = p.getZ(i), r = Math.hypot(x, z);
      const dune = (fbm(x * 0.02 + 3, z * 0.02) - 0.35) * 22 * smoothstep(FLOOR_R + 2, 90, r) + Math.sin(x * 0.07 + z * 0.03) * 1.4 * smoothstep(FLOOR_R, 70, r);
      p.setY(i, Math.min(-0.15, -1.2 + dune) + (r < FLOOR_R + 1 ? -2 : 0));
      const n = fbm(x * 0.05, z * 0.05); c.setRGB(0.85 + n * 0.1, 0.62 + n * 0.12, 0.38 + n * 0.1); col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b;
    }
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3)); geo.computeVertexNormals();
    const sand = new THREE.Mesh(geo, std(0xffffff, { vertexColors: true, rough: 1 })); sand.receiveShadow = true; g.add(sand);
  }

  // glowing glyph path from spawn to dais, and floor mosaic rings
  const gl = []; for (let z = 16; z > -3; z -= 1.8) gl.push({ x: (z % 3.6 ? 0.9 : -0.9) * 0, y: 0.02, z, s: [0.9, 1, 0.9], rx: 0 });
  const pathG = glow(0xffb347, { add: true, opacity: 0.55 });
  for (let z = 16; z > -3; z -= 2) { mesh(g, new THREE.PlaneGeometry(2.2, 0.16), pathG, 0, 0.03, z, { rx: -Math.PI / 2, cast: false, receive: false }); mesh(g, new THREE.PlaneGeometry(0.16, 1.2), pathG, ((z / 2) % 2 ? 1.0 : -1.0), 0.03, z, { rx: -Math.PI / 2, cast: false, receive: false }); }
  const rings = [5.6, 6.2, 11].map((r, i) => mesh(g, new THREE.RingGeometry(r, r + 0.12, 64), glow(0xffa83a, { add: true, opacity: i === 2 ? 0.35 : 0.6, side: THREE.DoubleSide }), NPC.x, 0.03, NPC.z, { rx: -Math.PI / 2, cast: false, receive: false }));

  // --- dais with 3 steps ------------------------------------------------------------------
  const stone = std(0xd9b77c, { rough: 0.9, flat: true }), dark = std(0x8a6a40, { rough: 0.9, flat: true });
  [[4.6, 0.4], [3.6, 0.8], [2.6, 1.2]].forEach(([r, h]) => mesh(g, new THREE.CylinderGeometry(r, r + 0.15, h, 12), stone, NPC.x, h / 2, NPC.z));
  colliders.push({ x: NPC.x, z: NPC.z, r: 4.3 });
  const npcLight = new THREE.PointLight(0xffc27a, 9, 16, 1.7); npcLight.position.set(NPC.x, 4.4, NPC.z + 2); g.add(npcLight);

  // --- pylon gate with sealed door ---------------------------------------------------------
  const tex = glyphTexture(256, 512, 4);
  const towerM = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.9, color: 0xe9c58a });
  [-7, 7].forEach(x => { mesh(g, new THREE.CylinderGeometry(2.7, 3.7, 12, 4).rotateY(Math.PI / 4), towerM, x, 6, -19.5, { s: [1.3, 1, 0.9] }); });
  mesh(g, new THREE.BoxGeometry(14, 2.2, 3.4), stone, 0, 11.4, -19.5);
  mesh(g, new THREE.BoxGeometry(4.6, 8.4, 2), std(0x2a1a0e, { rough: 0.7 }), 0, 4.2, -18.9);
  const door = mesh(g, new THREE.PlaneGeometry(3.9, 7.4), new THREE.MeshBasicMaterial({ map: glyphTexture(128, 256, 9, 3, 6, '#ffe08a', '#2a1a0e'), color: 0xffd9a0, fog: false }), 0, 3.9, -17.9, { cast: false, receive: false });
  mesh(g, new THREE.TorusGeometry(1.4, 0.12, 8, 28), glow(0xffb347, { add: true, opacity: 0.9 }), 0, 6.2, -17.85, { cast: false, receive: false });
  colliders.push({ x: -7, z: -19.5, r: 3.8 }, { x: 7, z: -19.5, r: 3.8 });
  // winged sun disc over the door
  mesh(g, new THREE.CylinderGeometry(0.9, 0.9, 0.2, 24), std(0xe6b422, { metal: 0.9, rough: 0.3, emissive: 0xff9d00, ei: 0.6 }), 0, 9.6, -17.7, { rx: Math.PI / 2 });
  [-1, 1].forEach(s => mesh(g, new THREE.BoxGeometry(3.4, 0.25, 0.2), std(0xe6b422, { metal: 0.9, rough: 0.3 }), s * 2.4, 9.6, -17.7, { rz: s * 0.1 }));

  // --- columns ring ---------------------------------------------------------------------------
  const shafts = [], caps = [], bases = [], rubble = [];
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * 6.283 + 0.2, r = 21.5, x = Math.cos(a) * r, z = Math.sin(a) * r;
    if (z < -14 && Math.abs(x) < 10) continue;
    const broken = R() < 0.3, h = broken ? 3 + R() * 3 : 8;
    shafts.push({ x, y: h / 2, z, s: [1, h, 1] }); bases.push({ x, y: 0.4, z }); if (!broken) caps.push({ x, y: h + 0.4, z }); else rubble.push({ x: x + 1.2, y: 0.35, z: z + 0.8, s: [0.9, 0.6, 0.7], ry: R() * 3, color: 0xc29a62 }, { x: x - 0.8, y: 0.25, z: z + 1.4, s: [0.6, 0.4, 0.6], ry: R() * 3, color: 0xb88e56 });
    colliders.push({ x, z, r: 1.1 });
  }
  instanced(g, new THREE.CylinderGeometry(0.8, 0.9, 1, 10), stone, shafts);
  instanced(g, new THREE.BoxGeometry(2.1, 0.8, 2.1), dark, bases);
  instanced(g, new THREE.BoxGeometry(2.4, 0.8, 2.4), dark, caps);
  instanced(g, new THREE.DodecahedronGeometry(1, 0), std(0xffffff, { flat: true }), rubble);

  // --- obelisks ------------------------------------------------------------------------------
  const obeliskTex = glyphTexture(128, 512, 14, 2, 9);
  const obM = new THREE.MeshStandardMaterial({ map: obeliskTex, roughness: 0.85, color: 0xf0cc90 });
  [[-12, -6], [12, -6], [-14, 8], [14, 8]].forEach(([x, z]) => {
    mesh(g, new THREE.CylinderGeometry(0.7, 1.15, 8, 4).rotateY(Math.PI / 4), obM, x, 4.2, z); mesh(g, new THREE.ConeGeometry(0.72, 1.2, 4).rotateY(Math.PI / 4), std(0xe6b422, { metal: 0.9, rough: 0.3, emissive: 0xff9d00, ei: 0.5 }), x, 8.8, z);
    mesh(g, new THREE.BoxGeometry(2.2, 0.5, 2.2), dark, x, 0.25, z); colliders.push({ x, z, r: 1.3 });
  });

  // --- braziers ------------------------------------------------------------------------------
  [[-7, 3, true], [7, 3, true], [-7, -14, false], [7, -14, false], [-15, 15, false], [15, 15, false]].forEach(([x, z, lit]) => {
    mesh(g, new THREE.CylinderGeometry(0.25, 0.4, 1.6, 8), dark, x, 0.8, z); mesh(g, new THREE.CylinderGeometry(0.8, 0.4, 0.5, 12), std(0xb8862b, { metal: 0.8, rough: 0.4 }), x, 1.8, z);
    const f = makeFlame(g, x, 2.0, z, 1.5, lit, 16); updaters.push(f.userData.update); colliders.push({ x, z, r: 0.6 });
  });

  // --- amphorae -------------------------------------------------------------------------------
  const amph = []; const pts = [new THREE.Vector2(0.05, 0), new THREE.Vector2(0.35, 0.1), new THREE.Vector2(0.6, 0.55), new THREE.Vector2(0.45, 1.0), new THREE.Vector2(0.22, 1.2), new THREE.Vector2(0.3, 1.35), new THREE.Vector2(0.3, 1.45)];
  [[-15, -11], [-13.6, -12.2], [-16, -9.4], [16.5, -10], [15, -11.4], [-18, 3], [18, 2], [17, 12], [-17, 13]].forEach(([x, z]) => { amph.push({ x, y: 0, z, ry: R() * 6, s: 0.9 + R() * 0.5, color: [0xb9602f, 0xa34c24, 0xc27442][(R() * 3) | 0] }); colliders.push({ x, z, r: 0.5 }); });
  instanced(g, new THREE.LatheGeometry(pts, 12), std(0xffffff, { rough: 0.8, flat: true }), amph);

  // --- clue decor ------------------------------------------------------------------------------
  const spots = [{ x: -7.5, z: -13.5 }, { x: 11, z: -2.8 }, { x: -11, z: 3.5 }, { x: 10, z: 8.6 }, { x: -3.8, z: 10.5 }];
  const slab = (x, z, lines, ry) => { mesh(g, new THREE.BoxGeometry(2.4, 3, 0.35), dark, x, 1.5, z, { ry }); mesh(g, new THREE.PlaneGeometry(2.0, 2.6), new THREE.MeshStandardMaterial({ map: textSlab(lines, 256, 340), emissive: 0xffa010, emissiveIntensity: 0.15, roughness: 0.8 }), x + Math.sin(ry) * 0.2, 1.5, z + Math.cos(ry) * 0.2, { ry, cast: false }); colliders.push({ x, z, r: 1.2 }); };
  slab(spots[0].x, spots[0].z - 0.6, ['2 × ? + 6', '= 20'], 0); spots[0].y = 4.2;
  { const s = spots[1]; mesh(g, new THREE.BoxGeometry(1.2, 0.5, 1.2), dark, s.x + 1.8, 0.25, s.z); s.y = 2.4; }
  slab(spots[2].x, spots[2].z, ['2 · 4 · 8', '16 · ?'], Math.PI / 2 * 0.6); spots[2].y = 4.2;
  { const s = spots[3]; // giant sand-clock
    mesh(g, new THREE.CylinderGeometry(0.9, 1.1, 0.3, 12), std(0xb8862b, { metal: 0.8, rough: 0.4 }), s.x, 0.15, s.z); mesh(g, new THREE.CylinderGeometry(0.9, 1.1, 0.3, 12), std(0xb8862b, { metal: 0.8, rough: 0.4 }), s.x, 3.35, s.z);
    mesh(g, new THREE.ConeGeometry(0.85, 1.5, 14), std(0xbfe8ff, { opacity: 0.45, rough: 0.05 }), s.x, 2.45, s.z, { rx: Math.PI, cast: false }); mesh(g, new THREE.ConeGeometry(0.85, 1.5, 14), std(0xbfe8ff, { opacity: 0.45, rough: 0.05 }), s.x, 0.95, s.z, { cast: false });
    mesh(g, new THREE.ConeGeometry(0.6, 0.9, 14), std(0xffc65a, { emissive: 0xff9d00, ei: 0.5 }), s.x, 0.6, s.z, { cast: false });
    [[1, 1], [-1, 1], [1, -1], [-1, -1]].forEach(([a, b]) => mesh(g, new THREE.CylinderGeometry(0.06, 0.06, 3.2, 6), std(0xb8862b, { metal: 0.8 }), s.x + a * 0.85, 1.75, s.z + b * 0.85)); colliders.push({ x: s.x, z: s.z, r: 1.2 }); s.y = 5.0; }
  slab(spots[4].x, spots[4].z, ['1+8 · 2+7', '3+6 · 4+5'], -0.3); spots[4].y = 4.2;

  // gems
  const gems = [{ x: 17.4, z: -7, y: 0.8 }, { x: -14.8, z: -11.2, y: 0.8 }, { x: 3.4, z: -11.4, y: 1.4 }, { x: -18.4, z: 9, y: 0.8 }];

  // dust & motes
  const dust = makeField(g, { count: q.mobile ? 60 : 140, center: new THREE.Vector3(0, 0, 0), radius: 24, height: 7, y0: 0.4, color: 0xffd9a0, size: 0.16, mode: 'drift', opacity: 0.6 }); updaters.push(dust.userData.update);
  const motes = makeField(g, { count: 40, center: new THREE.Vector3(NPC.x, 0, NPC.z), radius: 5, height: 5, y0: 1, color: 0xffc24a, size: 0.28, mode: 'rise' }); updaters.push(motes.userData.update);

  const chests = [-70, -35, 0, 35, 70].map(deg => { const a = deg * Math.PI / 180, x = NPC.x + Math.sin(a) * 6.4, z = NPC.z - Math.cos(a) * 3.6; return { x, z, y: 0, ry: Math.atan2(NPC.x - x, NPC.z - z) }; });
  const grand = { x: 0, z: NPC.z + 6.8, y: 0, ry: Math.PI };
  const props = [-6.2, -2.2, 2.2, 6.2].map(x => ({ x, z: NPC.z + 5.4 + Math.abs(x) * 0.1, y: 0 }));

  updaters.push((t) => { rings.forEach((r, i) => { r.rotation.z = t * (i % 2 ? -0.1 : 0.14); r.material.opacity = (i === 2 ? 0.35 : 0.55) + Math.sin(t * 1.6 + i) * 0.12; }); npcLight.intensity = 9 + Math.sin(t * 2) * 1.2; });

  return {
    group: g, groundY, bounds: { kind: 'circle', r: 22 }, colliders, spawn: { x: 0, z: 18, ry: Math.PI },
    npc: { x: NPC.x, z: NPC.z, y: 1.2, ry: 0 }, spots, gems, chests, grand, props, clueColor: 0xffd36a, accent: 0xffb347, theme: 'temple',
    menuRadius: 18, menuHeight: 7,
    update: (t, dt) => updaters.forEach(u => u(t, dt))
  };
}
