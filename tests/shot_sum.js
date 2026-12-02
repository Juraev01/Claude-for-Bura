const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('http://localhost:3111/?fast'); await p.evaluate(() => __bk.startLocal('teams'));
  let got = {};
  for (let i = 0; i < 900 && Object.keys(got).length < 2; i++) {
    const k = await p.evaluate(() => { const v = __bk.S.V; if (!v) return ''; const m = document.querySelector('#md').dataset.k;
      if (v.phase === 'play' && v.turn === v.me) { const h = document.querySelector('#hand .hc'); const a = document.querySelector('#act'); h && h.click(); setTimeout(() => a && a.click(), 60); } return m; });
    if ((k === 'sum' || k === 'fin') && !got[k]) { await p.waitForTimeout(500); await p.screenshot({ path: `/tmp/claude-0/shots/v6_${k}.png` }); got[k] = 1; if (k === 'sum') await p.evaluate(() => document.querySelector('#nxt')?.click()); }
    await p.waitForTimeout(120);
  }
  console.log(got, errs); await b.close();
})();
