const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const errs = [];
  const p = await b.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
  p.on('pageerror', e => errs.push(e.message)); p.on('requestfailed', r => errs.push('REQ ' + r.url()));
  await p.goto('http://localhost:3111/?fast'); await p.waitForTimeout(500);
  await p.screenshot({ path: '/tmp/claude-0/shots/n_home.png' });
  await p.evaluate(() => __bk.startLocal('teams')); await p.waitForTimeout(1400);
  for (let i = 0; i < 5; i++) { await p.evaluate(() => { const v = __bk.S.V; if (v.turn === v.me && v.phase === 'play') { const n = v.trick ? v.trick.need : 1; for (let i = 0; i < n; i++) { const hc = document.querySelectorAll('#hand .hc'); hc[i] && hc[i].click(); } const a = document.querySelector('#act'); if (!a.disabled) a.click(); } }); await p.waitForTimeout(700); }
  await p.evaluate(() => { const hc = document.querySelectorAll('#hand .hc'); hc[1] && hc[1].click(); });
  await p.waitForTimeout(900);
  await p.screenshot({ path: '/tmp/claude-0/shots/n_game.png' });
  console.log(errs); await b.close();
})();
