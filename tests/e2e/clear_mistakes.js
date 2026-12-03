(async () => {
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  window.location.hash = '#mistakes';
  await sleep(1500);
  let removed = 0;
  for (let round = 0; round < 150; round++) {
    const btns = Array.prototype.slice.call(document.querySelectorAll('#mistakes-items-list .btn-outline'))
      .filter(b => (b.getAttribute('onclick') || '').indexOf('removeMistake') !== -1);
    if (!btns.length) break;
    btns[0].click(); // real UI Remove button
    removed++;
    await sleep(60);
    if (removed % 10 === 0) App.renderMistakesView();
  }
  const m = JSON.parse(localStorage.getItem('jkb_mistakes_notebook') || '{}');
  let u = 0; Object.keys(m).forEach(k => { if (!m[k].resolved) u++; });
  return 'removed=' + removed + ' remainingUnresolved=' + u;
})()
