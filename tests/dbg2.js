const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 390, height: 780 }, deviceScaleFactor: 3 });
  await p.goto('http://localhost:3111/?fast'); await p.evaluate(() => __bk.startLocal('duel')); await p.waitForTimeout(1500);
  await p.screenshot({ path: '/tmp/claude-0/shots/tr.png', clip: { x: 10, y: 40, width: 260, height: 120 } });
  console.log(await p.evaluate(() => document.querySelector('#tr').innerHTML.slice(0, 300)));
  await b.close();
})();
