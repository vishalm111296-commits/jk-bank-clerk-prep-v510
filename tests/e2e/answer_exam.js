(async () => {
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  let answered = 0;
  for (let i = 0; i < 120; i++) {
    const opts = document.querySelectorAll('#exam-options-list .option-item');
    if (!opts.length) break;
    opts[0].click();
    await sleep(30);
    const next = Array.prototype.find.call(document.querySelectorAll('#view-exam .exam-controls .btn'), b => b.textContent.indexOf('Next') !== -1);
    if (next) { next.click(); answered++; }
    await sleep(30);
  }
  return String(answered);
})()
