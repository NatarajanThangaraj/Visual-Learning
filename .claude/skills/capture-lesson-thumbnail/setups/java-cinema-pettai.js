// Cinema Pettai: wait for the city to finish building (the Start button switches from
// "Loading…" to "Start the night"), then let the title camera settle over the street.
(async () => {
  const wait = ms => new Promise(r => setTimeout(r, ms));
  const start = document.getElementById('start');
  for (let t = 0; t < 200 && start.disabled; t++) await wait(100);
  await wait(1500);
  return { start: start.textContent, ready: !start.disabled, api: !!document.getElementById('apiStart') };
})()
