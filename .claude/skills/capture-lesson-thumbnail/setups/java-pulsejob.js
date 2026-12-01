(async () => {
  const wait = ms => new Promise(r => setTimeout(r, ms));
  // Sign in with the page's own seeded demo account and land on the ranked job feed.
  loginQuickTestAccount();
  await wait(900);
  document.getElementById('toast-container').innerHTML = '';
  window.scrollTo(0, 0);
  await wait(400);
  return {
    view: state.currentView,
    jobs: document.querySelectorAll('#jobs-grid article').length,
    greeting: document.getElementById('dashboard-greeting').textContent,
  };
})()
