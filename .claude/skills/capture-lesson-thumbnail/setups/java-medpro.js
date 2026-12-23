// MedPro: walk into the shop, search "Crocin" (a real GET /api/v1/medicines call against
// the in-browser SQLite) and open Crocin 650, so the frame shows the pack sliding off rack R1
// next to its detail panel with live stock. All buttons are found by their visible text.
(async () => {
  const wait = ms => new Promise(r => setTimeout(r, ms));
  const btn = (match) => [...document.querySelectorAll('button')].find(b => match(b.textContent.trim()));
  const until = async (fn, ms = 15000) => { const t = Date.now(); while (!fn()) { if (Date.now() - t > ms) return false; await wait(150); } return true; };

  await until(() => btn(t => t === 'Enter shop'));
  btn(t => t === 'Enter shop').click();
  // The + button hides while the camera flies in, so wait for it to come back.
  await wait(1500);
  await until(() => btn(t => t === 'Find medicine'), 30000);
  btn(t => t === 'Find medicine').click();
  await until(() => btn(t => t === 'Type'));
  btn(t => t === 'Type').click();
  await until(() => document.querySelector('input'));
  const input = document.querySelector('input');
  Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(input, 'Crocin');
  input.dispatchEvent(new Event('input', { bubbles: true }));
  await until(() => btn(t => t.startsWith('R1Crocin 650')));
  btn(t => t.startsWith('R1Crocin 650')).click();
  await wait(3500);
  const h = [...document.querySelectorAll('h1,h2,h3')].map(e => e.textContent.trim()).find(t => /Crocin/.test(t));
  return { panel: h || null, apiCalls: (btn(t => t.startsWith('API Inspector')) || {}).textContent };
})()
