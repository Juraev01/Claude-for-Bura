const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const errs = [];
  const p = await b.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
  p.on('pageerror', e => errs.push(e.message));
  await p.goto('http://localhost:3111/?fast'); await p.waitForTimeout(500); await p.evaluate(()=>{document.body.dataset.th="royal"});
  await p.evaluate(() => document.querySelector('#bBots').click()); await p.waitForTimeout(200);
  await p.evaluate(() => document.querySelector('#md [data-m=teams]').click()); await p.waitForTimeout(1800);
  for (let i = 0; i < 6; i++) { await p.evaluate(() => { const v = __bk.S.V; if (v.turn === v.me && v.phase === 'play') { const n = v.trick ? v.trick.need : 1; for (let i = 0; i < n; i++) { const hc = document.querySelectorAll('#hand .hc'); hc[i] && hc[i].click(); } const a = document.querySelector('#act'); if (!a.disabled) a.click(); } }); await p.waitForTimeout(600); }
  await p.waitForTimeout(500); await p.evaluate(()=>{document.body.dataset.th="royal"}); await p.screenshot({ path: '/tmp/claude-0/shots/t3_royal.png' });
  console.log(errs); await b.close();
})();
