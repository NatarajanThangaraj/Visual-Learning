// DOM user interface: HUD, dialogs, overlays. Contains no game rules.
import { LEVELS } from './riddles.js';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html !== undefined) e.innerHTML = html; return e; };
const esc = (s) => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

const ICON = {
  music: '<svg viewBox="0 0 24 24"><path fill="currentColor" d="M9 18V6l10-2v12.2a3 3 0 1 1-2-2.8V7.3L11 8.5V18a3 3 0 1 1-2-2.8z"/></svg>',
  musicOff: '<svg viewBox="0 0 24 24"><path fill="currentColor" d="M9 18V6l10-2v12.2a3 3 0 1 1-2-2.8V7.3L11 8.5V18a3 3 0 1 1-2-2.8z"/><path stroke="#ff6b7a" stroke-width="2.4" stroke-linecap="round" d="M3 3l18 18"/></svg>',
  sfx: '<svg viewBox="0 0 24 24"><path fill="currentColor" d="M3 9v6h4l5 4V5L7 9z"/><path fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" d="M16 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12"/></svg>',
  sfxOff: '<svg viewBox="0 0 24 24"><path fill="currentColor" d="M3 9v6h4l5 4V5L7 9z"/><path stroke="#ff6b7a" stroke-width="2.4" stroke-linecap="round" d="M16 9l5 6m0-6l-5 6"/></svg>',
  lock: '<svg viewBox="0 0 24 24" width="40" height="40"><path fill="#fff" d="M17 9V7a5 5 0 0 0-10 0v2H5v12h14V9zm-8 0V7a3 3 0 0 1 6 0v2z"/></svg>',
  forest: '<svg viewBox="0 0 64 64"><path fill="#8fe3b0" d="M32 4l16 22h-8l12 16H12l12-16h-8z"/><path fill="#5a3d26" d="M29 42h6v14h-6z"/></svg>',
  temple: '<svg viewBox="0 0 64 64"><path fill="#ffd9a0" d="M32 6L6 22h52zM10 26h8v26h-8zm18 0h8v26h-8zm18 0h8v26h-8zM6 54h52v6H6z"/></svg>',
  detective: '<svg viewBox="0 0 64 64"><circle cx="27" cy="27" r="16" fill="none" stroke="#ffe3b0" stroke-width="6"/><path stroke="#ffe3b0" stroke-width="8" stroke-linecap="round" d="M39 39l18 18"/></svg>',
  island: '<svg viewBox="0 0 64 64"><path fill="#fff1c0" d="M6 52q26-16 52 0z"/><path stroke="#6b4a2b" stroke-width="4" fill="none" d="M32 46V22"/><path fill="#5bd18b" d="M32 22c-10-2-16 4-18 8 8-3 13-2 18-8zm0 0c10-2 16 4 18 8-8-3-13-2-18-8zm0 0c-4-8-12-9-16-8 6 1 11 4 16 8zm0 0c4-8 12-9 16-8-6 1-11 4-16 8z"/></svg>'
};

export class UI {
  constructor(audio) {
    this.audio = audio;
    this.d = $('#dialog');
    this.h = {};
    this.bindStatic();
  }

  bindStatic() {
    const upd = () => {
      ['#btn-music', '#s-music'].forEach(s => { const b = $(s); b.innerHTML = this.audio.musicOn ? ICON.music : ICON.musicOff; b.classList.toggle('off', !this.audio.musicOn); b.title = 'Music'; });
      ['#btn-sfx', '#s-sfx'].forEach(s => { const b = $(s); b.innerHTML = this.audio.sfxOn ? ICON.sfx : ICON.sfxOff; b.classList.toggle('off', !this.audio.sfxOn); b.title = 'Sound effects'; });
    };
    this.refreshAudio = upd; upd();
    const toggleMusic = () => { this.audio.init(); this.audio.setMusic(!this.audio.musicOn); upd(); };
    const toggleSfx = () => { this.audio.init(); this.audio.setSfx(!this.audio.sfxOn); upd(); this.audio.play('click'); };
    ['#btn-music', '#s-music'].forEach(s => $(s).addEventListener('click', toggleMusic));
    ['#btn-sfx', '#s-sfx'].forEach(s => $(s).addEventListener('click', toggleSfx));
    addEventListener('keydown', e => { if (e.key.toLowerCase() === 'm' && e.target.tagName !== 'INPUT') toggleMusic(); });
    $$('[data-close]').forEach(b => b.addEventListener('click', () => { this.audio.play('click'); b.closest('.screen').classList.add('hidden'); this.h.onOverlayClosed?.(); }));
    this.setupJoystick();
  }

  on(handlers) { this.h = handlers; }

  // ----------------------------------------------------------------------- start / menus
  initStart({ name, hasSave }) {
    $('#name-input').value = name === 'Adventurer' ? '' : name;
    $('#btn-resume').disabled = !hasSave;
    $('#start').classList.remove('hidden');
    $('#hud').classList.add('hidden');
    ['#chip', '#prompt', '#joystick', '#hint-keys'].forEach(s => $(s).classList.add('hidden'));
    this.hideDialog();
  }
  hideStart() { $('#start').classList.add('hidden'); }
  get nameValue() { return $('#name-input').value; }

  bindStart(h) {
    $('#btn-play').addEventListener('click', () => h.play());
    $('#btn-resume').addEventListener('click', () => h.resume());
    $('#btn-board').addEventListener('click', () => h.board());
    $('#name-input').addEventListener('keydown', e => { if (e.key === 'Enter') h.play(); });
    $$('#pause [data-act]').forEach(b => b.addEventListener('click', () => h.pause(b.dataset.act)));
  }

  showPause(v) { $('#pause').classList.toggle('hidden', !v); }

  showLevels(state, onPick) {
    const grid = $('#level-grid'); grid.innerHTML = '';
    LEVELS.forEach((lv, i) => {
      const unlocked = i < state.unlocked, b = el('button', 'lcard'); b.disabled = !unlocked;
      const best = state.best[i];
      const stars = state.completed[i] ? '★★★' : '';
      b.innerHTML = `<div class="lart ${lv.theme}">${ICON[lv.theme]}${unlocked ? '' : `<div class="lock">${ICON.lock}</div>`}</div>
        <div class="lbody"><b>${i + 1}. ${esc(lv.name)}</b><small>${esc(lv.subtitle)}</small>
        <div class="lscore"><span>${unlocked ? (state.completed[i] ? 'Best ' + best : 'Not completed') : 'Locked'}</span><span class="mini-stars">${stars}</span></div></div>`;
      b.addEventListener('click', () => { this.audio.play('click'); $('#levels').classList.add('hidden'); onPick(i); });
      grid.appendChild(b);
    });
    $('#levels').classList.remove('hidden');
  }

  showBoard(entries, me) {
    const ol = $('#board-list'); ol.innerHTML = '';
    entries.forEach((e, i) => {
      const li = el('li', e.name === me && !e.rival ? 'me' : '');
      li.innerHTML = `<span class="rank">${i + 1}</span><span class="nm">${esc(e.name)}<small>${e.rival ? 'Rival adventurer' : 'Reached realm ' + e.level}</small></span><span class="sc">${e.score}</span>`;
      ol.appendChild(li);
    });
    $('#board').classList.remove('hidden');
  }

  // ----------------------------------------------------------------------- HUD
  showHUD(v) { $('#hud').classList.toggle('hidden', !v); $('#hint-keys').classList.toggle('hidden', !v); if (v) { $('#hint-keys').classList.remove('fade'); clearTimeout(this._kt); this._kt = setTimeout(() => $('#hint-keys').classList.add('fade'), 9000); } }
  setLevel(i, lv, total) {
    $('#hud-level').textContent = i + 1; $('#hud-name').textContent = lv.name;
    const pips = $('#hud-pips'); pips.innerHTML = '';
    for (let k = 0; k < total; k++) pips.appendChild(el('i', 'pip'));
  }
  setProgress(done, total, current) {
    $$('#hud-pips .pip').forEach((p, k) => { p.classList.toggle('on', k < done); p.classList.toggle('now', k === done && current); });
    $('#hud-sub').textContent = done >= total ? 'All riddles solved' : `Riddle ${Math.min(done + 1, total)} of ${total}`;
  }
  setScore(v, bump = false) {
    const s = $('#hud-score'); s.textContent = v;
    if (bump) { const p = s.parentElement; p.classList.remove('bump'); void p.offsetWidth; p.classList.add('bump'); }
  }
  setGems(n, t) { $('#hud-gems').textContent = `${n}/${t}`; }
  setObjective(text) { $('#hud-objective').textContent = text || ''; }
  setTimer(left, total) {
    const t = $('#hud-timer'); if (left === null) { t.classList.add('hidden'); return; }
    t.classList.remove('hidden');
    $('#hud-time').textContent = Math.max(0, Math.ceil(left));
    $('#hud-ring').style.strokeDashoffset = (119.4 * (1 - Math.max(0, left) / total)).toFixed(1);
    t.classList.toggle('low', left <= 10);
    const chip = $('#chip'); if (!chip.classList.contains('hidden')) { $('.ct', chip).textContent = this.fmt(left); chip.classList.toggle('low', left <= 10); }
  }
  fmt(s) { s = Math.max(0, Math.ceil(s)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; }
  setPrompt(text, onTap) {
    const p = $('#prompt');
    if (!text) { p.classList.add('hidden'); return; }
    $('#prompt-text').textContent = text; p.classList.remove('hidden'); p.onclick = onTap;
  }

  toast(text, kind = '') {
    const t = el('div', 'toast ' + kind, esc(text)); $('#toasts').appendChild(t);
    setTimeout(() => t.remove(), 2900);
    while ($('#toasts').children.length > 3) $('#toasts').firstChild.remove();
  }
  floater(text, sub = '', neg = false, delay = 0) {
    setTimeout(() => {
      const f = el('div', 'floater' + (neg ? ' neg' : ''), `${esc(text)}${sub ? `<small>${esc(sub)}</small>` : ''}`);
      $('#floaters').appendChild(f); setTimeout(() => f.remove(), 2000);
    }, delay);
  }
  flash(kind) { const f = $('#flash'); f.className = kind; requestAnimationFrame(() => requestAnimationFrame(() => { f.className = ''; })); }

  // ----------------------------------------------------------------------- dialogs
  hideDialog() { this.d.classList.add('hidden'); this.d.classList.remove('top'); this.d.innerHTML = ''; }
  get dialogOpen() { return !this.d.classList.contains('hidden'); }

  /** Simple NPC speech with action buttons: [{label, primary, onClick}] */
  speak(npcName, text, buttons = [], meta = '') {
    this.hideChip();
    const d = this.d; d.innerHTML = ''; d.classList.remove('top');
    d.append(el('div', 'd-head', `<span class="d-npc">${esc(npcName)}</span><span class="d-meta">${esc(meta)}</span>`));
    d.append(el('p', 'd-text', esc(text)));
    const act = el('div', 'd-actions');
    buttons.forEach(b => { const bt = el('button', 'btn' + (b.primary ? ' primary' : ' ghost'), esc(b.label)); bt.onclick = () => { this.audio.play('click'); b.onClick(); }; act.append(bt); });
    d.append(act); d.classList.remove('hidden');
    d.style.animation = 'none'; void d.offsetWidth; d.style.animation = '';
  }

  /**
   * Riddle panel. r = {npc, index, total, text, type, options:[labels], hintsUsed, eliminated:Set, notes:[{kind,text}]}
   */
  showRiddle(r, h) {
    this.hideChip();
    const d = this.d; d.innerHTML = ''; d.classList.toggle('top', r.type === 'object');
    const head = el('div', 'd-head', `<span class="d-npc">${esc(r.npc)}</span><span class="d-meta">Riddle ${r.index + 1} of ${r.total}</span><span class="sp"></span>`);
    const ex = el('button', 'd-btn', 'Explore ▾'); ex.onclick = () => { this.audio.play('click'); h.onExplore(); }; head.append(ex);
    d.append(head);
    d.append(el('p', 'd-text', esc(r.text)));
    this.opts = [];
    if (r.type === 'choice') {
      const box = el('div', 'd-options');
      r.options.forEach((o, i) => {
        const b = el('button', 'opt', esc(o)); b.dataset.k = 'ABCD'[i]; b.disabled = r.eliminated.has(i);
        b.onclick = () => h.onAnswer(i, b); box.append(b); this.opts.push(b);
      });
      d.append(box);
    } else {
      d.append(el('div', 'd-obj', 'Look around — click the correct object on the pedestals in front of you.'));
    }
    const foot = el('div', 'd-foot');
    const hb = el('button', 'hint-btn', `Hint <small>(−20 pts)</small>`); hb.disabled = r.hintsUsed >= 2;
    hb.onclick = () => h.onHint(); foot.append(hb); this.hintBtn = hb;
    const notes = el('div', 'd-notes'); this.notes = notes; foot.append(notes);
    d.append(foot);
    r.notes.forEach(n => this.addNote(n.kind, n.text));
    d.classList.remove('hidden');
    d.style.animation = 'none'; void d.offsetWidth; d.style.animation = '';
  }
  addNote(kind, text) { this.notes?.append(el('div', 'note ' + kind, esc(text))); }
  setHintDisabled(v) { if (this.hintBtn) this.hintBtn.disabled = v; }
  disableOption(i, wrong = false) { const b = this.opts?.[i]; if (!b) return; b.disabled = true; if (wrong) { b.classList.add('wrong'); setTimeout(() => b.classList.remove('wrong'), 500); } }
  markRight(i) { this.opts?.[i]?.classList.add('right'); }

  showChip(text, onClick) {
    const c = $('#chip'); c.innerHTML = `<span>Riddle</span><span class="ct"></span><span>· ${esc(text)}</span>`; c.classList.remove('hidden');
    c.onclick = () => { this.audio.play('click'); onClick(); };
  }
  hideChip() { $('#chip').classList.add('hidden'); }

  // ----------------------------------------------------------------------- completion
  showComplete({ title, sub, stars, rows, buttons }) {
    const s = $('#c-stars'); s.innerHTML = '';
    for (let i = 0; i < 3; i++) { const sp = el('span', '', '★'); s.append(sp); if (i < stars) setTimeout(() => { sp.classList.add('on'); this.audio.play('gem'); }, 500 + i * 450); }
    $('#c-title').textContent = title; $('#c-sub').textContent = sub;
    const dl = $('#c-rows'); dl.innerHTML = '';
    rows.forEach(([k, v, tot]) => { dl.append(el('dt', tot ? 'tot' : '', esc(k)), el('dd', tot ? 'tot' : '', esc(v))); });
    const bx = $('#c-buttons'); bx.innerHTML = '';
    buttons.forEach(b => { const bt = el('button', 'btn' + (b.primary ? ' primary' : ' ghost'), esc(b.label)); bt.onclick = () => { this.audio.play('click'); $('#complete').classList.add('hidden'); b.onClick(); }; bx.append(bt); });
    $('#complete').classList.remove('hidden');
  }

  // ----------------------------------------------------------------------- mobile joystick
  setupJoystick() {
    const j = $('#joystick'), s = $('#stick'); let id = null;
    const set = (x, y) => { s.style.transform = `translate(${x * 40}px, ${y * 40}px)`; this.joy = { x, y }; this.h.onJoy?.(x, y); };
    const move = (e) => { const r = j.getBoundingClientRect(); let dx = (e.clientX - (r.left + r.width / 2)) / 52, dy = (e.clientY - (r.top + r.height / 2)) / 52; const l = Math.hypot(dx, dy); if (l > 1) { dx /= l; dy /= l; } set(dx, dy); };
    j.addEventListener('pointerdown', e => { id = e.pointerId; j.setPointerCapture(id); move(e); e.preventDefault(); });
    j.addEventListener('pointermove', e => { if (e.pointerId === id) move(e); });
    const end = e => { if (e.pointerId === id) { id = null; set(0, 0); } };
    j.addEventListener('pointerup', end); j.addEventListener('pointercancel', end);
    this.showJoystick = (v) => j.classList.toggle('hidden', !(v && matchMedia('(pointer: coarse)').matches));
  }
}
