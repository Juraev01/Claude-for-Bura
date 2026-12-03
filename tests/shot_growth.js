const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(), c = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 }), p = await c.newPage(), bad = []; p.on('pageerror', e => bad.push(e.message));
  await p.addInitScript(() => localStorage.setItem('bk_pf', JSON.stringify({ name: 'Игрок', ava: 'g:0', st: { duel: { g: 12, w: 7 } }, coins: 1500, xp: 700, cr: 12, v: 2 })));
  await p.goto('http://localhost:3111/?fast'); await p.waitForTimeout(800);
  await p.click('#meBtn'); await p.waitForTimeout(300); await p.screenshot({ path: '/tmp/claude-0/shots/gr_prof.png' });
  await p.click('#how'); await p.waitForTimeout(300); await p.screenshot({ path: '/tmp/claude-0/shots/gr_how.png' });
  const lv = await p.evaluate(() => document.querySelector('#meAv .lv').textContent); console.log('level at 700xp', lv); if (lv !== '3') bad.push('level ' + lv);
  console.log('PROBLEMS', bad); await b.close(); process.exit(0);
})();
