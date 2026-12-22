// Game controller: connects the 3D world, the riddle data, scoring state, UI and audio.
import { LEVELS, SCORING } from './riddles.js';

const $ = (s) => document.querySelector(s);
const sleep = (ms) => new Promise(r => setTimeout(r, ms));

export class Game {
  constructor(world, ui, audio, state) {
    Object.assign(this, { world, ui, audio, state });
    this.playing = false;
    this.busy = false;           // cinematic moments where input is ignored
    this.queue = [];
    this.notes = [];             // notes (hints / clues) for the active riddle
    this.eliminated = new Set();
    this.clueSeen = {};          // riddle id -> clue found (persists across timeouts within a level)
    this.introSeen = false;
    this.riddleOpen = false;
    this.overlayOpen = false;
    this.afterBoard = null;
    this._lastTick = -1;
  }

  // ------------------------------------------------------------------ world callbacks
  handlers() {
    return {
      onUserGesture: () => this.audio.init(),
      onInteract: (it) => this.onInteract(it),
      onNearest: (it) => this.onNearest(it),
      onTick: (dt) => this.tick(dt),
      onStep: () => this.audio.play('step'),
      onFirework: () => this.audio.play('firework'),
      onMoveMarker: () => {}
    };
  }

  get level() { return this.state.level; }
  get npcName() { return this.level.npc.name; }

  // ------------------------------------------------------------------ menu flow
  showMenu() {
    this.playing = false; this.busy = false; this.world.paused = false;
    this.ui.showPause(false); this.ui.hideDialog(); this.ui.setTimer(null);
    this.world.loadLevel(LEVELS[0], { menu: true });
    this.audio.setTheme('menu');
    this.ui.initStart({ name: this.state.name, hasSave: this.state.hasSave() });
  }

  async newGame() {
    this.audio.init(); this.audio.play('click');
    this.state.setName(this.ui.nameValue);
    this.state.reset(); this.state.wipe();
    await this.startLevel(0, { fresh: true });
  }
  async resumeGame() {
    this.audio.init(); this.audio.play('click');
    this.state.setName(this.ui.nameValue || this.state.name);
    const idx = this.state.load();
    await this.startLevel(idx, { resume: true });
  }

  // ------------------------------------------------------------------ level loading
  async startLevel(i, { fresh = false, resume = false } = {}) {
    const curtain = $('#curtain'); curtain.classList.add('on');
    await sleep(380);
    if (!resume) this.state.beginLevel(i);
    this.playing = false; this.busy = false; this.riddleOpen = false;
    this.ui.hideStart(); this.ui.hideDialog(); this.ui.hideChip(); this.ui.setPrompt(null);
    const lv = this.state.level, w = this.world;
    w.paused = false; w.loadLevel(lv);
    this.audio.setTheme(lv.theme);
    this.eliminated = new Set(); this.notes = []; this.clueSeen = {};
    this.queue = this.state.pending().map(r => r.id);
    this.introSeen = this.state.solved.length > 0;
    this.ui.setLevel(i, lv, lv.riddles.length);
    this.ui.showHUD(true); this.ui.showJoystick(true);
    // restore progress in the scene
    lv.riddles.forEach((r, k) => { if (this.state.solved.includes(r.id)) w.revealChest(k, true, true); });
    this.state.gems.forEach(id => { const g = w.gemRecord(id); if (g) w.setGemTaken(g, true); });
    this.refreshHUD();
    this.playing = true;
    this.updateObjective();
    curtain.classList.remove('on');
    this.titleCard(i, lv);
  }

  titleCard(i, lv) {
    const t = $('#titlecard'); t.innerHTML = `<small>Realm ${i + 1}</small><h2>${lv.name}</h2><span>${lv.subtitle}</span>`;
    t.classList.remove('show'); void t.offsetWidth; t.classList.add('show');
  }

  refreshHUD() {
    const s = this.state, lv = s.level;
    this.ui.setScore(s.total);
    this.ui.setProgress(s.solved.length, lv.riddles.length, !!s.current);
    this.ui.setGems(s.gems.length, 4);
  }

  updateObjective() {
    const s = this.state, w = this.world, npcPos = w.npc.position.clone();
    npcPos.y = (w.npc.position.y || 0) + 0.2;
    let text = '', beacon = npcPos, color = 0xffd36a;
    if (s.levelDone) { text = 'Open the grand treasure chest!'; beacon = null; }
    else if (!s.current) { text = this.introSeen ? `Return to ${this.npcName} for the next riddle` : `Find ${this.npcName} — follow the golden beacon`; }
    else {
      const c = s.current;
      if (c.riddle.type === 'object') { text = 'Choose the right object on the pedestals'; beacon = null; }
      else if (!this.clueSeen[c.riddle.id]) { const o = w.clueOrbs[c.riddle.clueSpot]; text = this.riddleOpen ? 'Answer — or explore to find a clue' : 'Find the glowing clue, or answer anytime'; beacon = o ? o.obj.position.clone().add({ x: 0, y: -1, z: 0 }) : null; color = this.world.env.clueColor; }
      else { text = `Return to ${this.npcName} to answer`; }
    }
    this.ui.setObjective(text);
    w.setBeacon(beacon, color);
  }

  // ------------------------------------------------------------------ per-frame logic
  tick(dt) {
    if (!this.playing || this.world.paused || this.overlayOpen) return;
    const c = this.state.current;
    if (!c || this.busy) return;
    c.timeLeft -= dt;
    this.ui.setTimer(c.timeLeft, this.level.time);
    const sec = Math.ceil(c.timeLeft);
    if (c.timeLeft <= 5 && sec !== this._lastTick && c.timeLeft > 0) { this._lastTick = sec; this.audio.play('tick'); }
    if (c.timeLeft <= 0) this.timeout();
  }

  onNearest(it) {
    if (!it || this.ui.dialogOpen || this.busy) { this.ui.setPrompt(null); return; }
    const txt = it.kind === 'npc' ? `Talk to ${this.npcName}` : it.kind === 'clue' ? 'Inspect the clue' : 'Collect star shard';
    this.ui.setPrompt(txt, () => this.world.useNearest());
  }

  // ------------------------------------------------------------------ interactions
  onInteract(it) {
    if (!this.playing || this.busy || this.world.paused) return;
    this.audio.init();
    if (it.kind === 'npc') {
      if (this.state.levelDone) return;
      if (this.state.current) this.openRiddle();
      else this.talkToNpc();
    } else if (it.kind === 'clue') this.foundClue();
    else if (it.kind === 'gem') this.collectGem(it);
    else if (it.kind === 'prop') this.answer(it.index);
  }

  talkToNpc() {
    this.ui.setPrompt(null); this.world.npcReact('think'); this.audio.play('open');
    const go = () => { this.ui.hideDialog(); this.beginRiddle(); };
    if (!this.introSeen) {
      this.introSeen = true;
      this.ui.speak(this.npcName, this.level.intro, [{ label: 'Hear the first riddle', primary: true, onClick: go }], `${this.level.name}`);
    } else {
      const lines = ['Ready for another? Listen closely…', 'Sharp mind, traveller! Here comes the next one.', 'Let us see if lightning strikes twice…'];
      this.ui.speak(this.npcName, lines[this.state.solved.length % lines.length], [{ label: 'Bring it on', primary: true, onClick: go }]);
    }
  }

  beginRiddle() {
    const id = this.queue[0]; if (!id) return;
    const r = this.level.riddles.find(x => x.id === id);
    const cur = this.state.startRiddle(r);
    this.eliminated = new Set(); this.notes = [];
    this.clueSeen[r.id] = this.clueSeen[r.id] || false;
    if (this.clueSeen[r.id]) this.notes.push({ kind: 'clue', text: r.clue });
    this._lastTick = -1;
    if (r.type === 'object') { this.world.showProps(r.options, null); const pc = this.world.propsCenter(); if (pc) this.world.focusOn(pc, 2.6); }
    if (!this.clueSeen[r.id]) this.world.activeClue(r.clueSpot);
    this.riddleOpen = true; this.renderRiddle();
    this.ui.setTimer(cur.timeLeft, this.level.time);
    this.refreshHUD(); this.updateObjective();
  }

  renderRiddle() {
    const c = this.state.current, r = c.riddle, lv = this.level;
    this.ui.setPrompt(null);
    this.ui.showRiddle({
      npc: this.npcName, index: lv.riddles.indexOf(r), total: lv.riddles.length, text: r.text, type: r.type,
      options: r.type === 'choice' ? r.options : [], hintsUsed: c.hints, eliminated: this.eliminated, notes: this.notes
    }, {
      onAnswer: (i) => this.answer(i), onHint: () => this.hint(), onExplore: () => this.collapse()
    });
  }

  openRiddle() { if (!this.state.current) return; this.riddleOpen = true; this.audio.play('open'); this.renderRiddle(); this.updateObjective(); }
  collapse() {
    this.riddleOpen = false; this.ui.hideDialog();
    const c = this.state.current; if (!c) return;
    this.ui.showChip('open', () => this.openRiddle());
    this.ui.setTimer(c.timeLeft, this.level.time);
    this.updateObjective();
  }

  foundClue() {
    const c = this.state.current; if (!c) return;
    const r = c.riddle; this.clueSeen[r.id] = true; c.clueFound = true;
    this.notes.push({ kind: 'clue', text: r.clue });
    this.world.markClueFound(r.clueSpot); this.world.clearClueInteractable();
    this.world.bursts.burst(this.world.clueOrbs[r.clueSpot].obj.position, 40, { colors: [this.world.env.clueColor, 0xffffff], speed: 3.5, gravity: -0.5, life: 1.2 });
    this.audio.play('clue'); this.ui.toast('Clue discovered!', 'good');
    this.riddleOpen = true; this.renderRiddle(); this.updateObjective();
  }

  collectGem(it) {
    const id = it.id, pts = this.state.collectGem(id); if (!pts) return;
    this.world.setGemTaken(it.rec, true, true); this.world.interactables = this.world.interactables.filter(x => x !== it);
    this.audio.play('gem'); this.ui.toast(`Star shard found!  +${SCORING.gem}`, 'gold');
    this.ui.floater(`+${pts}`, 'star shard'); this.ui.setScore(this.state.total, true); this.ui.setGems(this.state.gems.length, 4);
  }

  hint() {
    const c = this.state.current; if (!c) return;
    const res = this.state.useHint(); if (!res) return;
    const r = c.riddle;
    this.audio.play('hint'); this.world.npcReact('think');
    if (res.penalty) this.ui.floater(`−${res.penalty}`, 'hint used', true);
    this.ui.setScore(this.state.total, true);
    this.notes.push({ kind: 'hint', text: r.hints[res.level - 1] });
    this.ui.addNote('hint', r.hints[res.level - 1]);
    if (res.level === 2) {
      const wrong = r.options.map((_, i) => i).filter(i => i !== r.answer && !this.eliminated.has(i));
      if (wrong.length > 1) {
        const k = wrong[(Math.random() * wrong.length) | 0]; this.eliminated.add(k);
        if (r.type === 'choice') this.ui.disableOption(k); else this.world.eliminateProp(k);
        this.ui.toast('One wrong answer fades away…');
      }
    }
    this.ui.setHintDisabled(c.hints >= 2);
  }

  answer(i) {
    const c = this.state.current; if (!c || this.busy || this.eliminated.has(i)) return;
    if (i === c.riddle.answer) this.success(i); else this.wrong(i);
  }

  wrong(i) {
    const c = this.state.current, r = c.riddle, w = this.world;
    c.wrong++; this.eliminated.add(i);
    this.audio.play('wrong'); this.ui.flash('bad'); w.npcReact('sad'); w.addShake(0.22);
    const at = r.type === 'object' ? w.propPos(i) : w.npc.position.clone().add({ x: 0, y: 2.2, z: 0 });
    if (at) { at.y += 0.9; w.bursts.burst(at, 30, { colors: [0x6b2b3a, 0x2b2b3a, 0xff4d6d], speed: 2.5, gravity: 1.5, life: 0.9 }); }
    if (r.type === 'choice') this.ui.disableOption(i, true); else w.eliminateProp(i);
    const quips = ['Not quite — think again!', 'Hmm, no. Look closer…', 'Wrong path! Try another answer.'];
    this.ui.toast(quips[c.wrong % quips.length], 'bad');
  }

  async success(i) {
    this.busy = true;
    const w = this.world, ui = this.ui, lv = this.level, c = this.state.current, r = c.riddle;
    const chestIdx = lv.riddles.indexOf(r);
    const res = this.state.answerCorrect();
    this.queue = this.queue.filter(id => id !== r.id);
    this.audio.play('correct'); ui.flash('good'); w.npcReact('happy');
    if (r.type === 'choice') ui.markRight(i); else { const p = w.propPos(i); if (p) { p.y += 1; w.bursts.burst(p, 50, { colors: [0xffe27a, 0xffffff], speed: 4, gravity: 1, life: 1.2 }); } }
    res.parts.forEach((p, k) => ui.floater(`+${p.value}`, p.label, false, k * 420));
    setTimeout(() => ui.setScore(this.state.total, true), 200);
    ui.setTimer(null); this.ui.setPrompt(null);
    w.clearClueInteractable(); w.hideAllClues(); w.setBeacon(null);
    this.refreshHUD();
    await sleep(1100);
    ui.hideDialog(); ui.hideChip(); w.hideProps();
    // chest reveal
    const rec = w.revealChest(chestIdx, true);
    this.audio.play('chest'); await sleep(250);
    w.celebrateChest(rec); w.focusOn(rec.obj.position.clone().add({ x: 0, y: 1, z: 0 }), 2.4);
    this.audio.play('coin'); setTimeout(() => this.audio.play('coin'), 220); setTimeout(() => this.audio.play('coin'), 480);
    await sleep(2500);
    this.busy = false;
    if (this.state.levelDone) { await this.finishLevel(); return; }
    this.updateObjective();
    ui.speak(this.npcName, `${r.reveal} Well solved! ${this.state.pending().length === 1 ? 'Only one riddle remains.' : `${this.state.pending().length} riddles remain.`}`, [
      { label: 'Next riddle', primary: true, onClick: () => { ui.hideDialog(); this.beginRiddle(); } },
      { label: 'Explore a little', onClick: () => { ui.hideDialog(); this.updateObjective(); } }
    ], `Riddle ${this.state.solved.length} of ${lv.riddles.length} solved`);
  }

  timeout() {
    const c = this.state.current; if (!c || this.busy) return;
    const r = c.riddle, w = this.world;
    this.audio.play('timeout'); this.ui.flash('bad'); w.npcReact('sad');
    this.ui.hideDialog(); this.ui.hideChip(); this.ui.setTimer(null);
    w.hideProps(); w.clearClueInteractable(); w.hideAllClues();
    this.queue = this.queue.filter(id => id !== r.id); this.queue.push(r.id);
    this.state.current = null; this.refreshHUD();
    this.ui.speak(this.npcName, 'Time is up! The riddle slips away like mist… but I shall ask it again. Keep your wits about you.', [
      { label: 'Ask again', primary: true, onClick: () => { this.ui.hideDialog(); this.beginRiddle(); } },
      { label: 'Explore', onClick: () => { this.ui.hideDialog(); this.updateObjective(); } }
    ], 'Out of time');
    this.updateObjective();
  }

  async finishLevel() {
    this.busy = true;
    const w = this.world, lv = this.level, idx = this.state.levelIndex;
    this.ui.setObjective('The grand chest awaits…'); w.setBeacon(null);
    await sleep(500);
    const rec = w.revealChest(lv.riddles.length, true);
    this.audio.play('fanfare'); this.audio.play('chest');
    await sleep(350);
    w.celebrateChest(rec); w.focusOn(rec.obj.position.clone().add({ x: 0, y: 1.5, z: 0 }), 3.4); w.addShake(0.08);
    w.fireworks(11, 0.4); w.npcReact('happy');
    for (let k = 0; k < 6; k++) setTimeout(() => this.audio.play('coin'), 200 + k * 160);
    const sum = this.state.completeLevel();
    this.ui.setScore(this.state.total, true); this.ui.floater(`+${SCORING.levelComplete}`, 'level complete'); this.refreshHUD();
    await sleep(4300);
    this.busy = false;
    this.showComplete(sum, idx);
  }

  showComplete(sum, idx) {
    const lv = LEVELS[idx], last = sum.last, next = LEVELS[idx + 1];
    const rows = [
      ['Riddles, bonuses & shards', String(sum.levelScore - sum.bonus)],
      ['Level completion', '+' + sum.bonus],
      ['Hints used', String(sum.hints)],
      ['Star shards', `${sum.gems} / 4`],
      ['Total score', String(sum.total), true]
    ];
    const buttons = last
      ? [{ label: 'Hall of Fame', primary: true, onClick: () => { this.afterBoard = () => this.toMenu(); this.ui.showBoard(this.state.leaderboard(), this.state.name); this.overlayOpen = true; } },
         { label: 'Play again', onClick: () => this.newGameFromEnd() }]
      : [{ label: `Next: ${next.name}`, primary: true, onClick: () => this.startLevel(idx + 1) },
         { label: 'Replay realm', onClick: () => this.startLevel(idx) },
         { label: 'Main menu', onClick: () => this.toMenu() }];
    this.ui.showComplete({
      title: last ? 'Treasure Master!' : `${lv.name} Complete!`,
      sub: lv.outro, stars: sum.stars, rows, buttons
    });
  }
  async newGameFromEnd() { this.state.reset(); this.state.wipe(); await this.startLevel(0, { fresh: true }); }

  // ------------------------------------------------------------------ pause & menus
  togglePause() {
    if (!this.playing) return;
    if (this.overlayOpen) return;
    const p = !this.world.paused; this.world.paused = p; this.ui.showPause(p);
    this.ui.setPrompt(null); this.audio.play('click');
  }
  pauseAction(act) {
    this.audio.init(); this.audio.play('click');
    if (act === 'resume') { this.world.paused = false; this.ui.showPause(false); }
    else if (act === 'levels') { this.overlayOpen = true; this.ui.showLevels(this.state, (i) => { this.overlayOpen = false; this.ui.showPause(false); if (i === this.state.levelIndex && this.state.solved.length > 0) { this.world.paused = false; } else this.startLevel(i); }); }
    else if (act === 'board') { this.overlayOpen = true; this.ui.showBoard(this.state.leaderboard(), this.state.name); }
    else if (act === 'restart') { this.ui.showPause(false); this.startLevel(this.state.levelIndex); }
    else if (act === 'menu') { this.state.save(); this.toMenu(); }
  }
  overlayClosed() {
    this.overlayOpen = false;
    if (this.afterBoard) { const f = this.afterBoard; this.afterBoard = null; f(); }
  }
  toMenu() { this.ui.showPause(false); this.overlayOpen = false; $('#complete').classList.add('hidden'); this.ui.showHUD(false); this.ui.showJoystick(false); this.showMenu(); }
}
