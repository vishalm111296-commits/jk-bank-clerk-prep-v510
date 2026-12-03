(async () => {
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  window.location.hash = '#practice';
  await sleep(1500);
  let done = 0;
  for (let i = 0; i < 6; i++) {
    const opts = document.querySelectorAll('#practice-options .option-item');
    if (!opts.length) break;
    opts[i % opts.length].click();
    await sleep(50);
    const chk = document.getElementById('practice-check-btn');
    if (chk && !chk.disabled) chk.click();
    await sleep(150);
    const next = Array.prototype.find.call(document.querySelectorAll('#view-practice .exam-controls .btn, #view-practice .btn'), b => b.textContent.indexOf('Next') !== -1);
    if (next) { next.click(); done++; }
    await sleep(80);
  }
  return String(done);
})()
