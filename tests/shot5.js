const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const errs = [];
  const p = await b.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
  p.on('pageerror', e => errs.push(e.message)); p.on('requestfailed', r => errs.push('REQ ' + r.url()));
  await p.goto('http://localhost:3111/?fast'); await p.waitForTimeout(600);
  await p.screenshot({ path: '/tmp/claude-0/shots/m_home.png' });
  await p.click('#bRules'); await p.waitForTimeout(300); await p.screenshot({ path: '/tmp/claude-0/shots/m_rules.png' }); await p.click('#ok');
  await p.click('#bFriends'); await p.waitForTimeout(300); await p.screenshot({ path: '/tmp/claude-0/shots/m_modes.png' }); await p.click('#no');
  await p.click('#bQuick'); await p.waitForTimeout(1500);
  for (let i = 0; i < 4; i++) { await p.evaluate(() => { const v = __bk.S.V; if (v.turn === v.me && v.phase === 'play') { const n = v.trick ? v.trick.need : 1; for (let i = 0; i < n; i++) { const hc = document.querySelectorAll('#hand .hc'); hc[i] && hc[i].click(); } const a = document.querySelector('#act'); if (!a.disabled) a.click(); } }); await p.waitForTimeout(700); }
  await p.evaluate(() => { const hc = document.querySelectorAll('#hand .hc'); hc[1] && hc[1].click(); }); await p.waitForTimeout(700);
  await p.screenshot({ path: '/tmp/claude-0/shots/m_game.png' });
  console.log(errs); await b.close();
})();
