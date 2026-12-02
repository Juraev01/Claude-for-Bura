const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
  await p.goto('http://localhost:3111/?fast'); await p.evaluate(() => localStorage.setItem('bk_st', JSON.stringify({ th: 'ruby', thr: 12, redeal: true })));
  await p.reload(); await p.evaluate(() => window.__bk.startLocal('teams'));
  for (let i = 0; i < 200; i++) { const ok = await p.evaluate(() => { const v = __bk.S.V; return v && v.phase === 'play' && v.turn === v.me; }); if (ok) break; await p.waitForTimeout(100); }
  await p.waitForTimeout(800); await p.click('#hand .hc:nth-child(2)'); await p.waitForTimeout(400);
  await p.screenshot({ path: '/tmp/claude-0/shots/sel.png' }); await b.close();
})();
