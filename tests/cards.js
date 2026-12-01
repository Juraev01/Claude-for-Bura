// Лист всех 36 карт и рубашки для проверки глазами
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const errs = [];
  const p = await b.newPage({ viewport: { width: 760, height: 1100 }, deviceScaleFactor: 2 });
  p.on('pageerror', e => errs.push(e.message));
  await p.goto('http://localhost:3111/?fast'); await p.waitForTimeout(500);
  await p.evaluate(() => {
    const order = [8, 6, 5, 4, 7, 3, 2, 1, 0]; // Т К Д В 10 9 8 7 6
    const d = document.createElement('div'); d.style.cssText = 'position:fixed;inset:0;z-index:99;background:#12253a;padding:14px;overflow:auto;display:grid;grid-template-columns:repeat(9,1fr);gap:8px;align-content:start';
    for (let s = 0; s < 4; s++) order.forEach(r => { const c = document.createElement('div'); c.style.cssText = 'aspect-ratio:5/7'; c.innerHTML = Art.card(s, r); d.appendChild(c); });
    const bk = document.createElement('div'); bk.style.cssText = 'aspect-ratio:5/7'; bk.innerHTML = Art.back(); d.appendChild(bk);
    document.body.appendChild(d);
  });
  await p.waitForTimeout(300); await p.screenshot({ path: '/tmp/claude-0/shots/cards_all.png' });
  console.log(errs); await b.close();
})();
