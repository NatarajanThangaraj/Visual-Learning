// Game state, scoring rules, save/resume and leaderboard persistence.
import { LEVELS, SCORING } from './riddles.js';

const SAVE_KEY = 'riddleQuest.save.v1';
const BOARD_KEY = 'riddleQuest.board.v1';
const NAME_KEY = 'riddleQuest.name.v1';

const store = {
  get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* storage unavailable */ } }
};

const RIVALS = [
  { name: 'Captain Nova', score: 2650, level: 4, rival: true },
  { name: 'Sir Quillby', score: 2140, level: 4, rival: true },
  { name: 'Luna Fox', score: 1520, level: 3, rival: true },
  { name: 'Pip the Bold', score: 880, level: 2, rival: true },
  { name: 'Moss', score: 410, level: 1, rival: true }
];

export class GameState {
  constructor() {
    this.name = store.get(NAME_KEY) || 'Adventurer';
    this.reset();
  }

  reset() {
    this.levelIndex = 0;
    this.unlocked = 1;               // number of unlocked levels
    this.best = [0, 0, 0, 0];        // best score per level (completed runs)
    this.completed = [false, false, false, false];
    this.beginLevel(0);
  }

  // Per-level run state
  beginLevel(i, solved = [], gems = [], levelScore = 0) {
    this.levelIndex = i;
    this.solved = solved.slice();    // riddle ids solved this run
    this.gems = gems.slice();        // gem ids collected this run
    this.levelScore = levelScore;
    this.stats = { hints: 0, perfect: 0 };
    this.current = null;             // active riddle attempt
  }

  get level() { return LEVELS[this.levelIndex]; }

  get total() {
    let t = this.levelScore;
    this.best.forEach((b, i) => { if (i !== this.levelIndex) t += b; });
    return t;
  }

  pending() {
    return this.level.riddles.filter(r => !this.solved.includes(r.id));
  }

  // --- riddle attempt lifecycle -------------------------------------------------
  startRiddle(riddle) {
    this.current = { riddle, hints: 0, wrong: 0, clueFound: false, timeLeft: this.level.time, eliminated: [] };
    return this.current;
  }

  useHint() {
    const c = this.current; if (!c || c.hints >= 2) return null;
    c.hints++;
    this.stats.hints++;
    const lost = SCORING.hintPenalty;
    this.levelScore -= lost;
    return { level: c.hints, penalty: lost };
  }

  /** Returns scoring breakdown for a correct answer. */
  answerCorrect() {
    const c = this.current;
    const parts = [{ label: 'Correct answer', value: SCORING.correct }];
    if (c.hints === 0) parts.push({ label: 'No-hint bonus', value: SCORING.noHintBonus });
    if (c.timeLeft >= this.level.time * SCORING.timeBonusThreshold) parts.push({ label: 'Speed bonus', value: SCORING.timeBonus });
    const gained = parts.reduce((s, p) => s + p.value, 0);
    this.levelScore += gained;
    this.solved.push(c.riddle.id);
    this.current = null;
    this.save();
    return { parts, gained };
  }

  collectGem(id) {
    if (this.gems.includes(id)) return 0;
    this.gems.push(id);
    this.levelScore += SCORING.gem;
    this.save();
    return SCORING.gem;
  }

  get levelDone() { return this.solved.length >= this.level.riddles.length; }

  /** Finish the level: award bonus, unlock next, update bests, submit to leaderboard. */
  completeLevel() {
    this.levelScore += SCORING.levelComplete;
    const i = this.levelIndex;
    const firstTime = !this.completed[i];
    this.completed[i] = true;
    this.best[i] = Math.max(this.best[i], this.levelScore);
    if (i + 1 < LEVELS.length) this.unlocked = Math.max(this.unlocked, i + 2);
    const summary = {
      levelScore: this.levelScore,
      bonus: SCORING.levelComplete,
      hints: this.stats.hints,
      gems: this.gems.length,
      stars: this.stats.hints === 0 ? 3 : this.stats.hints <= 2 ? 2 : 1,
      firstTime,
      total: this.best.reduce((a, b) => a + b, 0),
      last: i === LEVELS.length - 1
    };
    this.submitScore();
    this.save(true);
    return summary;
  }

  // --- persistence --------------------------------------------------------------
  setName(n) {
    this.name = (n || '').trim().slice(0, 14) || 'Adventurer';
    store.set(NAME_KEY, this.name);
  }

  save(levelFinished = false) {
    store.set(SAVE_KEY, {
      name: this.name,
      unlocked: this.unlocked,
      best: this.best,
      completed: this.completed,
      levelIndex: this.levelIndex,
      run: levelFinished ? null : { solved: this.solved, gems: this.gems, levelScore: this.levelScore, hints: this.stats.hints }
    });
  }

  hasSave() { const s = store.get(SAVE_KEY); return !!s && (s.unlocked > 1 || (s.run && s.run.solved.length > 0) || s.completed?.some(Boolean)); }

  /** Restore a saved game. Returns the level index to resume. */
  load() {
    const s = store.get(SAVE_KEY); if (!s) return 0;
    this.unlocked = s.unlocked || 1;
    this.best = s.best || [0, 0, 0, 0];
    this.completed = s.completed || [false, false, false, false];
    let idx = s.levelIndex || 0;
    if (s.run) {
      this.beginLevel(idx, s.run.solved, s.run.gems, s.run.levelScore);
      this.stats.hints = s.run.hints || 0;
    } else {
      // Level was finished — move to next unlocked level if any
      idx = Math.min(this.unlocked - 1, LEVELS.length - 1);
      this.beginLevel(idx);
    }
    return idx;
  }

  wipe() { try { localStorage.removeItem(SAVE_KEY); } catch { /* ignore */ } }

  // --- leaderboard --------------------------------------------------------------
  submitScore() {
    const board = (store.get(BOARD_KEY) || []).filter(e => !(e.name === this.name && !e.rival));
    const total = this.best.reduce((a, b) => a + b, 0);
    board.push({ name: this.name, score: total, level: this.completed.filter(Boolean).length, date: Date.now() });
    store.set(BOARD_KEY, board.sort((a, b) => b.score - a.score).slice(0, 30));
  }

  leaderboard() {
    const mine = store.get(BOARD_KEY) || [];
    return [...RIVALS, ...mine].sort((a, b) => b.score - a.score).slice(0, 10);
  }
}
