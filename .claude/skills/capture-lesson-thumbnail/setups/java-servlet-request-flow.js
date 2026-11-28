(async () => {
  const wait = ms => new Promise(r => setTimeout(r, ms));
  const f = window.__flow;
  f.loadScenario(0);
  f.showState(12);          // payment scenario, just before the 302 redirect hop
  await wait(600);
  f.next();                 // play "sendRedirect() sends a 302" step
  await wait(1100);         // packet mid-flight along the response tube
  f.state();
  // freeze the animation so the packet is not caught half-faded
  document.getElementById('btnPause').click();
  await wait(300);
  return f.state();
})()
