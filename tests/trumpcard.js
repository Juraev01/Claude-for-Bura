// Козырные карты (класс .cd.tr) не должны получать фон/рамку от одноимённых стилей других экранов
const { chromium } = require('playwright');
(async () => { const b = await chromium.launch(), c = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 }), p = await c.newPage();
  await p.goto('http://localhost:3111/?fast'); await p.waitForTimeout(1200);
  await p.evaluate(() => __bk.startLocal('duel')); await p.waitForTimeout(3500);
  const bad = await p.evaluate(() => [...document.querySelectorAll('.cd.tr')].map(e => { const s = getComputedStyle(e); return s.backgroundColor + '|' + s.paddingTop + '|' + s.borderRadius; }));
  const P = []; if (!bad.length) P.push('нет козырных карт на столе'); bad.forEach(x => { if (x !== 'rgba(0, 0, 0, 0)|0px|0px') P.push('козырная карта получила чужой фон: ' + x); }); console.log('PROBLEMS', P);
  await p.screenshot({ path: '/tmp/claude-0/shots/hand.png' }); await b.close(); })();
