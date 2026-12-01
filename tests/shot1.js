const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const errs = [];
  for (const [mode, w, h] of [['duel', 390, 844], ['ffa', 390, 844], ['teams', 390, 844], ['teams', 320, 568]]) {
    const p = await b.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: 2 });
    p.on('pageerror', e => errs.push(mode + ' ' + e.message)); p.on('console', m => m.type() === 'error' && !/fonts|ERR_/.test(m.text()) && errs.push(m.text()));
    await p.goto('http://localhost:3111/');
    if (mode === 'duel' && w === 390) await p.screenshot({ path: '/tmp/claude-0/shots/home.png' });
    await p.evaluate(m => window.__bk.startLocal(m), mode);
    await p.waitForTimeout(1500);
    // сыграем: выбрать первую карту и ходить, если наш ход
    for (let i = 0; i < 6; i++) {
      const can = await p.evaluate(() => { const v = __bk.S.V; return v.phase === 'play' && v.turn === v.me; });
      if (can) { const need = await p.evaluate(() => __bk.S.V.trick ? __bk.S.V.trick.need : 1); const hc = await p.$$('#hand .hc'); for (let k = 0; k < need; k++) await hc[k].click(); await p.click('#act'); }
      await p.waitForTimeout(1100);
    }
    await p.screenshot({ path: `/tmp/claude-0/shots/${mode}_${w}.png` });
    await p.close();
  }
  console.log('errors:', errs);
  await b.close();
})();
