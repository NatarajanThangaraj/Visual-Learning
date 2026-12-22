// Entry point: wires renderer/world, UI, audio, state and game controller together.
import { World } from './world.js';
import { UI } from './ui.js';
import { AudioManager } from './audio.js';
import { GameState } from './scoring.js';
import { Game } from './game.js';

const audio = new AudioManager();
const ui = new UI(audio);
const state = new GameState();
const handlers = {};
const world = new World(document.getElementById('scene'), document.getElementById('labels'), handlers);
const game = new Game(world, ui, audio, state);
Object.assign(handlers, game.handlers());

ui.on({ onJoy: (x, y) => { world.joy.x = x; world.joy.y = y; }, onOverlayClosed: () => game.overlayClosed() });
ui.bindStart({
  play: () => game.newGame(),
  resume: () => game.resumeGame(),
  board: () => { audio.init(); audio.play('click'); ui.showBoard(state.leaderboard(), state.name); },
  pause: (act) => game.pauseAction(act)
});

addEventListener('keydown', e => {
  if (e.key === 'Escape') {
    const open = ['#levels', '#board'].map(s => document.querySelector(s)).find(s => !s.classList.contains('hidden'));
    if (open) { open.classList.add('hidden'); game.overlayClosed(); } else game.togglePause();
  }
});
document.addEventListener('visibilitychange', () => { if (document.hidden && game.playing && !world.paused && !game.overlayOpen) game.togglePause(); });
// First gesture anywhere unlocks audio
addEventListener('pointerdown', () => { audio.init(); }, { once: true });

// Debug/test hook
window.__rq = { game, world, state, ui, audio };

game.showMenu();
