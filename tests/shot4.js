const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
  await p.goto('http://localhost:3111/?fast'); await p.waitForTimeout(400);
  await p.click('#meBtn'); await p.waitForTimeout(300); await p.screenshot({ path: '/tmp/claude-0/shots/n_prof.png' }); await p.click('#ok');
  await p.click('[data-m=teams][data-k=net]'); await p.waitForTimeout(700); await p.screenshot({ path: '/tmp/claude-0/shots/n_lobby.png' }); await p.click('#lbBack');
  await p.evaluate(() => __bk.startLocal('teams'));
  for (let i = 0; i < 500; i++) { const ph = await p.evaluate(() => { const v = __bk.S.V; if (v.phase === 'scored') return 'scored'; if (v.turn === v.me && v.phase === 'play') { const n = v.trick ? v.trick.need : 1; for (let i = 0; i < n; i++) { const hc = document.querySelectorAll('#hand .hc'); hc[i] && hc[i].click(); } const a = document.querySelector('#act'); if (!a.disabled) a.click(); } return v.phase; }); if (ph === 'scored') break; await p.waitForTimeout(100); }
  await p.waitForTimeout(700); await p.screenshot({ path: '/tmp/claude-0/shots/n_sum.png' });
  await b.close();
})();
