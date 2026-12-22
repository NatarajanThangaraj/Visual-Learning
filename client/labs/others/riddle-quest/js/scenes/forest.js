// Level 1 — Mystery Forest: moonlit glade with pines, glowing mushrooms, pond, campfire and fireflies.
import * as THREE from 'three';
import { rng, smoothstep, fbm, std, glow, mesh, instanced, makeSky, canvasTex, makeFlame, dotTexture } from './common.js';
import { makeField } from '../effects.js';

const pathX = (z) => Math.sin(z * 0.22) * 3.2;
const NPC = { x: 0, z: -7 };
const POND = { x: -11, z: -2, r: 4.3 };

export function buildForest(scene, q) {
  const R = rng(11);
  const g = new THREE.Group(); scene.add(g);
  const updaters = [];
  const colliders = [];

  const groundY = (x, z) => {
    const r = Math.hypot(x, z);
    const amp = smoothstep(9, 26, r);
    const hills = (Math.sin(x * 0.17) * Math.cos(z * 0.13) * 0.7 + Math.sin(x * 0.41 + z * 0.37) * 0.25) * amp * 1.5;
    return hills + smoothstep(26, 48, r) * 5;
  };

  scene.background = new THREE.Color(0x0b1626);
  scene.fog = new THREE.Fog(0x0d1b2c, 16, 78);
  makeSky(g, 0x040818, 0x142a46, 0x0a1422, { stars: 900 });

  // --- lights ----------------------------------------------------------------------
  const hemi = new THREE.HemisphereLight(0x5f86c4, 0x1b2c1d, 1.05); g.add(hemi);
  const moon = new THREE.DirectionalLight(0xa9c2ff, 2.1);
  moon.position.set(-26, 40, -18); moon.castShadow = q.shadows;
  moon.shadow.mapSize.setScalar(q.shadowSize); const sc = moon.shadow.camera; sc.left = -34; sc.right = 34; sc.top = 34; sc.bottom = -34; sc.near = 5; sc.far = 120;
  moon.shadow.bias = -0.0006; moon.shadow.normalBias = 0.04;
  g.add(moon); g.add(moon.target);
  // glowing moon in sky
  const moonSpr = new THREE.Sprite(new THREE.SpriteMaterial({ map: dotTexture(), color: 0xcfe0ff, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, fog: false }));
  moonSpr.position.set(-70, 85, -60); moonSpr.scale.setScalar(70); g.add(moonSpr);
  mesh(g, new THREE.SphereGeometry(5, 24, 16), new THREE.MeshBasicMaterial({ color: 0xf4f8ff, fog: false }), -70, 85, -60, { cast: false, receive: false });

  // --- ground (vertex-coloured, with a dirt path & clearing) ------------------------
  {
    const geo = new THREE.PlaneGeometry(150, 150, 100, 100); geo.rotateX(-Math.PI / 2);
    const p = geo.attributes.position, col = new Float32Array(p.count * 3), c = new THREE.Color();
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), z = p.getZ(i); p.setY(i, groundY(x, z));
      const n = fbm(x * 0.12, z * 0.12);
      c.setRGB(0.07 + n * 0.08, 0.2 + n * 0.2, 0.1 + n * 0.09);
      const dPath = z > -5 ? Math.abs(x - pathX(z)) : 99;
      const dClear = Math.hypot(x - NPC.x, z - (NPC.z + 1));
      const dirt = Math.max(1 - smoothstep(1.2, 2.3, dPath), 1 - smoothstep(5, 8.5, dClear));
      c.lerp(new THREE.Color(0.32 + n * 0.12, 0.23 + n * 0.08, 0.14), dirt * 0.9);
      col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b;
    }
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3)); geo.computeVertexNormals();
    const ground = new THREE.Mesh(geo, std(0xffffff, { vertexColors: true, rough: 1 })); ground.receiveShadow = true; g.add(ground);
  }

  // helper that rejects spots near gameplay features
  const spots = [
    { x: 6.5, z: 8 }, { x: -7, z: 3.5 }, { x: 9.5, z: -6 }, { x: -5, z: 8 }, { x: 11, z: 2 }
  ];
  const gemPos = [{ x: 14, z: 9 }, { x: -15.5, z: -8 }, { x: -16, z: 5 }, { x: 4, z: -16.5 }];
  const keepClear = (x, z, pad = 0) => {
    if (z > -6 && Math.abs(x - pathX(z)) < 3 + pad) return false;
    if (Math.hypot(x - NPC.x, z - NPC.z) < 11 + pad) return false;
    if (Math.hypot(x - POND.x, z - POND.z) < POND.r + 1.5 + pad) return false;
    if (Math.hypot(x - 6, z + 3.5) < 3 + pad) return false;
    if (Math.hypot(x, z - 17) < 4 + pad) return false;
    for (const s of spots) if (Math.hypot(x - s.x, z - s.z) < 3 + pad) return false;
    for (const s of gemPos) if (Math.hypot(x - s.x, z - s.z) < 2.2 + pad) return false;
    return true;
  };

  // --- trees (instanced) ------------------------------------------------------------
  const pines = [], rounds = [];
  const nPine = q.mobile ? 110 : 170, nRound = q.mobile ? 26 : 44;
  for (let i = 0, tries = 0; (pines.length < nPine || rounds.length < nRound) && tries < 6000; tries++) {
    const a = R() * Math.PI * 2, r = 9 + Math.sqrt(R()) * 52;
    const x = Math.cos(a) * r, z = Math.sin(a) * r;
    const inRing = r > 24; // beyond the playable area: dense forest wall
    if (!inRing && !keepClear(x, z, 0.5)) continue;
    if (!inRing && R() < 0.35) continue;
    const s = 0.8 + R() * 1.1;
    const y = groundY(x, z);
    if (pines.length < nPine && R() < 0.78) pines.push({ x, y, z, s, ry: R() * 6, tint: R() });
    else if (rounds.length < nRound) rounds.push({ x, y, z, s: s * 0.95, ry: R() * 6, tint: R() });
    if (r < 28) colliders.push({ x, z, r: 0.55 * s });
  }
  const trunkM = std(0x4a3222, { flat: true }), pineM = std(0xffffff, { flat: true, rough: 0.9 }), roundM = std(0xffffff, { flat: true, rough: 0.9 });
  const pcol = [0x1d5a3a, 0x16503a, 0x24654a, 0x1a4a45];
  const layer = (rad, h, yy, tint) => pines.map(t => ({ x: t.x, y: t.y + yy * t.s, z: t.z, ry: t.ry, s: [t.s, t.s, t.s], color: new THREE.Color(pcol[(t.tint * 4) | 0]).offsetHSL(0, 0, tint) }));
  instanced(g, new THREE.CylinderGeometry(0.16, 0.28, 1.8, 7), trunkM, pines.map(t => ({ x: t.x, y: t.y + 0.9 * t.s, z: t.z, s: [t.s, t.s, t.s] })));
  instanced(g, new THREE.ConeGeometry(1.5, 2.6, 8), pineM, layer(1.5, 2.6, 2.2, 0));
  instanced(g, new THREE.ConeGeometry(1.15, 2.2, 8), pineM, layer(1.15, 2.2, 3.5, 0.03));
  instanced(g, new THREE.ConeGeometry(0.8, 1.8, 8), pineM, layer(0.8, 1.8, 4.6, 0.06));
  const rcol = [0x2c6e49, 0x3a7d44, 0x1f5f5b, 0x4b8a3e];
  instanced(g, new THREE.CylinderGeometry(0.2, 0.34, 2.4, 7), trunkM, rounds.map(t => ({ x: t.x, y: t.y + 1.2 * t.s, z: t.z, s: [t.s, t.s, t.s] })));
  instanced(g, new THREE.IcosahedronGeometry(1.5, 1), roundM, rounds.map(t => ({ x: t.x, y: t.y + 3.2 * t.s, z: t.z, ry: t.ry, s: [t.s * 1.1, t.s * 0.95, t.s * 1.1], color: rcol[(t.tint * 4) | 0] })));
  instanced(g, new THREE.IcosahedronGeometry(1.0, 1), roundM, rounds.map(t => ({ x: t.x + 0.9 * t.s, y: t.y + 2.6 * t.s, z: t.z + 0.5 * t.s, ry: t.ry, s: [t.s, t.s * 0.9, t.s], color: new THREE.Color(rcol[(t.tint * 4) | 0]).offsetHSL(0, 0, 0.04) })));

  // --- rocks ------------------------------------------------------------------------
  const rocks = [];
  for (let i = 0, tries = 0; i < 46 && tries < 800; tries++) {
    const a = R() * 6.28, r = 6 + R() * 26, x = Math.cos(a) * r, z = Math.sin(a) * r;
    if (!keepClear(x, z, 0)) continue;
    const s = 0.4 + R() * 1.3; i++;
    rocks.push({ x, y: groundY(x, z) + s * 0.2, z, ry: R() * 6, s: [s * 1.2, s * 0.75, s], color: new THREE.Color().setHSL(0.35 + R() * 0.1, 0.08, 0.3 + R() * 0.15) });
    if (s > 0.9) colliders.push({ x, z, r: s * 0.95 });
  }
  instanced(g, new THREE.DodecahedronGeometry(1, 0), std(0xffffff, { flat: true, rough: 0.95 }), rocks);

  // --- grass tufts & flowers --------------------------------------------------------
  const tufts = [], flowers = [];
  for (let i = 0; i < (q.mobile ? 500 : 1100); i++) {
    const a = R() * 6.28, r = Math.sqrt(R()) * 34, x = Math.cos(a) * r, z = Math.sin(a) * r;
    if (z > -6 && Math.abs(x - pathX(z)) < 1.6) continue;
    if (Math.hypot(x - POND.x, z - POND.z) < POND.r) continue;
    const s = 0.6 + R() * 1.1;
    tufts.push({ x, y: groundY(x, z) + 0.2 * s, z, ry: R() * 6, rz: (R() - 0.5) * 0.3, s: [1, s, 1], color: new THREE.Color().setHSL(0.28 + R() * 0.08, 0.5, 0.18 + R() * 0.14) });
    if (i % 6 === 0) flowers.push({ x: x + 0.1, y: groundY(x, z) + 0.45 * s, z, s: 0.5 + R() * 0.5, color: [0xff9ec4, 0xfff09e, 0xb9a6ff, 0x9ee7ff][(R() * 4) | 0] });
  }
  instanced(g, new THREE.ConeGeometry(0.08, 0.55, 3), std(0xffffff, { rough: 1 }), tufts, { cast: false });
  instanced(g, new THREE.SphereGeometry(0.07, 6, 5), new THREE.MeshBasicMaterial({ color: 0xffffff }), flowers, { cast: false, receive: false });

  // --- glowing mushrooms ------------------------------------------------------------
  const caps = [], stems = [];
  const mushAt = (cx, cz, n, big = 1) => { for (let i = 0; i < n; i++) { const a = R() * 6.28, d = R() * 1.1 * big, x = cx + Math.cos(a) * d, z = cz + Math.sin(a) * d, s = (0.35 + R() * 0.5) * big, y = groundY(x, z); stems.push({ x, y: y + 0.25 * s * 2, z, s: [s * 0.9, s * 2, s * 0.9] }); caps.push({ x, y: y + 0.5 * s * 2, z, s: [s * 1.5, s * 1.1, s * 1.5], color: [0x3ff2e0, 0xff6ad5, 0x9dff6a, 0x6ab8ff][(R() * 4) | 0] }); } };
  for (let i = 0; i < 16; i++) { const a = R() * 6.28, r = 8 + R() * 14, x = Math.cos(a) * r, z = Math.sin(a) * r; if (keepClear(x, z, -1)) mushAt(x, z, 3 + (R() * 3 | 0)); }
  mushAt(spots[1].x, spots[1].z, 9, 1.8);
  instanced(g, new THREE.CylinderGeometry(0.1, 0.13, 0.5, 6), std(0xe8e0cf), stems, { cast: false });
  instanced(g, new THREE.SphereGeometry(0.5, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xffffff }), caps, { cast: false, receive: false });

  // --- pond -------------------------------------------------------------------------
  const pondY = groundY(POND.x, POND.z) - 0.02;
  const water = mesh(g, new THREE.CircleGeometry(POND.r, 40), std(0x1a4d6a, { rough: 0.08, metal: 0.55, emissive: 0x0b3350, ei: 0.8, opacity: 0.92 }), POND.x, pondY + 0.12, POND.z, { rx: -Math.PI / 2, cast: false });
  const rings = [0, 1, 2].map(i => { const m = mesh(g, new THREE.RingGeometry(0.9, 1, 40), glow(0x9fe8ff, { add: true, opacity: 0.35, side: THREE.DoubleSide }), POND.x + (i - 1) * 1.2, pondY + 0.16, POND.z + (i % 2) * 1.0, { rx: -Math.PI / 2, cast: false, receive: false }); return m; });
  const rimRocks = []; for (let i = 0; i < 18; i++) { const a = i / 18 * 6.28 + R() * 0.2, s = 0.35 + R() * 0.5; rimRocks.push({ x: POND.x + Math.cos(a) * (POND.r + 0.1), z: POND.z + Math.sin(a) * (POND.r + 0.1), y: pondY + 0.1, s: [s * 1.3, s * 0.7, s], ry: R() * 6, color: 0x55655e }); }
  instanced(g, new THREE.DodecahedronGeometry(1, 0), std(0xffffff, { flat: true }), rimRocks);
  const pads = []; for (let i = 0; i < 7; i++) { const a = R() * 6.28, d = R() * (POND.r - 1); pads.push({ x: POND.x + Math.cos(a) * d, y: pondY + 0.15, z: POND.z + Math.sin(a) * d, s: [0.4 + R() * 0.3, 1, 0.4 + R() * 0.3], color: 0x2f8f4e }); }
  instanced(g, new THREE.CylinderGeometry(1, 1, 0.03, 10), std(0xffffff), pads, { cast: false });
  const reeds = []; for (let i = 0; i < 40; i++) { const a = R() * 6.28, d = POND.r + 0.2 + R() * 1.0; reeds.push({ x: POND.x + Math.cos(a) * d, y: pondY + 0.6, z: POND.z + Math.sin(a) * d, s: [1, 0.8 + R() * 1.2, 1], rz: (R() - 0.5) * 0.3, color: 0x5d8f3d }); }
  instanced(g, new THREE.ConeGeometry(0.05, 1.4, 4), std(0xffffff), reeds, { cast: false });
  colliders.push({ x: POND.x, z: POND.z, r: POND.r - 0.4 });

  // --- NPC perch: huge stump with glowing rune ring ---------------------------------
  const perchY = groundY(NPC.x, NPC.z);
  mesh(g, new THREE.CylinderGeometry(1.15, 1.5, 1.1, 14), std(0x5a3d26, { flat: true }), NPC.x, perchY + 0.55, NPC.z);
  const topTex = ringTexture('#7a5230', '#4a2f1a');
  mesh(g, new THREE.CircleGeometry(1.12, 28), new THREE.MeshStandardMaterial({ map: topTex, roughness: 0.9 }), NPC.x, perchY + 1.11, NPC.z, { rx: -Math.PI / 2, cast: false });
  for (let i = 0; i < 5; i++) { const a = i / 5 * 6.28, root = mesh(g, new THREE.ConeGeometry(0.35, 1.8, 6), std(0x4a3222, { flat: true }), NPC.x + Math.cos(a) * 1.5, perchY + 0.1, NPC.z + Math.sin(a) * 1.5, { rz: Math.cos(a) * 1.2, rx: -Math.sin(a) * 1.2 }); }
  colliders.push({ x: NPC.x, z: NPC.z, r: 1.7 });
  const runeRing = mesh(g, new THREE.RingGeometry(2.3, 2.5, 48), glow(0x6fffe0, { add: true, opacity: 0.55, side: THREE.DoubleSide }), NPC.x, perchY + 0.08, NPC.z, { rx: -Math.PI / 2, cast: false, receive: false });
  const runeRing2 = mesh(g, new THREE.RingGeometry(3.0, 3.06, 48), glow(0x6fffe0, { add: true, opacity: 0.3, side: THREE.DoubleSide }), NPC.x, perchY + 0.09, NPC.z, { rx: -Math.PI / 2, cast: false, receive: false });
  const npcLight = new THREE.PointLight(0x7ffff0, 6, 14, 1.8); npcLight.position.set(NPC.x, perchY + 3.4, NPC.z + 1.5); g.add(npcLight);

  // --- path stones ------------------------------------------------------------------
  const stones = []; for (let z = 22; z > -4; z -= 0.9) { const x = pathX(z) + (R() - 0.5) * 2.0; stones.push({ x, y: groundY(x, z) + 0.03, z, s: [0.25 + R() * 0.25, 0.12, 0.2 + R() * 0.2], ry: R() * 6, color: new THREE.Color().setHSL(0.1, 0.08, 0.35 + R() * 0.15) }); }
  instanced(g, new THREE.DodecahedronGeometry(1, 0), std(0xffffff, { flat: true }), stones, { cast: false });

  // --- lantern posts ----------------------------------------------------------------
  [[14, 1], [8.5, -1], [3, 1]].forEach(([z, side], i) => {
    const x = pathX(z) + side * 2.5, y = groundY(x, z);
    mesh(g, new THREE.CylinderGeometry(0.06, 0.08, 2.4, 6), std(0x3a2a1c), x, y + 1.2, z);
    mesh(g, new THREE.BoxGeometry(0.5, 0.05, 0.05), std(0x3a2a1c), x - side * 0.2, y + 2.35, z);
    mesh(g, new THREE.BoxGeometry(0.26, 0.34, 0.26), new THREE.MeshBasicMaterial({ color: 0xffc468 }), x - side * 0.4, y + 2.1, z, { cast: false });
    const spr = new THREE.Sprite(new THREE.SpriteMaterial({ map: dotTexture(), color: 0xffb347, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, opacity: 0.8 })); spr.position.set(x - side * 0.4, y + 2.1, z); spr.scale.setScalar(2.4); g.add(spr);
    if (i !== 1) { const pl = new THREE.PointLight(0xffb060, 7, 13, 1.7); pl.position.set(x - side * 0.4, y + 2.0, z); g.add(pl); }
    colliders.push({ x, z, r: 0.2 });
  });

  // --- welcome sign -----------------------------------------------------------------
  {
    const x = pathX(19) + 5.8, z = 19, y = groundY(x, z);
    mesh(g, new THREE.CylinderGeometry(0.07, 0.09, 1.9, 6), std(0x3a2a1c), x, y + 0.95, z);
    const tex = canvasTex(256, 128, (c, w, h) => { c.fillStyle = '#6b4a2b'; c.fillRect(0, 0, w, h); c.strokeStyle = '#3a2a1c'; c.lineWidth = 8; c.strokeRect(4, 4, w - 8, h - 8); c.fillStyle = '#ffe9b0'; c.font = 'bold 32px serif'; c.textAlign = 'center'; c.fillText('RIDDLE GLADE', w / 2, 56); c.font = '24px serif'; c.fillText('this way  →', w / 2, 94); });
    mesh(g, new THREE.BoxGeometry(1.5, 0.75, 0.08), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.9 }), x, y + 1.75, z, { ry: Math.PI + 0.35 });
    colliders.push({ x, z, r: 0.25 });
  }

  // --- campfire ---------------------------------------------------------------------
  const FIRE = { x: 6, z: -3.5 }, fy = groundY(FIRE.x, FIRE.z);
  for (let i = 0; i < 3; i++) mesh(g, new THREE.CylinderGeometry(0.1, 0.12, 1.3, 6), std(0x3a2414), FIRE.x, fy + 0.15, FIRE.z, { rz: Math.PI / 2 - 0.2, ry: i * 2.1 });
  for (let i = 0; i < 9; i++) { const a = i / 9 * 6.28; mesh(g, new THREE.DodecahedronGeometry(0.28, 0), std(0x6c716f, { flat: true }), FIRE.x + Math.cos(a) * 0.95, fy + 0.15, FIRE.z + Math.sin(a) * 0.95); }
  const flame = makeFlame(g, FIRE.x, fy + 0.2, FIRE.z, 1.3, true, 16); updaters.push(flame.userData.update);
  colliders.push({ x: FIRE.x, z: FIRE.z, r: 1.2 });
  const embers = makeField(g, { count: 30, center: new THREE.Vector3(FIRE.x, 0, FIRE.z), radius: 0.7, height: 4, y0: fy + 0.5, color: 0xffa040, size: 0.18, mode: 'rise' }); updaters.push(embers.userData.update);
  // log bench
  mesh(g, new THREE.CylinderGeometry(0.35, 0.35, 2.4, 8), std(0x5a3d26, { flat: true }), FIRE.x + 2.6, fy + 0.35, FIRE.z + 1.0, { rz: Math.PI / 2, ry: 0.6 });
  colliders.push({ x: FIRE.x + 2.6, z: FIRE.z + 1.0, r: 1.0 });

  // --- clue decor ---------------------------------------------------------------------
  // 0: tree stump with rings
  { const s = spots[0], y = groundY(s.x, s.z); mesh(g, new THREE.CylinderGeometry(0.85, 1.05, 0.8, 14), std(0x5a3d26, { flat: true }), s.x, y + 0.4, s.z); mesh(g, new THREE.CircleGeometry(0.85, 28), new THREE.MeshStandardMaterial({ map: ringTexture('#c99a5e', '#8a5a2e'), roughness: 0.85 }), s.x, y + 0.805, s.z, { rx: -Math.PI / 2, cast: false }); colliders.push({ x: s.x, z: s.z, r: 1 }); s.y = y + 1.9; }
  // 1: glowing mushrooms by pond (decor already placed)
  { const s = spots[1]; s.y = groundY(s.x, s.z) + 1.9; }
  // 2: half-melted candle on rock
  { const s = spots[2], y = groundY(s.x, s.z); mesh(g, new THREE.DodecahedronGeometry(0.9, 0), std(0x6b7a6f, { flat: true }), s.x, y + 0.35, s.z, { s: [1.2, 0.7, 1] }); mesh(g, new THREE.CylinderGeometry(0.2, 0.3, 0.1, 12), std(0xf2ead3), s.x, y + 0.95, s.z); mesh(g, new THREE.CylinderGeometry(0.08, 0.1, 0.25, 10), std(0xf2ead3), s.x, y + 1.1, s.z); mesh(g, new THREE.CylinderGeometry(0.01, 0.01, 0.07, 5), std(0x111111), s.x, y + 1.27, s.z); colliders.push({ x: s.x, z: s.z, r: 1.1 }); s.y = y + 2.2; }
  // 3: rune slab
  { const s = spots[3], y = groundY(s.x, s.z); mesh(g, new THREE.CylinderGeometry(1.3, 1.4, 0.2, 6), std(0x6f7a80, { flat: true }), s.x, y + 0.1, s.z); const t = canvasTex(128, 128, (c, w, h) => { c.clearRect(0, 0, w, h); c.strokeStyle = '#7ffcff'; c.lineWidth = 6; c.beginPath(); c.arc(64, 64, 48, 0, 7); c.stroke(); c.beginPath(); c.moveTo(64, 28); c.lineTo(94, 80); c.lineTo(34, 80); c.closePath(); c.stroke(); c.beginPath(); c.arc(64, 62, 8, 0, 7); c.stroke(); }); mesh(g, new THREE.CircleGeometry(1.15, 6), glow(0xffffff, { add: true, opacity: 0.9, map: t, side: THREE.DoubleSide }), s.x, y + 0.215, s.z, { rx: -Math.PI / 2, cast: false, receive: false }); s.y = y + 1.8; }
  // 4: mirror on mossy rock
  { const s = spots[4], y = groundY(s.x, s.z); mesh(g, new THREE.DodecahedronGeometry(1.1, 0), std(0x4a6a52, { flat: true }), s.x, y + 0.5, s.z, { s: [1.1, 0.8, 1] }); const m = mesh(g, new THREE.CircleGeometry(0.42, 24), std(0xe9f6ff, { metal: 1, rough: 0.05, emissive: 0x7fd0ff, ei: 0.6 }), s.x - 0.15, y + 1.15, s.z + 0.7, { ry: -0.3, rx: -0.3, cast: false }); mesh(g, new THREE.TorusGeometry(0.42, 0.04, 8, 24), std(0xc9a23a, { metal: 0.9 }), s.x - 0.15, y + 1.15, s.z + 0.7, { ry: -0.3, rx: -0.3 }); colliders.push({ x: s.x, z: s.z, r: 1.1 }); s.y = y + 2.4; }

  // hidden-gem hiding spots
  { const p = gemPos[0], y = groundY(p.x, p.z); mesh(g, new THREE.DodecahedronGeometry(1.8, 0), std(0x58645f, { flat: true }), p.x + 1.4, y + 0.9, p.z + 0.4, { s: [1.2, 1, 1] }); colliders.push({ x: p.x + 1.4, z: p.z + 0.4, r: 1.9 }); p.y = y + 0.7; }
  { const p = gemPos[1], y = groundY(p.x, p.z); mesh(g, new THREE.CylinderGeometry(0.6, 0.6, 3, 10, 1, true), std(0x4a3222, { side: THREE.DoubleSide }), p.x, y + 0.6, p.z, { rz: Math.PI / 2, ry: 0.4 }); p.y = y + 0.7; }
  { const p = gemPos[2], y = groundY(p.x, p.z); p.y = y + 0.8; }
  { const p = gemPos[3], y = groundY(p.x, p.z); p.y = y + 0.8; }

  // --- fireflies --------------------------------------------------------------------
  const ff = makeField(g, { count: q.mobile ? 50 : 110, center: new THREE.Vector3(0, 0, 2), radius: 24, height: 3.5, y0: 0.4, color: 0xd4ff6a, size: 0.34, mode: 'wander' }); updaters.push(ff.userData.update);
  const ff2 = makeField(g, { count: 30, center: new THREE.Vector3(POND.x, 0, POND.z), radius: 5, height: 2, y0: 0.5, color: 0x6affea, size: 0.3, mode: 'wander' }); updaters.push(ff2.userData.update);

  // --- chest/prop layout ----------------------------------------------------------------
  const chests = [-70, -35, 0, 35, 70].map(deg => { const a = deg * Math.PI / 180, x = NPC.x + Math.sin(a) * 6.8, z = NPC.z - Math.cos(a) * 5.2; return { x, z, y: groundY(x, z), ry: Math.atan2(NPC.x - x, NPC.z - z) }; });
  const grand = { x: NPC.x, z: NPC.z + 6.2, y: groundY(NPC.x, NPC.z + 6.2), ry: Math.PI };
  const props = [-6.2, -2.2, 2.2, 6.2].map(x => ({ x: NPC.x + x, z: NPC.z + 4.2 + Math.abs(x) * 0.12, y: groundY(NPC.x + x, NPC.z + 4.2) }));

  updaters.push((t) => {
    rings.forEach((r, i) => { const k = ((t * 0.4 + i / 3) % 1); r.scale.setScalar(0.4 + k * 2.4); r.material.opacity = 0.35 * (1 - k); r.position.x = POND.x + Math.sin(i * 2.1) * 1.4; r.position.z = POND.z + Math.cos(i * 1.7) * 1.2; });
    runeRing.rotation.z = t * 0.2; runeRing2.rotation.z = -t * 0.12;
    runeRing.material.opacity = 0.45 + Math.sin(t * 2) * 0.12;
    npcLight.intensity = 6 + Math.sin(t * 1.5) * 0.8;
  });

  return {
    group: g, groundY, bounds: { kind: 'circle', r: 23.5 }, colliders, spawn: { x: 0, z: 17, ry: Math.PI },
    npc: { x: NPC.x, z: NPC.z, y: perchY + 1.1, ry: 0 }, spots, gems: gemPos, chests, grand, props,
    propHeight: 0, clueColor: 0x7ff7e6, accent: 0x6fffe0, theme: 'forest',
    update: (t, dt) => updaters.forEach(u => u(t, dt)), lights: { moon, hemi }
  };
}

function ringTexture(c1, c2) {
  return canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = c1; g.fillRect(0, 0, w, h);
    for (let i = 14; i > 0; i--) { g.strokeStyle = i % 2 ? c2 : c1; g.lineWidth = 5 + (i % 3); g.beginPath(); g.arc(w / 2 + (i % 4), h / 2 - (i % 3), i * 8.4, 0, 7); g.stroke(); }
    g.fillStyle = c2; g.beginPath(); g.arc(w / 2, h / 2, 6, 0, 7); g.fill();
  });
}
