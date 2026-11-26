(async () => {
  const wait = ms => new Promise(r => setTimeout(r, ms));
  // Seed a returning visitor (same {"value","expires"} shape the page writes) so the
  // home view shows a real visit count and last-visit time instead of "first visit".
  const exp = new Date(Date.now() + 30 * 86400000).toISOString();
  localStorage.setItem('visitCount', JSON.stringify({ value: '6', expires: exp }));
  localStorage.setItem('lastVisit', JSON.stringify({ value: '25 Nov 2026, 08:42', expires: exp }));
  const form = document.getElementById('prefs');
  form.name.value = 'Priya';
  form.querySelector('input[name=theme][value=sunrise]').checked = true;
  form.lang.value = 'ta';
  form.remember.checked = true;
  form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
  await wait(600);
  return { h1: document.querySelector('h1').textContent, visit: document.querySelector('.stat .v.big').textContent };
})()
