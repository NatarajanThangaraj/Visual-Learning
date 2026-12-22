// Level 4 — Treasure Island: sunset beach with palms, a shipwreck, cliffs, torches, gulls and a shimmering sea.
import * as THREE from 'three';
import { rng, smoothstep, fbm, std, glow, mesh, instanced, makeSky, canvasTex, makeFlame, dotTexture } from './common.js';
import { makeField } from '../effects.js';
import { makeChest } from '../models.js';

const NPC = { x: 0, z: -6 };

export function buildIsland(scene, q) {
  const R = rng(47);
  const g = new THREE.Group(); scene.add(g);
  const updaters = [], colliders = [];

  const groundY = (x, z) => {
    const r = Math.hypot(x, z);
    return -0.8 + 2.4 * smoothstep(26, 8, r) + (fbm(x * 0.15, z * 0.15) - 0.5) * 0.5 * smoothstep(27, 12, r);
  };

  scene.background = new THREE.Color(0xf0a269);
  scene.fog = new THREE.Fog(0xf2a56c, 40, 150);
  makeSky(g, 0x2b3a86, 0xff9a60, 0xffc98a);

  // --- lights ------------------------------------------------------------------------------
  const hemi = new THREE.HemisphereLight(0xffd8b0, 0x2f7f9a, 1.15); g.add(hemi);
  const sun = new THREE.DirectionalLight(0xffa860, 3.4);
  sun.position.set(34, 20, -38); sun.castShadow = q.shadows;
  sun.shadow.mapSize.setScalar(q.shadowSize); const sc = sun.shadow.camera; sc.left = -30; sc.right = 30; sc.top = 30; sc.bottom = -30; sc.near = 5; sc.far = 130;
  sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.05; g.add(sun); g.add(sun.target);
  const sunSpr = new THREE.Sprite(new THREE.SpriteMaterial({ map: dotTexture(), color: 0xffd09a, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, fog: false }));
  sunSpr.position.set(68, 30, -110); sunSpr.scale.setScalar(120); g.add(sunSpr);
  mesh(g, new THREE.SphereGeometry(9, 24, 16), new THREE.MeshBasicMaterial({ color: 0xfff0c8, fog: false }), 68, 30, -110, { cast: false, receive: false });

  // --- terrain --------------------------------------------------------------------------------
  {
    const geo = new THREE.PlaneGeometry(86, 86, 110, 110); geo.rotateX(-Math.PI / 2);
    const p = geo.attributes.position, col = new Float32Array(p.count * 3), c = new THREE.Color();
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), z = p.getZ(i), y = groundY(x, z); p.setY(i, y);
      const n = fbm(x * 0.25, z * 0.25);
      if (y < 0.05) c.setRGB(0.55 + n * 0.1, 0.5 + n * 0.1, 0.36); else if (y < 0.5) c.setRGB(0.78 + n * 0.08, 0.66 + n * 0.08, 0.44 + n * 0.05); else c.setRGB(0.9 - n * 0.05, 0.78 - n * 0.04, 0.55);
      const grass = smoothstep(0.7, 1.3, y + (n - 0.5) * 0.8); c.lerp(new THREE.Color(0.2 + n * 0.08, 0.5 + n * 0.1, 0.2), grass * 0.9);
      col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b;
    }
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3)); geo.computeVertexNormals();
    const terrain = new THREE.Mesh(geo, std(0xffffff, { vertexColors: true, rough: 1 })); terrain.receiveShadow = true; g.add(terrain);
  }

  // --- sea (animated) -------------------------------------------------------------------------------
  const seaGeo = new THREE.PlaneGeometry(90, 90, 72, 72); seaGeo.rotateX(-Math.PI / 2);
  const sp = seaGeo.attributes.position, seaBase = new Float32Array(sp.array), seaCol = new Float32Array(sp.count * 3), cc = new THREE.Color();
  for (let i = 0; i < sp.count; i++) { const d = smoothstep(0.3, -2.5, groundY(sp.getX(i), sp.getZ(i))); cc.setRGB(0.25 - d * 0.18, 0.78 - d * 0.35, 0.82 - d * 0.2); seaCol[i * 3] = cc.r; seaCol[i * 3 + 1] = cc.g; seaCol[i * 3 + 2] = cc.b; }
  seaGeo.setAttribute('color', new THREE.BufferAttribute(seaCol, 3));
  const sea = new THREE.Mesh(seaGeo, std(0xffffff, { vertexColors: true, rough: 0.12, metal: 0.25, opacity: 0.88, emissive: 0x0a4a62, ei: 0.5 })); sea.position.y = 0.02; sea.receiveShadow = true; g.add(sea);
  mesh(g, new THREE.PlaneGeometry(700, 700), std(0x1b6f8c, { rough: 0.3, emissive: 0x0a3a50, ei: 0.5 }), 0, -0.3, 0, { rx: -Math.PI / 2, cast: false });
  const foam = [0, 1].map(i => mesh(g, new THREE.RingGeometry(18.4, 19.1, 80), glow(0xffffff, { add: true, opacity: 0.25, side: THREE.DoubleSide }), 0, 0.12, 0, { rx: -Math.PI / 2, cast: false, receive: false }));
  updaters.push((t) => {
    const a = sp.array;
    for (let i = 0; i < sp.count; i++) { const x = seaBase[i * 3], z = seaBase[i * 3 + 2]; a[i * 3 + 1] = Math.sin(x * 0.35 + t * 1.4) * 0.11 + Math.sin(z * 0.28 + t * 1.1) * 0.09 + Math.sin((x + z) * 0.2 + t * 0.8) * 0.07; }
    sp.needsUpdate = true;
    foam.forEach((f, i) => { const k = (t * 0.25 + i * 0.5) % 1; f.scale.setScalar(1 + k * 0.05); f.material.opacity = 0.28 * Math.sin(k * Math.PI); });
  });

  const spots = [{ x: 12.2, z: 5.4 }, { x: -9.4, z: 2.2 }, { x: 6.5, z: -9.2 }, { x: -5.5, z: -11.2 }, { x: 10.5, z: -10 }];
  const gemPos = [{ x: 14.4, z: -4.2 }, { x: -4.2, z: 12.2 }, { x: -3.6, z: -1.6 }, { x: -14.5, z: -7 }];
  const keep = (x, z, pad = 0) => {
    if (Math.hypot(x - NPC.x, z - NPC.z) < 5 + pad) return false;
    if (Math.hypot(x, z - 14) < 3.5 + pad) return false;
    for (const s of spots) if (Math.hypot(x - s.x, z - s.z) < 2.6 + pad) return false;
    for (const s of gemPos) if (Math.hypot(x - s.x, z - s.z) < 2 + pad) return false;
    if (Math.hypot(x + 12, z - 4) < 5.5 + pad) return false;
    return true;
  };

  // --- palm trees ------------------------------------------------------------------------------------
  const fronds = [], nuts = [];
  const palmM = std(0x8a6a44, { rough: 1, flat: true });
  for (let i = 0, tries = 0; i < (q.mobile ? 9 : 14) && tries < 400; tries++) {
    const a = R() * 6.28, r = 7 + R() * 9.5, x = Math.cos(a) * r, z = Math.sin(a) * r;
    if (!keep(x, z, 0.5)) continue; i++;
    const y = groundY(x, z), lean = (R() - 0.5) * 2.2, h = 4.2 + R() * 2.0, ang = R() * 6.28;
    const top = new THREE.Vector3(x + Math.cos(ang) * lean, y + h, z + Math.sin(ang) * lean);
    const curve = new THREE.CatmullRomCurve3([new THREE.Vector3(x, y - 0.2, z), new THREE.Vector3(x + Math.cos(ang) * lean * 0.2, y + h * 0.4, z + Math.sin(ang) * lean * 0.2), new THREE.Vector3(x + Math.cos(ang) * lean * 0.65, y + h * 0.75, z + Math.sin(ang) * lean * 0.65), top]);
    const trunk = new THREE.Mesh(new THREE.TubeGeometry(curve, 10, 0.24, 7), palmM); trunk.castShadow = true; g.add(trunk);
    for (let f = 0; f < 9; f++) { const fa = f / 9 * 6.28 + R() * 0.3; fronds.push({ x: top.x, y: top.y - 0.1, z: top.z, ang: fa, up: 0.25 + R() * 0.25, color: new THREE.Color().setHSL(0.27 + R() * 0.05, 0.55, 0.25 + R() * 0.08) }); }
    for (let k = 0; k < 3; k++) nuts.push({ x: top.x + (R() - 0.5) * 0.5, y: top.y - 0.4, z: top.z + (R() - 0.5) * 0.5, s: 0.22 });
    colliders.push({ x, z, r: 0.4 });
  }
  // frond geometry: a drooping leaf lying along +x (instances are rotated about Y to point outward)
  const leaf = new THREE.PlaneGeometry(3.6, 0.9, 6, 1); leaf.rotateX(-Math.PI / 2); leaf.translate(1.8, 0, 0);
  { const p = leaf.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i); p.setZ(i, p.getZ(i) * (1 - x / 4.2)); p.setY(i, -x * x * 0.09 + Math.sin(p.getZ(i) * 6) * 0.03); } leaf.computeVertexNormals(); }
  const leafInst = new THREE.InstancedMesh(leaf, std(0xffffff, { side: THREE.DoubleSide, rough: 0.8 }), fronds.length);
  { const m = new THREE.Matrix4(), qn = new THREE.Quaternion(), e = new THREE.Euler(), pos = new THREE.Vector3(), one = new THREE.Vector3(1, 1, 1);
    fronds.forEach((f, i) => { e.set(0, -f.ang, f.up); qn.setFromEuler(e); pos.set(f.x, f.y, f.z); m.compose(pos, qn, one); leafInst.setMatrixAt(i, m); leafInst.setColorAt(i, f.color); });
    leafInst.instanceMatrix.needsUpdate = true; leafInst.instanceColor.needsUpdate = true; }
  leafInst.castShadow = true; g.add(leafInst);
  instanced(g, new THREE.SphereGeometry(1, 8, 6), std(0x5a3d22), nuts);

  // --- rocks & cliffs ---------------------------------------------------------------------------------
  const cliffs = [];
  for (let i = 0; i < 16; i++) { const a = -2.4 + (i / 15) * 1.6 + (R() - 0.5) * 0.15, r = 24 + R() * 3, s = 2.6 + R() * 2.6; const x = Math.cos(a) * r, z = Math.sin(a) * r * 0.95; cliffs.push({ x: x * 0.95, y: groundY(x, z) + s * 0.4, z, s: [s * 1.1, s * 1.1, s], ry: R() * 6, color: new THREE.Color().setHSL(0.08, 0.2, 0.28 + R() * 0.12) }); colliders.push({ x: x * 0.95, z, r: s * 0.9 }); }
  for (let i = 0; i < 14; i++) { const a = -0.9 + (i / 14) * 2.0 + R() * 0.1, r = 25 + R() * 3, s = 2.4 + R() * 2.4; const x = Math.cos(a) * r, z = -Math.abs(Math.sin(a)) * r - 6; cliffs.push({ x, y: groundY(x, z) + s * 0.45, z, s: [s, s * 1.2, s], ry: R() * 6, color: new THREE.Color().setHSL(0.07, 0.2, 0.3 + R() * 0.1) }); }
  instanced(g, new THREE.DodecahedronGeometry(1, 0), std(0xffffff, { flat: true, rough: 1 }), cliffs);
  const smallRocks = []; for (let i = 0, tries = 0; i < 30 && tries < 300; tries++) { const a = R() * 6.28, r = 6 + R() * 11.5, x = Math.cos(a) * r, z = Math.sin(a) * r; if (!keep(x, z)) continue; i++; const s = 0.3 + R() * 0.9; smallRocks.push({ x, y: groundY(x, z) + s * 0.2, z, s: [s * 1.2, s * 0.7, s], ry: R() * 6, color: new THREE.Color().setHSL(0.09, 0.15, 0.3 + R() * 0.2) }); if (s > 0.8) colliders.push({ x, z, r: s }); }
  instanced(g, new THREE.DodecahedronGeometry(1, 0), std(0xffffff, { flat: true }), smallRocks);
  // grass tufts on the plateau
  const tufts = []; for (let i = 0; i < 300; i++) { const a = R() * 6.28, r = Math.sqrt(R()) * 14, x = Math.cos(a) * r, z = Math.sin(a) * r, y = groundY(x, z); if (y < 1.0) continue; tufts.push({ x, y: y + 0.2, z, ry: R() * 6, s: [1, 0.6 + R() * 1.1, 1], color: new THREE.Color().setHSL(0.24 + R() * 0.06, 0.5, 0.3 + R() * 0.12) }); }
  instanced(g, new THREE.ConeGeometry(0.1, 0.6, 3), std(0xffffff), tufts, { cast: false });

  // --- X marks the spot + NPC mound ------------------------------------------------------------------
  { const y = groundY(NPC.x, NPC.z) + 0.04; const xm = glow(0xb3202f, { opacity: 0.85 }); [0.785, -0.785].forEach(rz => mesh(g, new THREE.PlaneGeometry(4.2, 0.45), xm, NPC.x, y, NPC.z, { rx: -Math.PI / 2, rz, cast: false, receive: false })); }
  colliders.push({ x: NPC.x, z: NPC.z, r: 0.9 });
  const npcLight = new THREE.PointLight(0xffc27a, 5, 11, 1.8); npcLight.position.set(NPC.x, groundY(NPC.x, NPC.z) + 3.5, NPC.z + 1.8); g.add(npcLight);

  // --- tiki torches -----------------------------------------------------------------------------------
  [[-3.6, -2.2, true], [3.6, -2.2, true], [-8, 9, false], [8, 9, false]].forEach(([x, z, lit]) => { const y = groundY(x, z); mesh(g, new THREE.CylinderGeometry(0.07, 0.1, 2.6, 6), std(0x6a4a2a), x, y + 1.3, z); const f = makeFlame(g, x, y + 2.6, z, 0.9, lit, 12); updaters.push(f.userData.update); colliders.push({ x, z, r: 0.2 }); });

  // --- dock --------------------------------------------------------------------------------------------
  { const wood = std(0x8a6038, { rough: 0.9 }); for (let z = 14; z < 27; z += 0.55) mesh(g, new THREE.BoxGeometry(2.6, 0.12, 0.5), wood, 0, 0.55 - (z - 14) * 0.0, z, { ry: (R() - 0.5) * 0.04 }); for (let z = 14.5; z < 27; z += 2.6) [-1.2, 1.2].forEach(x => mesh(g, new THREE.CylinderGeometry(0.1, 0.12, 2.4, 6), std(0x4a3320), x, -0.2, z)); mesh(g, new THREE.BoxGeometry(0.15, 0.8, 0.15), std(0x4a3320), 1.2, 1.0, 26.5); mesh(g, new THREE.SphereGeometry(0.18, 8, 6), glow(0xffd27a, { add: true }), 1.2, 1.5, 26.5, { cast: false, receive: false }); }
  // barrels & crates near NPC
  { const barrel = (x, z) => { const y = groundY(x, z); mesh(g, new THREE.CylinderGeometry(0.5, 0.5, 1.0, 10), std(0x7a4a22), x, y + 0.5, z); [0.2, 0.8].forEach(h => mesh(g, new THREE.CylinderGeometry(0.52, 0.52, 0.06, 10), std(0x2a2a2a, { metal: 0.6 }), x, y + h, z)); colliders.push({ x, z, r: 0.55 }); };
    barrel(-2.6, -7.8); barrel(-3.5, -7.2); barrel(3.2, -8); mesh(g, new THREE.BoxGeometry(1.1, 1.0, 1.1), std(0x9a6a38), 4.2, groundY(4.2, -7.2) + 0.5, -7.2, { ry: 0.4 }); colliders.push({ x: 4.2, z: -7.2, r: 0.8 }); }

  // --- shipwreck ---------------------------------------------------------------------------------------
  { const W = { x: -12.5, z: 5.5 }, y = groundY(W.x, W.z), hull = std(0x94683c, { rough: 0.9, side: THREE.DoubleSide, flat: true });
    const gr = new THREE.Group(); gr.position.set(W.x, y + 0.9, W.z); gr.rotation.set(0, 0.5, 0.18); g.add(gr);
    mesh(gr, new THREE.CylinderGeometry(2.4, 1.5, 9.5, 12, 1, true, Math.PI * 0.5, Math.PI), hull, 0, 0.6, 0, { rz: Math.PI / 2, rx: 0 });
    for (let i = -4; i <= 4; i++) mesh(gr, new THREE.TorusGeometry(2.0 - Math.abs(i) * 0.12, 0.09, 6, 12, Math.PI), std(0x4a3320), i, 0.35, 0, { rz: 0, ry: Math.PI / 2, rx: Math.PI });
    mesh(gr, new THREE.BoxGeometry(8.4, 0.12, 3), std(0x7a5430), 0, 0.2, 0); mesh(gr, new THREE.CylinderGeometry(0.16, 0.2, 7.5, 8), std(0x4a3320), 0.4, 3.8, 0, { rz: 0.12 });
    const flag = canvasTex(256, 192, (c, w, h) => { c.fillStyle = '#17171c'; c.fillRect(0, 0, w, h); c.fillStyle = '#f2efe4'; c.beginPath(); c.arc(w / 2, 78, 40, 0, 7); c.fill(); c.fillRect(w / 2 - 24, 100, 48, 30); c.fillStyle = '#17171c'; [-1, 1].forEach(s => { c.beginPath(); c.arc(w / 2 + s * 15, 76, 10, 0, 7); c.fill(); }); c.fillRect(w / 2 - 10, 100, 4, 12); c.fillRect(w / 2 + 6, 100, 4, 12); c.strokeStyle = '#f2efe4'; c.lineWidth = 12; c.lineCap = 'round'; c.beginPath(); c.moveTo(w / 2 - 70, 150); c.lineTo(w / 2 + 70, 30); c.moveTo(w / 2 + 70, 150); c.lineTo(w / 2 - 70, 30); c.stroke(); });
    const flagM = mesh(gr, new THREE.PlaneGeometry(2.6, 1.95), new THREE.MeshStandardMaterial({ map: flag, side: THREE.DoubleSide, roughness: 1 }), 1.9, 5.6, 0, { cast: true });
    updaters.push((t) => { flagM.rotation.y = Math.sin(t * 2) * 0.15; flagM.position.x = 1.7 + Math.sin(t * 2) * 0.1; });
    colliders.push({ x: W.x + 1.5, z: W.z - 0.5, r: 2.2 }, { x: W.x - 1.8, z: W.z + 0.8, r: 2.2 }, { x: W.x + 4, z: W.z - 1.6, r: 1.6 });
    // spot 1 — map pinned to a board next to the wreck
    const s = spots[1]; mesh(g, new THREE.CylinderGeometry(0.08, 0.08, 2.2, 6), std(0x4a3320), s.x, groundY(s.x, s.z) + 1.1, s.z); mesh(g, new THREE.BoxGeometry(1.8, 1.4, 0.1), std(0x6b4a2b), s.x, groundY(s.x, s.z) + 2.2, s.z, { ry: -0.5 });
    const map = canvasTex(256, 200, (c, w, h) => { c.fillStyle = '#e8d3a0'; c.fillRect(0, 0, w, h); for (let i = 0; i < 400; i++) { c.fillStyle = `rgba(120,80,30,${R() * 0.12})`; c.fillRect(R() * w, R() * h, 3, 3); } c.fillStyle = '#7fb4c8'; c.beginPath(); c.moveTo(0, 130); c.bezierCurveTo(60, 100, 90, 180, 150, 140); c.lineTo(w, 150); c.lineTo(w, h); c.lineTo(0, h); c.fill(); c.fillStyle = '#9a7a40'; c.beginPath(); c.moveTo(40, 80); c.lineTo(75, 30); c.lineTo(105, 85); c.fill(); c.beginPath(); c.moveTo(120, 90); c.lineTo(160, 40); c.lineTo(200, 95); c.fill(); c.fillStyle = '#b3202f'; c.font = 'bold 40px serif'; c.fillText('X', 140, 170); c.fillStyle = '#3a2a14'; c.fillRect(30, 100, 8, 10); c.fillRect(48, 104, 8, 10); c.font = 'italic 16px serif'; c.fillText('Port Town', 22, 126); c.strokeStyle = '#3a2a14'; c.lineWidth = 3; c.strokeRect(4, 4, w - 8, h - 8); });
    mesh(g, new THREE.PlaneGeometry(1.6, 1.25), new THREE.MeshStandardMaterial({ map, roughness: 0.9 }), s.x + Math.sin(-0.5) * 0.08, groundY(s.x, s.z) + 2.2, s.z + Math.cos(-0.5) * 0.08, { ry: -0.5, cast: false }); colliders.push({ x: s.x, z: s.z, r: 0.4 }); s.y = groundY(s.x, s.z) + 3.8; }

  // --- spot 0: footprints in wet sand ---------------------------------------------------------------------
  { const s = spots[0]; const fp = []; for (let i = 0; i < 14; i++) { const t = i / 13, x = s.x + 2.5 - t * 6.5 + (i % 2 ? 0.25 : -0.25), z = s.z + 5 - t * 8.5, y = groundY(x, z) + 0.03; fp.push({ x, y, z, s: [0.18, 1, 0.34], ry: -0.55 + 0.2 }); }
    const ft = instanced(g, new THREE.CircleGeometry(1, 10), new THREE.MeshBasicMaterial({ color: 0x5a4630 }), fp.map(f => ({ ...f, rx: -Math.PI / 2 })), { cast: false, receive: false }); s.y = groundY(s.x, s.z) + 2.1; }
  // --- spot 2: burnt-out campfire -------------------------------------------------------------------------
  { const s = spots[2], y = groundY(s.x, s.z); for (let i = 0; i < 3; i++) mesh(g, new THREE.CylinderGeometry(0.1, 0.12, 1.3, 6), std(0x1f1812), s.x, y + 0.15, s.z, { rz: Math.PI / 2 - 0.15, ry: i * 2.1 }); mesh(g, new THREE.CircleGeometry(1.0, 14), std(0x403a36, { rough: 1 }), s.x, y + 0.04, s.z, { rx: -Math.PI / 2, cast: false }); for (let i = 0; i < 8; i++) { const a = i / 8 * 6.28; mesh(g, new THREE.DodecahedronGeometry(0.25, 0), std(0x6c716f, { flat: true }), s.x + Math.cos(a) * 1.1, y + 0.12, s.z + Math.sin(a) * 1.1); }
    mesh(g, new THREE.CylinderGeometry(0.3, 0.24, 0.4, 10), std(0x7a7a80, { metal: 0.6 }), s.x + 1.8, y + 0.2, s.z + 0.4); mesh(g, new THREE.CircleGeometry(0.27, 10), std(0x3a8fb0, { rough: 0.1, metal: 0.4 }), s.x + 1.8, y + 0.39, s.z + 0.4, { rx: -Math.PI / 2, cast: false }); colliders.push({ x: s.x, z: s.z, r: 1.3 }); s.y = y + 2.4; }
  // --- spot 3: great padlocked chest ---------------------------------------------------------------------------
  { const s = spots[3], y = groundY(s.x, s.z); const big = makeChest(1.9); big.position.set(s.x - 1.8, y, s.z - 1.0); big.rotation.y = 0.5; g.add(big); big.userData.lock.scale.setScalar(1.6); colliders.push({ x: s.x - 1.8, z: s.z - 1.0, r: 1.6 }); s.y = y + 2.7; s.x += 0.8; s.z += 0.2; }
  // --- spot 4: echo cliff ------------------------------------------------------------------------------------
  { const s = spots[4], y = groundY(s.x, s.z); [0.8, 1.5, 2.3].forEach((r, i) => mesh(g, new THREE.RingGeometry(r, r + 0.07, 36), glow(0xffe0a0, { add: true, opacity: 0.55 - i * 0.12, side: THREE.DoubleSide }), s.x, y + 0.05, s.z, { rx: -Math.PI / 2, cast: false, receive: false })); mesh(g, new THREE.DodecahedronGeometry(1.2, 0), std(0x6b5a48, { flat: true }), s.x + 1.8, y + 0.7, s.z - 0.8); colliders.push({ x: s.x + 1.8, z: s.z - 0.8, r: 1.2 }); s.y = y + 2.4; }
  gemPos.forEach(p => { p.y = groundY(p.x, p.z) + 0.8; });
  // barrel hiding gem 2
  { const p = gemPos[2]; mesh(g, new THREE.CylinderGeometry(0.55, 0.55, 1.0, 10), std(0x7a4a22), p.x - 0.1, groundY(p.x, p.z) + 0.5, p.z - 0.9); colliders.push({ x: p.x - 0.1, z: p.z - 0.9, r: 0.6 }); p.y = groundY(p.x, p.z) + 1.5; }

  // --- gulls & clouds ---------------------------------------------------------------------------------------------
  const gulls = []; for (let i = 0; i < 7; i++) { const b = new THREE.Group(); const wm = new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide, fog: false }); const wing = new THREE.PlaneGeometry(1.3, 0.4); const l = new THREE.Mesh(wing, wm), r = new THREE.Mesh(wing, wm); l.position.x = -0.65; r.position.x = 0.65; const pl = new THREE.Group(), pr = new THREE.Group(); pl.add(l); pr.add(r); b.add(pl, pr); mesh(b, new THREE.SphereGeometry(0.22, 8, 6), new THREE.MeshBasicMaterial({ color: 0xf5f5f5, fog: false }), 0, 0, 0, { s: [1, 0.8, 1.6], cast: false, receive: false }); g.add(b); gulls.push({ b, pl, pr, a: R() * 6.28, r: 14 + R() * 18, h: 13 + R() * 8, sp: 0.15 + R() * 0.1, ph: R() * 6 }); }
  const clouds = new THREE.Group(); g.add(clouds);
  for (let i = 0; i < 14; i++) { const c = new THREE.Group(); const a = R() * 6.28, r = 90 + R() * 40; c.position.set(Math.cos(a) * r, 34 + R() * 20, Math.sin(a) * r); for (let k = 0; k < 5; k++) mesh(c, new THREE.SphereGeometry(1, 10, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color().setHSL(0.05, 0.7, 0.8 + R() * 0.1), transparent: true, opacity: 0.85, fog: false }), (k - 2) * 5, R() * 1.5, (R() - 0.5) * 3, { s: [6 + R() * 3, 2 + R(), 3 + R() * 2], cast: false, receive: false }); clouds.add(c); }
  updaters.push((t, dt) => { clouds.rotation.y += dt * 0.004; gulls.forEach((o, i) => { const a = o.a + t * o.sp; o.b.position.set(Math.cos(a) * o.r, o.h + Math.sin(t * 0.7 + o.ph) * 1.2, Math.sin(a) * o.r); o.b.rotation.y = -a; o.b.rotation.z = 0.15; const f = Math.sin(t * 6 + o.ph) * 0.6; o.pl.rotation.z = f; o.pr.rotation.z = -f; }); npcLight.intensity = 5 + Math.sin(t * 2) * 0.5; });
  const sparkle = makeField(g, { count: 40, center: new THREE.Vector3(0, 0, 0), radius: 14, height: 4, y0: 1, color: 0xffe9a8, size: 0.14, mode: 'drift', opacity: 0.5 }); updaters.push(sparkle.userData.update);

  // --- layout ----------------------------------------------------------------------------------------------------------
  const chests = [-72, -36, 0, 36, 72].map(deg => { const a = deg * Math.PI / 180, x = NPC.x + Math.sin(a) * 6.8, z = NPC.z - Math.cos(a) * 3.6 - 0.8; return { x, z, y: groundY(x, z), ry: Math.atan2(NPC.x - x, NPC.z - z) }; });
  const grand = { x: 0, z: NPC.z + 6.4, y: groundY(0, NPC.z + 6.4), ry: Math.PI };
  const props = [-6.2, -2.2, 2.2, 6.2].map(x => ({ x, z: NPC.z + 4.6 + Math.abs(x) * 0.12, y: groundY(x, NPC.z + 4.6) }));

  return {
    group: g, groundY, bounds: { kind: 'circle', r: 17.5 }, colliders, spawn: { x: 0, z: 13.5, ry: Math.PI },
    npc: { x: NPC.x, z: NPC.z, y: groundY(NPC.x, NPC.z), ry: 0 }, spots, gems: gemPos, chests, grand, props, clueColor: 0xfff0a0, accent: 0xffd36a, theme: 'island',
    update: (t, dt) => updaters.forEach(u => u(t, dt))
  };
}
