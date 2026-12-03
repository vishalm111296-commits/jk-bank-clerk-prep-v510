(async () => {
  window.location.hash = '#mock-tests';
  await new Promise(r => setTimeout(r, 1500));
  const btn = Array.prototype.find.call(document.querySelectorAll('[onclick]'), el =>
    (el.getAttribute('onclick') || '').indexOf('mock_1') !== -1);
  if (btn) { btn.click(); return 'started'; }
  return 'no-mock1-button';
})()
