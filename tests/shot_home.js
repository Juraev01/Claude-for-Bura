const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const errs = [];
  for (const [w, h, n] of [[390, 844, 'a'], [360, 640, 'b'], [414, 896, 'c']]) {
    const p = await b.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: 2 });
    p.on('pageerror', e => errs.push(e.message));
    await p.goto('http://localhost:3111/?fast'); await p.waitForTimeout(600);
    await p.screenshot({ path: `/tmp/claude-0/shots/h3_${n}.png` });
    const sc = await p.evaluate(() => ({ sh: document.querySelector('#home').scrollHeight, ch: innerHeight }));
    console.log(n, sc); await p.close();
  }
  console.log(errs); await b.close();
})();
