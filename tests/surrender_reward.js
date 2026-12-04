// Сдача в игре с ботом не даёт монет и опыта; обычный проигрыш по-прежнему +20
const { chromium } = require('playwright');
(async () => { const b = await chromium.launch(), c = await b.newContext({ viewport: { width: 390, height: 844 } }), p = await c.newPage();
  await p.goto('http://localhost:3111/?fast'); await p.waitForTimeout(1200);
  await p.evaluate(() => __bk.startLocal('duel')); await p.waitForTimeout(2500);
  await p.click('#sur'); await p.click('#surY'); await p.waitForTimeout(1500);
  const txt = await p.evaluate(() => document.querySelector('#md').innerText);
  const P = []; if (!/Сдался: Вы/.test(txt)) P.push('нет «Сдался: Вы»: ' + txt.slice(0, 120)); if (!/\+0\s*·\s*\+0 опыта/.test(txt.replace(/\s+/g, ' '))) P.push('награда не нулевая: ' + txt.replace(/\s+/g, ' ').slice(0, 200));
  console.log('PROBLEMS', P); await b.close(); })();
