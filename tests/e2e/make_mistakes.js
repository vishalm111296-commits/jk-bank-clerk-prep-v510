(async () => {
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  window.location.hash = '#practice';
  await sleep(1500);
  let rounds = 0;
  while (rounds < 40) {
    const mistakes = JSON.parse(localStorage.getItem('jkb_mistakes_notebook') || '{}');
    let unresolved = 0;
    Object.keys(mistakes).forEach(k => { if (!mistakes[k].resolved) unresolved++; });
    if (unresolved >= 10) return 'unresolved=' + unresolved;
    const opts = document.querySelectorAll('#practice-options .option-item');
    if (!opts.length) return 'no-questions';
    opts[opts.length - 1].click();
    await sleep(40);
    const chk = document.getElementById('practice-check-btn');
    if (chk && !chk.disabled) chk.click();
    await sleep(110);
    const next = Array.prototype.find.call(document.querySelectorAll('#view-practice .exam-controls .btn, #view-practice .btn'), b => b.textContent.indexOf('Next') !== -1);
    if (next) next.click();
    await sleep(60);
    rounds++;
  }
  return 'rounds-exhausted';
})()
