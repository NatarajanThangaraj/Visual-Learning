// Procedural audio: generative background music + synthesized sound effects (no audio files).
// Music and SFX have independent mute switches; state is remembered between visits.

const SCALES = {
  forest:    { root: 196.0, steps: [0, 2, 3, 7, 9, 12, 14], tempo: 70, wave: 'triangle', noise: 'wind' },      // G dorian-ish
  temple:    { root: 174.6, steps: [0, 1, 4, 5, 7, 8, 11], tempo: 78, wave: 'sine',     noise: 'rumble' },    // phrygian dominant
  detective: { root: 146.8, steps: [0, 3, 5, 6, 7, 10, 12], tempo: 62, wave: 'sine',    noise: 'rain' },      // blues-ish noir
  island:    { root: 220.0, steps: [0, 2, 4, 7, 9, 12, 14], tempo: 96, wave: 'triangle', noise: 'waves' },    // major pentatonic
  menu:      { root: 196.0, steps: [0, 2, 3, 7, 9, 12, 14], tempo: 66, wave: 'triangle', noise: 'wind' }
};

export class AudioManager {
  constructor() {
    this.ctx = null;
    this.musicOn = this._load('music', true);
    this.sfxOn = this._load('sfx', true);
    this.theme = null;
    this._timer = null;
    this._step = 0;
    this._noiseNodes = [];
  }

  _load(k, d) { try { const v = localStorage.getItem('riddleQuest.audio.' + k); return v === null ? d : v === '1'; } catch { return d; } }
  _save(k, v) { try { localStorage.setItem('riddleQuest.audio.' + k, v ? '1' : '0'); } catch { /* ignore */ } }

  /** Must be called from a user gesture. */
  init() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    this.ctx = new AC();
    const c = this.ctx;
    this.master = c.createGain(); this.master.gain.value = 0.9; this.master.connect(c.destination);
    this.musicGain = c.createGain(); this.musicGain.gain.value = this.musicOn ? 0.55 : 0; this.musicGain.connect(this.master);
    this.sfxGain = c.createGain(); this.sfxGain.gain.value = this.sfxOn ? 0.8 : 0; this.sfxGain.connect(this.master);
    // Soft echo for music
    this.delay = c.createDelay(1.0); this.delay.delayTime.value = 0.42;
    const fb = c.createGain(); fb.gain.value = 0.38;
    const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 1800;
    this.delay.connect(lp); lp.connect(fb); fb.connect(this.delay);
    this.musicBus = c.createGain(); this.musicBus.connect(this.musicGain);
    this.musicBus.connect(this.delay); lp.connect(this.musicGain);
    // Noise buffer (2s) for ambience
    const len = c.sampleRate * 2, buf = c.createBuffer(1, len, c.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    this.noiseBuf = buf;
    if (this.theme) this.setTheme(this.theme, true);
  }

  setMusic(on) { this.musicOn = on; this._save('music', on); if (this.musicGain) this.musicGain.gain.setTargetAtTime(on ? 0.55 : 0, this.ctx.currentTime, 0.1); }
  setSfx(on) { this.sfxOn = on; this._save('sfx', on); if (this.sfxGain) this.sfxGain.gain.setTargetAtTime(on ? 0.8 : 0, this.ctx.currentTime, 0.05); }

  setTheme(name, force = false) {
    if (!force && this.theme === name && this._timer) return;
    this.theme = name;
    if (!this.ctx) return;
    clearInterval(this._timer);
    this._stopNoise();
    const th = SCALES[name] || SCALES.menu;
    this._startNoise(th.noise);
    this._step = 0;
    const beat = 60 / th.tempo;
    const tick = () => this._musicStep(th, beat);
    this._timer = setInterval(tick, beat * 500); // eighth notes
    tick();
  }

  _musicStep(th, beat) {
    const c = this.ctx; if (!c || c.state !== 'running') return;
    const t = c.currentTime + 0.05;
    const s = this._step++;
    const note = (i, oct = 1) => th.root * oct * Math.pow(2, th.steps[((i % th.steps.length) + th.steps.length) % th.steps.length] / 12);
    // Slow pad chord every 16 steps
    if (s % 16 === 0) {
      const prog = [0, 3, 4, 2][(s / 16) % 4 | 0];
      [0, 2, 4].forEach(k => this._tone(note(prog + k, 0.5), t, beat * 8, th.wave === 'sine' ? 'sine' : 'triangle', 0.07, this.musicBus, 1.5));
    }
    // Bass on beats
    if (s % 4 === 0) this._tone(note([0, 3, 4, 2][(s / 16 | 0) % 4] , 0.25), t, beat * 1.8, 'sine', 0.16, this.musicBus, 0.05);
    // Random melodic arpeggio (sparse for a mysterious feel)
    if (Math.random() < 0.55) {
      const idx = Math.floor(Math.random() * 7);
      this._tone(note(idx, 1), t, beat * (0.8 + Math.random()), th.wave, 0.09, this.musicBus, 0.01);
      if (Math.random() < 0.18) this._tone(note(idx + 2, 2), t + beat * 0.25, beat * 0.6, 'sine', 0.05, this.musicBus, 0.01);
    }
  }

  _tone(freq, t, dur, type, vol, dest, attack = 0.01) {
    const c = this.ctx, o = c.createOscillator(), g = c.createGain();
    o.type = type; o.frequency.value = freq;
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(vol, t + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(dest || this.sfxGain);
    o.start(t); o.stop(t + dur + 0.05);
  }

  _startNoise(kind) {
    const c = this.ctx;
    const src = c.createBufferSource(); src.buffer = this.noiseBuf; src.loop = true;
    const f = c.createBiquadFilter(), g = c.createGain();
    const lfo = c.createOscillator(), lg = c.createGain();
    lfo.connect(lg); lg.connect(g.gain);
    if (kind === 'wind')   { f.type = 'bandpass'; f.frequency.value = 420; f.Q.value = 0.6; g.gain.value = 0.05; lfo.frequency.value = 0.13; lg.gain.value = 0.035; }
    if (kind === 'rumble') { f.type = 'lowpass';  f.frequency.value = 140; g.gain.value = 0.12; lfo.frequency.value = 0.07; lg.gain.value = 0.05; }
    if (kind === 'rain')   { f.type = 'highpass'; f.frequency.value = 3000; g.gain.value = 0.045; lfo.frequency.value = 0.2; lg.gain.value = 0.01; }
    if (kind === 'waves')  { f.type = 'lowpass';  f.frequency.value = 700; g.gain.value = 0.07; lfo.frequency.value = 0.11; lg.gain.value = 0.06; }
    src.connect(f); f.connect(g); g.connect(this.musicGain);
    src.start(); lfo.start();
    this._noiseNodes = [src, lfo];
  }
  _stopNoise() { this._noiseNodes.forEach(n => { try { n.stop(); } catch { /* ignore */ } }); this._noiseNodes = []; }

  // --- Sound effects ---------------------------------------------------------------
  play(name) {
    const c = this.ctx; if (!c || !this.sfxOn) return;
    if (c.state === 'suspended') c.resume();
    const t = c.currentTime;
    const tn = (f, d, type = 'sine', v = 0.25, at = 0, atk = 0.005) => this._tone(f, t + at, d, type, v, this.sfxGain, atk);
    switch (name) {
      case 'click': tn(660, 0.08, 'triangle', 0.15); break;
      case 'open': tn(440, 0.12, 'triangle', 0.18); tn(660, 0.16, 'triangle', 0.18, 0.07); break;
      case 'clue': [523, 659, 784].forEach((f, i) => tn(f, 0.35, 'sine', 0.2, i * 0.08)); break;
      case 'gem': tn(1175, 0.25, 'sine', 0.2); tn(1568, 0.35, 'sine', 0.18, 0.08); break;
      case 'hint': tn(392, 0.3, 'sine', 0.2); tn(330, 0.4, 'sine', 0.18, 0.12); break;
      case 'correct': [523, 659, 784, 1047].forEach((f, i) => tn(f, 0.4, 'triangle', 0.22, i * 0.09)); break;
      case 'wrong': tn(160, 0.35, 'sawtooth', 0.14); tn(120, 0.45, 'sawtooth', 0.14, 0.12); break;
      case 'timeout': [330, 262, 196].forEach((f, i) => tn(f, 0.4, 'triangle', 0.2, i * 0.18)); break;
      case 'chest': { // creak + sparkle shimmer
        const o = c.createOscillator(), g = c.createGain(), f = c.createBiquadFilter();
        o.type = 'sawtooth'; o.frequency.setValueAtTime(90, t); o.frequency.linearRampToValueAtTime(190, t + 0.6);
        f.type = 'bandpass'; f.frequency.value = 500; f.Q.value = 4;
        g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.1, t + 0.15); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.7);
        o.connect(f); f.connect(g); g.connect(this.sfxGain); o.start(t); o.stop(t + 0.75);
        [1047, 1319, 1568, 2093, 1760].forEach((fr, i) => tn(fr, 0.5, 'sine', 0.12, 0.45 + i * 0.07));
        break; }
      case 'coin': tn(1319, 0.12, 'square', 0.06); tn(1760, 0.2, 'square', 0.06, 0.06); break;
      case 'fanfare': [523, 523, 523, 659, 784, 659, 784, 1047].forEach((f, i) => tn(f, i === 7 ? 0.9 : 0.22, 'triangle', 0.24, i * 0.14)); tn(262, 1.4, 'sawtooth', 0.06, 0); break;
      case 'firework': { const f0 = 300 + Math.random() * 300; tn(f0, 0.5, 'sawtooth', 0.04); tn(f0 * 3, 0.4, 'sine', 0.08, 0.15); break; }
      case 'whoosh': tn(220, 0.3, 'sine', 0.1); break;
      case 'lock': tn(200, 0.12, 'square', 0.08); tn(150, 0.15, 'square', 0.08, 0.1); break;
      case 'step': tn(90 + Math.random() * 30, 0.06, 'sine', 0.05); break;
      case 'tick': tn(1000, 0.04, 'square', 0.04); break;
    }
  }
}
