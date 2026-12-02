// Снимок стола в момент хода игрока: node tests/shot_table.js <theme> <mode> <out>
const { chromium } = require('playwright');
(async () => {
  const [th = 'emerald', mode = 'teams', out = '/tmp/claude-0/shots/table.png'] = process.argv.slice(2);
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('http://localhost:3111/?fast');
  await p.evaluate(t => localStorage.setItem('bk_st', JSON.stringify({ th: t, thr: 12, redeal: true })), th);
  await p.reload(); await p.evaluate(m => window.__bk.startLocal(m), mode);
  for (let i = 0; i < 200; i++) {
    const ok = await p.evaluate(() => { const v = __bk.S.V; return v && v.phase === 'play' && v.turn === v.me && v.trick && v.trick.lanes ? true : (v && v.phase === 'play' && v.turn === v.me); });
    if (ok) { await p.waitForTimeout(700); break; }
    await p.waitForTimeout(100);
  }
  await p.evaluate(() => { const hc = document.querySelectorAll('#hand .hc'); });
  await p.screenshot({ path: out }); console.log(errs); await b.close();
})();
