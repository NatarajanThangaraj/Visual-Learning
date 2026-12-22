// 3D world: renderer, camera/controls, player movement, interaction picking and level population.
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { makePlayer, animatePlayer, makeNPC, animateNPC, npcReact, makeProp, makeChest, setChestOpen, updateChest, makeClueOrb, makeGem, makeBeacon } from './models.js';
import { Bursts, CoinShower } from './effects.js';
import { disposeTree, std, glow, mesh } from './scenes/common.js';
import { buildForest } from './scenes/forest.js';
import { buildTemple } from './scenes/temple.js';
import { buildDetective } from './scenes/detective.js';
import { buildIsland } from './scenes/island.js';

const BUILDERS = { forest: buildForest, temple: buildTemple, detective: buildDetective, island: buildIsland };
const REACH = 3.4;       // distance at which the player can interact
const WALK_SPEED = 5.2;

export class World {
  constructor(canvas, labelLayer, handlers) {
    this.canvas = canvas; this.labels = labelLayer; this.h = handlers;
    const mobile = matchMedia('(pointer: coarse)').matches || innerWidth < 700;
    this.q = { mobile, shadows: true, shadowSize: mobile ? 1024 : 2048, bloom: !mobile };

    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: !mobile, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(Math.min(devicePixelRatio, mobile ? 1.5 : 2));
    this.renderer.shadowMap.enabled = true; this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping; this.renderer.toneMappingExposure = 1.05;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;

    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(55, 1, 0.1, 400);
    this.camera.position.set(0, 6, 24);
    this.controls = new OrbitControls(this.camera, canvas);
    Object.assign(this.controls, { enableDamping: true, dampingFactor: 0.08, enablePan: false, minDistance: 3.5, maxDistance: 16, minPolarAngle: 0.25, maxPolarAngle: 1.5, rotateSpeed: 0.7, zoomSpeed: 0.8 });
    this.controls.touches = { ONE: THREE.TOUCH.ROTATE, TWO: THREE.TOUCH.DOLLY_ROTATE };

    this.clock = new THREE.Clock();
    this.time = 0;
    this.keys = {};
    this.joy = { x: 0, y: 0 };
    this.raycaster = new THREE.Raycaster();
    this.pointer = new THREE.Vector2();
    this.interactables = [];       // {obj, kind, id, label, radius, onUse}
    this.hover = null;
    this.player = makePlayer(); this.scene.add(this.player);
    this.playerVel = new THREE.Vector3();
    this.playerPos = new THREE.Vector3();
    this.moveTarget = null;        // point-and-click destination
    this.autoUse = null;           // interactable to use on arrival
    this.focus = null;             // {target:Vector3, t} cinematic focus
    this.shake = 0;
    this.menuMode = false;
    this.paused = false;
    this.env = null; this.npc = null;
    this.clueOrbs = []; this.gemObjs = []; this.chestObjs = []; this.propObjs = [];
    this.beacon = makeBeacon(); this.beacon.visible = false; this.scene.add(this.beacon);
    this.nearest = null;

    this.bursts = new Bursts(this.scene);
    this.chestLight = new THREE.PointLight(0xffc34a, 0, 12, 1.6); this.scene.add(this.chestLight);
    this.chestLightTarget = 0;

    this._setupComposer();
    this._bindInput();
    addEventListener('resize', () => this.resize());
    this.resize();
    this.renderer.setAnimationLoop(() => this._frame());
  }

  _setupComposer() {
    this.composer = null;
    if (!this.q.bloom) return;
    try {
      const size = this.renderer.getSize(new THREE.Vector2());
      this.composer = new EffectComposer(this.renderer);
      this.composer.addPass(new RenderPass(this.scene, this.camera));
      this.bloom = new UnrealBloomPass(new THREE.Vector2(size.x, size.y), 0.55, 0.7, 0.82);
      this.composer.addPass(this.bloom);
      this.composer.addPass(new OutputPass());
    } catch (e) { console.warn('Bloom disabled', e); this.composer = null; }
  }

  resize() {
    const w = innerWidth, h = innerHeight;
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h; this.camera.updateProjectionMatrix();
    if (this.composer) { this.composer.setSize(w, h); this.composer.setPixelRatio(this.renderer.getPixelRatio()); }
  }

  // ------------------------------------------------------------------------------- level
  loadLevel(def, { menu = false } = {}) {
    if (this.env) { this.scene.remove(this.env.group); disposeTree(this.env.group); }
    this.interactables.length = 0;
    [...this.clueOrbs, ...this.gemObjs, ...this.chestObjs, ...this.propObjs].forEach(o => { o.parent && o.parent.remove(o.obj || o); });
    this.clueOrbs = []; this.gemObjs = []; this.chestObjs = []; this.propObjs = [];
    if (this.npc) { this.scene.remove(this.npc); this.npc = null; }
    this.labels.innerHTML = ''; this.tags = [];
    this.def = def;
    const env = this.env = BUILDERS[def.theme](this.scene, this.q);
    this.menuMode = menu;
    if (this.bloom) {
      const s = { forest: [0.55, 0.7, 0.8], temple: [0.45, 0.7, 0.85], detective: [0.5, 0.6, 0.85], island: [0.4, 0.6, 0.88] }[def.theme];
      this.bloom.strength = s[0]; this.bloom.radius = s[1]; this.bloom.threshold = s[2];
    }
    // player
    this.playerPos.set(env.spawn.x, env.groundY(env.spawn.x, env.spawn.z), env.spawn.z);
    this.player.position.copy(this.playerPos); this.player.rotation.y = env.spawn.ry;
    this.player.visible = !menu;
    this.moveTarget = null; this.autoUse = null;
    // npc
    this.npc = makeNPC(def.npc.type, def.npc.name);
    this.npc.position.set(env.npc.x, env.npc.y ?? env.groundY(env.npc.x, env.npc.z), env.npc.z);
    this.npc.rotation.y = env.npc.ry || 0;
    this.npc.userData.facePlayer = true;
    this.scene.add(this.npc);
    this._addInteractable({ obj: this.npc, kind: 'npc', label: def.npc.name, verb: 'Talk', radius: 3.8, pos: this.npc.position });
    this._addTag(this.npc, def.npc.name, 3.3, 'npc');
    // clue orbs (all created hidden, shown on demand)
    env.spots.forEach((s, i) => {
      const orb = makeClueOrb(env.clueColor); orb.position.set(s.x, s.y ?? env.groundY(s.x, s.z) + 1.8, s.z); orb.visible = false;
      this.scene.add(orb); this.clueOrbs.push({ obj: orb, index: i, base: orb.position.y, found: false });
    });
    // gems
    env.gems.forEach((p, i) => {
      const gm = makeGem([0x66e0ff, 0xff7ad9, 0xffe066, 0x8dff9a][i % 4]);
      gm.position.set(p.x, p.y ?? env.groundY(p.x, p.z) + 0.8, p.z); this.scene.add(gm);
      const rec = { obj: gm, id: `${def.id}-g${i}`, base: gm.position.y, taken: false };
      this.gemObjs.push(rec);
      this._addInteractable({ obj: gm, kind: 'gem', id: rec.id, label: 'Star shard', verb: 'Collect', radius: 2.2, pos: gm.position, rec });
    });
    // chests (hidden until earned)
    env.chests.forEach((c, i) => {
      const ch = makeChest(1); ch.position.set(c.x, c.y ?? env.groundY(c.x, c.z), c.z); ch.rotation.y = c.ry; ch.visible = false; ch.scale.setScalar(0.001);
      this.scene.add(ch); this.chestObjs.push({ obj: ch, spawn: 0, grand: false });
    });
    { const c = env.grand, ch = makeChest(1.5); ch.position.set(c.x, c.y ?? env.groundY(c.x, c.z), c.z); ch.rotation.y = c.ry; ch.visible = false; ch.scale.setScalar(0.001);
      this.scene.add(ch); this.grandChest = { obj: ch, spawn: 0, grand: true }; this.chestObjs.push(this.grandChest); }
    this.controls.target.copy(this.playerPos).add(new THREE.Vector3(0, 1.4, 0));
    if (menu) { this.menuAngle = 0; this.camera.position.set(env.npc.x + 16, 7, env.npc.z + 16); }
    else this._snapCamera(env.spawn.ry);
    this.chestLight.intensity = 0;
    this.scene.add(this.chestLight);
    this.beacon.visible = false;
    this.beaconTarget = null;
  }

  _snapCamera(ry) {
    const behind = new THREE.Vector3(-Math.sin(ry), 0, -Math.cos(ry)).multiplyScalar(-1);
    // camera behind player looking at facing direction
    const dir = new THREE.Vector3(Math.sin(ry), 0, Math.cos(ry));
    this.camera.position.copy(this.playerPos).addScaledVector(dir, -8.5).add(new THREE.Vector3(0, 4.6, 0));
    this.controls.target.copy(this.playerPos).add(new THREE.Vector3(0, 1.4, 0));
    this.controls.update();
  }

  _addInteractable(it) { this.interactables.push(it); return it; }

  _addTag(obj, text, h, cls = '') {
    const el = document.createElement('div'); el.className = 'tag3d ' + cls; el.textContent = text; this.labels.appendChild(el);
    this.tags.push({ obj, el, h });
    return el;
  }

  // ------------------------------------------------------------------------------- input
  _bindInput() {
    addEventListener('keydown', e => {
      if (e.target.tagName === 'INPUT') return;
      const k = e.key.toLowerCase(); this.keys[k] = true;
      if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k)) e.preventDefault();
      if ((k === 'e' || k === ' ' || k === 'enter') && !e.repeat) this.useNearest();
    });
    addEventListener('keyup', e => { this.keys[e.key.toLowerCase()] = false; });
    addEventListener('blur', () => { this.keys = {}; });
    const c = this.canvas; let down = null;
    c.addEventListener('pointerdown', e => { down = { x: e.clientX, y: e.clientY, t: performance.now() }; });
    c.addEventListener('pointerup', e => {
      if (!down) return; const d = Math.hypot(e.clientX - down.x, e.clientY - down.y), dt = performance.now() - down.t; down = null;
      if (d < 7 && dt < 450) this._click(e);
    });
    c.addEventListener('pointermove', e => { if (e.pointerType === 'mouse') this._hoverAt(e); });
  }

  _ray(e) {
    const r = this.canvas.getBoundingClientRect();
    this.pointer.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    this.raycaster.setFromCamera(this.pointer, this.camera);
    return this.raycaster;
  }

  _pick(e) {
    if (this.menuMode || this.paused) return null;
    const ray = this._ray(e);
    const roots = this.interactables.filter(i => i.obj.visible).map(i => i.obj);
    const hits = ray.intersectObjects(roots, true);
    if (!hits.length) return null;
    // nearest hit climbs to its interactable
    for (const h of hits) { let o = h.object; while (o) { const it = this.interactables.find(i => i.obj === o); if (it) return it; o = o.parent; } }
    return null;
  }

  _hoverAt(e) {
    const it = this._pick(e);
    this.hover = it; this.canvas.style.cursor = it ? 'pointer' : 'default';
  }

  _click(e) {
    if (this.menuMode || this.paused) return;
    this.h.onUserGesture?.();
    const it = this._pick(e);
    if (it) {
      const d = this.playerPos.distanceTo(new THREE.Vector3(it.pos.x, this.playerPos.y, it.pos.z));
      if (d <= (it.kind === 'prop' ? 99 : Math.max(REACH, it.radius))) this._use(it);
      else { this.moveTarget = new THREE.Vector3(it.pos.x, 0, it.pos.z); this.autoUse = it; }
      return;
    }
    // ground click → walk
    const ray = this._ray(e); const plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -this.playerPos.y);
    const p = new THREE.Vector3(); if (ray.ray.intersectPlane(plane, p)) { this.moveTarget = p; this.autoUse = null; this.h.onMoveMarker?.(p); }
  }

  useNearest() {
    if (this.menuMode || this.paused) return;
    this.h.onUserGesture?.();
    if (this.nearest) this._use(this.nearest);
  }

  _use(it) { this.moveTarget = null; this.autoUse = null; this.h.onInteract?.(it); }

  // ------------------------------------------------------------------------------- queries for game logic
  showClue(index, visible) { const o = this.clueOrbs[index]; if (o) { o.obj.visible = visible && !o.found; } }
  hideAllClues() { this.clueOrbs.forEach(o => { o.obj.visible = false; }); }
  markClueFound(index) { const o = this.clueOrbs[index]; if (o) { o.found = true; o.obj.visible = false; } }
  resetClues() { this.clueOrbs.forEach(o => { o.found = false; o.obj.visible = false; }); }
  activeClue(index) {
    this.interactables = this.interactables.filter(i => i.kind !== 'clue');
    this.clueOrbs.forEach(o => { o.obj.visible = false; });
    const o = this.clueOrbs[index]; if (!o) return;
    o.found = false; o.obj.visible = true;
    this._addInteractable({ obj: o.obj, kind: 'clue', id: index, label: 'Glowing clue', verb: 'Inspect', radius: 3.2, pos: o.obj.position });
  }
  clearClueInteractable() { this.interactables = this.interactables.filter(i => i.kind !== 'clue'); }

  setGemTaken(rec, taken, burst = false) {
    rec.taken = taken; rec.obj.visible = !taken;
    if (taken && burst) this.bursts.burst(rec.obj.position, 28, { colors: [0x66e0ff, 0xffffff, 0xff7ad9], speed: 4, gravity: 2, life: 1 });
  }
  gemRecord(id) { return this.gemObjs.find(g => g.id === id); }

  /** Show riddle props on pedestals. options: [{prop,label,text}] */
  showProps(options, onPick) {
    this.hideProps();
    const slots = this.env.props;
    options.forEach((opt, i) => {
      const s = slots[i]; const g = new THREE.Group(); g.position.set(s.x, s.y, s.z);
      const accent = this.env.accent || 0xffd36a;
      mesh(g, new THREE.CylinderGeometry(0.62, 0.78, 0.55, 18), std(0x4b4b55, { rough: 0.6, metal: 0.2 }), 0, 0.275, 0);
      mesh(g, new THREE.CylinderGeometry(0.7, 0.7, 0.08, 18), std(0x6a6a78, { rough: 0.5 }), 0, 0.58, 0);
      const ring = mesh(g, new THREE.TorusGeometry(0.74, 0.03, 8, 36), glow(accent, { add: true, opacity: 0.9 }), 0, 0.62, 0, { rx: Math.PI / 2, cast: false, receive: false });
      const prop = makeProp(opt.prop, opt.text); prop.position.y = 0.62; g.add(prop);
      const pivot = new THREE.Group(); pivot.add(g); g.userData.spin = prop;
      g.scale.setScalar(0.001);
      this.scene.add(g);
      const rec = { obj: g, spin: prop, ring, index: i, born: this.time + i * 0.12, eliminated: false, picked: false };
      this.propObjs.push(rec);
      this._addInteractable({ obj: g, kind: 'prop', index: i, label: opt.label, verb: 'Choose', radius: 99, pos: g.position, rec });
      rec.tag = this._addTag(g, opt.label, 2.2, 'prop');
    });
    this._onPick = onPick;
  }
  hideProps() {
    this.propObjs.forEach(p => { this.scene.remove(p.obj); disposeTree(p.obj); });
    this.propObjs = [];
    this.interactables = this.interactables.filter(i => i.kind !== 'prop');
    this.tags = (this.tags || []).filter(t => { if (t.el.classList.contains('prop')) { t.el.remove(); return false; } return true; });
  }
  eliminateProp(index) {
    const p = this.propObjs[index]; if (!p) return; p.eliminated = true;
    p.tag.classList.add('gone');
    this.interactables = this.interactables.filter(i => !(i.kind === 'prop' && i.index === index));
    this.bursts.burst(new THREE.Vector3(p.obj.position.x, p.obj.position.y + 1, p.obj.position.z), 20, { colors: [0x888888, 0x444444], speed: 2, gravity: -1, life: 0.9 });
  }
  propsCenter() { if (!this.propObjs.length) return null; const c = new THREE.Vector3(); this.propObjs.forEach(p => c.add(p.obj.position)); return c.multiplyScalar(1 / this.propObjs.length).add(new THREE.Vector3(0, 0.8, 0)); }
  propPos(index) { const p = this.propObjs[index]; return p ? p.obj.position.clone() : null; }

  // chests
  revealChest(i, open = true, instant = false) {
    const rec = this.chestObjs[i]; if (!rec) return null;
    rec.obj.visible = true; rec.spawn = instant ? 1 : 0.001; if (instant) rec.obj.scale.setScalar(rec.grand ? 1.5 : 1);
    if (open) setChestOpen(rec.obj, true, instant);
    return rec;
  }
  chestRec(i) { return this.chestObjs[i]; }
  celebrateChest(rec) {
    const p = rec.obj.position.clone(); p.y += 0.9;
    this.bursts.burst(p, 90, { colors: [0xffd24a, 0xfff3b0, 0xffffff, 0xff9d00], speed: 5.5, gravity: 5, life: 1.6, up: 1 });
    (this.coins ||= new CoinShower(this.scene, this.env.groundY)).spawn(p, rec.grand ? 40 : 18);
    this.chestLightTarget = 1; this.chestLightPos = rec.obj.position; this.chestLightTimer = 3.2;
  }
  fireworks(count = 8, interval = 0.45) {
    const o = this.player.position;
    for (let i = 0; i < count; i++) setTimeout(() => {
      const a = Math.random() * Math.PI * 2, r = 4 + Math.random() * 8;
      const p = new THREE.Vector3(o.x + Math.cos(a) * r, 9 + Math.random() * 6, o.z + Math.sin(a) * r);
      const sets = [[0xff5d73, 0xffd166], [0x06d6a0, 0xffffff], [0x4cc9f0, 0xb388ff], [0xffd24a, 0xff8c42]];
      this.bursts.firework(p, sets[(Math.random() * sets.length) | 0]); this.h.onFirework?.();
    }, i * interval * 1000);
  }
  focusOn(pos, seconds = 2.2) { this.focus = { target: pos.clone(), left: seconds, total: seconds }; }
  addShake(v) { this.shake = Math.max(this.shake, v); }
  npcReact(kind) { npcReact(this.npc, kind); }
  setBeacon(pos, color) {
    if (!pos) { this.beacon.visible = false; this.beaconTarget = null; return; }
    this.beaconTarget = pos; this.beacon.visible = true;
    this.beacon.userData.beam.material.color.set(color ?? 0xffd36a); this.beacon.userData.arrow.material.color.set(color ?? 0xffd36a);
  }
  setRing(color) {}

  // ------------------------------------------------------------------------------- movement
  _movePlayer(dt) {
    let ix = (this.keys['d'] || this.keys['arrowright'] ? 1 : 0) - (this.keys['a'] || this.keys['arrowleft'] ? 1 : 0) + this.joy.x;
    let iz = (this.keys['s'] || this.keys['arrowdown'] ? 1 : 0) - (this.keys['w'] || this.keys['arrowup'] ? 1 : 0) + this.joy.y;
    let moving = false;
    const dir = new THREE.Vector3();
    if (Math.abs(ix) > 0.05 || Math.abs(iz) > 0.05) {
      const len = Math.hypot(ix, iz); if (len > 1) { ix /= len; iz /= len; }
      const fwd = new THREE.Vector3(); this.camera.getWorldDirection(fwd); fwd.y = 0; fwd.normalize();
      const right = new THREE.Vector3(-fwd.z, 0, fwd.x); // fwd × up
      dir.addScaledVector(right, ix).addScaledVector(fwd, -iz);
      this.moveTarget = null; this.autoUse = null; moving = true;
    } else if (this.moveTarget) {
      const d = new THREE.Vector3(this.moveTarget.x - this.playerPos.x, 0, this.moveTarget.z - this.playerPos.z);
      const dist = d.length();
      const stop = this.autoUse ? Math.max(REACH - 0.6, 1.8) : 0.2;
      if (dist < stop) { const it = this.autoUse; this.moveTarget = null; this.autoUse = null; if (it) this._use(it); }
      else { dir.copy(d.normalize()); moving = true; }
    }
    if (moving && !this.locked) {
      const sp = WALK_SPEED * (this.keys['shift'] ? 1.5 : 1);
      this.playerVel.lerp(dir.multiplyScalar(sp), Math.min(1, dt * 12));
    } else this.playerVel.multiplyScalar(Math.max(0, 1 - dt * 12));
    const speed = this.playerVel.length();
    if (speed > 0.05) {
      let nx = this.playerPos.x + this.playerVel.x * dt, nz = this.playerPos.z + this.playerVel.z * dt;
      // bounds
      const b = this.env.bounds;
      if (b.kind === 'circle') { const r = Math.hypot(nx, nz); if (r > b.r) { nx *= b.r / r; nz *= b.r / r; } }
      else { nx = Math.max(-b.hx, Math.min(b.hx, nx)); nz = Math.max(-b.hz, Math.min(b.hz, nz)); }
      // circle colliders (push out)
      for (const c of this.env.colliders) {
        const dx = nx - c.x, dz = nz - c.z, rr = c.r + 0.38, d2 = dx * dx + dz * dz;
        if (d2 < rr * rr) { const d = Math.sqrt(d2) || 0.001; nx = c.x + dx / d * rr; nz = c.z + dz / d * rr; }
      }
      this.playerPos.x = nx; this.playerPos.z = nz;
      const targetRy = Math.atan2(this.playerVel.x, this.playerVel.z);
      let dr = targetRy - this.player.rotation.y; dr = Math.atan2(Math.sin(dr), Math.cos(dr));
      this.player.rotation.y += dr * Math.min(1, dt * 12);
      this._stepT = (this._stepT || 0) + dt * speed;
      if (this._stepT > 2.2) { this._stepT = 0; this.h.onStep?.(); }
    }
    const gy = this.env.groundY(this.playerPos.x, this.playerPos.z);
    this.playerPos.y += (gy - this.playerPos.y) * Math.min(1, dt * 14);
    this.player.position.copy(this.playerPos);
    animatePlayer(this.player, dt, speed, this.time);
  }

  // ------------------------------------------------------------------------------- frame loop
  _frame() {
    const dt = Math.min(0.05, this.clock.getDelta()); this.time += dt;
    const t = this.time;
    if (!this.env) return;
    this.env.update(t, dt);
    if (!this.menuMode) this.h.onTick?.(dt);

    if (this.menuMode) {
      // slow cinematic orbit around the NPC glade
      const e = this.env, a = t * 0.07 + 0.6, R = e.menuRadius || 17;
      this.camera.position.set(e.npc.x + Math.cos(a) * R, (e.menuHeight || 6.5) + Math.sin(t * 0.2) * 0.6, e.npc.z + Math.sin(a) * R);
      this.controls.enabled = false;
      this.camera.lookAt(e.npc.x, (e.npc.y ?? 0) + 2.2, e.npc.z);
    } else {
      this.controls.enabled = !this.paused;
      if (!this.paused) this._movePlayer(dt); else { animatePlayer(this.player, dt, 0, t); }
      // camera follow
      const want = new THREE.Vector3(this.playerPos.x, this.playerPos.y + 1.4, this.playerPos.z);
      if (this.focus) {
        this.focus.left -= dt;
        const k = Math.sin(Math.min(1, (this.focus.total - this.focus.left) / 0.7) * Math.PI / 2) * Math.min(1, this.focus.left / 0.6 + 0.0001);
        want.lerp(this.focus.target, Math.min(1, Math.max(0, k)) * 0.85);
        if (this.focus.left <= 0) this.focus = null;
      }
      const delta = want.clone().sub(this.controls.target).multiplyScalar(Math.min(1, dt * 6));
      this.controls.target.add(delta); this.camera.position.add(delta);
      this.controls.update();
      const bnd = this.env.cameraBounds;
      if (bnd) {
        const p = this.camera.position;
        p.x = Math.max(bnd.minX, Math.min(bnd.maxX, p.x)); p.z = Math.max(bnd.minZ, Math.min(bnd.maxZ, p.z)); p.y = Math.min(bnd.maxY, p.y);
      }
      const gy = this.env.groundY(this.camera.position.x, this.camera.position.z) + 0.6; if (this.camera.position.y < gy) this.camera.position.y = gy;
      if (this.shake > 0.001) { this.camera.position.x += (Math.random() - 0.5) * this.shake; this.camera.position.y += (Math.random() - 0.5) * this.shake; this.shake *= Math.max(0, 1 - dt * 6); }
      this._updateNearest();
    }

    // NPC faces player
    if (this.npc) {
      animateNPC(this.npc, dt, t);
      const target = this.menuMode ? 0 : Math.atan2(this.playerPos.x - this.npc.position.x, this.playerPos.z - this.npc.position.z);
      if (!this.menuMode) { let dr = target - this.npc.rotation.y; dr = Math.atan2(Math.sin(dr), Math.cos(dr)); this.npc.rotation.y += dr * Math.min(1, dt * 3); }
    }
    // clue orbs bob
    this.clueOrbs.forEach(o => { if (!o.obj.visible) return; const u = o.obj.userData; o.obj.position.y = o.base + Math.sin(t * 2 + o.index) * 0.18; u.ring.scale.setScalar(1 + Math.sin(t * 3) * 0.12); u.halo.material.opacity = 0.55 + 0.25 * Math.sin(t * 4); u.ring.rotation.z = t; });
    this.gemObjs.forEach(g => { if (!g.obj.visible) return; g.obj.position.y = g.base + Math.sin(t * 2.2 + g.base) * 0.12; g.obj.userData.gem.rotation.y = t * 1.8; });
    // props pop in & spin
    this.propObjs.forEach(p => {
      const k = Math.min(1, Math.max(0, (t - p.born) * 2.2)); const e = 1 - Math.pow(1 - k, 3);
      const s = p.eliminated ? Math.max(0.001, p.obj.scale.x - dt * 3) : (e * (1 + Math.sin(k * Math.PI) * 0.15));
      p.obj.scale.setScalar(Math.max(0.001, s));
      const face = Math.atan2(this.camera.position.x - p.obj.position.x, this.camera.position.z - p.obj.position.z);
      p.spin.rotation.y = face + Math.sin(t * 1.1 + p.index * 1.7) * 0.5; p.spin.position.y = 0.62 + Math.sin(t * 2 + p.index) * 0.05;
      p.ring.material.opacity = (p === this.hoverProp ? 1 : 0.6 + Math.sin(t * 3 + p.index) * 0.25);
      p.ring.scale.setScalar(this.hover && this.hover.rec === p ? 1.12 : 1);
      p.obj.visible = !p.eliminated || s > 0.01;
    });
    // chests pop in
    this.chestObjs.forEach(c => {
      if (!c.obj.visible) return;
      if (c.spawn > 0 && c.spawn < 1) { c.spawn = Math.min(1, c.spawn + dt * 2.5); const e = 1 - Math.pow(1 - c.spawn, 3); const full = c.grand ? 1.5 : 1; c.obj.scale.setScalar(full * (e + Math.sin(c.spawn * Math.PI) * 0.18)); }
      updateChest(c.obj, dt, t);
    });
    if (this.chestLightTimer > 0) { this.chestLightTimer -= dt; this.chestLight.position.copy(this.chestLightPos).add(new THREE.Vector3(0, 1.4, 0)); this.chestLight.intensity = 12 * Math.min(1, this.chestLightTimer / 0.8) * Math.min(1, (3.2 - this.chestLightTimer) / 0.2); } else this.chestLight.intensity = 0;
    if (this.coins) this.coins.update(dt);
    this.bursts.update(dt);
    // beacon
    if (this.beaconTarget && this.beacon.visible) {
      this.beacon.position.set(this.beaconTarget.x, this.beaconTarget.y, this.beaconTarget.z);
      this.beacon.userData.arrow.position.y = 5.4 + Math.sin(t * 3) * 0.25; this.beacon.userData.arrow.rotation.y = t * 2;
    }
    this._updateTags();
    if (this.composer) this.composer.render(); else this.renderer.render(this.scene, this.camera);
  }

  _updateNearest() {
    let best = null, bd = 1e9; const p = this.playerPos;
    for (const it of this.interactables) {
      if (!it.obj.visible || it.kind === 'prop') continue;
      const d = Math.hypot(it.pos.x - p.x, it.pos.z - p.z);
      if (d < Math.max(REACH, it.radius) && d < bd) { bd = d; best = it; }
    }
    if (best !== this.nearest) { this.nearest = best; this.h.onNearest?.(best); }
  }

  _updateTags() {
    const v = new THREE.Vector3(), w = innerWidth, h = innerHeight;
    (this.tags || []).forEach(t => {
      if (!t.obj.visible && !t.el.classList.contains('prop')) { t.el.style.display = 'none'; return; }
      t.obj.getWorldPosition(v); v.y += t.h;
      const dist = v.distanceTo(this.camera.position);
      v.project(this.camera);
      const on = v.z < 1 && Math.abs(v.x) < 1.1 && Math.abs(v.y) < 1.1 && !this.menuMode && dist < 28;
      t.el.style.display = on ? 'block' : 'none';
      if (on) t.el.style.transform = `translate(-50%,-100%) translate(${((v.x + 1) / 2 * w).toFixed(1)}px,${((1 - v.y) / 2 * h).toFixed(1)}px)`;
    });
  }
}
