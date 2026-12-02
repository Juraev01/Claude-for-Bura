// Медленная сеть: карты/аватары грузятся с задержкой — в руке не должно быть дыр
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 390, height: 844 } });
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.route(/\.(webp)$/, async r => { await new Promise(s => setTimeout(s, 250 + Math.random() * 500)); r.continue(); });
  await p.goto('http://localhost:3111/?fast');
  await p.evaluate(() => __bk.startLocal('teams'));
  const bad = [];
  for (let i = 0; i < 60; i++) {
    await p.waitForTimeout(250);
    const r = await p.evaluate(() => {
      const gw = document.querySelector('#gw'); if (gw.hidden) return null;
      const imgs = [...document.querySelectorAll('#hand image, .pn img.av, #tr image')];
      const hand = document.querySelectorAll('#hand .hc').length;
      return { ldr: !document.querySelector('#ldr').hidden, hand, imgs: imgs.length, broken: [...document.querySelectorAll('.pn img.av')].filter(i => !i.complete || !i.naturalWidth).length };
    });
    if (r && !r.ldr && r.hand && r.broken) bad.push(r);
  }
  console.log('bad frames', bad.length, JSON.stringify(bad[0] || {}), errs); await b.close();
})();
