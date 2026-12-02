const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const errs=[];
  const p = await b.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
  p.on('pageerror', e => errs.push(e.message));
  await p.goto('http://localhost:3111/?fast'); await p.waitForTimeout(700);
  const shot = async n => { await p.waitForTimeout(450); await p.screenshot({ path: `/tmp/claude-0/shots/v5_${n}.png` }); await p.evaluate(() => document.querySelector('.modal')?.remove()); };
  for (const [n, sel] of [['modes', '.mb:has-text("Режимы")'], ['rules', '.mb:has-text("Правила")'], ['friends', '.mb:has-text("друзьями")'], ['set', 'text=Настройки']]) {
    try { await p.click(sel, { timeout: 1500 }); await shot(n); } catch (e) { console.log('skip', n, e.message.slice(0, 60)); }
  }
  console.log(errs); await b.close();
})();
