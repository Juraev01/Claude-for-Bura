const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
  await p.goto('http://localhost:3111/?fast'); await p.click('[data-m=teams][data-k=net]'); await p.waitForTimeout(800);
  await p.screenshot({ path: '/tmp/claude-0/shots/lobby.png' });
  await p.click('#lbBack');
  await p.evaluate(() => window.__bk.startLocal('ffa'));
  for (let i = 0; i < 400; i++) {
    const ph = await p.evaluate(() => { const v = __bk.S.V; if (v.phase === 'scored') return 'scored'; if (v.turn === v.me && v.phase === 'play') { const n = v.trick ? v.trick.need : 1; for (let i = 0; i < n; i++) { const hc = document.querySelectorAll('#hand .hc'); hc[i] && hc[i].click(); } const a = document.querySelector('#act'); if (!a.disabled) a.click(); } return v.phase; });
    if (ph === 'scored') break; await p.waitForTimeout(100);
  }
  await p.waitForTimeout(600); await p.screenshot({ path: '/tmp/claude-0/shots/sum.png' });
  await b.close();
})();
