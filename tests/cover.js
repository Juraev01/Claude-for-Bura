const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 640, height: 360 }, deviceScaleFactor: 1 });
  await p.goto('http://localhost:3111/'); await p.waitForTimeout(500);
  await p.evaluate(() => {
    document.body.innerHTML = '<div id="defs"></div>'; document.getElementById('defs').innerHTML = Art.DEFS;
    const d = document.createElement('div'); d.style.cssText = 'position:fixed;inset:0;background:radial-gradient(90% 120% at 30% 40%,#1f7e63,#0a3a30 70%,#04140f);overflow:hidden;font-family:var(--serif)';
    d.innerHTML = '<div style="position:absolute;left:44px;top:104px;color:#f6e3a2;font:700 62px/1 \'Cormorant Garamond\',Georgia,serif;text-shadow:0 4px 12px rgba(0,0,0,.5)">Бур-козёл</div><div style="position:absolute;left:48px;top:190px;color:#e9dfc6;font:500 26px/1.3 Onest,sans-serif">Карточная игра<br>для компании</div>' +
      [[-24, 0], [-8, 1], [8, 3], [24, 2]].map((r, i) => `<div style="position:absolute;left:${380 + i * 40}px;top:${70 + Math.abs(i - 1.5) * 10}px;width:130px;height:182px;transform:rotate(${r[0]}deg);filter:drop-shadow(0 10px 14px rgba(0,0,0,.55))">${Art.card(r[1], 8)}</div>`).join('');
    document.body.appendChild(d);
  });
  await p.waitForTimeout(400); await p.screenshot({ path: '/tmp/claude-0/bura_cover.png' }); await b.close();
})();
