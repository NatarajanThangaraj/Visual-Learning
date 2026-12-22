// Level 3 — Detective Room: rainy study with fireplace, desk lamp, bookshelves, corkboard and lightning.
import * as THREE from 'three';
import { rng, std, glow, mesh, instanced, canvasTex, makeFlame, dotTexture } from './common.js';
import { makeField, makeRain } from '../effects.js';

const HX = 12, HZ = 10, H = 7.2;
const NPC = { x: 0, z: -4.6 };

export function buildDetective(scene, q) {
  const R = rng(31);
  const g = new THREE.Group(); scene.add(g);
  const updaters = [], colliders = [];
  scene.background = new THREE.Color(0x0a0d14);
  scene.fog = new THREE.Fog(0x0a0d14, 30, 70);

  // --- textures ---------------------------------------------------------------------------
  const plank = canvasTex(512, 512, (c, w, h) => {
    for (let i = 0; i < 8; i++) { const sh = 70 + R() * 26; c.fillStyle = `rgb(${sh + 30},${sh * 0.62 + 12},${sh * 0.36 + 6})`; c.fillRect(0, i * 64, w, 64); c.strokeStyle = 'rgba(0,0,0,.35)'; c.lineWidth = 2; c.strokeRect(0, i * 64, w, 64); for (let k = 0; k < 40; k++) { c.strokeStyle = `rgba(30,15,5,${R() * 0.2})`; c.beginPath(); const y = i * 64 + R() * 64, x = R() * w; c.moveTo(x, y); c.lineTo(x + 40 + R() * 90, y + (R() - 0.5) * 4); c.stroke(); } const off = (i % 2) * 200 + 120; c.fillStyle = 'rgba(0,0,0,.4)'; c.fillRect(off, i * 64, 2, 64); }
  }, { repeat: [5, 4] });
  const paper = canvasTex(256, 256, (c, w, h) => {
    c.fillStyle = '#1e4a3f'; c.fillRect(0, 0, w, h);
    c.strokeStyle = 'rgba(231, 196, 110, .35)'; c.lineWidth = 2;
    for (let y = 0; y < 2; y++) for (let x = 0; x < 2; x++) { const cx = x * 128 + 64, cy = y * 128 + 64; c.beginPath(); c.moveTo(cx, cy - 46); c.quadraticCurveTo(cx + 30, cy, cx, cy + 46); c.quadraticCurveTo(cx - 30, cy, cx, cy - 46); c.stroke(); c.beginPath(); c.arc(cx, cy, 6, 0, 7); c.stroke(); c.beginPath(); c.moveTo(cx - 64, cy); c.lineTo(cx - 40, cy); c.moveTo(cx + 40, cy); c.lineTo(cx + 64, cy); c.stroke(); }
    for (let i = 0; i < 300; i++) { c.fillStyle = `rgba(0,0,0,${R() * 0.1})`; c.fillRect(R() * w, R() * h, 3, 3); }
  }, { repeat: [6, 2] });
  const city = canvasTex(512, 256, (c, w, h) => {
    const gr = c.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#1b2740'); gr.addColorStop(1, '#4a5a78'); c.fillStyle = gr; c.fillRect(0, 0, w, h);
    for (let i = 0; i < 24; i++) { const bw = 24 + R() * 40, bh = 60 + R() * 140, bx = R() * w; c.fillStyle = '#0d1424'; c.fillRect(bx, h - bh, bw, bh); for (let k = 0; k < 14; k++) if (R() < 0.45) { c.fillStyle = R() < 0.8 ? '#ffd27a' : '#9fd0ff'; c.fillRect(bx + 4 + R() * (bw - 10), h - bh + 6 + R() * (bh - 12), 4, 5); } }
  });

  // --- room shell --------------------------------------------------------------------------
  const floorM = new THREE.MeshStandardMaterial({ map: plank, roughness: 0.55 });
  mesh(g, new THREE.PlaneGeometry(HX * 2, HZ * 2), floorM, 0, 0, 0, { rx: -Math.PI / 2, cast: false });
  mesh(g, new THREE.PlaneGeometry(HX * 2, HZ * 2), std(0x1a120c, { rough: 1 }), 0, H, 0, { rx: Math.PI / 2, cast: false });
  const wallM = new THREE.MeshStandardMaterial({ map: paper, roughness: 0.9 });
  const wood = std(0x4a2f1b, { rough: 0.55 }), woodD = std(0x2e1c10, { rough: 0.6 }), brass = std(0xc9a23a, { metal: 0.9, rough: 0.3 });
  const walls = [[0, HZ, Math.PI, HX * 2], [0, -HZ, 0, HX * 2], [-HX, 0, Math.PI / 2, HZ * 2], [HX, 0, -Math.PI / 2, HZ * 2]];
  walls.forEach(([x, z, ry, w]) => {
    mesh(g, new THREE.PlaneGeometry(w, H), wallM, x, H / 2, z, { ry, cast: false });
    // wainscot panel + rails
    const wx = Math.cos(ry), wz = -Math.sin(ry);
    const inward = new THREE.Vector3(Math.sin(ry), 0, Math.cos(ry));
    const b = mesh(g, new THREE.BoxGeometry(w, 2.4, 0.18), wood, x + inward.x * 0.09, 1.2, z + inward.z * 0.09, { ry, cast: false });
    mesh(g, new THREE.BoxGeometry(w, 0.16, 0.28), woodD, x + inward.x * 0.14, 2.45, z + inward.z * 0.14, { ry, cast: false });
    mesh(g, new THREE.BoxGeometry(w, 0.3, 0.3), woodD, x + inward.x * 0.15, H - 0.15, z + inward.z * 0.15, { ry, cast: false });
  });
  for (let i = -2; i <= 2; i++) mesh(g, new THREE.BoxGeometry(0.45, 0.4, HZ * 2), woodD, i * 5.5, H - 0.2, 0, { cast: false });

  // --- window wall (back) with city & rain ------------------------------------------------
  const winGlass = [];
  [-7, 0, 7].forEach(x => {
    mesh(g, new THREE.BoxGeometry(3.4, 4.6, 0.3), woodD, x, 4.6, -HZ + 0.1, { cast: false });
    const cityM = new THREE.MeshBasicMaterial({ map: city, color: 0xffffff, fog: false }); const pane = mesh(g, new THREE.PlaneGeometry(2.9, 4.1), cityM, x, 4.6, -HZ + 0.27, { cast: false, receive: false }); winGlass.push(cityM);
    mesh(g, new THREE.PlaneGeometry(2.9, 4.1), std(0x9fc4ff, { opacity: 0.12, rough: 0.05, metal: 0.4 }), x, 4.6, -HZ + 0.3, { cast: false, receive: false });
    mesh(g, new THREE.BoxGeometry(0.1, 4.1, 0.1), woodD, x, 4.6, -HZ + 0.32, { cast: false }); mesh(g, new THREE.BoxGeometry(2.9, 0.1, 0.1), woodD, x, 4.6, -HZ + 0.32, { cast: false });
    mesh(g, new THREE.BoxGeometry(3.8, 0.2, 0.7), woodD, x, 2.55, -HZ + 0.4, { cast: false });
    // curtains
    [-1, 1].forEach(s => mesh(g, new THREE.BoxGeometry(0.7, 5.2, 0.3), std(0x7a1f2b, { rough: 1 }), x + s * 1.95, 4.4, -HZ + 0.6, { cast: false }));
  });
  const rain = makeRain(g, { count: 260, box: new THREE.Box3(new THREE.Vector3(-11, 1, -HZ - 3), new THREE.Vector3(11, 9, -HZ - 0.4)), speed: 16, len: 0.9, opacity: 0.55 }); updaters.push(rain.userData.update);
  const drops = canvasTex(64, 64, () => {});
  // --- lights ----------------------------------------------------------------------------------
  const hemi = new THREE.HemisphereLight(0xffe2b8, 0x3a2418, 1.15); g.add(hemi);
  const spot = new THREE.SpotLight(0xffe3b0, 70, 40, 1.0, 0.8, 1.4); spot.position.set(0, H - 0.6, -1); spot.target.position.set(0, 0, -2);
  spot.castShadow = q.shadows; spot.shadow.mapSize.setScalar(q.shadowSize); spot.shadow.bias = -0.0005; spot.shadow.normalBias = 0.05; g.add(spot); g.add(spot.target);
  const sconce = new THREE.PointLight(0xffc27a, 22, 16, 1.5); sconce.position.set(8.2, 4.4, 0.5); g.add(sconce);
  const lampLight = new THREE.PointLight(0x9fffd0, 9, 13, 1.7); lampLight.position.set(-2.2, 3.1, -8.2); g.add(lampLight);

  // --- fireplace (left wall) --------------------------------------------------------------------
  const FP = { x: -HX + 0.9, z: -3 };
  mesh(g, new THREE.BoxGeometry(1.8, 3.6, 5.2), std(0x6b5b4f, { rough: 0.9, flat: true }), FP.x, 1.8, FP.z);
  mesh(g, new THREE.BoxGeometry(2.1, 0.3, 5.8), woodD, FP.x + 0.15, 3.8, FP.z);
  mesh(g, new THREE.BoxGeometry(0.3, 2.2, 3.0), std(0x120a06), FP.x + 0.8, 1.2, FP.z, { cast: false });
  mesh(g, new THREE.PlaneGeometry(2.6, 1.9), new THREE.MeshBasicMaterial({ color: 0xff8a2a }), FP.x + 0.97, 1.0, FP.z, { ry: Math.PI / 2, cast: false, receive: false });
  const fire = makeFlame(g, FP.x + 0.55, 0.4, FP.z, 1.7, false); updaters.push(fire.userData.update);
  const fireLight = new THREE.PointLight(0xff8a35, 12, 18, 1.6); fireLight.position.set(FP.x + 2.2, 1.6, FP.z); g.add(fireLight);
  const mantelClock = mesh(g, new THREE.CylinderGeometry(0.35, 0.35, 0.18, 20), brass, FP.x + 0.2, 4.35, FP.z, { rz: Math.PI / 2, cast: false });
  colliders.push({ x: FP.x + 0.4, z: FP.z - 1.7, r: 1.0 }, { x: FP.x + 0.4, z: FP.z, r: 1.3 }, { x: FP.x + 0.4, z: FP.z + 1.7, r: 1.0 });

  // --- desk & lamp ---------------------------------------------------------------------------------
  const D = { x: 0, z: -8.3 };
  mesh(g, new THREE.BoxGeometry(5.6, 0.2, 2.2), wood, D.x, 1.7, D.z); [[-2.6, -0.9], [2.6, -0.9], [-2.6, 0.9], [2.6, 0.9]].forEach(([x, z]) => mesh(g, new THREE.BoxGeometry(0.3, 1.7, 0.3), woodD, D.x + x, 0.85, D.z + z));
  mesh(g, new THREE.BoxGeometry(5.0, 0.9, 1.9), woodD, D.x, 1.2, D.z - 0.1, { cast: false }); mesh(g, new THREE.BoxGeometry(1.8, 0.04, 1.2), std(0x1c3a2f, { rough: 0.9 }), 0.2, 1.82, D.z + 0.1, { cast: false });
  for (let i = 0; i < 5; i++) mesh(g, new THREE.BoxGeometry(0.9, 0.03, 0.65), std(0xf1e6c8), 1.5 + (R() - 0.5) * 0.8, 1.83 + i * 0.03, D.z + 0.3 + (R() - 0.5) * 0.3, { ry: (R() - 0.5) * 0.9, cast: false });
  mesh(g, new THREE.CylinderGeometry(0.3, 0.3, 0.06, 16), brass, -2.2, 1.83, D.z + 0.1); mesh(g, new THREE.CylinderGeometry(0.04, 0.04, 0.9, 8), brass, -2.2, 2.3, D.z + 0.1);
  mesh(g, new THREE.CylinderGeometry(0.22, 0.5, 0.45, 16, 1, true), std(0x1f7a55, { side: THREE.DoubleSide, emissive: 0x2ae08a, ei: 0.55, rough: 0.4 }), -2.2, 2.9, D.z + 0.1, { cast: false });
  mesh(g, new THREE.SphereGeometry(0.1, 8, 6), glow(0xfff0b0, { add: true }), -2.2, 2.78, D.z + 0.1, { cast: false, receive: false });
  mesh(g, new THREE.TorusGeometry(0.2, 0.025, 8, 20), brass, 0.9, 1.9, D.z + 0.5, { cast: false });
  colliders.push({ x: 0, z: D.z, r: 3.1 }, { x: -2.4, z: D.z, r: 1.2 }, { x: 2.4, z: D.z, r: 1.2 });
  // chair
  mesh(g, new THREE.BoxGeometry(1.1, 0.2, 1.1), std(0x5a1f26, { rough: 0.8 }), 0, 1.05, D.z + 1.9); mesh(g, new THREE.BoxGeometry(1.1, 1.4, 0.2), std(0x5a1f26), 0, 1.8, D.z + 2.4); [[-0.45, -0.45], [0.45, -0.45], [-0.45, 0.45], [0.45, 0.45]].forEach(([x, z]) => mesh(g, new THREE.CylinderGeometry(0.05, 0.05, 1.0, 6), woodD, x, 0.5, D.z + 1.9 + z)); colliders.push({ x: 0, z: D.z + 2.1, r: 0.8 });

  // --- bookshelves (right wall + left-front) ---------------------------------------------------------
  const bookList = [];
  const shelf = (x, z, ry, bays) => {
    const dir = new THREE.Vector3(Math.cos(ry), 0, -Math.sin(ry));
    for (let b = 0; b < bays; b++) {
      const cx = x + dir.x * b * 3.3, cz = z + dir.z * b * 3.3;
      const inw = new THREE.Vector3(Math.sin(ry), 0, Math.cos(ry)), shM = std(0x5a3a22, { rough: 0.6 });
      mesh(g, new THREE.BoxGeometry(3.2, 5.6, 0.12), shM, cx - inw.x * 0.5, 2.8, cz - inw.z * 0.5, { ry });
      [-1.55, 1.55].forEach(o => mesh(g, new THREE.BoxGeometry(0.1, 5.6, 1.05), shM, cx + dir.x * o, 2.8, cz + dir.z * o, { ry }));
      mesh(g, new THREE.BoxGeometry(3.2, 0.12, 1.1), shM, cx, 5.62, cz, { ry });
      for (let s = 0; s < 5; s++) {
        const y = 0.6 + s * 1.05; mesh(g, new THREE.BoxGeometry(3.0, 0.08, 1.0), wood, cx, y, cz, { ry, cast: false });
        let off = -1.4; while (off < 1.35) {
          const w = 0.1 + R() * 0.16, h = 0.6 + R() * 0.35, hue = R();
          const px = cx + dir.x * (off + w / 2), pz = cz + dir.z * (off + w / 2);
          bookList.push({ x: px + Math.sin(ry) * 0.12, y: y + 0.04 + h / 2, z: pz + Math.cos(ry) * 0.12, ry, s: [w, h, 0.65], color: new THREE.Color().setHSL(hue, 0.45, 0.3 + R() * 0.15), rz: R() < 0.04 ? 0.25 : 0 });
          off += w + 0.02;
        }
      }
      colliders.push({ x: cx, z: cz, r: 1.1 });
    }
  };
  shelf(HX - 0.6, -9, -Math.PI / 2, 1 + 4);   // right wall; dir = (cos,-sin)
  shelf(-HX + 0.6, 9.2, Math.PI / 2, 0);
  instanced(g, new THREE.BoxGeometry(1, 1, 1), std(0xffffff, { rough: 0.8 }), bookList, { cast: false });
  // fix right-wall shelf orientation: bays run along +z (dir for ry = -π/2 is (0, 0, 1))

  // --- props: rug, armchair, globe, table with candle, crates, corkboard, lectern ---------------------
  const rug = mesh(g, new THREE.CircleGeometry(6.2, 48), new THREE.MeshStandardMaterial({ map: canvasTex(256, 256, (c, w, h) => { c.fillStyle = '#6e1d2a'; c.fillRect(0, 0, w, h); [120, 96, 70, 40].forEach((r, i) => { c.strokeStyle = i % 2 ? '#d9b44a' : '#2a1a3a'; c.lineWidth = 8; c.beginPath(); c.arc(128, 128, r, 0, 7); c.stroke(); }); c.fillStyle = '#d9b44a'; c.beginPath(); c.arc(128, 128, 14, 0, 7); c.fill(); }), roughness: 1 }), 0, 0.02, -1.5, { rx: -Math.PI / 2, cast: false });
  // armchair
  const ac = (x, z, ry) => { const gr = new THREE.Group(); gr.position.set(x, 0, z); gr.rotation.y = ry; g.add(gr); const m = std(0x3b5d46, { rough: 0.9 }); mesh(gr, new THREE.BoxGeometry(1.7, 0.7, 1.6), m, 0, 0.55, 0); mesh(gr, new THREE.BoxGeometry(1.7, 1.5, 0.45), m, 0, 1.3, -0.65); [-0.9, 0.9].forEach(s => mesh(gr, new THREE.BoxGeometry(0.3, 1.0, 1.6), m, s, 0.9, 0)); mesh(gr, new THREE.BoxGeometry(1.2, 0.2, 1.2), std(0x4f7a5c), 0, 0.95, 0.05); colliders.push({ x, z, r: 1.1 }); };
  ac(-7.2, -3.2, Math.PI / 2 - 0.2); ac(7.0, 0.4, -Math.PI / 2 + 0.3);
  // globe
  { const gx = 6.2, gz = -6.5; mesh(g, new THREE.CylinderGeometry(0.4, 0.5, 0.2, 12), woodD, gx, 0.1, gz); mesh(g, new THREE.CylinderGeometry(0.06, 0.06, 1.2, 8), brass, gx, 0.7, gz); mesh(g, new THREE.SphereGeometry(0.7, 24, 16), std(0x3a6ea5, { rough: 0.5, emissive: 0x112a44, ei: 0.5 }), gx, 1.9, gz, { rz: 0.4 }); mesh(g, new THREE.TorusGeometry(0.78, 0.03, 8, 30), brass, gx, 1.9, gz, { rz: 0.4, rx: 0.4 }); colliders.push({ x: gx, z: gz, r: 0.7 }); }
  // coat stand + plant
  { const cx = 10.3, cz = 8.4; mesh(g, new THREE.CylinderGeometry(0.06, 0.06, 4.2, 8), woodD, cx, 2.1, cz); mesh(g, new THREE.CylinderGeometry(0.5, 0.6, 0.15, 12), woodD, cx, 0.08, cz); for (let i = 0; i < 4; i++) mesh(g, new THREE.CylinderGeometry(0.04, 0.04, 0.7, 6), brass, cx + Math.cos(i * 1.57) * 0.3, 3.9, cz + Math.sin(i * 1.57) * 0.3, { rz: Math.cos(i * 1.57) * 0.9, rx: -Math.sin(i * 1.57) * 0.9 }); mesh(g, new THREE.ConeGeometry(0.55, 1.5, 10), std(0x6b5a3a), cx + 0.2, 3.1, cz, { cast: true }); mesh(g, new THREE.CylinderGeometry(0.42, 0.34, 0.3, 10), std(0x2a2a30), cx - 0.1, 4.3, cz); colliders.push({ x: cx, z: cz, r: 0.6 }); }
  { const px = -10.4, pz = 8.2; mesh(g, new THREE.CylinderGeometry(0.5, 0.36, 0.8, 12), std(0x9a4a2a), px, 0.4, pz); for (let i = 0; i < 9; i++) mesh(g, new THREE.SphereGeometry(0.45, 8, 6), std(0x2f7a45, { flat: true }), px + (R() - 0.5) * 0.9, 1.3 + R() * 0.8, pz + (R() - 0.5) * 0.9, { s: [1, 0.5, 0.7], ry: R() * 6 }); colliders.push({ x: px, z: pz, r: 0.7 }); }

  // chandelier
  { const c = new THREE.Group(); c.position.set(0, H - 0.4, -1); g.add(c); mesh(c, new THREE.CylinderGeometry(0.03, 0.03, 1.0, 6), brass, 0, 0.5, 0, { cast: false }); mesh(c, new THREE.TorusGeometry(1.2, 0.05, 8, 28), brass, 0, 0, 0, { rx: Math.PI / 2, cast: false }); for (let i = 0; i < 8; i++) { const a = i / 8 * 6.28; mesh(c, new THREE.CylinderGeometry(0.05, 0.05, 0.3, 6), std(0xf7efdc), Math.cos(a) * 1.2, 0.2, Math.sin(a) * 1.2, { cast: false }); mesh(c, new THREE.SphereGeometry(0.08, 6, 5), glow(0xffd88a, { add: true }), Math.cos(a) * 1.2, 0.42, Math.sin(a) * 1.2, { cast: false, receive: false }); } c.position.y -= 0.6; }

  // --- clue decor ----------------------------------------------------------------------------------------
  const spots = [{ x: -4.4, z: -7.2 }, { x: 8.8, z: 5.4 }, { x: -8.4, z: 5.0 }, { x: -10.4, z: 1.4 }, { x: 4.8, z: 5.4 }];
  // 0: case file on desk corner
  mesh(g, new THREE.BoxGeometry(0.9, 0.05, 0.7), std(0xe8d5a0), -3.3, 1.83, D.z + 0.2, { ry: 0.3, cast: false }); mesh(g, new THREE.BoxGeometry(1.5, 0.9, 0.15), woodD, -4.4, 2.3, D.z + 0.8, { cast: false }); mesh(g, new THREE.PlaneGeometry(1.3, 0.75), new THREE.MeshStandardMaterial({ map: canvasTex(256, 148, (c, w, h) => { c.fillStyle = '#efe0b0'; c.fillRect(0, 0, w, h); c.fillStyle = '#3a2a14'; c.font = 'bold 20px serif'; c.textAlign = 'center'; c.fillText('CASE NOTES', w / 2, 30); c.font = 'italic 17px serif'; c.fillText('"my father\'s son" =', w / 2, 66); c.fillText('the speaker himself.', w / 2, 92); c.fillText('Brothers? None.', w / 2, 118); }), emissive: 0xffffff, emissiveIntensity: 0.05 }), -4.4, 2.3, D.z + 0.9, { cast: false }); spots[0].y = 3.8; spots[0].z = D.z + 1.0; spots[0].x = -4.4;
  // 1: three crates
  { const s = spots[1]; ['APPLES', 'ORANGES', 'MIXED'].forEach((lab, i) => { const x = s.x + i * 1.35 - 1.3, tex = canvasTex(128, 128, (c, w, h) => { c.fillStyle = '#b48752'; c.fillRect(0, 0, w, h); c.strokeStyle = '#6b4a24'; c.lineWidth = 6; c.strokeRect(3, 3, w - 6, h - 6); c.beginPath(); c.moveTo(0, 0); c.lineTo(w, h); c.moveTo(w, 0); c.lineTo(0, h); c.stroke(); c.fillStyle = '#f5ead0'; c.fillRect(10, 44, w - 20, 40); c.fillStyle = '#7a1f2b'; c.font = 'bold 19px sans-serif'; c.textAlign = 'center'; c.fillText(lab, w / 2, 71); }); mesh(g, new THREE.BoxGeometry(1.1, 1.1, 1.1), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.9 }), x, 0.55, s.z, { ry: (i - 1) * 0.1 }); }); mesh(g, new THREE.BoxGeometry(1.0, 1.0, 1.0), new THREE.MeshStandardMaterial({ color: 0xa87a45 }), s.x - 0.65, 1.6, s.z, { ry: 0.3 }); colliders.push({ x: s.x, z: s.z, r: 2.1 }); s.y = 3.2; }
  // 2: small table with untouched candle
  { const s = spots[2]; mesh(g, new THREE.CylinderGeometry(0.8, 0.8, 0.1, 20), wood, s.x, 1.2, s.z); mesh(g, new THREE.CylinderGeometry(0.1, 0.25, 1.2, 10), woodD, s.x, 0.6, s.z); mesh(g, new THREE.CylinderGeometry(0.28, 0.32, 0.08, 14), brass, s.x, 1.27, s.z); mesh(g, new THREE.CylinderGeometry(0.1, 0.1, 0.65, 12), std(0xfaf5e4, { rough: 0.5 }), s.x, 1.64, s.z); mesh(g, new THREE.CylinderGeometry(0.008, 0.008, 0.09, 4), std(0x222222), s.x, 2.0, s.z, { cast: false }); colliders.push({ x: s.x, z: s.z, r: 0.9 }); s.y = 3.3; }
  // 3: corkboard on left wall
  { const s = spots[3]; const cx = -HX + 0.25, cz = 1.4; mesh(g, new THREE.BoxGeometry(0.15, 3.6, 4.6), woodD, cx, 3.5, cz); mesh(g, new THREE.PlaneGeometry(4.3, 3.3), new THREE.MeshStandardMaterial({ map: canvasTex(512, 400, (c, w, h) => { c.fillStyle = '#b98a58'; c.fillRect(0, 0, w, h); for (let i = 0; i < 1400; i++) { c.fillStyle = `rgba(80,45,15,${R() * 0.25})`; c.fillRect(R() * w, R() * h, 3, 3); }
        const box = (x, y, t) => { c.fillStyle = '#f4ecd0'; c.fillRect(x - 46, y - 30, 92, 60); c.strokeStyle = '#555'; c.strokeRect(x - 46, y - 30, 92, 60); c.fillStyle = '#222'; c.font = 'bold 15px serif'; c.textAlign = 'center'; c.fillText(t, x, y + 5); c.fillStyle = '#c11'; c.beginPath(); c.arc(x, y - 30, 5, 0, 7); c.fill(); };
        c.strokeStyle = '#c11'; c.lineWidth = 3; c.beginPath(); c.moveTo(256, 90); c.lineTo(256, 190); c.lineTo(130, 300); c.moveTo(256, 190); c.lineTo(382, 300); c.stroke();
        box(256, 90, 'GRANDFATHER'); box(256, 190, 'FATHER'); box(130, 300, 'SON'); box(382, 300, '(FATHER?)'); }), roughness: 0.95 }), cx + 0.1, 3.5, cz, { ry: Math.PI / 2, cast: false }); colliders.push({ x: -HX + 0.8, z: cz, r: 0.5 }); s.x = -HX + 1.7; s.y = 3.2; }
  // 4: lectern with notebook
  { const s = spots[4]; mesh(g, new THREE.CylinderGeometry(0.1, 0.2, 1.8, 8), woodD, s.x, 0.9, s.z); mesh(g, new THREE.BoxGeometry(1.1, 0.08, 0.8), wood, s.x, 1.85, s.z, { rx: -0.35 }); mesh(g, new THREE.PlaneGeometry(0.95, 0.65), new THREE.MeshStandardMaterial({ map: canvasTex(256, 170, (c, w, h) => { c.fillStyle = '#f1e6c4'; c.fillRect(0, 0, w, h); c.fillStyle = '#2a2a2a'; c.font = 'italic 17px serif'; c.textAlign = 'center'; ['Either A or B.', 'Not B.', 'Therefore ...'].forEach((t, i) => c.fillText(t, w / 2, 48 + i * 36)); }), roughness: 0.9 }), s.x, 1.9, s.z + 0.02, { rx: -0.35 - Math.PI / 2 + Math.PI / 2, cast: false }); colliders.push({ x: s.x, z: s.z, r: 0.6 }); s.y = 3.4; }

  const gems = [{ x: -10.6, z: 8.9, y: 0.7 }, { x: 10.8, z: 9.0, y: 0.7 }, { x: 8.6, z: -9.2, y: 2.4 }, { x: -9.5, z: -9.0, y: 0.7 }];
  const dust = makeField(g, { count: 60, center: new THREE.Vector3(0, 0, -2), radius: 9, height: 5, y0: 1, color: 0xffe3b0, size: 0.1, mode: 'drift', opacity: 0.5 }); updaters.push(dust.userData.update);

  // --- layout ---------------------------------------------------------------------------------------------
  const chests = [[-8.8, -6.8], [-6.2, -8.6], [6.4, -8.8], [9.0, -6.8], [9.4, -3.0]].map(([x, z]) => ({ x, z, y: 0, ry: Math.atan2(NPC.x - x, NPC.z - z) }));
  const grand = { x: 0, z: -0.9, y: 0, ry: Math.PI };
  const props = [-4.8, -1.6, 1.6, 4.8].map(x => ({ x, z: -1.2 + Math.abs(x) * 0.1, y: 0 }));
  colliders.push({ x: NPC.x, z: NPC.z, r: 0.9 });
  const npcLight = new THREE.PointLight(0xffd9a0, 2.2, 9, 1.8); npcLight.position.set(NPC.x, 3.6, NPC.z + 1.2); g.add(npcLight);

  // lightning
  let flashT = 0, nextFlash = 6 + R() * 6;
  updaters.push((t, dt) => {
    nextFlash -= dt; if (nextFlash < 0) { flashT = 0.35; nextFlash = 7 + R() * 9; }
    flashT = Math.max(0, flashT - dt);
    const f = flashT > 0 ? (Math.sin(flashT * 40) > -0.2 ? 1 : 0.3) * Math.min(1, flashT * 4) : 0;
    hemi.intensity = 1.15 + f * 1.6; winGlass.forEach(m => m.color.setScalar(1 + f * 1.4));
    fireLight.intensity = 12 + Math.sin(t * 9) * 1.6 + Math.sin(t * 23); lampLight.intensity = 9 + Math.sin(t * 2) * 0.4;
  });

  return {
    group: g, groundY: () => 0, bounds: { kind: 'rect', hx: HX - 1.3, hz: HZ - 1.3 }, colliders, spawn: { x: 0, z: 7.4, ry: Math.PI },
    npc: { x: NPC.x, z: NPC.z, y: 0, ry: 0 }, spots, gems, chests, grand, props, clueColor: 0xffe38a, accent: 0xffd36a, theme: 'detective',
    cameraBounds: { minX: -HX + 0.7, maxX: HX - 0.7, minZ: -HZ + 0.7, maxZ: HZ - 0.7, maxY: H - 0.6 },
    update: (t, dt) => updaters.forEach(u => u(t, dt))
  };
}
