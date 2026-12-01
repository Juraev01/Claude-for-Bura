const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 390, height: 844 } });
  await p.goto('http://localhost:3111/?fast'); await p.evaluate(() => window.__bk.startLocal('teams')); await p.waitForTimeout(1500);
  const r = await p.evaluate(() => {
    const g = s => [...document.querySelectorAll(s)].map(e => { const r = e.getBoundingClientRect(); return [e.className.slice(0, 20), Math.round(r.left), Math.round(r.top), Math.round(r.right), Math.round(r.bottom)]; });
    return { pn: g('.pn'), hc: g('#hand .hc'), act: g('#act') };
  });
  console.log(JSON.stringify(r)); await b.close();
})();
