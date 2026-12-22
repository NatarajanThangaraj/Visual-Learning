// Riddle Quest opens on a title card over an orbiting menu camera. Start a
// game, stand the explorer in front of Professor Hoot and open the first
// riddle, so the card shows the 3D forest, the HUD and a riddle with its
// four answers. Uses the page's own debug hook (window.__rq).
(async () => {
  const wait = ms => new Promise(r => setTimeout(r, ms));
  for (let i = 0; i < 40 && !window.__rq; i++) await wait(250);
  const { game, world } = window.__rq;
  game.audio.setMusic(false); game.audio.setSfx(false);
  await game.newGame();
  await wait(4200);                              // let the realm title card fade
  const n = world.npc.position;
  world.playerPos.set(n.x + 3.2, world.playerPos.y, n.z + 3.2);
  world.player.position.copy(world.playerPos);
  world.player.rotation.y = Math.atan2(n.x - world.playerPos.x, n.z - world.playerPos.z);
  world.camera.position.set(n.x + 9, n.y + 4.2, n.z + 9);
  world.controls.target.set(n.x + 1.6, n.y + 1.6, n.z + 1.6);
  world.controls.update();
  game.introSeen = true;
  game.beginRiddle();
  await wait(1500);
  world.paused = true;                           // freeze the timer and the player
  return {
    level: document.querySelector('#hud-name')?.textContent,
    options: document.querySelectorAll('#dialog .opt').length,
  };
})()
