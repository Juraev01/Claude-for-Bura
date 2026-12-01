const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 512, height: 512 }, deviceScaleFactor: 1 });
  await p.goto('http://localhost:3111/'); await p.waitForTimeout(500);
  await p.evaluate(() => {
    document.body.innerHTML = '<div id="defs"></div>'; document.getElementById('defs').innerHTML = Art.DEFS;
    const d = document.createElement('div'); d.style.cssText = 'position:fixed;inset:0;background:radial-gradient(80% 80% at 50% 38%,#228a6c,#0a3a30 68%,#04140f);overflow:hidden';
    d.innerHTML = [[-22, 0], [0, 1], [22, 3]].map((r, i) => `<div style="position:absolute;left:${135 + (i - 1) * 78}px;top:${78 + Math.abs(i - 1) * 16}px;width:150px;height:210px;transform:rotate(${r[0]}deg);filter:drop-shadow(0 10px 14px rgba(0,0,0,.55))">${Art.card(r[1], 8)}</div>`).join('') +
      '<div style="position:absolute;left:0;right:0;top:372px;text-align:center;color:#f6e3a2;font:700 66px/1 \'Cormorant Garamond\',Georgia,serif;text-shadow:0 4px 12px rgba(0,0,0,.6)">Бур-козёл</div>';
    document.body.appendChild(d);
  });
  await p.waitForTimeout(400); await p.screenshot({ path: '/tmp/claude-0/bura_avatar.png' }); await b.close();
})();
