const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 390, height: 844 } });
  await p.goto('http://localhost:3111/?fast'); await p.evaluate(() => __bk.startLocal('duel')); await p.waitForTimeout(1200);
  console.log(await p.evaluate(() => { const t = document.querySelector('#tr'); const r = e => { const x = e.getBoundingClientRect(); return [e.className && e.className.baseVal !== undefined ? e.className.baseVal : e.className, Math.round(x.left), Math.round(x.top), Math.round(x.width), Math.round(x.height)]; }; return JSON.stringify([r(t), ...[...t.querySelectorAll('*')].slice(0, 8).map(r)]); }));
  await b.close();
})();
